from fastapi import FastAPI, Response, File, UploadFile, Form
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
import cv2
import numpy as np
import torch
import base64
from PIL import Image
import io
import json
import os
from datetime import datetime
from typing import Optional
from pymongo import MongoClient
from bson import ObjectId
from preprocess.preprocessor import preprocess_image
from self_supervised.model import PalmprintEncoder
from client.cosine_similarity import calculate_similarity, find_best_matches

app = FastAPI()

# MongoDB configuration
MONGO_URI = os.getenv("MONGO_URI", "mongodb://localhost:27017/")
MONGO_DB = os.getenv("MONGO_DB", "palm_system")
PALM_THRESHOLD = float(os.getenv("PALM_THRESHOLD", "0.78"))

# Initialize MongoDB
mongo_client = MongoClient(MONGO_URI)
db = mongo_client[MONGO_DB]
enrollments = db.enrollments

# Create index on user_id
try:
    enrollments.create_index("user_id")
except Exception as e:
    print(f"Warning: could not create index on 'user_id': {e}")

print(f"✅ FastAPI connected to MongoDB database: {MONGO_DB}")
print(f"✅ Database name verified: {db.name}")

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize model and load weights
ENCODER_PATH = 'output/model/palmprint_encoder.pth'
encoder = PalmprintEncoder().encoder
encoder.load_state_dict(torch.load(ENCODER_PATH, map_location=torch.device('cpu')))
encoder.eval()
device = torch.device('cpu')
encoder.to(device)

# Load pre-computed embeddings (for legacy compatibility)
try:
    all_embeddings = np.load('output/embeddings/all_embeddings.npy')
    image_names = np.load('output/embeddings/image_names.npy').tolist()
except FileNotFoundError:
    all_embeddings = None
    image_names = None
    print("Warning: Pre-computed embeddings not found. Using MongoDB enrollments only.")

def cosine_sim(a: np.ndarray, b: np.ndarray) -> float:
    """Calculate cosine similarity between two embeddings"""
    a = np.asarray(a, dtype=np.float32).flatten()
    b = np.asarray(b, dtype=np.float32).flatten()
    a_norm = a / (np.linalg.norm(a) + 1e-8)
    b_norm = b / (np.linalg.norm(b) + 1e-8)
    return float(np.dot(a_norm, b_norm))

def image_to_embedding(image_path: str) -> np.ndarray:
    """Generate embedding from image using FastAPI's model"""
    # Preprocess using pipeline (EXACTLY as Flask does - no changes to ML logic)
    # preprocess_image expects a file path, not PIL Image
    preprocessed_roi = preprocess_image(image_path)
    
    if preprocessed_roi is None:
        raise ValueError("Preprocessing failed")
    
    # Prepare for model (same as process_frame)
    preprocessed_roi = np.expand_dims(preprocessed_roi, axis=0)
    preprocessed_roi = torch.from_numpy(preprocessed_roi).float().repeat(1, 3, 1, 1).to(device)
    
    # Get embedding
    with torch.no_grad():
        embedding = encoder(preprocessed_roi).cpu().numpy().flatten()
    
    # Normalize
    norm = np.linalg.norm(embedding)
    if norm > 0:
        embedding = embedding / norm
    
    return embedding.astype(np.float32)

def process_frame(frame):
    # Save frame temporarily
    temp_path = "temp_frame.jpg"
    cv2.imwrite(temp_path, frame)
    
    # Preprocess the image
    preprocessed_roi = preprocess_image(temp_path)
    
    if preprocessed_roi is None:
        return None, None
    
    # Prepare for model
    preprocessed_roi = np.expand_dims(preprocessed_roi, axis=0)
    preprocessed_roi = torch.from_numpy(preprocessed_roi).float().repeat(1, 3, 1, 1).to(device)
    
    # Get embedding
    with torch.no_grad():
        query_embedding = encoder(preprocessed_roi).cpu().numpy().flatten()
    
    # Find matches
    similarity_scores = calculate_similarity(query_embedding, all_embeddings)
    best_matches, match_found = find_best_matches(similarity_scores, image_names, threshold=0.8)
    
    return best_matches, match_found

@app.get("/")
async def root():
    return {"message": "Palm Recognition API is running"}

@app.get("/health")
async def health():
    """Health check endpoint"""
    return {
        "service": "ai-model",
        "ok": True,
        "db": MONGO_DB,
        "time": datetime.utcnow().isoformat(),
        "modelLoaded": encoder is not None
    }

@app.post("/capture_and_recognize")
async def capture_and_recognize():
    cap = cv2.VideoCapture(0)
    
    if not cap.isOpened():
        return {"error": "Could not open camera"}
    
    # Capture frame
    ret, frame = cap.read()
    cap.release()
    
    if not ret:
        return {"error": "Could not capture frame"}
    
    # Process the frame
    best_matches, match_found = process_frame(frame)
    
    if best_matches is None:
        return {"error": "Could not process palm region"}
    
    # Convert frame to base64 for response
    _, buffer = cv2.imencode('.jpg', frame)
    frame_base64 = base64.b64encode(buffer).decode('utf-8')
    
    return {
        "success": True,
        "match_found": match_found,
        "matches": [
            {
                "image_name": name,
                "score": float(score)
            }
            for name, score in best_matches
        ],
        "captured_image": frame_base64
    }

@app.post("/enroll")
async def enroll(
    user_id: str = Form(...),
    image: UploadFile = File(...),
    metadata: Optional[str] = Form(None)
):
    """Enroll a palm image for a user"""
    import uuid
    request_id = str(uuid.uuid4())[:8]
    print(f"[{request_id}] POST /enroll - user_id: {user_id}, image_size: {image.size if hasattr(image, 'size') else 'unknown'}")
    try:
        # Convert user_id to ObjectId if valid
        try:
            user_id_obj = ObjectId(user_id)
        except Exception:
            user_id_obj = user_id
        
        # Save uploaded image temporarily
        temp_path = f"temp/{user_id}_{datetime.utcnow().timestamp()}.jpg"
        os.makedirs("temp", exist_ok=True)
        
        with open(temp_path, "wb") as f:
            content = await image.read()
            f.write(content)
        
        # Generate embedding (using preprocess.preprocessor - ML logic unchanged)
        embedding = image_to_embedding(temp_path)
        print(f"[{request_id}] Embedding generated - length: {len(embedding)}")
        
        # Parse metadata if provided
        metadata_obj = None
        if metadata:
            try:
                metadata_obj = json.loads(metadata)
            except json.JSONDecodeError:
                pass
        
        # Store in MongoDB
        enroll_doc = {
            "user_id": user_id_obj,
            "image_path": temp_path,
            "embedding": embedding.tolist(),
            "created_at": datetime.utcnow().isoformat(),
            "metadata": metadata_obj
        }
        
        result = enrollments.insert_one(enroll_doc)
        enroll_id = str(result.inserted_id)
        print(f"[{request_id}] Enrollment stored in {MONGO_DB}.enrollments - enroll_id: {enroll_id}")
        
        return {
            "status": "ok",
            "enroll_id": enroll_id,
            "image_path": temp_path
        }
    except Exception as e:
        return JSONResponse(
            status_code=500,
            content={"error": f"Enrollment failed: {str(e)}"}
        )

@app.post("/verify")
async def verify(
    user_id: str = Form(...),
    image: UploadFile = File(...),
    threshold: Optional[float] = Form(None)
):
    """Verify a palm image against enrolled embeddings for a specific user"""
    try:
        # Convert user_id to ObjectId if valid
        try:
            user_id_obj = ObjectId(user_id)
        except Exception:
            user_id_obj = user_id
        
        threshold_val = threshold if threshold is not None else PALM_THRESHOLD
        
        # Save uploaded image temporarily
        temp_path = f"temp/verify_{datetime.utcnow().timestamp()}.jpg"
        os.makedirs("temp", exist_ok=True)
        
        with open(temp_path, "wb") as f:
            content = await image.read()
            f.write(content)
        
        # Generate embedding
        probe_embedding = image_to_embedding(temp_path)
        
        # Query user enrollments
        user_enrollments = list(enrollments.find({"user_id": user_id_obj}))
        
        if not user_enrollments:
            return {
                "match": False,
                "reason": "no enrolled images for user",
                "best_score": 0.0,
                "matched_enroll_id": None,
                "matched_image_path": None
            }
        
        # Compare against all user enrollments
        best_score = -1.0
        matched_enroll_id = None
        matched_image_path = None
        
        for doc in user_enrollments:
            stored_embedding = np.array(doc['embedding'], dtype=np.float32)
            score = cosine_sim(probe_embedding, stored_embedding)
            if score > best_score:
                best_score = score
                matched_enroll_id = str(doc['_id'])
                matched_image_path = doc.get('image_path')
        
        match = best_score >= threshold_val
        
        # Cleanup temp file
        try:
            os.remove(temp_path)
        except Exception:
            pass
        
        return {
            "match": match,
            "best_score": float(best_score),
            "matched_enroll_id": matched_enroll_id,
            "matched_image_path": matched_image_path
        }
    except Exception as e:
        return JSONResponse(
            status_code=500,
            content={"error": f"Verification failed: {str(e)}"}
        )

@app.post("/identify")
async def identify(
    image: UploadFile = File(...),
    threshold: Optional[float] = Form(None)
):
    """Identify a user by comparing palm image against all enrolled embeddings (1:N)"""
    try:
        threshold_val = threshold if threshold is not None else PALM_THRESHOLD
        
        # Save uploaded image temporarily
        temp_path = f"temp/identify_{datetime.utcnow().timestamp()}.jpg"
        os.makedirs("temp", exist_ok=True)
        
        with open(temp_path, "wb") as f:
            content = await image.read()
            f.write(content)
        
        # Generate embedding
        probe_embedding = image_to_embedding(temp_path)
        
        # Query all enrollments
        all_enrollments = list(enrollments.find({}))
        
        if not all_enrollments:
            return {
                "identified": False,
                "reason": "no enrollments in database",
                "confidence": 0.0,
                "user_id": None,
                "enroll_id": None,
                "image_path": None
            }
        
        # Compare against all enrollments
        best_score = -1.0
        best_user_id = None
        best_enroll_id = None
        best_image_path = None
        
        for doc in all_enrollments:
            try:
                stored_embedding = np.array(doc['embedding'], dtype=np.float32)
                score = cosine_sim(probe_embedding, stored_embedding)
                
                if score > best_score:
                    best_score = score
                    best_user_id = doc.get('user_id')
                    best_enroll_id = str(doc['_id'])
                    best_image_path = doc.get('image_path')
            except Exception as e:
                print(f"Error comparing with enrollment {doc.get('_id')}: {e}")
                continue
        
        identified = best_score >= threshold_val
        user_id_response = str(best_user_id) if best_user_id else None
        
        # Cleanup temp file
        try:
            os.remove(temp_path)
        except Exception:
            pass
        
        return {
            "identified": identified,
            "user_id": user_id_response,
            "confidence": float(best_score),
            "enroll_id": best_enroll_id if identified else None,
            "image_path": best_image_path if identified else None
        }
    except Exception as e:
        return JSONResponse(
            status_code=500,
            content={"error": f"Identification failed: {str(e)}"}
        )

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000) 
#!/usr/bin/env python3
"""
Palm Recognition Service (complete file)

- Absolute upload/temp paths (based on script location)
- Robust image loader: PIL first, OpenCV fallback (cv2.imdecode)
- Saves processed uploads as JPEG (consistent)
- Stores image path + embedding in MongoDB
- Keeps preprocessing pipeline integration (preprocess.preprocessor) if available

Usage:
    python palm_service.py
Environment variables (optional):
    PALM_CHECKPOINT, PALM_UPLOAD_DIR, PALM_TEMP_DIR, MONGO_URI, MONGO_DB, PALM_THRESHOLD, FLASK_PORT
"""
import os
import uuid
import json
from datetime import datetime
from pathlib import Path
from typing import Optional
import io
import numpy as np
from PIL import Image
from flask import Flask, request, jsonify
from pymongo import MongoClient
from bson import ObjectId
import torch
import torch.nn as nn
import torchvision.models as models
import cv2  # ensure opencv-python is installed
from werkzeug.utils import secure_filename

# ---------------------------
# Preprocessing import (optional)
# ---------------------------
PREPROCESS_AVAILABLE = False
try:
    # Update this import to match your preprocess module location/names if different
    from preprocess.preprocessor import (
        to_grayscale, enhance_contrast_clahe, reduce_noise,
        segment_palm, extract_roi_centroid, resize_roi, normalize_roi
    )
    PREPROCESS_AVAILABLE = True
except Exception:
    PREPROCESS_AVAILABLE = False
    print("WARNING: Preprocessing functions not found. Update imports if you have a preprocess module.")

def preprocess_image(pil_image):
    """
    Preprocess PIL Image using the existing preprocessing pipeline (if available).
    Returns: numpy array (H, W) or (C, H, W) or torch tensor depending on your pipeline.
    """
    if not PREPROCESS_AVAILABLE:
        raise ImportError("Preprocessing functions not available. Check imports.")
    try:
        # Convert PIL to numpy RGB -> BGR for OpenCV
        img_array = np.array(pil_image)
        img_bgr = cv2.cvtColor(img_array, cv2.COLOR_RGB2BGR)

        gray_image = to_grayscale(img_bgr)
        enhanced = enhance_contrast_clahe(gray_image)
        enhanced = reduce_noise(enhanced)
        binary, contours = segment_palm(enhanced)
        roi = extract_roi_centroid(enhanced, contours)

        if roi is None or roi.size == 0:
            raise ValueError("ROI extraction failed or ROI is empty")

        resized_roi = resize_roi(roi)
        normalized_roi = normalize_roi(resized_roi)
        return normalized_roi
    except Exception as e:
        raise ValueError(f"Preprocessing failed: {e}")

# ---------------------------
# Config (absolute paths)
# ---------------------------
BASE_DIR = os.path.dirname(os.path.abspath(__file__))

PALM_CHECKPOINT = os.getenv("PALM_CHECKPOINT", os.path.join(BASE_DIR, "output", "model", "palmprint_encoder.pth"))
PALM_UPLOAD_DIR = os.getenv("PALM_UPLOAD_DIR", os.path.join(BASE_DIR, "uploads"))
PALM_TEMP_DIR = os.getenv("PALM_TEMP_DIR", os.path.join(BASE_DIR, "temp"))
MONGO_URI = os.getenv("MONGO_URI", "mongodb://localhost:27017/")
MONGO_DB = os.getenv("MONGO_DB", "palm_system")
PALM_THRESHOLD = float(os.getenv("PALM_THRESHOLD", "0.78"))
FLASK_PORT = int(os.getenv("FLASK_PORT", "5003"))

DEVICE = torch.device("cuda" if torch.cuda.is_available() else "cpu")

app = Flask(__name__)

# Globals
model: Optional[nn.Module] = None
db = None
enrollments = None

# ---------------------------
# Model / Encoder
# ---------------------------
class PalmEncoder(nn.Module):
    def __init__(self, embedding_dim=256):
        super(PalmEncoder, self).__init__()
        resnet = models.resnet18(pretrained=True)
        self.encoder = nn.Sequential(*list(resnet.children())[:-1])
        self.projection_head = nn.Sequential(
            nn.Linear(resnet.fc.in_features, resnet.fc.in_features),
            nn.ReLU(),
            nn.Linear(resnet.fc.in_features, embedding_dim)
        )

    def forward(self, x):
        features = self.encoder(x)  # [B, 512, 1, 1]
        features = features.flatten(1)  # [B, 512]
        embeddings = self.projection_head(features)  # [B, embedding_dim]
        return embeddings

def load_model(checkpoint_path: str, device: torch.device) -> nn.Module:
    print(f"Loading model from {checkpoint_path}...")
    if not os.path.exists(checkpoint_path):
        raise FileNotFoundError(f"Checkpoint not found: {checkpoint_path}")
    checkpoint = torch.load(checkpoint_path, map_location=device)
    if isinstance(checkpoint, dict) and 'state_dict' in checkpoint:
        state_dict = checkpoint['state_dict']
    else:
        state_dict = checkpoint
    # strip module. prefix
    new_state_dict = {}
    for k, v in state_dict.items():
        name = k[7:] if k.startswith('module.') else k
        new_state_dict[name] = v
    has_projection = any('projection_head' in k for k in new_state_dict.keys())
    model_local = PalmEncoder()
    if has_projection:
        model_local.load_state_dict(new_state_dict, strict=False)
        print("Loaded full model (encoder + projection head).")
    else:
        # load encoder weights if present
        encoder_state = {}
        for k, v in new_state_dict.items():
            if k.startswith('encoder.'):
                encoder_state[k[8:]] = v
            else:
                encoder_state[k] = v
        try:
            model_local.encoder.load_state_dict(encoder_state, strict=False)
            # override forward to output features (512-dim)
            def encoder_only_forward(x):
                features = model_local.encoder(x)
                features = features.flatten(1)
                return features
            model_local.forward = encoder_only_forward
            print("Loaded encoder-only checkpoint; using encoder features as embeddings.")
        except Exception as e:
            print("Warning: Could not fully load encoder-only state dict:", e)
    model_local.to(device)
    model_local.eval()
    print(f"Model loaded on {device}")
    return model_local

# ---------------------------
# Utilities
# ---------------------------
def ensure_directories():
    """Ensure upload and temp directories exist and are writable."""
    for dir_path in [PALM_UPLOAD_DIR, PALM_TEMP_DIR]:
        Path(dir_path).mkdir(parents=True, exist_ok=True)
        test_file = os.path.join(dir_path, ".write_test")
        try:
            with open(test_file, 'w') as f:
                f.write("test")
            os.remove(test_file)
        except Exception as e:
            raise IOError(f"Directory {dir_path} is not writable: {e}")
    # debug listing
    try:
        print(f"Contents of {PALM_UPLOAD_DIR}: {os.listdir(PALM_UPLOAD_DIR)}")
    except Exception:
        print(f"Could not list {PALM_UPLOAD_DIR}")

def init_db():
    global db, enrollments
    print(f"Connecting to MongoDB at {MONGO_URI}...")
    client = MongoClient(MONGO_URI)
    db = client[MONGO_DB]
    enrollments = db.enrollments
    try:
        enrollments.create_index("user_id")
    except Exception as e:
        print("Warning: could not create index on 'user_id':", e)
    print(f"✅ Connected to MongoDB database: {MONGO_DB}")
    print(f"✅ Database name verified: {db.name}")

def cosine_sim(a: np.ndarray, b: np.ndarray) -> float:
    a = np.asarray(a, dtype=np.float32).flatten()
    b = np.asarray(b, dtype=np.float32).flatten()
    a_norm = a / (np.linalg.norm(a) + 1e-8)
    b_norm = b / (np.linalg.norm(b) + 1e-8)
    return float(np.dot(a_norm, b_norm))

def image_to_embedding(pil_img: Image.Image) -> np.ndarray:
    global model
    if model is None:
        raise RuntimeError("Model not loaded.")
    # Preprocess using pipeline
    preprocessed = preprocess_image(pil_img)
    # Convert preprocessed to tensor [1,3,H,W]
    if isinstance(preprocessed, np.ndarray):
        arr = preprocessed
        # If grayscale HxW -> make 3xHxW
        if arr.ndim == 2:
            arr = np.expand_dims(arr, 0)  # [1, H, W]
            arr = np.repeat(arr, 3, axis=0)  # [3, H, W]
        elif arr.ndim == 3:
            # If shape is (H,W,C) convert to (C,H,W)
            if arr.shape[2] <= 4 and arr.shape[2] != arr.shape[0]:
                arr = np.transpose(arr, (2, 0, 1))
            if arr.shape[0] == 1:
                arr = np.repeat(arr, 3, axis=0)
        elif arr.ndim == 4:
            # assume (B,C,H,W)
            pass
        tensor = torch.from_numpy(arr).float()
        if tensor.ndim == 3:
            tensor = tensor.unsqueeze(0)  # [1,C,H,W]
    elif torch.is_tensor(preprocessed):
        tensor = preprocessed.float()
        if tensor.ndim == 3:
            tensor = tensor.unsqueeze(0)
        if tensor.shape[1] == 1:
            tensor = tensor.repeat(1, 3, 1, 1)
    else:
        raise TypeError("Unsupported preprocessed type: " + str(type(preprocessed)))
    tensor = tensor.to(DEVICE)
    with torch.no_grad():
        emb = model(tensor)
        emb = emb.cpu().numpy().flatten()
    norm = np.linalg.norm(emb)
    if norm > 0:
        emb = emb / norm
    return emb.astype(np.float32)

def load_image_from_file_storage(file_storage) -> Image.Image:
    """
    Try to read Flask FileStorage to PIL.Image (RGB). Fallback to cv2.imdecode.
    Returns PIL Image (RGB) or raises ValueError with diagnostics.
    """
    # Attempt PIL directly
    try:
        file_storage.seek(0)
        pil_img = Image.open(file_storage)
        pil_img = pil_img.convert("RGB")
        return pil_img
    except Exception as e_pil:
        # Fallback: read bytes and use OpenCV
        try:
            file_storage.seek(0)
            raw = file_storage.read()
            if not raw:
                raise ValueError("Uploaded file is empty")
            arr = np.frombuffer(raw, dtype=np.uint8)
            img_cv = cv2.imdecode(arr, cv2.IMREAD_COLOR)
            if img_cv is None:
                raise ValueError("cv2.imdecode returned None (cannot decode image)")
            img_rgb = cv2.cvtColor(img_cv, cv2.COLOR_BGR2RGB)
            pil_img = Image.fromarray(img_rgb)
            return pil_img
        except Exception as e_cv:
            # diagnostics
            size = None
            try:
                size = len(raw)
            except Exception:
                size = None
            raise ValueError(f"PIL error: {e_pil}; OpenCV fallback error: {e_cv}; upload_bytes={size}")

# ---------------------------
# Flask endpoints
# ---------------------------
@app.route("/health", methods=["GET"])
def health():
    return jsonify({
        "status": "ok",
        "model_loaded": model is not None,
        "db_connected": db is not None
    })

@app.route("/enroll", methods=["POST"])
def enroll():
    try:
        if 'user_id' not in request.form:
            return jsonify({"error": "Missing 'user_id'"}), 400
        if 'image' not in request.files:
            return jsonify({"error": "Missing 'image' file"}), 400
        user_id_str = request.form['user_id'].strip()
        if not user_id_str:
            return jsonify({"error": "user_id cannot be empty"}), 400
        
        # Convert user_id to ObjectId for consistency (if valid ObjectId string)
        try:
            user_id = ObjectId(user_id_str)
        except Exception:
            # If not a valid ObjectId, store as string (backward compatibility)
            user_id = user_id_str
        file = request.files['image']
        if file.filename == '':
            return jsonify({"error": "No file selected"}), 400
        metadata = None
        if 'metadata' in request.form:
            try:
                metadata = json.loads(request.form['metadata'])
            except json.JSONDecodeError:
                return jsonify({"error": "Invalid JSON in metadata"}), 400

        original_filename = secure_filename(file.filename)
        unique_filename = f"{uuid.uuid4()}_orig.jpg"
        image_path = os.path.join(PALM_UPLOAD_DIR, unique_filename)

        try:
            file.seek(0)
            pil_img = load_image_from_file_storage(file)
            # generate embedding (this will call preprocess_image)
            embedding = image_to_embedding(pil_img)
            # save standardized JPG
            pil_img.save(image_path, "JPEG", quality=95)
        except Exception as e:
            try:
                if os.path.exists(image_path):
                    os.remove(image_path)
            except Exception:
                pass
            print(f"[ENROLL] Failed for file '{getattr(file, 'filename', '<nofile>')}': {e}")
            return jsonify({"error": f"Failed to process image: {e}"}), 500

        enroll_doc = {
            "user_id": user_id,
            "image_path": image_path,
            "embedding": embedding.tolist(),
            "created_at": datetime.utcnow().isoformat(),
            "metadata": metadata
        }
        try:
            res = enrollments.insert_one(enroll_doc)
            enroll_id = str(res.inserted_id)
        except Exception as e:
            try:
                os.remove(image_path)
            except Exception:
                pass
            return jsonify({"error": f"Failed to store enrollment: {e}"}), 500

        return jsonify({"status": "ok", "enroll_id": enroll_id, "image_path": image_path}), 200

    except Exception as e:
        return jsonify({"error": f"Unexpected error: {e}"}), 500

@app.route("/verify", methods=["POST"])
def verify():
    try:
        if 'user_id' not in request.form:
            return jsonify({"error": "Missing 'user_id'"}), 400
        if 'image' not in request.files:
            return jsonify({"error": "Missing 'image' file"}), 400
        user_id_str = request.form['user_id'].strip()
        if not user_id_str:
            return jsonify({"error": "user_id cannot be empty"}), 400
        
        # Convert user_id to ObjectId for consistency (if valid ObjectId string)
        try:
            user_id = ObjectId(user_id_str)
        except Exception:
            # If not a valid ObjectId, store as string (backward compatibility)
            user_id = user_id_str
        file = request.files['image']
        if file.filename == '':
            return jsonify({"error": "No file selected"}), 400

        threshold = PALM_THRESHOLD
        if 'threshold' in request.form:
            try:
                threshold = float(request.form['threshold'])
            except ValueError:
                return jsonify({"error": "Invalid threshold value"}), 400

        try:
            file.seek(0)
            pil_img = load_image_from_file_storage(file)
            probe_embedding = image_to_embedding(pil_img)
        except Exception as e:
            print(f"[VERIFY] Failed for file '{getattr(file, 'filename', '<nofile>')}': {e}")
            return jsonify({"error": f"Failed to process probe image: {e}"}), 500

        try:
            # Query supports both ObjectId and string for backward compatibility
            query = {"user_id": user_id}
            user_enrollments = list(enrollments.find(query))
        except Exception as e:
            return jsonify({"error": f"Failed to query DB: {e}"}), 500

        if not user_enrollments:
            return jsonify({
                "match": False,
                "reason": "no enrolled images for user",
                "best_score": 0.0,
                "matched_enroll_id": None,
                "matched_image_path": None
            }), 200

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

        match = best_score >= threshold
        return jsonify({
            "match": match,
            "best_score": float(best_score),
            "matched_enroll_id": matched_enroll_id,
            "matched_image_path": matched_image_path
        }), 200

    except Exception as e:
        return jsonify({"error": f"Unexpected error: {e}"}), 500

@app.route("/identify", methods=["POST"])
def identify():
    """
    Identify a user by comparing uploaded palm image against all enrolled embeddings.
    This is a 1:N identification (no user_id required).
    
    Request:
        - image: uploaded palm image file
        - threshold (optional): similarity threshold (default: PALM_THRESHOLD)
    
    Response:
        - identified: boolean, True if a match was found above threshold
        - user_id: matched user_id (if identified=True)
        - confidence: similarity score of the best match
        - enroll_id: MongoDB _id of the matched enrollment
        - image_path: path to the matched enrollment image
    """
    try:
        if 'image' not in request.files:
            return jsonify({"error": "Missing 'image' file"}), 400
        
        file = request.files['image']
        if file.filename == '':
            return jsonify({"error": "No file selected"}), 400
        
        # Get threshold (optional)
        threshold = PALM_THRESHOLD
        if 'threshold' in request.form:
            try:
                threshold = float(request.form['threshold'])
            except ValueError:
                return jsonify({"error": "Invalid threshold value"}), 400
        
        # Process uploaded image and generate embedding
        try:
            file.seek(0)
            pil_img = load_image_from_file_storage(file)
            probe_embedding = image_to_embedding(pil_img)
        except Exception as e:
            print(f"[IDENTIFY] Failed to process image '{getattr(file, 'filename', '<nofile>')}': {e}")
            return jsonify({"error": f"Failed to process image: {e}"}), 500
        
        # Retrieve all enrollments from database
        try:
            all_enrollments = list(enrollments.find({}))
        except Exception as e:
            return jsonify({"error": f"Failed to query database: {e}"}), 500
        
        if not all_enrollments:
            return jsonify({
                "identified": False,
                "reason": "no enrollments in database",
                "confidence": 0.0,
                "user_id": None,
                "enroll_id": None,
                "image_path": None
            }), 200
        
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
                print(f"[IDENTIFY] Error comparing with enrollment {doc.get('_id')}: {e}")
                continue
        
        # Determine if identification succeeded
        identified = best_score >= threshold
        
        # Convert user_id to string for consistent API response
        user_id_response = str(best_user_id) if best_user_id else None
        
        return jsonify({
            "identified": identified,
            "user_id": user_id_response,
            "confidence": float(best_score),
            "enroll_id": best_enroll_id if identified else None,
            "image_path": best_image_path if identified else None
        }), 200
    
    except Exception as e:
        return jsonify({"error": f"Unexpected error: {e}"}), 500

# ---------------------------
# Main: initialize and run
# ---------------------------
def main():
    global model
    print("="*60)
    print("Palm Recognition Service")
    print("="*60)
    print("Working directory:", os.getcwd())
    print("Script base dir:", BASE_DIR)
    print(f"Checkpoint: {PALM_CHECKPOINT}")
    print(f"Upload dir: {PALM_UPLOAD_DIR}")
    print(f"Temp dir: {PALM_TEMP_DIR}")
    print(f"Mongo URI: {MONGO_URI}")
    print(f"DB name: {MONGO_DB}")
    print(f"Threshold: {PALM_THRESHOLD}")
    print(f"Flask port: {FLASK_PORT}")
    print("="*60)

    try:
        ensure_directories()
        print("Directories verified/created.")
    except Exception as e:
        print("ERROR ensuring directories:", e)
        return

    try:
        init_db()
    except Exception as e:
        print("ERROR initializing DB:", e)
        return

    try:
        model = load_model(PALM_CHECKPOINT, DEVICE)
    except Exception as e:
        print("ERROR loading model:", e)
        return

    print("Service ready. Starting Flask...")
    app.run(host="0.0.0.0", port=FLASK_PORT, debug=False)

if __name__ == "__main__":
    main()

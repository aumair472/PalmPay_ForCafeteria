# Palm Recognition Service

A Flask microservice for enrolling and verifying palm images using a pretrained PyTorch model. The service stores images on disk and maintains enrollment metadata (including embeddings) in MongoDB.

## Features

- **Enrollment**: Register palm images for users with automatic embedding generation
- **Verification**: Compare probe images against enrolled images using cosine similarity
- **MongoDB Storage**: Stores image paths and embeddings (not file contents) in MongoDB
- **Configurable**: All settings via environment variables
- **Docker Ready**: Includes Dockerfile for containerized deployment

## Prerequisites

- Python 3.10+
- MongoDB (running locally or accessible via MONGO_URI)
- Pretrained model checkpoint file
- Preprocessing module (`preprocess.preprocess.preprocess_image`)

## Project Structure

```
palm_service/
├── palm_service.py    # Main Flask service
├── requirements.txt   # Python dependencies
├── Dockerfile         # Docker configuration
└── README.md         # This file
```

**Important**: This service expects the `palm-recognition-prototype` project (or your preprocessing module) to be available. Clone it next to this service directory, or update the import in `palm_service.py`.

## Configuration

All configuration is done via environment variables:

| Variable | Default | Description |
|----------|---------|-------------|
| `PALM_CHECKPOINT` | `output/checkpoint.pth` | Path to the PyTorch model checkpoint |
| `PALM_UPLOAD_DIR` | `uploads` | Directory for storing enrolled images |
| `PALM_TEMP_DIR` | `temp` | Directory for temporary probe images |
| `MONGO_URI` | `mongodb://localhost:27017/` | MongoDB connection URI |
| `MONGO_DB` | `palm_db` | MongoDB database name |
| `PALM_THRESHOLD` | `0.78` | Similarity threshold for verification (0.0-1.0) |
| `FLASK_PORT` | `5000` | Port for Flask server |

## Setup

### Local Development

1. **Clone the preprocessing module** (if needed):
   ```bash
   # Clone palm-recognition-prototype next to this service
   cd ..
   git clone <your-palm-recognition-prototype-repo>
   ```

2. **Create virtual environment**:
   ```bash
   python -m venv venv
   source venv/bin/activate  # On Windows: venv\Scripts\activate
   ```

3. **Install dependencies**:
   ```bash
   pip install -r requirements.txt
   ```

4. **Ensure MongoDB is running**:
   ```bash
   # Start MongoDB (adjust for your system)
   mongod
   ```

5. **Set environment variables** (optional):
   ```bash
   export PALM_CHECKPOINT=path/to/checkpoint.pth
   export MONGO_URI=mongodb://localhost:27017/
   # ... other variables as needed
   ```

6. **Run the service**:
   ```bash
   python palm_service.py
   ```

The service will start on `http://localhost:5000` (or your configured `FLASK_PORT`).

### Docker Deployment

1. **Build the image**:
   ```bash
   docker build -t palm-service .
   ```

2. **Run the container**:
   ```bash
   docker run -d \
     --name palm-service \
     -p 5000:5000 \
     -v $(pwd)/uploads:/app/uploads \
     -v $(pwd)/output:/app/output \
     -e PALM_CHECKPOINT=/app/output/checkpoint.pth \
     -e MONGO_URI=mongodb://host.docker.internal:27017/ \
     -e PALM_THRESHOLD=0.78 \
     palm-service
   ```

**Note**: 
- Mount volumes for `uploads` and `output` directories
- Use `host.docker.internal` to access MongoDB on the host (or use a MongoDB container)
- Ensure the checkpoint file is accessible in the container

## API Endpoints

### Health Check

```bash
curl http://localhost:5000/health
```

Response:
```json
{
  "status": "ok",
  "model_loaded": true,
  "db_connected": true
}
```

### Enroll

Enroll a palm image for a user.

```bash
curl -X POST http://localhost:5000/enroll \
  -F "user_id=user123" \
  -F "image=@/path/to/palm_image.jpg" \
  -F 'metadata={"source":"mobile_app","quality":"high"}'
```

Response:
```json
{
  "status": "ok",
  "enroll_id": "507f1f77bcf86cd799439011",
  "image_path": "uploads/a1b2c3d4-e5f6-7890-abcd-ef1234567890_orig.jpg"
}
```

### Verify

Verify a palm image against enrolled images for a user.

```bash
curl -X POST http://localhost:5000/verify \
  -F "user_id=user123" \
  -F "image=@/path/to/probe_image.jpg" \
  -F "threshold=0.75"
```

Response (match found):
```json
{
  "match": true,
  "best_score": 0.8523,
  "matched_enroll_id": "507f1f77bcf86cd799439011",
  "matched_image_path": "uploads/a1b2c3d4-e5f6-7890-abcd-ef1234567890_orig.jpg"
}
```

Response (no match):
```json
{
  "match": false,
  "best_score": 0.6542,
  "matched_enroll_id": null,
  "matched_image_path": null
}
```

Response (no enrollments):
```json
{
  "match": false,
  "reason": "no enrolled images for user",
  "best_score": 0.0,
  "matched_enroll_id": null,
  "matched_image_path": null
}
```

## Threshold Tuning

The verification threshold determines how similar two palm images must be to be considered a match:

- **Lower threshold (0.70-0.75)**: More lenient, higher false acceptance rate
- **Medium threshold (0.75-0.85)**: Balanced (recommended starting point)
- **Higher threshold (0.85-0.95)**: Stricter, higher false rejection rate

**Recommendation**: Start with 0.75-0.85 and adjust based on your dataset and requirements. Use a validation set to find the optimal threshold for your use case.

## Production Considerations

### Security

- **Authentication**: Add authentication middleware (e.g., API keys, JWT tokens) before deploying to production
- **Input Validation**: The service includes basic validation, but consider additional sanitization
- **Rate Limiting**: Implement rate limiting to prevent abuse
- **HTTPS**: Always use HTTPS in production

### Scalability

- **Vector Database**: For large-scale deployments, consider moving embeddings to a dedicated vector database (e.g., Milvus, Pinecone, Qdrant) instead of MongoDB
- **Shared Storage**: If using multiple service instances, mount a shared volume (e.g., NFS, S3) for the `uploads` directory
- **Absolute Paths**: Use absolute paths for `image_path` in MongoDB to ensure consistency across containers

### Data Management

- **Backups**: Configure regular backups for:
  - MongoDB database (enrollments collection)
  - Upload directory (enrolled images)
- **Image Cleanup**: Implement a cleanup job to remove old probe images from `PALM_TEMP_DIR`
- **Liveness Detection**: Consider adding liveness detection to prevent spoofing attacks

### Monitoring

- Add logging (e.g., Python `logging` module) for production
- Monitor model inference time and database query performance
- Set up health checks and alerting

## Troubleshooting

### Model Loading Errors

- Ensure the checkpoint file exists at the specified path
- Verify the checkpoint format matches the expected structure
- Check that PyTorch version is compatible with the checkpoint

### MongoDB Connection Errors

- Verify MongoDB is running: `mongosh` or `mongo --eval "db.version()"`
- Check `MONGO_URI` format and network connectivity
- Ensure MongoDB is accessible from the service (firewall rules)

### Image Processing Errors

- Verify the preprocessing module is importable
- Check that images are valid and in supported formats (JPEG, PNG)
- Ensure sufficient disk space in upload directories

### Import Errors

If you see `ImportError: preprocess.preprocess.preprocess_image not found`:

1. Ensure the preprocessing module is in your Python path
2. Update the import statement in `palm_service.py` to match your actual module structure
3. For Docker, copy the preprocessing module into the container or install it as a package

## License

[Add your license here]

## Support

[Add support contact information here]

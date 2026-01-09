FROM python:3.10-slim

WORKDIR /app

# Copy requirements and install dependencies
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy the service code
COPY palm_service.py .

# Expose Flask port
EXPOSE 5000

# Set environment variables (can be overridden)
ENV FLASK_PORT=5000
ENV PALM_CHECKPOINT=output/checkpoint.pth
ENV PALM_UPLOAD_DIR=uploads
ENV PALM_TEMP_DIR=temp
ENV MONGO_URI=mongodb://localhost:27017/
ENV MONGO_DB=palm_db
ENV PALM_THRESHOLD=0.78

# Run the service
CMD ["python", "palm_service.py"]


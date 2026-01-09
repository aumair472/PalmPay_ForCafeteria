import os
import numpy as np
from PIL import Image

# Define paths
input_base_path = "D:/KaggleHub/datasets/saqibshoaibdz/palm-dataset/extracted"
output_path = "D:/KaggleHub/datasets/saqibshoaibdz/palm-dataset/preprocessed_npy"

# Ensure output directory exists
os.makedirs(output_path, exist_ok=True)

# Process each session folder (session1, session2)
for session_folder in os.listdir(input_base_path):
    session_path = os.path.join(input_base_path, session_folder)

    if os.path.isdir(session_path):  # Ensure it's a directory
        for file in os.listdir(session_path):
            if file.endswith(".tiff"):
                file_path = os.path.join(session_path, file)
                
                # Convert image to numpy array
                image = Image.open(file_path)
                image_array = np.array(image)

                # Extract image number and create new filename
                image_number = file.split(".")[0]  # Extract "00001" from "00001.tiff"
                new_filename = f"{session_folder}_{image_number}.npy"  # Format: session1_00001.npy

                # Save as .npy
                npy_path = os.path.join(output_path, new_filename)
                np.save(npy_path, image_array)

                print(f"Converted: {file} -> {new_filename}")

print("Conversion complete!")

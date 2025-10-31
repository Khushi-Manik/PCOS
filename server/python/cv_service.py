#!/usr/bin/env python3
"""
Computer Vision service for follicle detection
Adapted from the provided cv.py file
"""
import sys
import json
import numpy as np
import cv2
import base64
from io import BytesIO
from PIL import Image

def preprocess_ultrasound(image):
    """Advanced preprocessing for ultrasound images"""
    gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
    
    # Bilateral filter to reduce noise while preserving edges
    filtered = cv2.bilateralFilter(gray, 9, 75, 75)
    
    # CLAHE for contrast enhancement
    clahe = cv2.createCLAHE(clipLimit=3.0, tileGridSize=(8, 8))
    enhanced = clahe.apply(filtered)
    
    return gray, enhanced

def create_tissue_mask(gray):
    """Create mask isolating ultrasound tissue region"""
    # Otsu's thresholding
    _, tissue_mask = cv2.threshold(gray, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)
    
    # Morphological operations
    kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (15, 15))
    tissue_mask = cv2.morphologyEx(tissue_mask, cv2.MORPH_CLOSE, kernel, iterations=3)
    tissue_mask = cv2.morphologyEx(tissue_mask, cv2.MORPH_OPEN, kernel, iterations=2)
    
    # Keep only largest contour
    contours, _ = cv2.findContours(tissue_mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    if contours:
        largest_contour = max(contours, key=cv2.contourArea)
        tissue_mask = np.zeros_like(tissue_mask)
        cv2.drawContours(tissue_mask, [largest_contour], -1, 255, -1)
    
    return tissue_mask

def detect_large_follicles(image, min_radius=12, max_radius=80, darkness_threshold=75):
    """
    Detect large, dark, circular follicles using multi-method approach
    """
    output = image.copy()
    
    # Preprocess
    gray, enhanced = preprocess_ultrasound(image)
    
    # Create tissue mask
    tissue_mask = create_tissue_mask(gray)
    
    all_candidates = []
    
    # METHOD 1: Hough Circles
    blurred = cv2.GaussianBlur(enhanced, (9, 9), 2)
    blurred_masked = cv2.bitwise_and(blurred, blurred, mask=tissue_mask)
    
    hough_params = [
        {'minDist': 30, 'param2': 25},
        {'minDist': 35, 'param2': 30},
        {'minDist': 25, 'param2': 20},
        {'minDist': 40, 'param2': 35}
    ]
    
    for params in hough_params:
        circles = cv2.HoughCircles(
            blurred_masked,
            cv2.HOUGH_GRADIENT,
            dp=1,
            minDist=params['minDist'],
            param1=50,
            param2=params['param2'],
            minRadius=min_radius,
            maxRadius=max_radius
        )
        
        if circles is not None:
            for circle in circles[0]:
                center = (int(circle[0]), int(circle[1]))
                radius = int(circle[2])
                
                # Verify within tissue
                if center[1] >= tissue_mask.shape[0] or center[0] >= tissue_mask.shape[1]:
                    continue
                if tissue_mask[center[1], center[0]] == 0:
                    continue
                
                # Check darkness
                mask = np.zeros(gray.shape, dtype=np.uint8)
                cv2.circle(mask, center, radius, 255, -1)
                mean_val = cv2.mean(gray, mask=mask)[0]
                
                if mean_val < darkness_threshold:
                    all_candidates.append({
                        'center': [int(center[0]), int(center[1])],
                        'radius': int(radius),
                        'darkness': float(mean_val),
                        'method': 'hough'
                    })
    
    # METHOD 2: Contour-based detection
    for thresh in [50, 60, 70]:
        _, binary = cv2.threshold(enhanced, thresh, 255, cv2.THRESH_BINARY_INV)
        binary = cv2.bitwise_and(binary, binary, mask=tissue_mask)
        
        # Clean up
        kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))
        binary = cv2.morphologyEx(binary, cv2.MORPH_CLOSE, kernel, iterations=2)
        binary = cv2.morphologyEx(binary, cv2.MORPH_OPEN, kernel, iterations=1)
        
        contours, _ = cv2.findContours(binary, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
        
        for contour in contours:
            area = cv2.contourArea(contour)
            
            # Filter by area
            min_area = np.pi * (min_radius ** 2)
            max_area = np.pi * (max_radius ** 2)
            
            if min_area < area < max_area:
                # Check circularity
                perimeter = cv2.arcLength(contour, True)
                if perimeter > 0:
                    circularity = 4 * np.pi * area / (perimeter * perimeter)
                    
                    if circularity > 0.5:
                        (x, y), radius = cv2.minEnclosingCircle(contour)
                        center = (int(x), int(y))
                        radius = int(radius)
                        
                        if radius >= min_radius:
                            # Check darkness
                            mask = np.zeros(gray.shape, dtype=np.uint8)
                            cv2.circle(mask, center, radius, 255, -1)
                            mean_val = cv2.mean(gray, mask=mask)[0]
                            
                            if mean_val < darkness_threshold:
                                all_candidates.append({
                                    'center': [int(center[0]), int(center[1])],
                                    'radius': int(radius),
                                    'darkness': float(mean_val),
                                    'method': f'contour_{thresh}'
                                })
    
    # Remove duplicates
    final_follicles = []
    all_candidates.sort(key=lambda x: x['darkness'])
    
    for candidate in all_candidates:
        is_duplicate = False
        
        for existing in final_follicles:
            dist = np.sqrt((candidate['center'][0] - existing['center'][0])**2 + 
                          (candidate['center'][1] - existing['center'][1])**2)
            
            if dist < max(candidate['radius'], existing['radius']) * 0.7:
                is_duplicate = True
                break
        
        if not is_duplicate:
            final_follicles.append(candidate)
    
    # Sort by size
    final_follicles.sort(key=lambda x: x['radius'], reverse=True)
    
    # Draw detections
    if len(final_follicles) > 0:
        for idx, follicle in enumerate(final_follicles):
            center_tuple = tuple(follicle['center'])
            # Draw yellow circle
            cv2.circle(output, center_tuple, follicle['radius'], (0, 255, 255), 3)
            # Draw red center dot
            cv2.circle(output, center_tuple, 4, (0, 0, 255), -1)
            # Add label
            label = f"#{idx+1}"
            cv2.putText(output, label, 
                       (follicle['center'][0] - 10, follicle['center'][1] - follicle['radius'] - 10),
                       cv2.FONT_HERSHEY_SIMPLEX, 0.7, (0, 255, 255), 2)
    
    return output, len(final_follicles), final_follicles

def process_ultrasound(image_base64):
    """
    Process ultrasound image and detect follicles
    """
    try:
        # Decode base64 image
        image_data = base64.b64decode(image_base64.split(',')[1] if ',' in image_base64 else image_base64)
        nparr = np.frombuffer(image_data, np.uint8)
        img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
        
        if img is None:
            return {"error": "Failed to decode image"}
        
        # Detect follicles
        output, follicle_count, follicles = detect_large_follicles(img)
        
        # Encode output image to base64
        _, buffer = cv2.imencode('.png', output)
        output_base64 = base64.b64encode(buffer).decode('utf-8')
        
        return {
            "follicleCount": follicle_count,
            "follicles": follicles,
            "processedImage": f"data:image/png;base64,{output_base64}"
        }
    except Exception as e:
        return {"error": f"Follicle detection failed: {str(e)}"}

def main():
    """Main function to handle CLI calls"""
    if len(sys.argv) < 2:
        print(json.dumps({"error": "No input file path provided"}))
        sys.exit(1)

    # Read image data from file to avoid command-line length limits
    input_file_path = sys.argv[1]
    try:
        with open(input_file_path, 'r') as f:
            image_data = f.read().strip()
    except Exception as e:
        print(json.dumps({"error": f"Failed to read input file: {str(e)}"}))
        sys.exit(1)
    
    result = process_ultrasound(image_data)
    print(json.dumps(result))

if __name__ == "__main__":
    main()

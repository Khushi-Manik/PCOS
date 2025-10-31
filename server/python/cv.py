import cv2
import numpy as np
from google.colab import files
from google.colab.patches import cv2_imshow
import io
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

def detect_large_follicles(image_path, output_path='output.jpg', 
                          min_radius=12, max_radius=80, 
                          darkness_threshold=75):
    """
    Detect large, dark, circular follicles using multi-method approach
    
    Parameters:
    -----------
    min_radius : int (default=12)
        Minimum follicle radius in pixels
    max_radius : int (default=80)
        Maximum follicle radius in pixels
    darkness_threshold : int (default=75)
        Maximum mean intensity (0-255). Lower = darker required
    """
    
    # Read image
    if isinstance(image_path, bytes):
        nparr = np.frombuffer(image_path, np.uint8)
        img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
    else:
        img = cv2.imread(image_path)
    
    if img is None:
        print("Error: Could not load image")
        return None
    
    output = img.copy()
    
    # Preprocess
    gray, enhanced = preprocess_ultrasound(img)
    
    # Create tissue mask
    print("\n🎯 Creating tissue region mask...")
    tissue_mask = create_tissue_mask(gray)
    
    print(f"\n🔍 Detecting large follicles...")
    print(f"    Parameters: min_radius={min_radius}px, max_radius={max_radius}px")
    print(f"    Darkness threshold: {darkness_threshold}")
    
    all_candidates = []
    
    # METHOD 1: Hough Circles (multiple parameter sets)
    print("\n  🔄 Running Hough Circle Detection...")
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
                        'center': center,
                        'radius': radius,
                        'darkness': mean_val,
                        'method': 'hough'
                    })
    
    print(f"    Found {len(all_candidates)} candidates from Hough")
    
    # METHOD 2: Contour-based detection
    print("\n  🔄 Running Contour-based Detection...")
    
    # Multi-threshold approach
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
                    
                    if circularity > 0.5:  # More lenient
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
                                    'center': center,
                                    'radius': radius,
                                    'darkness': mean_val,
                                    'method': f'contour_{thresh}'
                                })
    
    print(f"    Total candidates: {len(all_candidates)}")
    
    # Remove duplicates
    print("\n  🔧 Removing duplicates...")
    final_follicles = []
    
    # Sort by darkness (darkest first)
    all_candidates.sort(key=lambda x: x['darkness'])
    
    for candidate in all_candidates:
        is_duplicate = False
        
        for existing in final_follicles:
            dist = np.sqrt((candidate['center'][0] - existing['center'][0])**2 + 
                          (candidate['center'][1] - existing['center'][1])**2)
            
            # If centers are close, keep the darker/larger one
            if dist < max(candidate['radius'], existing['radius']) * 0.7:
                is_duplicate = True
                break
        
        if not is_duplicate:
            final_follicles.append(candidate)
    
    # Sort by size for display
    final_follicles.sort(key=lambda x: x['radius'], reverse=True)
    
    print(f"\n📊 Final Results: {len(final_follicles)} large follicles detected")
    
    # Draw detections
    if len(final_follicles) > 0:
        print("\n🎨 Detected Follicles:")
        for idx, follicle in enumerate(final_follicles):
            print(f"  #{idx+1}: Center={follicle['center']}, "
                  f"Radius={follicle['radius']}px, "
                  f"Darkness={follicle['darkness']:.1f}")
            
            # Draw yellow circle (thicker for visibility)
            cv2.circle(output, follicle['center'], follicle['radius'], (0, 255, 255), 3)
            
            # Draw red center dot
            cv2.circle(output, follicle['center'], 4, (0, 0, 255), -1)
            
            # Add label
            label = f"#{idx+1}"
            cv2.putText(output, label, 
                       (follicle['center'][0] - 10, follicle['center'][1] - follicle['radius'] - 10),
                       cv2.FONT_HERSHEY_SIMPLEX, 0.7, (0, 255, 255), 2)
    else:
        print("\n⚠  No follicles detected!")
        print("    Suggestions:")
        print(f"    - Increase darkness_threshold (try 80-90)")
        print(f"    - Decrease min_radius (try 8-10)")
    
    # Save output
    cv2.imwrite(output_path, output)
    
    return output, len(final_follicles), final_follicles


def main():
    """Main function"""
    
    print("=" * 70)
    print("🔬 Large Follicle Detection System - ROBUST VERSION")
    print("=" * 70)
    print("\n📤 Upload your ultrasound image...")
    
    uploaded = files.upload()
    
    if not uploaded:
        print("❌ No file uploaded!")
        return
    
    filename = list(uploaded.keys())[0]
    image_bytes = uploaded[filename]
    
    print(f"\n⚙  Processing: {filename}")
    print("-" * 70)
    
    # More lenient parameters
    output, num_follicles, follicles = detect_large_follicles(
        image_bytes, 
        'output.jpg',
        min_radius=12,           # Smaller minimum to catch all
        max_radius=80,           # Reasonable maximum
        darkness_threshold=75    # More lenient darkness
    )
    
    if output is not None:
        print("\n" + "=" * 70)
        print(f"✅ Detection complete!")
        print(f"✅ Large follicles detected: {num_follicles}")
        print(f"✅ Output saved as 'output.jpg'")
        
        if num_follicles > 0:
            print(f"\n📏 Size Distribution:")
            for idx, f in enumerate(follicles):
                diameter = f['radius'] * 2
                print(f"  Follicle #{idx+1}: Diameter ≈ {diameter}px")
        
        print("\n📺 Displaying results...")
        print("-" * 70)
        
        cv2_imshow(output)
        
        print("\n" + "=" * 70)
        print("💾 Downloading output image...")
        files.download('output.jpg')
    else:
        print("❌ Error: Could not process image")


if _name_ == "_main_":
    main()
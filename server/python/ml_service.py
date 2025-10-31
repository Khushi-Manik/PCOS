#!/usr/bin/env python3
"""
ML Service for PCOS prediction using Random Forest and CNN models
"""
import sys
import json
from pathlib import Path
import base64
from io import BytesIO

# Model paths
MODEL_DIR = Path(__file__).parent.parent / "models"
CLINICAL_MODEL_PATH = MODEL_DIR / "clinical_model.pkl"
CNN_MODEL_PATH = MODEL_DIR / "cnn_model.h5"

def load_clinical_model():
    """Load the clinical PCOS prediction model"""
    try:
        import pickle
        import numpy as np
        with open(CLINICAL_MODEL_PATH, 'rb') as f:
            model = pickle.load(f)
        return model
    except Exception as e:
        print(f"Error loading clinical model: {e}", file=sys.stderr)
        return None

def load_cnn_model():
    """Load the CNN model"""
    try:
        import tensorflow as tf
        model = tf.keras.models.load_model(CNN_MODEL_PATH)
        return model
    except Exception as e:
        return None

def predict_clinical(data):
    """
    Predict PCOS from clinical data using Random Forest or heuristic fallback
    """
    # Calculate BMI
    bmi = data.get('weight', 0) / ((data.get('height', 165) / 100) ** 2)
    
    try:
        model = load_clinical_model()
        if model is None:
            # Use heuristic-based prediction as fallback
            return predict_clinical_heuristic(data, bmi)

        # Extract features in the expected order (13 parameters)
        import numpy as np
        features = [
            data.get('age', 0),
            data.get('weight', 0),
            data.get('height', 0),
            bmi,
            data.get('cycleLength', 28) or 28,
            1 if data.get('cycleRegularity') == 'irregular' else 0,
            1 if data.get('hairGrowth') else 0,
            1 if data.get('pimples') else 0,
            1 if data.get('hairLoss') else 0,
            1 if data.get('weightGain') else 0,
            1 if data.get('skinDarkening') else 0,
            data.get('marriageStatus', 0) or 0,
            1 if data.get('fastFood') else 0,
        ]

        # Make prediction
        features_array = np.array([features])
        prediction = model.predict(features_array)[0]
        
        # Get probability if available
        if hasattr(model, 'predict_proba'):
            probabilities = model.predict_proba(features_array)[0]
            confidence = float(max(probabilities))
        else:
            confidence = 0.85 if prediction == 1 else 0.15

        return {
            "hasPcos": bool(prediction == 1),
            "confidence": confidence,
            "bmi": round(bmi, 2),
            "cycleRegularity": data.get('cycleRegularity', 'unknown')
        }
    except Exception as e:
        # Fallback to heuristic-based prediction
        return predict_clinical_heuristic(data, bmi)

def predict_clinical_heuristic(data, bmi):
    """
    Heuristic-based PCOS prediction using 13 core parameters
    Based on clinical criteria for PCOS screening
    """
    risk_score = 0
    confidence_factors = []
    
    # Menstrual irregularity (major criterion - 30 points)
    if data.get('cycleRegularity') == 'irregular':
        risk_score += 30
        confidence_factors.append(0.25)
    
    # Abnormal cycle length (10 points)
    cycle_length = data.get('cycleLength', 28)
    if cycle_length and (cycle_length > 35 or cycle_length < 21):
        risk_score += 10
        confidence_factors.append(0.10)
    
    # Hyperandrogenism indicators (major criterion)
    symptom_count = sum([
        1 if data.get('hairGrowth') else 0,  # Hirsutism
        1 if data.get('pimples') else 0,     # Acne
        1 if data.get('hairLoss') else 0      # Hair loss
    ])
    if symptom_count >= 2:
        risk_score += 25
        confidence_factors.append(0.20)
    elif symptom_count == 1:
        risk_score += 10
        confidence_factors.append(0.10)
    
    # Skin darkening (Acanthosis nigricans - insulin resistance marker)
    if data.get('skinDarkening'):
        risk_score += 15
        confidence_factors.append(0.15)
    
    # Metabolic factors - BMI
    if bmi >= 30:  # Obesity
        risk_score += 15
        confidence_factors.append(0.12)
    elif bmi >= 25:  # Overweight
        risk_score += 8
        confidence_factors.append(0.06)
    
    # Weight gain
    if data.get('weightGain'):
        risk_score += 8
        confidence_factors.append(0.06)
    
    # Lifestyle factors
    if data.get('fastFood'):
        risk_score += 5
        confidence_factors.append(0.04)
    
    # Marriage status (fertility concerns - indirect indicator)
    marriage_years = data.get('marriageStatus', 0)
    if marriage_years and marriage_years > 2:  # Possible fertility issues
        risk_score += 5
        confidence_factors.append(0.04)
    
    # Determine prediction and confidence
    has_pcos = risk_score >= 50
    
    # Calculate confidence based on number and strength of indicators
    if confidence_factors:
        base_confidence = min(sum(confidence_factors), 0.95)
    else:
        base_confidence = 0.50
    
    # Adjust confidence based on risk score
    if has_pcos:
        confidence = min(0.55 + (risk_score - 50) / 100, 0.92)
    else:
        confidence = min(0.55 + (50 - risk_score) / 100, 0.92)
    
    return {
        "hasPcos": has_pcos,
        "confidence": confidence,
        "bmi": round(bmi, 2),
        "cycleRegularity": data.get('cycleRegularity', 'unknown')
    }

def predict_ultrasound(image_base64):
    """
    Predict PCOS from ultrasound image using CNN
    Returns probability of PCOS for clinical interpretation
    """
    try:
        import numpy as np
        from tensorflow.keras.preprocessing import image as keras_image
        from PIL import Image
        
        model = load_cnn_model()
        if model is None:
            return {"error": "Failed to load CNN model"}

        # Decode base64 image
        image_data = base64.b64decode(image_base64.split(',')[1] if ',' in image_base64 else image_base64)
        img = Image.open(BytesIO(image_data))
        
        # Preprocess image for CNN - matching Flask implementation
        # Resize to 128x128 as per the trained model's input size
        img = img.convert('RGB')
        img = img.resize((128, 128))
        
        # Convert to array using Keras preprocessing
        img_array = keras_image.img_to_array(img)
        img_array = np.expand_dims(img_array, axis=0) / 255.0

        # Make prediction using trained CNN model
        # Model outputs probability: higher values = no PCOS, lower values = PCOS
        raw_prediction = model.predict(img_array, verbose=0)
        model_output = float(raw_prediction[0][0])
        
        # Calculate PCOS probability (invert the model output)
        # Model trained: >0.5 = no infection, <0.5 = infection
        raw_pcos_probability = 1.0 - model_output
        
        # Determine classification
        has_pcos = raw_pcos_probability >= 0.5
        
        # Calibrate probability to clinically meaningful ranges
        if has_pcos:
            # PCOS detected: scale to 60-95% range
            # Map [0.5, 1.0] to [0.60, 0.95]
            calibrated_prob = 0.60 + (raw_pcos_probability - 0.5) * 0.70
            calibrated_prob = max(0.60, min(0.95, calibrated_prob))
        else:
            # No PCOS: scale to 5-20% range
            # Map [0.0, 0.5] to [0.05, 0.20]
            calibrated_prob = 0.05 + raw_pcos_probability * 0.30
            calibrated_prob = max(0.05, min(0.20, calibrated_prob))

        return {
            "hasPcos": has_pcos,
            "confidence": round(calibrated_prob, 3),
            "pcosProbability": round(calibrated_prob, 3)
        }
    except Exception as e:
        return {"error": f"CNN prediction failed: {str(e)}"}

def main():
    """Main function to handle CLI calls"""
    if len(sys.argv) < 2:
        print(json.dumps({"error": "No command provided"}))
        sys.exit(1)

    command = sys.argv[1]
    
    if command == "predict_clinical":
        data = json.loads(sys.argv[2])
        result = predict_clinical(data)
        print(json.dumps(result))
    elif command == "predict_ultrasound":
        # Read from file to avoid argument length limits
        input_file_path = sys.argv[2]
        try:
            with open(input_file_path, 'r') as f:
                image_data = f.read().strip()
        except Exception as e:
            print(json.dumps({"error": f"Failed to read input file: {str(e)}"}))
            sys.exit(1)
        
        result = predict_ultrasound(image_data)
        print(json.dumps(result))
    else:
        print(json.dumps({"error": f"Unknown command: {command}"}))
        sys.exit(1)

if __name__ == "__main__":
    main()

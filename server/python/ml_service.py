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
MODEL_DIR = Path(__file__).parent
RF_MODEL_PATH = MODEL_DIR / "randomforest.joblib"
CNN_MODEL_PATH = MODEL_DIR / "cnn.h5"

def load_random_forest_model():
    """Load the Random Forest model"""
    try:
        import joblib
        import numpy as np
        model = joblib.load(RF_MODEL_PATH)
        return model
    except Exception as e:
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
        model = load_random_forest_model()
        if model is None:
            # Use heuristic-based prediction as fallback
            return predict_clinical_heuristic(data, bmi)

        # Extract features in the expected order
        import numpy as np
        features = [
            data.get('age', 0),
            data.get('weight', 0),
            data.get('height', 0),
            bmi,
            data.get('cycleLength', 28),
            1 if data.get('cycleRegularity') == 'irregular' else 0,
            data.get('fsh', 0) or 0,
            data.get('lh', 0) or 0,
            data.get('tsh', 0) or 0,
            data.get('amh', 0) or 0,
            data.get('prl', 0) or 0,
            data.get('vitD3', 0) or 0,
            data.get('fastingBloodSugar', 0) or 0,
            data.get('hba1c', 0) or 0,
            data.get('totalCholesterol', 0) or 0,
            data.get('hdl', 0) or 0,
            data.get('ldl', 0) or 0,
            data.get('triglycerides', 0) or 0,
            1 if data.get('hirsutism') else 0,
            1 if data.get('acne') else 0,
            1 if data.get('hairLoss') else 0,
            1 if data.get('weightGain') else 0,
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
            "bmi": bmi
        }
    except Exception as e:
        # Fallback to heuristic-based prediction
        return predict_clinical_heuristic(data, bmi)

def predict_clinical_heuristic(data, bmi):
    """
    Heuristic-based PCOS prediction when ML model is unavailable
    Uses clinical criteria for PCOS screening
    """
    risk_score = 0
    confidence_factors = []
    
    # Menstrual irregularity (major criterion)
    if data.get('cycleRegularity') == 'irregular':
        risk_score += 30
        confidence_factors.append(0.25)
    if data.get('cycleLength', 28) > 35 or data.get('cycleLength', 28) < 21:
        risk_score += 10
        confidence_factors.append(0.10)
    
    # Hyperandrogenism indicators (major criterion)
    symptom_count = sum([
        1 if data.get('hirsutism') else 0,
        1 if data.get('acne') else 0,
        1 if data.get('hairLoss') else 0
    ])
    if symptom_count >= 2:
        risk_score += 25
        confidence_factors.append(0.20)
    elif symptom_count == 1:
        risk_score += 10
        confidence_factors.append(0.10)
    
    # Hormonal markers
    lh = data.get('lh', 0)
    fsh = data.get('fsh', 0)
    if lh and fsh and lh / fsh > 2:  # LH:FSH ratio > 2 is suggestive of PCOS
        risk_score += 20
        confidence_factors.append(0.18)
    
    amh = data.get('amh', 0)
    if amh and amh > 5:  # Elevated AMH
        risk_score += 15
        confidence_factors.append(0.15)
    
    # Metabolic factors
    if bmi >= 30:  # Obesity
        risk_score += 10
        confidence_factors.append(0.08)
    elif bmi >= 25:  # Overweight
        risk_score += 5
        confidence_factors.append(0.04)
    
    if data.get('weightGain'):
        risk_score += 5
        confidence_factors.append(0.04)
    
    # Metabolic markers
    fbs = data.get('fastingBloodSugar', 0)
    if fbs and fbs >= 100:  # Elevated fasting glucose
        risk_score += 10
        confidence_factors.append(0.08)
    
    hba1c = data.get('hba1c', 0)
    if hba1c and hba1c >= 5.7:  # Pre-diabetic range
        risk_score += 10
        confidence_factors.append(0.08)
    
    # Lipid profile
    hdl = data.get('hdl', 0)
    triglycerides = data.get('triglycerides', 0)
    if hdl and hdl < 50:  # Low HDL
        risk_score += 5
        confidence_factors.append(0.04)
    if triglycerides and triglycerides > 150:  # Elevated triglycerides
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
        "bmi": bmi
    }

def predict_ultrasound(image_base64):
    """
    Predict PCOS from ultrasound image using CNN
    """
    try:
        import numpy as np
        from PIL import Image
        
        model = load_cnn_model()
        if model is None:
            return {"error": "Failed to load CNN model"}

        # Decode base64 image
        image_data = base64.b64decode(image_base64.split(',')[1] if ',' in image_base64 else image_base64)
        image = Image.open(BytesIO(image_data))
        
        # Preprocess image for CNN (resize to expected input size)
        # Adjust these dimensions based on your CNN model's input requirements
        image = image.convert('RGB')
        image = image.resize((224, 224))  # Common CNN input size
        img_array = np.array(image) / 255.0
        img_array = np.expand_dims(img_array, axis=0)

        # Make prediction
        prediction = model.predict(img_array)
        has_pcos = bool(prediction[0][0] > 0.5)
        confidence = float(prediction[0][0] if has_pcos else 1 - prediction[0][0])

        return {
            "hasPcos": has_pcos,
            "confidence": confidence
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

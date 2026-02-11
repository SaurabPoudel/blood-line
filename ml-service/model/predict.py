import joblib
import os
import numpy as np
import pandas as pd

class DonorPredictor:
    def __init__(self):
        self.model_path = os.path.join(os.path.dirname(__file__), 'donor_model.joblib')
        self.model = None
        self.load_model()

    def load_model(self):
        if os.path.exists(self.model_path):
            self.model = joblib.load(self.model_path)
            print("✅ ML Model loaded successfully")
        else:
            print("⚠️ ML Model file not found. Please run train.py first.")

    def predict(self, features_list):
        """
        Predict probability of acceptance for a list of donor features.
        """
        if self.model is None:
            # Simple heuristic fallback if model not loaded
            return [{"probability": 0.5} for _ in features_list]
        
        # Convert list of dicts to DataFrame
        X = pd.DataFrame(features_list)
        
        # Get probabilities for class '1' (Accepted)
        # predict_proba returns [prob_0, prob_1]
        probs = self.model.predict_proba(X)[:, 1]
        
        return [{"probability": float(np.round(p, 4))} for p in probs]

# Singleton instance
predictor = DonorPredictor()

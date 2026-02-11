import pandas as pd
import numpy as np
from sklearn.linear_model import LogisticRegression
import joblib
import os

def train_model():
    print("🚀 Training donor prediction model...")
    
    # ─── Sample Data Generation ─────────────────────────────────────────────
    # In a real scenario, this would come from the database (DonorHistory)
    data = {
        'distanceKm': [1.2, 5.5, 12.0, 2.1, 40.0, 8.0, 0.5, 15.0, 3.2, 25.0],
        'daysSinceLastDonation': [120, 95, 300, 150, 400, 110, 180, 220, 90, 360],
        'acceptanceRate': [0.8, 0.4, 0.9, 0.6, 0.2, 0.7, 0.95, 0.3, 0.5, 0.1],
        'requestHour': [10, 14, 18, 9, 22, 11, 13, 16, 12, 23],
        'requestDayOfWeek': [1, 2, 4, 0, 5, 2, 3, 4, 1, 6],
        'accepted': [1, 0, 1, 1, 0, 1, 1, 0, 1, 0] # Target variable
    }
    
    df = pd.DataFrame(data)
    
    # Features and Target
    X = df[['distanceKm', 'daysSinceLastDonation', 'acceptanceRate', 'requestHour', 'requestDayOfWeek']]
    y = df['accepted']
    
    # Initialize and train Logistic Regression
    # We use penalty='l2' and C=1.0 for simple regularization
    model = LogisticRegression()
    model.fit(X, y)
    
    # Save the model
    model_path = os.path.join(os.path.dirname(__file__), 'donor_model.joblib')
    joblib.dump(model, model_path)
    
    print(f"✅ Model saved to {model_path}")

if __name__ == "__main__":
    train_model()

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from typing import List
import uvicorn
from model.predict import predictor

app = FastAPI(title="Blood Donation ML Service")

class DonorFeatures(BaseModel):
    distanceKm: float
    daysSinceLastDonation: int
    acceptanceRate: float
    requestHour: int
    requestDayOfWeek: int

@app.get("/health")
def health():
    return {"status": "alive"}

@app.post("/predict")
def predict(features: List[DonorFeatures]):
    try:
        # Convert Pydantic models to dictionaries
        feature_dicts = [f.model_dump() for f in features]
        
        # Get predictions
        results = predictor.predict(feature_dicts)
        return results
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000)

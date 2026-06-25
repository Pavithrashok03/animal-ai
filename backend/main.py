import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import pandas as pd
import joblib
from deep_translator import GoogleTranslator

app = FastAPI()

# CORS (Frontend connect aganum)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
BASE_DIR = os.path.dirname(os.path.abspath(__file__))

# Load dataset + model
try:
    df = pd.read_excel(os.path.join(BASE_DIR, "veterinary_dataset_clean.xlsx")).fillna("")
    model = joblib.load(os.path.join(BASE_DIR, "disease_model.pkl"))
except Exception as e:
    print("❌ Model/Data load error:", e)
    df = None
    model = None

# Request model
class PredictRequest(BaseModel):
    breed: str
    age: str
    gender: str
    symptom1: str
    symptom2: str
    symptom3: str


@app.get("/")
def home():
    return {"message": "Animal AI Backend Running Successfully"}


@app.post("/predict/")
async def predict(data: PredictRequest):
    
    if model is None or df is None:
      return {"error": "Model not loaded properly"}

    try:
        # 🔹 Combine Tamil symptoms
        tamil_text = f"{data.symptom1} {data.symptom2} {data.symptom3}"

        # 🔥 Tamil → English
        english_translated = GoogleTranslator(
            source='ta',
            target='en'
        ).translate(tamil_text)

        # 🔹 Model Prediction (English use pannrom)
        disease = model.predict([english_translated])[0]
        row = df[df["disease"] == disease].iloc[0]

        recovery = int(row["recovery_days"])
        vet = "Yes" if recovery > 5 else "No"

        # 🔹 English Output
        english_result = f"""
Disease: {row['disease']}
Medicine: {row['medicine']}
Care:
1. {row['care_1']}
2. {row['care_2']}
Recovery days: {recovery}
Vet needed: {vet}
"""

        # 🔥 English → Tamil
        tamil_output = GoogleTranslator(
            source='en',
            target='ta'
        ).translate(english_result)

        return {
            "tamil_input": tamil_text,
            "english_translated": english_translated,
            "english_result": english_result,
            "tamil_output": tamil_output
        }

    except Exception as e:
        return {"error": str(e)}
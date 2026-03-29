from pathlib import Path
import pickle
from typing import TYPE_CHECKING, Any

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from app.database import fetch_predictions, insert_prediction

if TYPE_CHECKING:
    import pandas as pd


app = FastAPI(title="VeriSight AI API")
FEATURE_NAMES = ["age", "income"]
MODEL_PATH = Path(__file__).resolve().parent / "models" / "model.pkl"
IMPORT_ERROR: Exception | None = None
model: Any = None
scaler: Any = None
explainer: Any = None
pd_module: Any = None


app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

try:
    import pandas as pandas_module
    import shap

    with MODEL_PATH.open("rb") as model_file:
        model, scaler = pickle.load(model_file)

    pd_module = pandas_module
    background_frame = pd_module.DataFrame(
        [
            {"age": 25, "income": 30000},
            {"age": 30, "income": 50000},
            {"age": 45, "income": 80000},
            {"age": 35, "income": 60000},
        ],
        columns=FEATURE_NAMES,
    )
    background_scaled = scaler.transform(background_frame)
    explainer = shap.LinearExplainer(
        model,
        background_scaled,
        feature_names=FEATURE_NAMES,
    )
except Exception as exc:
    IMPORT_ERROR = exc


class UserInput(BaseModel):
    age: int
    income: int


def ensure_model_ready() -> None:
    if IMPORT_ERROR is not None or pd_module is None or model is None or scaler is None or explainer is None:
        detail = "Backend model dependencies are not available."
        if IMPORT_ERROR is not None:
            detail = f"{detail} Original error: {IMPORT_ERROR}"
        raise HTTPException(
            status_code=503,
            detail=detail,
        )


def build_input_frame(data: UserInput) -> "pd.DataFrame":
    ensure_model_ready()
    return pd_module.DataFrame([data.model_dump()], columns=FEATURE_NAMES)


def get_prediction_logs() -> list[dict]:
    try:
        data = fetch_predictions()
    except Exception:
        return []

    logs: list[dict] = []
    for row in data:
        age = row.get("age")
        income = row.get("income")
        prediction = row.get("prediction")
        confidence = row.get("confidence")

        if not all(
            isinstance(value, (int, float))
            for value in (age, income, prediction, confidence)
        ):
            continue

        logs.append(
            {
                "age": int(age),
                "income": float(income),
                "prediction": int(prediction),
                "confidence": float(confidence),
            }
        )

    return logs


def calculate_bias() -> dict[str, float]:
    default_bias = {
        "fairness_score": 0.0,
        "young_approval_rate": 0.0,
        "adult_approval_rate": 0.0,
    }

    logs = get_prediction_logs()
    if not logs:
        return default_bias

    young = [row["prediction"] for row in logs if row["age"] < 30]
    adult = [row["prediction"] for row in logs if row["age"] >= 30]

    if not young or not adult:
        return default_bias

    young_rate = sum(young) / len(young)
    adult_rate = sum(adult) / len(adult)
    fairness_score = abs(young_rate - adult_rate)

    return {
        "fairness_score": round(fairness_score, 2),
        "young_approval_rate": round(young_rate, 2),
        "adult_approval_rate": round(adult_rate, 2),
    }


@app.get("/")
def read_root():
    return {"message": "VeriSight AI is running"}


@app.get("/health")
def health_check():
    return {
        "status": "ok" if IMPORT_ERROR is None else "degraded",
        "model_loaded": IMPORT_ERROR is None,
        "feature_names": FEATURE_NAMES,
        "model_error": None if IMPORT_ERROR is None else str(IMPORT_ERROR),
    }


@app.get("/logs")
def get_logs():
    return get_prediction_logs()


@app.post("/predict")
def predict(data: UserInput):
    ensure_model_ready()
    input_frame = build_input_frame(data)
    input_scaled = scaler.transform(input_frame)

    prediction = int(model.predict(input_scaled)[0])
    probabilities = model.predict_proba(input_scaled)[0]
    confidence = float(max(probabilities))
    shap_values = explainer.shap_values(input_scaled)[0]

    explanation_list = []
    for index, feature_name in enumerate(FEATURE_NAMES):
        impact = float(shap_values[index])
        explanation_list.append(
            {
                "feature": feature_name,
                "impact": impact,
                "effect": "positive" if impact > 0 else "negative",
            }
        )

    explanation_list = sorted(
        explanation_list,
        key=lambda item: abs(item["impact"]),
        reverse=True,
    )

    confidence_percentage = round(confidence * 100, 1)
    decision_label = "Approved" if prediction == 1 else "Rejected"
    summary = (
        f"Application is likely to be {decision_label.lower()} with "
        f"{confidence_percentage:.1f}% confidence."
    )

    result = {
        "prediction": prediction,
        "decision_label": decision_label,
        "confidence": round(confidence, 2),
        "confidence_percentage": confidence_percentage,
        "summary": summary,
        "input": data.model_dump(),
        "explanation": explanation_list,
    }

    prediction_record = {
        "age": data.age,
        "income": data.income,
        "prediction": prediction,
        "confidence": round(confidence, 2),
        "explanation": explanation_list,
    }

    try:
        insert_prediction(prediction_record)
    except Exception:
        pass

    bias = calculate_bias()
    result["bias_analysis"] = bias
    result["bias_alert"] = (
        "Fair" if bias.get("fairness_score", 0) <= 0.3 else "Biased"
    )

    return result

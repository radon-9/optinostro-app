# backend/main.py
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import pandas as pd
from datetime import date
from services.engine import OptiNostroEngine

app = FastAPI(title="OptiNostro API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

engine = OptiNostroEngine()

# In-memory хранилище для MVP
app.state.df = pd.DataFrame()
app.state.balances = {"USD_MAIN": 842000, "EUR_NOSTRO": 124000, "GBP_ACCOUNT": 78000, "USD_RESERVE": 3100000}
app.state.today = date.today()

class StressParams(BaseModel):
    swift_delay: int = 5
    out_multiplier: float = 1.3

@app.get("/api/dashboard")
def get_dashboard_data():
    if app.state.df.empty:
        # Мок-данные, если CSV не загружен
        app.state.df = pd.DataFrame({
            "transaction_id": ["1", "2", "3"],
            "transaction_date": [app.state.today] * 3,
            "account_id": ["GBP_ACCOUNT", "USD_MAIN", "EUR_NOSTRO"],
            "currency": ["GBP", "USD", "EUR"],
            "amount": [-90000, 10000, -80000], # Вызовет CRITICAL на GBP
            "channel": ["SWIFT", "SEPA", "INTERNAL"],
            "type": ["OUT", "IN", "OUT"],
            "status": ["PENDING", "PENDING", "PENDING"]
        })

    df_processed = engine.process_data(app.state.df)
    forecasts, alerts = engine.run_forecast_and_risks(df_processed, app.state.balances, app.state.today)
    recommendations = engine.optimize_liquidity(app.state.balances, alerts)

    return {
        "balances": app.state.balances,
        "forecasts": forecasts,
        "alerts": alerts,
        "recommendations": recommendations
    }

@app.post("/api/stress-test")
def run_stress_test(params: StressParams):
    df_processed = engine.process_data(app.state.df, params.swift_delay, params.out_multiplier)
    forecasts, alerts = engine.run_forecast_and_risks(df_processed, app.state.balances, app.state.today)
    recommendations = engine.optimize_liquidity(app.state.balances, alerts)
    
    return {
        "forecasts": forecasts,
        "alerts": alerts,
        "recommendations": recommendations
    }
# backend/services/engine.py
import pandas as pd
import numpy as np
import holidays
from datetime import timedelta, date
from sklearn.ensemble import RandomForestRegressor
import pulp
import warnings

warnings.filterwarnings('ignore')

# --- КОНФИГУРАЦИЯ ---
FX_RATES = {"EUR_USD": 1.08, "USD_EUR": 0.92, "GBP_USD": 1.26, "USD_GBP": 0.79}
FEES = {"INTERNAL": 0, "SEPA": 5, "SWIFT": 15, "CARD": 2}
MIN_THRESHOLD = 50000
us_holidays = holidays.US()

class OptiNostroEngine:
    def __init__(self):
        self.rf_model = RandomForestRegressor(n_estimators=100, random_state=42)
        self.is_trained = False

    def get_settlement_date(self, start_date_str, channel, extra_swift_delay=0):
        """1. Нормализация и расчет Settlement Date (Clearing Engine)"""
        start_date = pd.to_datetime(start_date_str).date()
        delay_map = {"INTERNAL": 0, "SEPA": 1, "CARD": 2, "SWIFT": 3 + extra_swift_delay}
        days_to_add = delay_map.get(channel, 0)
        
        current_date = start_date
        while days_to_add > 0:
            current_date += timedelta(days=1)
            # Пропускаем выходные (5=Сб, 6=Вс) и праздники
            if current_date.weekday() < 5 and current_date not in us_holidays:
                days_to_add -= 1
        return current_date

    def process_data(self, df: pd.DataFrame, extra_swift_delay=0, stress_multiplier=1.0):
        # Применяем стресс-фактор к исходящим
        df.loc[df['type'] == 'OUT', 'amount'] = df.loc[df['type'] == 'OUT', 'amount'] * stress_multiplier
        # Рассчитываем дату клиринга
        df['settlement_date'] = df.apply(
            lambda row: self.get_settlement_date(row['transaction_date'], row['channel'], extra_swift_delay), 
            axis=1
        )
        return df

    def extract_features(self, dates):
        """Генерация фичей для ML"""
        return pd.DataFrame({
            'day_of_week': [d.weekday() for d in dates],
            'is_holiday': [1 if d in us_holidays else 0 for d in dates],
            'is_end_of_month': [1 if d.day > 28 else 0 for d in dates]
        })

    def run_forecast_and_risks(self, df: pd.DataFrame, current_balances: dict, today: date):
        """2 & 3. Гибридный прогнозный движок и детектор разрывов"""
        # Обучение ML на исторических данных (статус COMPLETED, тип OUT)
        history = df[(df['status'] == 'COMPLETED') & (df['type'] == 'OUT')]
        if not history.empty and not self.is_trained:
            daily_out = history.groupby('settlement_date')['amount'].sum().abs()
            if len(daily_out) > 5:
                X_train = self.extract_features(daily_out.index)
                y_train = daily_out.values
                self.rf_model.fit(X_train, y_train)
                self.is_trained = True

        alerts = []
        forecasts = {acc: [] for acc in current_balances.keys()}
        
        # Прогноз на 7 дней
        for day_offset in range(8): # 0 = Today, 1-7 = Future
            target_date = today + timedelta(days=day_offset)
            
            # Предсказание ML (глобальный отток, упрощенно делим на кол-во счетов для MVP)
            ml_out_pred = 0
            if self.is_trained:
                X_pred = self.extract_features([target_date])
                ml_out_pred = self.rf_model.predict(X_pred)[0] / len(current_balances)

            for acc, start_bal in current_balances.items():
                # Детерминированный прогноз (PENDING транзакции)
                pending_day = df[(df['status'] == 'PENDING') & 
                                 (df['settlement_date'] == target_date) & 
                                 (df['account_id'] == acc)]
                
                in_sum = pending_day[pending_day['type'] == 'IN']['amount'].sum()
                out_sum = abs(pending_day[pending_day['type'] == 'OUT']['amount'].sum())
                
                # Итоговое изменение баланса
                net_change = in_sum - out_sum - ml_out_pred
                
                # Рассчитываем баланс
                prev_bal = forecasts[acc][-1]['balance'] if day_offset > 0 else start_bal
                new_bal = prev_bal + net_change
                
                forecasts[acc].append({
                    "date": target_date.strftime("%Y-%m-%d"),
                    "balance": round(new_bal, 2),
                    "ml_predict": round(new_bal + ml_out_pred, 2) # Показываем, каким был бы баланс без ML штрафа
                })

                # Риск Детектор
                if day_offset > 0:
                    if new_bal < 0:
                        alerts.append({"level": "CRITICAL", "account": acc, "date": target_date.strftime("%Y-%m-%d"), "msg": f"Прогнозируется кассовый разрыв: ${new_bal:,.2f}"})
                    elif new_bal < MIN_THRESHOLD:
                        alerts.append({"level": "HIGH", "account": acc, "date": target_date.strftime("%Y-%m-%d"), "msg": f"Баланс ниже порога ($50k): ${new_bal:,.2f}"})

        return forecasts, alerts

    def optimize_liquidity(self, balances: dict, alerts: list):
        """4. Оптимизатор PuLP"""
        critical_accs = {a['account'] for a in alerts if a['level'] in ['CRITICAL', 'HIGH']}
        if not critical_accs:
            return []

        # Инициализация проблемы минимизации
        prob = pulp.LpProblem("Liquidity_Optimization", pulp.LpMinimize)
        
        accounts = list(balances.keys())
        # Переменные решений: T_i_j (Перевод из i в j)
        transfers = pulp.LpVariable.dicts("Transfer", 
                                          [(i, j) for i in accounts for j in accounts if i != j], 
                                          lowBound=0, cat='Continuous')

        # Целевая функция: Минимизация комиссий (упрощенно берем SWIFT как самую дорогую)
        prob += pulp.lpSum([transfers[(i, j)] * FEES['SWIFT'] for i in accounts for j in accounts if i != j])

        # Ограничения
        for i in accounts:
            # 1. Нельзя перевести больше, чем есть на счету сверх минимального порога
            prob += pulp.lpSum([transfers[(i, j)] for j in accounts if i != j]) <= max(0, balances[i] - MIN_THRESHOLD)
            
            # 2. Если счет в дефиците, он должен получить достаточно средств для достижения MIN_THRESHOLD
            if i in critical_accs:
                inflow = pulp.lpSum([transfers[(j, i)] for j in accounts if i != j]) # Для MVP игнорируем FX в ограничении для упрощения математики решателя
                prob += balances[i] + inflow >= MIN_THRESHOLD

        prob.solve(pulp.PULP_CBC_CMD(msg=0))
        
        recommendations = []
        if pulp.LpStatus[prob.status] == 'Optimal':
            for (i, j) in transfers:
                val = transfers[(i, j)].varValue
                if val and val > 0:
                    recommendations.append({
                        "from": i,
                        "to": j,
                        "amount": round(val, 2),
                        "fee": FEES['SWIFT']
                    })
        return recommendations
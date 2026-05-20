# Optinostro

Optinostro is an experiment in building a predictive liquidity management system for fintechs and neobanks.

The project is exploring what changes when treasury operations are proactive from day one: a dashboard that anticipates cash flow gaps, an AI engine that learns behavioral variance, and an optimization layer that issues precise rebalancing instructions before technical defaults occur.

Optinostro is in early MVP stage (developed during the SynergyX Hackathon). The project will evolve its forecasting models, API integrations, and mathematical solver patterns. Treat today’s UI and optimization logic as a proof-of-concept for B2B liquidity intelligence, not a finalized enterprise product. If that sounds useful, try it with us: run the simulations, upload your dummy transaction data, and explore how deterministic and variance-based stress testing can safeguard a treasury.

Security vulnerabilities and unhandled edge cases in data parsing should be expected. Optinostro is not ready for production banking systems or sensitive financial data. If you plan to run or develop Optinostro, do so using anonymized CSVs in a local environment.

## What Optinostro Is Aiming For

* **Predictive Runway:** A hybrid forecast combining deterministic settlement schedules (SWIFT/SEPA) with AI-driven behavioral variance simulation.
* **Actionable Intelligence:** Optimization via Linear Programming (`PuLP`) to generate precise "from-to" transfer instructions, rather than just raising red flags.
* **Explainable Logic (XAI):** Clear, textual reasoning for why the system suggests using specific transit accounts or executing particular currency conversions.
* **Macro Stress Testing:** Immediate simulation of "Black Swan" events (e.g., SWIFT delays, withdrawal spikes) to localize risks across nostro accounts.
* **Micro-SaaS Accessibility:** A pricing and deployment model accessible to SMB fintechs, moving away from heavy, expensive legacy TMS platforms.

## Quick Start

Ensure you have Node.js and npm installed for the frontend, and Python 3.10+ for the backend (if applicable).

Clone the repository:
```bash
git clone [https://github.com/radon-9/optinostro-app.git](https://github.com/radon-9/optinostro-app.git)
cd optinostro-app
```

Install dependencies for the dashboard:

```Bash
npm install
```

Start the development server:


```Bash
npm start
```
Expected outcome: The application will launch in your browser at http://localhost:3000.


Testing the Engine
To test the predictive model and stress simulation, you will need account data.

Click "⬇️ Скачать пробный .CSV вариант" in the top right corner of the dashboard to get a sample dataset.

Click "📁 Загрузить данные" and select the downloaded file.
(It's important that the status is OK or LOW. Otherwise, the program won't understand.)

Adjust parameters in the Macro Stress Simulation Engine (e.g., set SWIFT delay to 3 days) and click Execute to see the risk map update.

Validation and Backend Setup (Coming Soon)
(Instructions for running the Python/FastAPI backend, executing PuLP optimizations, and training the RandomForest models locally will be added as the backend components are fully decoupled and open-sourced).

![Dashboard Preview](./screenshots/screenshot-1.png)


Click "Execute Stress Scenario":

![Dashboard Preview](./screenshots/screenshot-2.png)

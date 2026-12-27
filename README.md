# Dukaan OS
A Hindi/English mithai shop experiment. Each request composes a temporary OpenUI workspace from five registered components. All records and per-kg contribution rates are illustrative.

## Run locally with Node 24
    npm ci
    npm run dev

Open http://127.0.0.1:5173. Without credentials, local mode uses keyword matching. Try the Hindi plan, move a slider, ask “What if 50 kg?” then “Stock + purchase order”. The 18 kg shortfall costs ₹5,760. Save or discard one draft in local storage. Nothing is sent to a supplier.

## Optional Sarvam mode
Copy .env.example to .env and set SARVAM_API_KEY locally before starting. Audio goes to Saaras v4 on stop (20 s cap). Review the transcript before submitting. Prompts, current kg and visible component names go to Sarvam 105B. Zod validates the returned component list and quantity before compiling OpenUI Lang. Only the supplied components can render. The model cannot place orders. Changing kg resets the illustrative 50/30/remainder split. Sliders rebalance the remaining products proportionally. No demand forecasting or optimisation is performed.

## Verify
    npm test
    npm run build
    node smoke.js

Run the last command with the local dev server running in another terminal in keyless mode. It exercises the built client against the local API using a simulated DOM. The static build alone lacks the API. Local prototype only. Add authentication and rate limits before hosting.

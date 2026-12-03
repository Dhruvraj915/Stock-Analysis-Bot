# 📈 NSE Positional Research & Stock Tracking Bot + Mobile App

An end-to-end, zero-cost automated research platform and companion mobile app for **Indian Stock Market (NSE)** investing. Built for **swing, positional (2–3 month), and long-term (1–2 year)** strategies — combining rigorous fundamental screening, technical momentum, continuous ledger tracking, and an interactive mobile dashboard.

> ⚠️ **Disclaimer:** This is a mechanical research tool and heuristic framework, **NOT financial advice**. All scores and signals are generated algorithmically from public market data. Always do your own due diligence and manage your risk.

---

## 🚀 Key Features

### 1. 🤖 Algorithmic Research Engine (Bot)

- **Multi-Cap Universe**: Scans ~90 curated large-cap, mid-cap, and small-cap NSE stocks.
- **Composite Scoring Model**: **58% Fundamental** (P/E, ROE, Debt/Equity, Growth, Margins) + **42% Technical** (50/200 SMA trend, Golden Cross, 6M momentum, ATR, RSI boundaries).
- **Multi-Horizon Strategy**:
  - **Swing** (`10–15d` holding window)
  - **Positional** (`2–3m` / ~90d holding window)
  - **Long-Term** (`1–2y` / ~150d+ holding window with dynamic trailing stops)
- **Actionable Trade Levels**: Calculates Entry bands (±0.5× ATR), Target (4× ATR / 120d resistance), and Stop-Loss (2.5× ATR / 120d support) with Risk-to-Reward (R:R) ratios.
- **Telegram Alerts**: Automated EOD alerts categorizing picks with `NEW` vs `HELD` status.

### 2. 📱 React Native Mobile App (`mobile/`)

- **Zero-Cost Live Sync**: Connects directly to GitHub raw storage without requiring any paid server backend. Includes bundled offline fallback data.
- **⭐ Most Recommended Stock of the Day**: Highlights the best daily setups based on 4 criteria:
  - 📍 **Price Proximity (30%)**: Current market price still in the -1% to +2% entry zone.
  - 🆕 **Freshness (25%)**: Recommendations within 0–15 days of issue.
  - 📊 **Model Score (30%)**: Algorithmic composite score out of 100.
  - ⚖️ **Risk/Reward (15%)**: Favorable R:R ratio (≥ 2.0:1).
- **⚠️ Review Soon Alerts**: Flags open positions nearing or past their suggested holding horizon.
- **Real-Time Stock Cards**: Displays live market price, % return, entry, target (+%), stop-loss (-%), days held progress, and composite scores.
- **Audit Ledger**: Comprehensive historical logbook with multi-dimensional filtering by Horizon, Cap Category, and Status.
- **Backtest Dashboard**: Analytics on multi-year historical trade simulations, category win rates, and return distribution histogram.
- **Stock Detail Deep-Dive**: Visual entry/target/stop-loss level bar, technical vs. fundamental score breakdown, and chronological recommendation history.

### 3. 🔄 Persistent Ledger & Automated Tracking

- **Zero-Infra Database**: State persisted in `data/ledger.json`.
- **Stateless Daily Execution**: GitHub Actions runs the workflow every market day at 5:00 PM IST (11:30 UTC), checks active positions, updates statuses (`HIT_TARGET`, `HIT_STOPLOSS`, `EXPIRED_OPEN`, `STILL_OPEN`), logs new picks, and commits the updated ledger back to GitHub.
- **Weekly Performance Summary**: Calculates 30-day win rates and average return on closed picks.

---

## ⚙️ Getting Started

### Prerequisites

- **Node.js**: v20+
- **Yarn** or **npm**
- **Android Studio** / **Xcode** (for running the mobile app)

---

### Backend & Bot Setup

#### 1. Install Dependencies

```bash
npm install
```

#### 2. Configure Environment Variables

Copy `.env.example` to `.env`:

```bash
cp .env.example .env
```

Edit `.env` with your Telegram credentials:

```env
TELEGRAM_BOT_TOKEN=your_bot_token_from_botfather
TELEGRAM_CHAT_ID=your_chat_id
DRY_RUN=false
```

#### 3. Run Locally

```bash
# Run daily scanner in dry-run mode
DRY_RUN=true npm run dev:daily

# Run historical backtest
npm run dev:backtest

# Run unit tests
npm test
```

#### 4. Available Backend Scripts

| Command                  | Description                                       |
| ------------------------ | ------------------------------------------------- |
| `npm run build`          | Compile TypeScript to `dist/`                     |
| `npm run daily`          | Execute daily market analysis & update ledger     |
| `npm run weekly-summary` | Generate weekly 30-day performance report         |
| `npm run backtest`       | Run historical backtest simulation and output CSV |
| `npm test`               | Run synthetic scoring unit tests                  |

---

### Mobile App Setup (`mobile/`)

#### 1. Install Mobile Dependencies

```bash
cd mobile
yarn install
```

#### 2. Run on Android

Make sure an Android emulator is running or a physical device is connected via USB debugging:

```bash
yarn android
```

#### 3. Run on iOS (macOS only)

```bash
cd ios && bundle exec pod install && cd ..
yarn ios
```

---

## 📊 Scoring & Model Details

The composite scoring system balances fundamental strength with technical trend alignment:

$$\text{Composite Score} = 0.58 \times \text{Fundamental Score} + 0.42 \times \text{Technical Score}$$

### Technical Scoring (42%)

- **Trend (60%)**: Price vs 50-day SMA, 200-day SMA, and 50/200 Golden Cross.
- **Momentum (40%)**: 6-month price performance and slope.
- **RSI Gate**: Penalizes extreme overbought ($>72$) or oversold ($<28$) readings without inflating scores artificially.

### Fundamental Scoring (58%)

- **Return on Equity (ROE)**: 25% weight.
- **Price to Earnings (P/E)**: 20% weight (relative valuation; loss-makers penalized).
- **Debt-to-Equity (D/E)**: 20% weight (lower debt favored).
- **Earnings Growth**: 20% weight.
- **Profit Margins**: 15% weight.

### Trade Level Formulas

- **Entry Zone**: $\text{Price} \pm 0.5 \times \text{ATR}_{14}$
- **Target Price**: $\max(\text{Price} + 4 \times \text{ATR}_{14}, \text{Resistance}_{120d})$
- **Stop-Loss Price**: $\min(\text{Price} - 2.5 \times \text{ATR}_{14}, \text{Support}_{120d})$

---

## 🤖 Automated GitHub Actions Setup

The repository runs completely autonomously via free GitHub Actions workflows:

1. Push your repository to GitHub.
2. Go to **Settings → Secrets and variables → Actions** and add:
   - `TELEGRAM_BOT_TOKEN`
   - `TELEGRAM_CHAT_ID`
3. Ensure write permissions for Actions under **Settings → Actions → General → Workflow permissions → Read and write permissions**.

---

## 📄 License

This project is open-source under the [MIT License](LICENSE).

# SkyPulse — Applying K-Means Clustering for Association Rule Mining in Aviation

> **Big Data Computing Prototype** combining US DOT BTS-style synthetic flight telemetry (`N = 10,000–300,000`), **K-Means operational clustering** (`k = 2..8` Silhouette selection + 2D PCA), a **custom NumPy bit-packed bitwise-AND Apriori engine**, a **Live Flight Delay Risk Simulator**, and an interactive **React + TypeScript** web application.

![Python](https://img.shields.io/badge/Python-3.11-3776AB?style=flat-square&logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-0.111+-009688?style=flat-square&logo=fastapi&logoColor=white)
![React](https://img.shields.io/badge/React-18-61DAFB?style=flat-square&logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=flat-square&logo=typescript&logoColor=white)
![TailwindCSS](https://img.shields.io/badge/Tailwind_CSS-3.4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)

---

## Why This Project Exists

In commercial aviation datasets, roughly **70% of departures leave on time** (`dep_delay ≤ 14 min`). When standard **Global Apriori** is run across all flights mixed together, high-risk delay patterns—such as severe storms colliding with peak hub congestion—get diluted below `min_sup` by tens of thousands of nominal flights.

**SkyPulse solves this in two stages:**
1. **Cluster First (`K-Means`):** Partition flights into homogeneous operational regimes (*Nominal Operations*, *Peak Hub Congestion*, *Long-Haul Operations*, *Severe Weather Impact*) across 6 standardized continuous features.
2. **Mine Inside Each Cluster (`Bitwise-AND Apriori`):** Run Apriori independently per cluster to uncover hidden, high-lift delay rules (`Delay=Major` / `Delay=Minor`) that global mining misses.

### Benchmark Snapshot (`N = 100,000` flights, `seed = 42`)
| Metric | Global Apriori (Baseline) | Cluster-Wise Apriori (`K = 4`) |
| --- | --- | --- |
| **Total Rules Discovered** | `357` | **`802`** |
| **Major Delay Rules (`Delay=Major`)** | `23` | **`251`** (~10.9× richer) |
| **Hidden Rules Missed Globally** | — | **`485`** (`460` unique patterns) |
| **Max Confidence** | `90.18%` | **`96.34%`** |
| **Max Lift** | `20.95x` | `13.56x` |
| **Engine Runtime** | `~1.59s` | `~1.99s` |

---

## System Architecture

```text
┌───────────────────────────┐     ┌──────────────────────────────────┐
│  1. Data Ingestion        │     │  2. K-Means + PCA                │
│  • BTS Synthetic (10K–300K)│ ──▶ │  • StandardScaler (6 features)   │
│  • Custom CSV Upload      │     │  • Silhouette k=2..8 + 2D PCA    │
└───────────────────────────┘     └──────────────────────────────────┘
                                                   │
                                                   ▼
┌───────────────────────────┐     ┌──────────────────────────────────┐
│  4. Live Risk & Exports   │     │  3. Discretization & Apriori     │
│  • /api/predict Simulator │ ◀── │  • 11 categorical feature bands  │
│  • CSV & Printable HTML   │     │  • Global vs. Cluster-wise uint8 │
│  • SQLite Run History     │     │    bit-packed bitwise-AND search │
└───────────────────────────┘     └──────────────────────────────────┘
```

---

## Tech Stack

- **Backend & ML Engine:** Python 3.10+, FastAPI, Uvicorn, NumPy (custom `uint8` bit-packed bitwise-AND Apriori with popcount lookup—no `mlxtend`), Pandas, scikit-learn (`StandardScaler`, `KMeans`, `silhouette_score`, `PCA`), Pydantic.
- **Frontend:** React 18, TypeScript, Vite, React Router, Tailwind CSS, Framer Motion, GSAP + ScrollTrigger, Lenis smooth scroll, Recharts, Lucide React.
- **Persistence:** Local artifacts (`backend/data/sim_flights.csv`, `results.json`, `cluster_model.pkl`) + SQLite (`backend/db/experiments.db`).

---

## Project Structure

```text
aviation-kmeans-apriori/
├── backend/
│   ├── main.py                         # FastAPI server, CORS, startup auto-load, REST endpoints
│   ├── requirements.txt                # Python dependencies
│   ├── db/
│   │   ├── database.py                 # SQLite experiment metadata & full-run storage
│   │   └── experiments.db              # Local SQLite database (auto-created)
│   ├── engine/
│   │   ├── simulator.py                # US DOT BTS-style synthetic generator & CSV validator
│   │   ├── clustering.py               # StandardScaler, KMeans (k=2..8), Silhouette, PCA, predict
│   │   ├── apriori_engine.py           # 11-band discretization & NumPy bitwise-AND Apriori
│   │   └── report_generator.py         # Self-contained printable HTML executive report
│   └── data/
│       ├── sim_flights.csv             # Active clustered flight dataset
│       ├── results.json                # Latest pre-computed experiment payload
│       └── cluster_model.pkl           # Persisted StandardScaler + KMeans model
├── frontend/
│   ├── index.html                      # Fraunces, Inter, JetBrains Mono fonts + dark root
│   ├── package.json
│   ├── tsconfig.json
│   ├── tailwind.config.js              # Custom design tokens (colors, radii, fonts)
│   ├── vite.config.js                  # /api dev proxy to http://127.0.0.1:8000
│   └── src/
│       ├── App.tsx                     # Router (/ and /app/*), drawers, command palette, toasts
│       ├── api/client.ts               # Typed REST API client
│       ├── context/AppContext.tsx      # Pipeline state, theme toggle, Ctrl/Cmd+K shortcut
│       ├── theme/tokens.ts             # Cluster color palette & domain constants
│       ├── types/analytics.ts          # TypeScript interfaces for API payloads
│       ├── components/
│       │   ├── DashboardLayout.tsx     # Collapsible sidebar, breadcrumb top bar, skeleton
│       │   ├── PipelineStepper.tsx     # 5-stage horizontal progress stepper
│       │   ├── AdvancedSettingsDrawer.tsx # Slide-over settings (N, K, Min Sup/Conf/Lift)
│       │   ├── CommandPalette.tsx      # Ctrl/Cmd+K quick navigation & actions
│       │   ├── UploadModal.tsx         # Custom CSV upload & schema validator
│       │   ├── landing/                # Hero, counters, ScrollTrigger story, bento, teaser
│       │   └── ui/                     # BrandLogo, Button, Card, StatCard, Tabs, Slider, etc.
│       └── pages/
│           ├── LandingPage.tsx         # Cinematic landing experience (/)
│           └── app/
│               ├── AboutPage.tsx       # Beginner guide, glossary & FAQ (/app/about)
│               ├── OverviewPage.tsx    # KPIs, delay donut, stepper & top rules (/app)
│               ├── ClusteringPage.tsx  # 2D PCA map, Silhouette/Elbow, heatmap (/app/clustering)
│               ├── ComparisonPage.tsx  # Global vs Cluster-wise benchmark (/app/comparison)
│               ├── RulesExplorerPage.tsx # Searchable, sortable rule explorer (/app/rules)
│               ├── SimulatorPage.tsx   # Live flight risk gauge & rule matcher (/app/simulator)
│               └── HistoryPage.tsx     # SQLite run history & flight records (/app/history)
└── README.md
```

---

## Data Schema & Discretization Bands

### Synthetic / Uploaded CSV Columns
Required columns: `carrier`, `hub`, `month`, `dow`, `hour`, `distance`, `weather`, `congestion`, `prior_delay`, `taxi_out`, `dep_delay` (optional: `origin`, `cancelled`, `cause`).

- **Carriers:** `AL1`–`AL8` with weighted traffic shares `[.22, .19, .16, .13, .10, .09, .07, .04]` and carrier biases `[0, 2, -1, 4, 1, 6, 3, 8]`.
- **Airports:** 24 origins (`0–23`); `0–7` are major hubs (`hub = True`, 3× traffic weight, congestion `1.4–2.2`) vs. `8–23` regional (`0.5–1.1`).
- **K-Means Features:** `["distance", "hour", "taxi_out", "weather", "congestion", "prior_delay"]`.

### Apriori Discretization Bands
| Attribute | Discretized Bands |
| --- | --- |
| `Carrier` | `AL1` … `AL8` |
| `Airport` | `Hub`, `Regional` |
| `TimeBand` | `EarlyMorning` (<8h), `Morning` (8–12h), `Afternoon` (12–16h), `Evening` (16–20h), `Night` (≥20h) |
| `Season` | `Winter` (12,1,2), `Spring` (3,4,5), `Monsoon/Summer` (6,7,8), `Autumn` (9,10,11) |
| `DayType` | `Weekday` (`dow < 5`), `Weekend` (`dow ≥ 5`) |
| `Distance` | `Short` (<600 mi), `Medium` (600–1500 mi), `Long` (>1500 mi) |
| `Weather` | `Clear` (<3.0), `Moderate` (3.0–6.0), `Severe` (>6.0) |
| `TaxiOut` | `Normal` (≤18m), `Long` (18–30m), `VeryLong` (>30m) |
| `Congestion` | `Low` (<1.2), `Medium` (1.2–2.0), `High` (>2.0) |
| `PriorDelay` | `None` (≤0m), `Minor` (1–30m), `Major` (>30m) |
| `Delay` *(Target)* | `OnTime` (≤14m), `Minor` (15–60m), `Major` (>60m) |

---

## REST API Reference

FastAPI auto-loads `backend/data/results.json` on startup (or computes a `100,000`-flight baseline if absent) and serves Swagger docs at `http://127.0.0.1:8000/docs`.

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/status` | Active dataset status, Python/NumPy/Pandas/scikit-learn versions, last run summary |
| `GET` | `/api/results/latest` | Full JSON payload for the latest experiment run |
| `POST` | `/api/pipeline/run` | Run Simulation/CSV → K-Means → Global Apriori → Cluster-wise Apriori |
| `POST` | `/api/data/upload` | Validate & store a custom flight CSV upload |
| `POST` | `/api/predict` | Predict K-Means group, risk score, and matching cluster rules for a single flight |
| `GET` | `/api/history` | List past experiment runs stored in SQLite |
| `GET` | `/api/history/{run_id}` | Reload a historical experiment payload by `run_id` |
| `GET` | `/api/flights` | Paginated & filterable records from the active flight dataset |
| `GET` | `/api/export/rules.csv` | Download all Global and Cluster-wise rules as CSV |
| `GET` | `/api/export/report.html` | Download a self-contained printable HTML executive report |

---

## Frontend Highlights

- **Landing Page (`/`):** Floating shrinking pill navbar, sweeping flight-path hero with animated aircraft, live keyword marquee, scroll-triggered counters, 5-stage GSAP ScrollTrigger story, bento feature grid, and an interactive live Risk Simulator teaser.
- **Dashboard (`/app/*`):**
  - **Dark & Light Themes:** Dark mode by default with an animated Sun/Moon toggle.
  - **Slide-Over Advanced Settings:** Segmented controls for `10K / 50K / 100K / 300K / CSV`, `K` (`Auto` or `2–8`), and live sliders for `Min Support`, `Min Confidence`, and `Min Lift`.
  - **Command Palette (`Ctrl+K` / `Cmd+K`):** Jump to any page, toggle theme, open settings, or trigger a pipeline run from anywhere.

---

## Quick Start (Local Development)

### Prerequisites
- **Python 3.10+**
- **Node.js 18+** & **npm**

### 1. Start the Backend (FastAPI + Uvicorn)
```bash
cd backend
pip install -r requirements.txt
python -m uvicorn main:app --host 127.0.0.1 --port 8000
```

### 2. Start the Frontend (Vite + React + TypeScript)
Open a second terminal:
```bash
cd frontend
npm install
npm run dev -- --port 5173
```

### 3. Open in Browser
- **Landing Page:** http://localhost:5173/
- **Analytics Dashboard:** http://localhost:5173/app
- **API Docs (Swagger):** http://127.0.0.1:8000/docs

> **Production Build Check:**
> ```bash
> cd frontend
> npx tsc --noEmit && npm run build
> ```

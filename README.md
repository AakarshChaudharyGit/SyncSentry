# SyncSentry (V3.1)
> **Tagline: Make Sync Bugs Reproducible Before Users Find Them.**  
> Built for the 13TH PROTOCOL: An AI Hackathon 2026.

SyncSentry is an offline-first synchronization testing and reproducible failure investigation platform for developers. It enables teams to model multi-device offline operations, run deterministic discrete-event simulations, expose concurrency bugs, and replay exact event interleavings.

---

## 🚀 Key Capabilities

1. **Deterministic Discrete-Event Simulation Engine**:
   - Explicit event lifecycle states (`CREATED` → `LOCAL_PENDING` → `DELIVERED` → `RECEIVED` → `PROCESSING` → `ACCEPTED`/`REJECTED` → `APPLIED` → `RECONCILED`).
   - Separate `event_id` (message identity) and `operation_id` (logical business operation identity).
   - Pluggable synchronization strategies:
     - **Naive Last-Write-Wins (LWW)**: Demonstrates snapshot overwriting and lost updates.
     - **Unsafe Additive Merge**: Demonstrates unvalidated additive summation causing negative inventory.
     - **Validated Transactional Processing**: Atomically validates business rules against authoritative state with explicit acceptance and rejection.
     - **Idempotent Processing Ledger**: Detects duplicate deliveries and guarantees exactly-once business effects.
2. **Deterministic Exact Replay**:
   - Replay original simulations using immutable saved snapshots and seeds.
   - Guaranteed byte-for-byte execution trace determinism.
3. **Typed Invariant Engine**:
   - Evaluates numeric constraints (non-negative stock), unique identifiers, and exactly-once operation accounting without arbitrary code execution.
4. **Codebase Analysis & AI Provider Abstraction**:
   - Static AST parsing for Python, JavaScript, and TypeScript.
   - Evidence-based rule discovery with deterministic offline fallback.
5. **Full Developer UI**:
   - React + TypeScript + Vite + Tailwind CSS dark theme interface.
   - Step-by-step event execution timeline with state diffs.
   - Side-by-side strategy comparison.
   - JSON report export.

---

## 🛠️ Architecture & Technology Stack

- **Backend**: Python 3.13, FastAPI, Pydantic V2, SQLAlchemy 2.0, Alembic
- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS, Lucide Icons
- **Database**: SQLite with foreign-key constraints and Alembic migrations
- **Engine**: Python deterministic discrete-event engine with ordered logical clocks
- **Deployment**: Multi-stage Dockerfile and Docker Compose

---

## 📦 Quick Start & Installation

### 1. Backend Setup

```bash
# Navigate to backend
cd backend

# Create virtual environment (Python 3.13)
python -m venv .venv
source .venv/bin/activate  # Or .\.venv\Scripts\activate on Windows

# Install dependencies
pip install -r requirements.txt

# Run database migrations
alembic upgrade head

# Start API server
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

### 2. Frontend Setup

```bash
# Navigate to frontend
cd frontend

# Install dependencies
npm install

# Start Vite development server
npm run dev
# App will be accessible at http://localhost:3000 (proxies /api to localhost:8000)
```

### 3. Docker Deployment

```bash
docker-compose up --build
# App is available at http://localhost:8000
```

---

## 🧪 Running Automated Tests

SyncSentry includes comprehensive test coverage for all synchronization properties:

```bash
cd backend
pytest tests/ -v
```

### Test Suite Coverage:
- `test_foundation.py`: Health checks, project CRUD, rule creation, dashboard metrics.
- `test_simulation_engine.py`:
  - **Demo 1**: Lost update under Naive LWW snapshot merging.
  - **Demo 2**: Negative inventory under Unsafe Additive merging.
  - **Demo 3a & 3b**: Validated transactional processing in both delivery orders.
  - **Demo 4**: Duplicate delivery handling with idempotency ledger.
  - **Demo 5**: Missing causal dependencies handling.
  - **Demo 6**: Exact deterministic replay verification.
  - Event lifecycle transition validation.
- `test_api_workflow.py`: Complete end-to-end user journey across all API endpoints.
- `test_ai_integration.py`: AI provider abstraction, Pydantic validation, and safe offline fallback.

---

## 🎯 Step-by-Step Hackathon Demonstration

Follow this sequence to reproduce the complete V3.1 Primary Demo:

1. **Open the Dashboard**: Navigate to `http://localhost:3000`.
2. **Select "Offline Inventory Manager"**: Click **"Load Offline Inventory Manager"** (Initial stock: 10 laptops).
3. **Inspect Discovered Rules**: Go to **Business Rules** tab to inspect the approved invariant: `Non-negative inventory (stock >= 0)`.
4. **Generate Conflict Scenario**: Go to **Scenario Generator** tab, select `Concurrent Sales Conflict`:
   - Device A sells 7 while offline.
   - Device B sells 5 while offline.
5. **Run Unsafe Strategy**: Go to **Simulations** tab, select `Unsafe Additive Merge` and click **"Run Simulation"**:
   - The engine simulates event interleavings.
   - Authoritative stock drops to `-2` (10 - 7 - 5).
   - Invariant engine flags a **CRITICAL** negative inventory violation!
6. **Inspect Event Timeline**: Observe the trace table showing the exact point of corruption.
7. **Replay Failure**: Click **"Exact Replay"** to verify that the failure is 100% reproducible with the identical execution trace.
8. **Fix with Validated Transactional Strategy**: Select `Validated Transactional Processing`:
   - Click **"Run Simulation"**.
   - Sale of 7 is **ACCEPTED** (stock becomes 3).
   - Sale of 5 is **REJECTED** with explicit reason: `Insufficient stock: requested 5, available 3`.
   - Final authoritative stock is `3`. All invariants are satisfied.
9. **Export Report**: Go to **Consistency Reports** tab and click **"Export Report (JSON)"** to download the reproducible artifact.

---

## 🔒 Security & Safe Execution

- **Archive Protection**: Strict ZIP member validation, rejection of traversal paths (`../`), absolute paths, symlinks, and archive bombs.
- **No Arbitrary Code Execution**: Invariants are evaluated via safe typed handlers, never `eval()` or `exec()`.
- **Server-Side AI Secrets**: All provider keys remain strictly on the backend.

---

## 📄 License
MIT License. Built for the 13TH PROTOCOL Hackathon 2026.

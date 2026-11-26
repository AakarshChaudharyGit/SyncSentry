# SyncSentry — API Contract Specification

> Authoritative API Request and Response Contracts for SyncSentry V3.1

All endpoints use JSON payloads (unless multipart/form-data for uploads) and return structured JSON responses.

Standard error response format for all 4xx/5xx responses:
```json
{
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable description of error",
    "details": []
  }
}
```

---

## 1. System & Health

### `GET /api/health`
- **Response `200 OK`**:
```json
{
  "status": "healthy",
  "version": "3.1.0",
  "database": "connected",
  "timestamp": "2026-11-26T20:00:00Z"
}
```

---

## 2. Projects & Uploads

### `POST /api/projects`
- **Request Body**:
```json
{
  "name": "Offline Inventory Manager",
  "description": "Sample offline-first inventory tracking system",
  "is_sample": true
}
```
- **Response `201 Created`**:
```json
{
  "id": "proj_123",
  "name": "Offline Inventory Manager",
  "description": "Sample offline-first inventory tracking system",
  "status": "created",
  "supported_languages": ["python"],
  "is_sample": true,
  "created_at": "2026-11-26T20:00:00Z",
  "updated_at": "2026-11-26T20:00:00Z"
}
```

### `GET /api/projects`
- **Response `200 OK`**:
```json
{
  "items": [
    {
      "id": "proj_123",
      "name": "Offline Inventory Manager",
      "description": "Sample offline-first inventory tracking system",
      "status": "analyzed",
      "supported_languages": ["python"],
      "is_sample": true,
      "source_file_count": 3,
      "rule_count": 2,
      "scenario_count": 4,
      "simulation_count": 6,
      "created_at": "2026-11-26T20:00:00Z",
      "updated_at": "2026-11-26T20:00:00Z"
    }
  ],
  "total": 1
}
```

### `GET /api/projects/{project_id}`
- **Response `200 OK`**: Project detail including source files, recent simulations, and status summary.

### `DELETE /api/projects/{project_id}`
- **Response `200 OK`**:
```json
{
  "message": "Project proj_123 and all associated data deleted successfully."
}
```

### `POST /api/projects/{project_id}/upload`
- **Content-Type**: `multipart/form-data`
- **Form Fields**: `file` (single file or ZIP archive)
- **Response `200 OK`**:
```json
{
  "project_id": "proj_123",
  "files_extracted": 3,
  "files": [
    {
      "id": "sf_1",
      "relative_path": "inventory.py",
      "language": "python",
      "file_size": 2048,
      "content_hash": "a1b2c3d4..."
    }
  ]
}
```

---

## 3. Code Analysis & Business Rules

### `POST /api/projects/{project_id}/analysis-runs`
- **Response `202 Accepted`**:
```json
{
  "id": "run_1",
  "project_id": "proj_123",
  "status": "completed",
  "summary": "Discovered 1 data model, 2 state modifications, 1 invariant candidate.",
  "started_at": "2026-11-26T20:00:00Z",
  "completed_at": "2026-11-26T20:00:01Z",
  "analyzer_version": "1.0.0"
}
```

### `GET /api/analysis-runs/{analysis_id}`
- **Response `200 OK`**: Full analysis run details with list of `AnalysisFinding` records.

### `GET /api/projects/{project_id}/rules`
- **Query Params**: `status` (optional: `suggested`, `approved`, `rejected`)
- **Response `200 OK`**:
```json
{
  "items": [
    {
      "id": "rule_1",
      "project_id": "proj_123",
      "name": "Non-negative inventory",
      "description": "Available stock must not be below zero.",
      "rule_type": "numeric_minimum",
      "entity": "Product",
      "parameters": { "field": "stock", "minimum": 0 },
      "evaluation_scope": "authoritative_state",
      "checkpoint": "after_commit",
      "severity": "critical",
      "source_type": "heuristic",
      "evidence": "inventory.py:15 update_stock()",
      "confidence": 0.95,
      "approval_status": "approved"
    }
  ]
}
```

### `POST /api/projects/{project_id}/rules`
- **Request Body**: New rule definition
- **Response `201 Created`**: Created rule

### `PUT /api/rules/{rule_id}`
- **Request Body**:
```json
{
  "approval_status": "approved",
  "name": "Non-negative stock",
  "parameters": { "field": "stock", "minimum": 0 }
}
```
- **Response `200 OK`**: Updated rule

### `DELETE /api/rules/{rule_id}`
- **Response `200 OK`**: Deleted rule acknowledgment

---

## 4. Scenarios

### `GET /api/projects/{project_id}/scenarios`
- **Response `200 OK`**: List of scenarios for the project.

### `POST /api/projects/{project_id}/scenarios`
- **Request Body**: Custom scenario payload.
- **Response `201 Created`**: Created scenario.

### `GET /api/scenarios/{scenario_id}`
- **Response `200 OK`**: Complete scenario definition with initial state, device definitions, and event schedules.

### `POST /api/projects/{project_id}/scenarios/generate`
- **Request Body**:
```json
{
  "template": "concurrent_sales_conflict",
  "parameters": {
    "initial_stock": 10,
    "device_a_sale": 7,
    "device_b_sale": 5,
    "network_delay_ms": 100
  }
}
```
- **Response `201 Created`**: Generated scenario.

---

## 5. Simulations & Replay

### `POST /api/scenarios/{scenario_id}/simulations`
- **Request Body**:
```json
{
  "strategy_id": "naive_lww",
  "random_seed": 42
}
```
- **Response `201 Created`**:
```json
{
  "id": "sim_1",
  "scenario_id": "scen_1",
  "status": "completed",
  "strategy_id": "naive_lww",
  "engine_version": "1.0.0",
  "strategy_version": "1.0.0",
  "random_seed": 42,
  "final_state": { "products": { "P101": { "stock": 5 } } },
  "violations": [
    {
      "rule_id": "rule_accounting",
      "severity": "critical",
      "violation_type": "lost_update",
      "description": "Device A sale of 7 laptops was lost due to snapshot overwrite."
    }
  ],
  "convergence_result": "converged_with_violations",
  "step_count": 8,
  "created_at": "2026-11-26T20:00:00Z",
  "completed_at": "2026-11-26T20:00:01Z"
}
```

### `GET /api/simulations/{simulation_id}`
- **Response `200 OK`**: Full simulation run details including violation list, convergence results, and snapshot summary.

### `GET /api/simulations/{simulation_id}/events`
- **Response `200 OK`**: Ordered trace of all steps and events executed during the simulation run:
```json
{
  "simulation_id": "sim_1",
  "trace": [
    {
      "step": 1,
      "logical_time": 0,
      "event_id": "evt_1",
      "operation_id": "op_sale_a",
      "device_id": "device_a",
      "action": "CREATE_LOCAL_OPERATION",
      "status": "LOCAL_PENDING",
      "details": { "delta": -7, "local_stock": 3 }
    }
  ]
}
```

### `POST /api/simulations/{simulation_id}/replay`
- **Request Body**:
```json
{
  "strategy_id": "naive_lww"
}
```
- **Response `201 Created`**: New simulation run linked via `replay_of_simulation_id`.

### `POST /api/simulations/{simulation_id}/compare`
- **Request Body**:
```json
{
  "compare_with_simulation_id": "sim_2"
}
```
- **Response `200 OK`**: Side-by-side comparison matrix of both simulation outcomes (final state, violations, accepted/rejected counts, convergence).

---

## 6. Reports & Dashboard

### `GET /api/projects/{project_id}/reports`
- **Response `200 OK`**: List of saved simulation reports.

### `GET /api/reports/{report_id}`
- **Response `200 OK`**: Full report JSON structure.

### `GET /api/reports/{report_id}/export?format=json`
- **Response `200 OK`**: File download or JSON payload.

### `GET /api/dashboard/stats`
- **Response `200 OK`**:
```json
{
  "total_projects": 3,
  "analyzed_projects": 3,
  "total_simulations": 12,
  "passed_simulations": 5,
  "failed_simulations": 7,
  "confirmed_violations": 8,
  "recent_activity": []
}
```

### `GET /api/settings` and `PUT /api/settings`
- Application configuration, default simulation seed, LLM provider settings (key masked).

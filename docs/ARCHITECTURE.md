# SyncSentry — Architecture Document

> Based on SyncSentry V3.1 Specification

---

## 1. System Overview

SyncSentry is a **developer tool for reproducible synchronization testing** in offline-first applications. It allows developers to upload their sync code, analyze it for patterns and anti-patterns, define business rules and scenarios, then run deterministic simulations to expose concurrency bugs, data-loss conditions, and consistency violations.

### Architecture Style: Modular Monolith

SyncSentry is built as a **modular monolith** — a single deployable unit with well-defined internal module boundaries. This provides the simplicity of a monolith for a developer tool while maintaining the separation of concerns needed for a complex simulation engine.

| Layer        | Technology            | Purpose                                   |
|--------------|-----------------------|-------------------------------------------|
| Frontend     | React + TypeScript    | Single-page application, dark theme UI    |
| Backend      | Python + FastAPI      | REST API, business logic, orchestration   |
| Database     | SQLite + SQLAlchemy   | Persistent storage, single-file database  |
| Sim Engine   | Python                | Deterministic discrete-event simulation   |
| AI Layer     | LLM Provider Abstraction | Rule suggestion, code analysis assistance |

### Component Diagram

```
┌─────────────────────────────────────────────────────────────────────┐
│                        SyncSentry Application                       │
│                                                                     │
│  ┌──────────────────────┐       ┌──────────────────────────────┐   │
│  │    React Frontend     │       │       FastAPI Backend         │   │
│  │                       │       │                               │   │
│  │  ┌────────────────┐  │  HTTP │  ┌─────────┐  ┌──────────┐  │   │
│  │  │  Pages/Routes   │  │◄────►│  │ API Layer│  │ Services │  │   │
│  │  │  - Dashboard    │  │  REST │  │ (thin)   │──►│ (logic)  │  │   │
│  │  │  - Projects     │  │       │  └─────────┘  └────┬─────┘  │   │
│  │  │  - Analysis     │  │       │                     │        │   │
│  │  │  - Rules        │  │       │  ┌─────────────────┼────┐   │   │
│  │  │  - Scenarios    │  │       │  │  Repositories    │    │   │   │
│  │  │  - Simulation   │  │       │  │  (data access)   │    │   │   │
│  │  │  - Investigation│  │       │  └──────────┬───────┘    │   │   │
│  │  │  - Reports      │  │       │             │            │   │   │
│  │  │  - Settings     │  │       │  ┌──────────▼───────┐    │   │   │
│  │  └────────────────┘  │       │  │   SQLAlchemy ORM  │    │   │   │
│  │                       │       │  │   + SQLite DB     │    │   │   │
│  │  ┌────────────────┐  │       │  └──────────────────┘    │   │   │
│  │  │  API Client     │  │       │                          │   │   │
│  │  │  State Mgmt     │  │       │  ┌──────────────────┐    │   │   │
│  │  │  Hooks          │  │       │  │ Simulation Engine │    │   │   │
│  │  └────────────────┘  │       │  │  ┌─────────────┐  │    │   │   │
│  └──────────────────────┘       │  │  │ Event Queue  │  │    │   │   │
│                                  │  │  │ Devices      │  │    │   │   │
│                                  │  │  │ Strategies   │  │    │   │   │
│                                  │  │  │ Invariants   │  │    │   │   │
│                                  │  │  │ Replay       │  │    │   │   │
│                                  │  │  └─────────────┘  │    │   │   │
│                                  │  └──────────────────┘    │   │   │
│                                  │                          │   │   │
│                                  │  ┌──────────────────┐    │   │   │
│                                  │  │  Code Analysis    │    │   │   │
│                                  │  │  (parser-based)   │    │   │   │
│                                  │  └──────────────────┘    │   │   │
│                                  │                          │   │   │
│                                  │  ┌──────────────────┐    │   │   │
│                                  │  │  AI Integration   │    │   │   │
│                                  │  │  (LLM abstraction)│    │   │   │
│                                  │  └──────────────────┘    │   │   │
│                                  └──────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────────┘
```

---

## 2. Backend Module Structure

```
backend/
  app/
    __init__.py
    main.py                # FastAPI app factory, middleware, CORS, lifespan
    api/                   # FastAPI route handlers (thin controllers)
      __init__.py
      health.py            # GET /api/health
      projects.py          # CRUD /api/projects
      uploads.py           # POST /api/projects/{id}/upload
      analysis.py          # Analysis runs and findings
      rules.py             # Business rule management
      scenarios.py         # Scenario CRUD and generation
      simulations.py       # Run, results, replay, compare
      reports.py           # Report listing, details, export
      dashboard.py         # Dashboard stats
      settings.py          # App settings
    core/                  # Config, security, dependencies
      __init__.py
      config.py            # Settings from env/file (Pydantic BaseSettings)
      security.py          # Upload validation, path traversal protection
      dependencies.py      # FastAPI dependency injection (db sessions, etc.)
      exceptions.py        # Custom exception classes and handlers
    database/              # SQLAlchemy engine, session, base
      __init__.py
      engine.py            # create_engine, connection URL
      session.py           # SessionLocal, get_db dependency
      base.py              # DeclarativeBase for all models
      migrations.py        # Schema creation / migration helpers
    models/                # SQLAlchemy ORM models
      __init__.py
      project.py           # Project model
      source_file.py       # SourceFile model
      analysis.py          # AnalysisRun, AnalysisFinding models
      business_rule.py     # BusinessRule model
      scenario.py          # Scenario model
      simulation.py        # SimulationRun, SimulationEvent models
      report.py            # Report model
    schemas/               # Pydantic request/response schemas
      __init__.py
      project.py           # ProjectCreate, ProjectResponse, ProjectList
      upload.py            # UploadResponse
      analysis.py          # AnalysisRunCreate, AnalysisRunResponse
      rule.py              # RuleCreate, RuleUpdate, RuleResponse
      scenario.py          # ScenarioCreate, ScenarioResponse, GenerateRequest
      simulation.py        # SimulationCreate, SimulationResponse, ReplayRequest
      report.py            # ReportResponse, ExportResponse
      dashboard.py         # DashboardStats
      settings.py          # SettingsResponse, SettingsUpdate
      common.py            # ErrorResponse, PaginationParams
    repositories/          # Database access layer
      __init__.py
      project_repo.py      # ProjectRepository
      source_file_repo.py  # SourceFileRepository
      analysis_repo.py     # AnalysisRunRepository, FindingRepository
      rule_repo.py         # BusinessRuleRepository
      scenario_repo.py     # ScenarioRepository
      simulation_repo.py   # SimulationRunRepository, EventRepository
      report_repo.py       # ReportRepository
    services/              # Business logic services
      __init__.py
      project_service.py   # Project lifecycle, cascade delete
      upload_service.py    # File validation, extraction, storage
      analysis_service.py  # Trigger analysis, collect findings
      rule_service.py      # Rule management, AI suggestion integration
      scenario_service.py  # Scenario creation, template generation
      simulation_service.py # Orchestrate simulation runs
      report_service.py    # Report generation and export
      dashboard_service.py # Aggregate dashboard metrics
      settings_service.py  # Settings read/write
    analysis/              # Code analysis (parser-based)
      __init__.py
      analyzer.py          # Main analysis orchestrator
      parsers/
        __init__.py
        python_parser.py   # Python AST-based analysis
        javascript_parser.py # JS/TS parser (tree-sitter or regex)
        swift_parser.py    # Swift parser
        kotlin_parser.py   # Kotlin parser
      patterns.py          # Sync pattern definitions
      findings.py          # Finding types and severity levels
    engine/                # Simulation engine
      __init__.py
      runner.py            # Main simulation loop orchestrator
      clock.py             # Logical clock implementation
      trace.py             # Execution trace recording
      events/              # Event model, lifecycle, queues
        __init__.py
        event.py           # Event dataclass with all fields
        lifecycle.py       # State machine for event lifecycle
        queue.py           # Priority queue with deterministic ordering
        idempotency.py     # Idempotency ledger
      devices/             # Device model, local state
        __init__.py
        device.py          # Device with local state store
        state.py           # Local state management
      strategies/          # Sync strategy implementations
        __init__.py
        base.py            # Abstract strategy interface
        lww.py             # Strategy 1: Naive Last-Writer-Wins
        additive.py        # Strategy 2: Unsafe Additive Merge
        transactional.py   # Strategy 3: Validated Transactional Processing
        idempotent.py      # Strategy 4: Idempotent Processing
      invariants/          # Rule evaluation engine
        __init__.py
        engine.py          # Invariant evaluation orchestrator
        rules.py           # Rule type implementations
        violations.py      # Violation record creation
      replay/              # Replay and comparison
        __init__.py
        replayer.py        # Replay engine
        comparator.py      # Strategy comparison engine
        versioning.py      # Version compatibility checks
    ai/                    # LLM provider abstraction
      __init__.py
      provider.py          # Abstract LLM provider interface
      openai_provider.py   # OpenAI implementation
      gemini_provider.py   # Google Gemini implementation
      structured.py        # Structured output parsing
      fallback.py          # Fallback chain logic
    tests/                 # pytest test suite
      __init__.py
      conftest.py          # Shared fixtures
      test_api/            # API endpoint tests
      test_services/       # Service layer tests
      test_engine/         # Simulation engine tests
      test_analysis/       # Code analysis tests
      test_invariants/     # Invariant engine tests
      test_replay/         # Replay tests
  requirements.txt         # Python dependencies
  pyproject.toml           # Project metadata
```

---

## 3. Frontend Module Structure

```
frontend/
  src/
    App.tsx                # Root component, router setup
    main.tsx               # Entry point, React render
    index.css              # Global styles, dark theme variables
    components/            # Shared UI components
      Button.tsx
      Card.tsx
      Modal.tsx
      DataTable.tsx
      StatusBadge.tsx
      FileUploader.tsx
      CodeViewer.tsx
      LoadingSpinner.tsx
      ErrorBoundary.tsx
      EmptyState.tsx
      Tooltip.tsx
    layouts/               # App layout (sidebar, topbar)
      AppLayout.tsx        # Main layout with sidebar + topbar
      Sidebar.tsx          # Navigation sidebar with module links
      Topbar.tsx           # Top bar with breadcrumbs, actions
    pages/                 # Route pages for each module
      DashboardPage.tsx    # Module 1: Dashboard
      ProjectsPage.tsx     # Module 2: Project list
      ProjectDetailPage.tsx # Module 3: Project detail
      AnalysisPage.tsx     # Module 4: Analysis results
      RulesPage.tsx        # Module 5: Business rules
      ScenariosPage.tsx    # Module 6: Scenarios
      SimulationPage.tsx   # Module 7: Simulation execution
      InvestigationPage.tsx # Module 8: Investigation (event explorer)
      ReportsPage.tsx      # Module 9: Reports
      SettingsPage.tsx     # Module 10: Settings
    features/              # Feature-specific components
      dashboard/
        StatsCards.tsx
        RecentActivity.tsx
      projects/
        ProjectCard.tsx
        CreateProjectModal.tsx
      analysis/
        FindingsList.tsx
        FindingDetail.tsx
        SeverityChart.tsx
      rules/
        RuleEditor.tsx
        RuleApprovalPanel.tsx
        AISuggestionCard.tsx
      scenarios/
        ScenarioBuilder.tsx
        TemplateSelector.tsx
        DeviceConfigurator.tsx
      simulation/
        SimulationControls.tsx
        EventTimeline.tsx
        StateViewer.tsx
        StrategyComparison.tsx
      investigation/
        EventExplorer.tsx
        ViolationList.tsx
        CausalGraph.tsx
      reports/
        ReportViewer.tsx
        ExportOptions.tsx
    services/              # API client
      api.ts               # Axios/fetch client, base URL, interceptors
      projectService.ts    # Project API calls
      uploadService.ts     # Upload API calls
      analysisService.ts   # Analysis API calls
      ruleService.ts       # Rule API calls
      scenarioService.ts   # Scenario API calls
      simulationService.ts # Simulation API calls
      reportService.ts     # Report API calls
      dashboardService.ts  # Dashboard API calls
      settingsService.ts   # Settings API calls
    hooks/                 # Custom React hooks
      useProjects.ts       # Project data fetching
      useAnalysis.ts       # Analysis data fetching
      useSimulation.ts     # Simulation state management
      useWebSocket.ts      # WebSocket connection (future)
      useLocalStorage.ts   # Persist UI preferences
    types/                 # TypeScript type definitions
      project.ts           # Project types
      analysis.ts          # Analysis types
      rule.ts              # Business rule types
      scenario.ts          # Scenario types
      simulation.ts        # Simulation types
      event.ts             # Event types
      report.ts            # Report types
      api.ts               # API response wrappers, error types
    utils/                 # Utility functions
      formatters.ts        # Date, number formatting
      validators.ts        # Client-side validation
      constants.ts         # App constants, route paths
  public/
    index.html
  package.json
  tsconfig.json
  vite.config.ts           # Vite bundler config
  tailwind.config.js       # Tailwind CSS config (dark theme)
```

---

## 4. Database Schema

### Entity-Relationship Diagram (Text)

```
┌─────────────┐       ┌──────────────┐       ┌───────────────┐
│   Project    │1────M│  SourceFile   │       │  AnalysisRun  │
│             │       │               │       │               │
│  id (PK)    │       │  id (PK)      │       │  id (PK)      │
│  name       │       │  project_id(FK)│      │  project_id(FK)│
│  description│       │  filename     │       │  status       │
│  created_at │       │  filepath     │       │  started_at   │
│  updated_at │       │  language     │       │  completed_at │
│             │       │  size_bytes   │       │  file_count   │
└──────┬──────┘       │  content_hash │       │  finding_count│
       │              │  uploaded_at  │       │  error_message│
       │              └───────────────┘       │  created_at   │
       │                                      └──────┬────────┘
       │                                             │1
       │                                             │
       │                                             M
       │                                      ┌──────────────────┐
       │                                      │ AnalysisFinding   │
       │                                      │                   │
       │                                      │  id (PK)          │
       │                                      │  analysis_run_id  │
       │                                      │  source_file_id   │
       │                                      │  finding_type     │
       │                                      │  severity         │
       │                                      │  title            │
       │                                      │  description      │
       │                                      │  line_number      │
       │                                      │  code_snippet     │
       │                                      │  suggestion       │
       │                                      │  created_at       │
       │                                      └──────────────────┘
       │
       │1       ┌──────────────┐
       ├──────M│ BusinessRule  │
       │        │              │
       │        │  id (PK)     │
       │        │  project_id  │
       │        │  rule_type   │
       │        │  name        │
       │        │  description │
       │        │  entity_type │
       │        │  field_name  │
       │        │  parameters  │
       │        │  source      │
       │        │  status      │
       │        │  created_at  │
       │        │  updated_at  │
       │        └──────────────┘
       │
       │1       ┌────────────────┐        ┌───────────────────┐
       ├──────M│   Scenario      │1─────M│  SimulationRun     │
       │        │                 │        │                    │
       │        │  id (PK)        │        │  id (PK)           │
       │        │  project_id(FK) │        │  scenario_id (FK)  │
       │        │  name           │        │  strategy          │
       │        │  description    │        │  status            │
       │        │  device_count   │        │  random_seed       │
       │        │  entity_types   │        │  engine_version    │
       │        │  initial_state  │        │  strategy_version  │
       │        │  event_sequence │        │  schema_version    │
       │        │  template_id    │        │  total_events      │
       │        │  created_at     │        │  violations_count  │
       │        │  updated_at     │        │  convergence_result│
       │        └────────────────┘        │  execution_time_ms │
       │                                   │  execution_trace   │
       │                                   │  replay_of_id (FK) │
       │                                   │  started_at        │
       │                                   │  completed_at      │
       │                                   │  created_at        │
       │                                   └────────┬──────────┘
       │                                            │1
       │                                            │
       │                                            M
       │                                   ┌───────────────────┐
       │                                   │ SimulationEvent    │
       │                                   │                    │
       │                                   │  id (PK)           │
       │                                   │  simulation_run_id │
       │                                   │  event_id          │
       │                                   │  operation_id      │
       │                                   │  device_id         │
       │                                   │  entity_type       │
       │                                   │  entity_id         │
       │                                   │  operation_type    │
       │                                   │  payload (JSON)    │
       │                                   │  base_version      │
       │                                   │  logical_clock     │
       │                                   │  causal_deps (JSON)│
       │                                   │  schema_version    │
       │                                   │  lifecycle_state   │
       │                                   │  outcome           │
       │                                   │  violation_ids     │
       │                                   │  sequence_number   │
       │                                   │  created_at        │
       │                                   └───────────────────┘
       │
       │1       ┌──────────────┐
       └──────M│    Report     │
                │              │
                │  id (PK)     │
                │  project_id  │
                │  sim_run_id  │
                │  report_type │
                │  title       │
                │  content(JSON)│
                │  created_at  │
                └──────────────┘
```

### Complete Table Definitions

#### Table: `projects`

| Column       | Type         | Constraints                     |
|-------------|-------------|----------------------------------|
| id          | TEXT (UUID)  | PRIMARY KEY                      |
| name        | TEXT         | NOT NULL, max 200 chars          |
| description | TEXT         | NULLABLE, max 2000 chars         |
| created_at  | DATETIME     | NOT NULL, DEFAULT CURRENT_TIMESTAMP |
| updated_at  | DATETIME     | NOT NULL, DEFAULT CURRENT_TIMESTAMP, auto-update |

- **Indexes**: `ix_projects_created_at` on `created_at`
- **Deletion policy**: CASCADE — deleting a project deletes all related source files, analysis runs, findings, rules, scenarios, simulation runs, events, and reports.

#### Table: `source_files`

| Column       | Type         | Constraints                     |
|-------------|-------------|----------------------------------|
| id          | TEXT (UUID)  | PRIMARY KEY                      |
| project_id  | TEXT (UUID)  | NOT NULL, FK → projects.id ON DELETE CASCADE |
| filename    | TEXT         | NOT NULL                         |
| filepath    | TEXT         | NOT NULL (relative path within upload) |
| language    | TEXT         | NULLABLE (detected language)     |
| size_bytes  | INTEGER      | NOT NULL                         |
| content_hash| TEXT         | NOT NULL (SHA-256)               |
| uploaded_at | DATETIME     | NOT NULL, DEFAULT CURRENT_TIMESTAMP |

- **Indexes**: `ix_source_files_project_id` on `project_id`
- **Unique constraint**: (`project_id`, `filepath`)

#### Table: `analysis_runs`

| Column        | Type         | Constraints                     |
|--------------|-------------|----------------------------------|
| id           | TEXT (UUID)  | PRIMARY KEY                      |
| project_id   | TEXT (UUID)  | NOT NULL, FK → projects.id ON DELETE CASCADE |
| status       | TEXT         | NOT NULL, one of: `pending`, `running`, `completed`, `failed` |
| started_at   | DATETIME     | NULLABLE                         |
| completed_at | DATETIME     | NULLABLE                         |
| file_count   | INTEGER      | NOT NULL, DEFAULT 0              |
| finding_count| INTEGER      | NOT NULL, DEFAULT 0              |
| error_message| TEXT         | NULLABLE                         |
| created_at   | DATETIME     | NOT NULL, DEFAULT CURRENT_TIMESTAMP |

- **Indexes**: `ix_analysis_runs_project_id` on `project_id`; `ix_analysis_runs_status` on `status`

#### Table: `analysis_findings`

| Column          | Type         | Constraints                     |
|----------------|-------------|----------------------------------|
| id             | TEXT (UUID)  | PRIMARY KEY                      |
| analysis_run_id| TEXT (UUID)  | NOT NULL, FK → analysis_runs.id ON DELETE CASCADE |
| source_file_id | TEXT (UUID)  | NULLABLE, FK → source_files.id ON DELETE SET NULL |
| finding_type   | TEXT         | NOT NULL (e.g., `sync_pattern`, `anti_pattern`, `race_condition`) |
| severity       | TEXT         | NOT NULL, one of: `info`, `warning`, `error`, `critical` |
| title          | TEXT         | NOT NULL                         |
| description    | TEXT         | NOT NULL                         |
| line_number    | INTEGER      | NULLABLE                         |
| code_snippet   | TEXT         | NULLABLE                         |
| suggestion     | TEXT         | NULLABLE                         |
| created_at     | DATETIME     | NOT NULL, DEFAULT CURRENT_TIMESTAMP |

- **Indexes**: `ix_analysis_findings_run_id` on `analysis_run_id`; `ix_analysis_findings_severity` on `severity`

#### Table: `business_rules`

| Column      | Type         | Constraints                     |
|------------|-------------|----------------------------------|
| id         | TEXT (UUID)  | PRIMARY KEY                      |
| project_id | TEXT (UUID)  | NOT NULL, FK → projects.id ON DELETE CASCADE |
| rule_type  | TEXT         | NOT NULL, one of: `numeric_minimum`, `numeric_maximum`, `non_negative`, `unique_identifier`, `required_field`, `allowed_transition`, `exactly_once`, `referential_integrity`, `custom_comparison` |
| name       | TEXT         | NOT NULL, max 200 chars          |
| description| TEXT         | NULLABLE                         |
| entity_type| TEXT         | NOT NULL (e.g., `inventory_item`) |
| field_name | TEXT         | NULLABLE (target field for the rule) |
| parameters | TEXT (JSON)  | NOT NULL, DEFAULT '{}' (rule-specific params) |
| source     | TEXT         | NOT NULL, one of: `manual`, `ai_suggested`, `analysis_derived` |
| status     | TEXT         | NOT NULL, one of: `draft`, `approved`, `rejected`, DEFAULT `draft` |
| created_at | DATETIME     | NOT NULL, DEFAULT CURRENT_TIMESTAMP |
| updated_at | DATETIME     | NOT NULL, DEFAULT CURRENT_TIMESTAMP, auto-update |

- **Indexes**: `ix_business_rules_project_id` on `project_id`; `ix_business_rules_status` on `status`

#### Table: `scenarios`

| Column          | Type         | Constraints                     |
|----------------|-------------|----------------------------------|
| id             | TEXT (UUID)  | PRIMARY KEY                      |
| project_id     | TEXT (UUID)  | NOT NULL, FK → projects.id ON DELETE CASCADE |
| name           | TEXT         | NOT NULL, max 200 chars          |
| description    | TEXT         | NULLABLE                         |
| device_count   | INTEGER      | NOT NULL, min 2                  |
| entity_types   | TEXT (JSON)  | NOT NULL (list of entity type strings) |
| initial_state  | TEXT (JSON)  | NOT NULL (initial entities per device) |
| event_sequence | TEXT (JSON)  | NOT NULL (ordered list of event descriptors) |
| template_id    | TEXT         | NULLABLE (reference to template used) |
| created_at     | DATETIME     | NOT NULL, DEFAULT CURRENT_TIMESTAMP |
| updated_at     | DATETIME     | NOT NULL, DEFAULT CURRENT_TIMESTAMP, auto-update |

- **Indexes**: `ix_scenarios_project_id` on `project_id`

#### Table: `simulation_runs`

| Column              | Type         | Constraints                     |
|--------------------|-------------|----------------------------------|
| id                 | TEXT (UUID)  | PRIMARY KEY                      |
| scenario_id        | TEXT (UUID)  | NOT NULL, FK → scenarios.id ON DELETE CASCADE |
| strategy           | TEXT         | NOT NULL, one of: `lww`, `additive`, `transactional`, `idempotent` |
| status             | TEXT         | NOT NULL, one of: `pending`, `running`, `completed`, `failed` |
| random_seed        | INTEGER      | NOT NULL (for deterministic replay) |
| engine_version     | TEXT         | NOT NULL                         |
| strategy_version   | TEXT         | NOT NULL                         |
| schema_version     | TEXT         | NOT NULL                         |
| total_events       | INTEGER      | NOT NULL, DEFAULT 0              |
| violations_count   | INTEGER      | NOT NULL, DEFAULT 0              |
| convergence_result | TEXT         | NULLABLE, one of: `converged`, `diverged`, `non_convergent` |
| execution_time_ms  | INTEGER      | NULLABLE                         |
| execution_trace    | TEXT (JSON)  | NULLABLE (complete execution trace for replay) |
| replay_of_id       | TEXT (UUID)  | NULLABLE, FK → simulation_runs.id ON DELETE SET NULL |
| started_at         | DATETIME     | NULLABLE                         |
| completed_at       | DATETIME     | NULLABLE                         |
| created_at         | DATETIME     | NOT NULL, DEFAULT CURRENT_TIMESTAMP |

- **Indexes**: `ix_simulation_runs_scenario_id` on `scenario_id`; `ix_simulation_runs_strategy` on `strategy`; `ix_simulation_runs_status` on `status`; `ix_simulation_runs_replay_of_id` on `replay_of_id`

#### Table: `simulation_events`

| Column              | Type         | Constraints                     |
|--------------------|-------------|----------------------------------|
| id                 | TEXT (UUID)  | PRIMARY KEY (database row ID)    |
| simulation_run_id  | TEXT (UUID)  | NOT NULL, FK → simulation_runs.id ON DELETE CASCADE |
| event_id           | TEXT (UUID)  | NOT NULL (globally unique event identity) |
| operation_id       | TEXT (UUID)  | NOT NULL (groups retries of same user action) |
| device_id          | TEXT         | NOT NULL                         |
| entity_type        | TEXT         | NOT NULL                         |
| entity_id          | TEXT         | NOT NULL                         |
| operation_type     | TEXT         | NOT NULL (e.g., `create`, `update`, `delete`) |
| payload            | TEXT (JSON)  | NOT NULL (operation data)        |
| base_version       | INTEGER      | NOT NULL (version the operation was based on) |
| logical_clock      | INTEGER      | NOT NULL                         |
| causal_dependencies| TEXT (JSON)  | NOT NULL, DEFAULT '[]' (list of event_ids) |
| schema_version     | TEXT         | NOT NULL                         |
| lifecycle_state    | TEXT         | NOT NULL (current lifecycle state) |
| outcome            | TEXT         | NULLABLE (accepted, rejected, etc.) |
| violation_ids      | TEXT (JSON)  | NULLABLE (references to violations triggered) |
| sequence_number    | INTEGER      | NOT NULL (ordering within simulation) |
| created_at         | DATETIME     | NOT NULL, DEFAULT CURRENT_TIMESTAMP |

- **Indexes**: `ix_simulation_events_run_id` on `simulation_run_id`; `ix_simulation_events_event_id` on `event_id`; `ix_simulation_events_sequence` on (`simulation_run_id`, `sequence_number`); `ix_simulation_events_device` on (`simulation_run_id`, `device_id`)
- **Unique constraint**: (`simulation_run_id`, `event_id`) — enforces event uniqueness within a simulation

#### Table: `reports`

| Column          | Type         | Constraints                     |
|----------------|-------------|----------------------------------|
| id             | TEXT (UUID)  | PRIMARY KEY                      |
| project_id     | TEXT (UUID)  | NOT NULL, FK → projects.id ON DELETE CASCADE |
| simulation_run_id | TEXT (UUID) | NULLABLE, FK → simulation_runs.id ON DELETE SET NULL |
| report_type    | TEXT         | NOT NULL, one of: `simulation_summary`, `comparison`, `analysis_summary`, `full_project` |
| title          | TEXT         | NOT NULL                         |
| content        | TEXT (JSON)  | NOT NULL (structured report data) |
| created_at     | DATETIME     | NOT NULL, DEFAULT CURRENT_TIMESTAMP |

- **Indexes**: `ix_reports_project_id` on `project_id`

### Foreign Key Relationships and Cascade Rules

| Parent Table      | Child Table        | FK Column          | ON DELETE    |
|-------------------|--------------------|---------------------|-------------|
| projects          | source_files       | project_id          | CASCADE     |
| projects          | analysis_runs      | project_id          | CASCADE     |
| projects          | business_rules     | project_id          | CASCADE     |
| projects          | scenarios          | project_id          | CASCADE     |
| projects          | reports            | project_id          | CASCADE     |
| analysis_runs     | analysis_findings  | analysis_run_id     | CASCADE     |
| source_files      | analysis_findings  | source_file_id      | SET NULL    |
| scenarios         | simulation_runs    | scenario_id         | CASCADE     |
| simulation_runs   | simulation_events  | simulation_run_id   | CASCADE     |
| simulation_runs   | simulation_runs    | replay_of_id        | SET NULL    |
| simulation_runs   | reports            | simulation_run_id   | SET NULL    |

### Deletion Policy

- **Project deletion** cascades through the entire object graph: source files, analysis runs (and their findings), business rules, scenarios (and their simulation runs and events), and reports.
- **Self-referential FK** (`replay_of_id`): SET NULL — deleting an original simulation does not delete its replays; replays become standalone.
- **Report simulation FK**: SET NULL — deleting a simulation does not delete the report; the report retains its content but loses the live link.

---

## 5. Event Model Design

### Event Structure

Every event in SyncSentry carries the following fields:

```python
@dataclass
class SimEvent:
    event_id: str           # UUID - globally unique identity for THIS delivery
    operation_id: str       # UUID - groups all retries/redeliveries of the same user action
    device_id: str          # Which device originated this operation
    entity_type: str        # e.g., "inventory_item", "order"
    entity_id: str          # Which specific entity is affected
    operation_type: str     # "create", "update", "delete"
    payload: dict           # Operation-specific data (field changes, etc.)
    base_version: int       # The version of the entity the operation was based on
    logical_clock: int      # Lamport-style logical clock value
    causal_dependencies: list[str]  # List of event_ids this event depends on
    schema_version: str     # Schema version for payload format
    created_at: str         # ISO 8601 timestamp
```

### event_id vs operation_id

This is a critical distinction in the SyncSentry event model:

| Concept        | `event_id`                                  | `operation_id`                                 |
|----------------|---------------------------------------------|------------------------------------------------|
| **Uniqueness** | Unique per delivery attempt                 | Shared across all retries of the same operation|
| **Purpose**    | Identify a specific event in the trace      | Enable idempotency — detect duplicate operations|
| **Generated**  | New UUID for each event instance            | Same UUID reused when retrying a failed op     |
| **Used by**    | Event queue, trace, causal dependencies     | Idempotency ledger                             |

**Example**: User taps "Add Item" on Device A. The app generates `operation_id = "op-123"`. On first delivery, `event_id = "evt-456"`. If delivery fails and retries, the retry gets `event_id = "evt-789"` but keeps `operation_id = "op-123"`. The idempotency ledger sees `op-123` has already been processed and skips it.

### Event Lifecycle States

```
CREATED → LOCAL_PENDING → DELIVERED → RECEIVED → PROCESSING → ACCEPTED → APPLIED
                                                             → REJECTED
                                                             → ACCEPTED → RECONCILED
```

| State          | Description                                                 |
|----------------|-------------------------------------------------------------|
| `CREATED`      | Event constructed on originating device                     |
| `LOCAL_PENDING`| Event applied optimistically to local state, waiting sync   |
| `DELIVERED`    | Event placed into the simulation's global event queue       |
| `RECEIVED`     | Event dequeued by the simulation engine for processing      |
| `PROCESSING`   | Strategy is evaluating the event                            |
| `ACCEPTED`     | Strategy accepted the event (validation passed)             |
| `REJECTED`     | Strategy rejected the event (validation failed)             |
| `APPLIED`      | Event applied to authoritative state                        |
| `RECONCILED`   | Conflicting local state reconciled after authoritative decision |

### Valid State Transitions

```
CREATED       → LOCAL_PENDING
LOCAL_PENDING → DELIVERED
DELIVERED     → RECEIVED
RECEIVED      → PROCESSING
PROCESSING    → ACCEPTED
PROCESSING    → REJECTED
ACCEPTED      → APPLIED
APPLIED       → RECONCILED
```

**Invalid transitions**: No backward transitions. No skipping states. `REJECTED` is terminal. `RECONCILED` is terminal. `APPLIED` without `RECONCILED` is terminal (no conflict existed).

### Idempotency Ledger

The idempotency ledger tracks which `operation_id` values have been processed:

```python
@dataclass
class IdempotencyRecord:
    operation_id: str       # The operation being tracked
    event_id: str           # The event_id that first processed this operation
    outcome: str            # "accepted" or "rejected"
    processed_at: str       # When the operation was processed
```

**Ledger rules**:
1. Before processing an event, check if its `operation_id` exists in the ledger.
2. If found, skip processing and return the recorded outcome.
3. If not found, process the event and record the outcome.
4. The ledger is per-simulation-run (reset for each new simulation).

### Duplicate Delivery Handling

1. **Detection**: Duplicate detected when `operation_id` already exists in the idempotency ledger.
2. **Action**: Skip processing entirely; return the previously recorded outcome.
3. **Trace**: Record the duplicate delivery in the execution trace with lifecycle state noting it was a duplicate.
4. **Count**: Duplicate events do NOT count toward `total_events` in the simulation run.

### Retry Policy

| Parameter            | Value                           |
|----------------------|---------------------------------|
| Max retries          | Configurable per scenario (default: 3) |
| New event_id         | Yes — each retry gets a unique event_id |
| Same operation_id    | Yes — retries share the original operation_id |
| Retry scheduling     | Re-enqueue with incremented logical clock |
| Retry after          | Configurable delay in logical time units |

---

## 6. Simulation Engine Design

### Discrete-Event Simulation Loop

```
INITIALIZE:
  1. Create devices from scenario.device_count
  2. Load initial_state into each device
  3. Load event_sequence from scenario into event queue
  4. Initialize random seed from simulation_run.random_seed
  5. Initialize logical clock to 0
  6. Begin execution trace recording

MAIN LOOP:
  while event_queue is not empty:
    1. Dequeue next event (by ordering rules)
    2. Advance logical clock
    3. Transition event: DELIVERED → RECEIVED → PROCESSING
    4. Load current authoritative state for event.entity_id
    5. Invoke strategy.process_event(event, authoritative_state, device_state)
    6. Record strategy outcome (ACCEPTED/REJECTED)
    7. If ACCEPTED:
       a. Apply state change to authoritative state
       b. Transition event: ACCEPTED → APPLIED
       c. Notify all devices of authoritative update
       d. Reconcile local states → RECONCILED where needed
    8. If REJECTED:
       a. Transition event: PROCESSING → REJECTED
       b. Record rejection reason
    9. Run invariant checks at configured checkpoints
    10. Record step in execution trace

FINALIZE:
  1. Run final invariant evaluation (quiescence checkpoint)
  2. Determine convergence result
  3. Record final state of all devices + authoritative state
  4. Persist execution trace
  5. Update simulation_run with results
```

### Event Scheduling and Ordering

Events are dequeued from the priority queue using a **deterministic composite ordering key**:

```
ORDER BY:
  1. logical_clock ASC       — lowest logical time first
  2. priority ASC            — lower number = higher priority (default: 5)
  3. sequence_number ASC     — insertion order within same clock+priority
  4. event_id ASC            — final tiebreaker (lexicographic UUID)
```

This guarantees **exactly one valid ordering** for any set of events, ensuring deterministic execution regardless of platform or runtime.

### Device Model

```python
@dataclass
class Device:
    device_id: str
    local_state: dict[str, dict]    # entity_id → entity state (optimistic)
    logical_clock: int              # Device's local logical clock
    pending_operations: list[str]   # operation_ids not yet confirmed
    event_log: list[str]            # event_ids originated by this device
```

Each device maintains its own **optimistic local state** — the state that the user of this device would see. This may diverge temporarily from the authoritative state, which is the key behavior SyncSentry exposes.

### Authoritative State Management

```python
class AuthoritativeState:
    """Single source of truth maintained by the simulation engine."""
    entities: dict[str, dict]       # entity_id → confirmed entity state
    version_map: dict[str, int]     # entity_id → current version number
    history: list[StateChange]      # ordered log of all applied changes
```

- **Version increments** on every accepted write.
- **Conflict detection** compares `event.base_version` against `version_map[entity_id]`.
- **State is immutable** outside of strategy-approved mutations.

### Execution Trace Recording

Every step of the simulation is recorded in the execution trace:

```python
@dataclass
class TraceEntry:
    step_number: int
    logical_clock: int
    event_id: str
    operation_id: str
    device_id: str
    entity_id: str
    operation_type: str
    lifecycle_before: str
    lifecycle_after: str
    outcome: str                     # accepted, rejected, duplicate, etc.
    state_before: dict               # entity state before this step
    state_after: dict                # entity state after this step
    violations: list[str]            # violation IDs triggered at this step
    authoritative_state_snapshot: dict  # full authoritative state (optional, at checkpoints)
```

### Deterministic Execution Guarantees

SyncSentry guarantees that given the same inputs, the simulation produces **identical outputs**:

1. **Deterministic ordering**: Composite ordering key eliminates all ambiguity.
2. **Seeded randomness**: All random decisions use `random_seed` from the simulation run. No use of system time or external entropy.
3. **No external I/O**: The simulation engine makes zero network calls, reads no external files, and uses no threads or async during execution.
4. **Immutable inputs**: The scenario's `initial_state` and `event_sequence` are deep-copied before execution begins.
5. **Reproducibility test**: Running the same scenario + strategy + seed must produce byte-identical `execution_trace`.

### Random Seed Handling

- If the user provides a `random_seed`, use it directly.
- If not provided, generate one using `secrets.randbelow(2**32)` and **record it** in the `simulation_run`.
- All strategy internals that need randomness (e.g., tie-breaking in additive merge) must use a `random.Random(seed)` instance, **never** `random.random()` or `random.randint()` directly.

---

## 7. Synchronization Strategy Interface

### Common Interface

All strategies implement a common abstract interface:

```python
from abc import ABC, abstractmethod

class SyncStrategy(ABC):
    """Base class for all synchronization strategies."""

    @abstractmethod
    def process_event(
        self,
        event: SimEvent,
        authoritative_state: dict,
        device_states: dict[str, dict],
        version_map: dict[str, int],
    ) -> StrategyResult:
        """Main entry point. Receives event + current state, returns outcome."""
        ...

    @abstractmethod
    def resolve_conflict(
        self,
        event: SimEvent,
        current_state: dict,
        current_version: int,
    ) -> ConflictResolution:
        """Called when base_version != current version. Strategy decides."""
        ...

    @abstractmethod
    def validate_operation(
        self,
        event: SimEvent,
        current_state: dict | None,
    ) -> ValidationResult:
        """Validate the operation before applying. Can reject."""
        ...

    @abstractmethod
    def apply_operation(
        self,
        event: SimEvent,
        current_state: dict | None,
    ) -> dict:
        """Apply the event's payload to produce new state. Must be pure."""
        ...

    @abstractmethod
    def produce_outcome(
        self,
        event: SimEvent,
        new_state: dict,
        conflict_resolution: ConflictResolution | None,
        validation: ValidationResult,
    ) -> StrategyResult:
        """Produce the final outcome record."""
        ...
```

### Common Result Structure

```python
@dataclass
class StrategyResult:
    outcome: str               # "accepted" or "rejected"
    new_state: dict | None     # Updated entity state (None if rejected)
    new_version: int | None    # Incremented version (None if rejected)
    conflict_detected: bool    # Whether a version conflict was found
    conflict_resolution: str | None  # How conflict was resolved (if any)
    rejection_reason: str | None     # Why rejected (if rejected)
    side_effects: list[dict]   # Additional events to enqueue (if any)
    metadata: dict             # Strategy-specific metadata
```

### Strategy 1: Naive Last-Writer-Wins (LWW)

**Behavior**: Always accepts the latest write. Conflicts are resolved by blindly overwriting with the incoming event's payload.

| Aspect              | Detail                                      |
|---------------------|---------------------------------------------|
| `resolve_conflict`  | Always overwrites — incoming event wins      |
| `validate_operation`| Always passes — no validation               |
| `apply_operation`   | Full replacement of entity state with payload|
| Conflict detection  | Logs conflict but does not prevent overwrite |
| Data loss risk      | **HIGH** — silent overwrites, no merge       |
| Use case            | Demonstrates why naive sync is dangerous     |

### Strategy 2: Unsafe Additive Merge

**Behavior**: Attempts to merge concurrent changes by combining fields. Does NOT validate business rules.

| Aspect              | Detail                                       |
|---------------------|----------------------------------------------|
| `resolve_conflict`  | Field-level merge — combine non-overlapping fields |
| `validate_operation`| Minimal — checks entity exists for update/delete |
| `apply_operation`   | Merge payload fields into existing state     |
| Conflict detection  | Detects field-level conflicts                |
| Data loss risk      | **MEDIUM** — merges may produce invalid state |
| Use case            | Shows why merge without validation is unsafe  |

**Merge rules**:
- Non-overlapping fields: both values kept
- Overlapping numeric fields: additive (sum deltas)
- Overlapping string fields: last writer wins within the merge
- Delete + Update conflict: delete wins

### Strategy 3: Validated Transactional Processing

**Behavior**: Full validation before applying. Rejects operations that would violate business rules. Version-checked.

| Aspect              | Detail                                        |
|---------------------|-----------------------------------------------|
| `resolve_conflict`  | **Reject** — stale base_version means rejection|
| `validate_operation`| Full validation against business rules         |
| `apply_operation`   | Apply only after validation passes             |
| Conflict detection  | Strict version check                           |
| Data loss risk      | **LOW** — but high rejection rate under concurrency |
| Use case            | Shows strict correctness at the cost of availability |

### Strategy 4: Idempotent Processing (Reusable Capability)

**Behavior**: Extends any base strategy with idempotency. Checks the idempotency ledger before processing. Handles duplicate deliveries.

| Aspect              | Detail                                              |
|---------------------|-----------------------------------------------------|
| `resolve_conflict`  | Delegates to wrapped strategy                        |
| `validate_operation`| Check idempotency ledger first, then delegate        |
| `apply_operation`   | Record in ledger, then delegate                      |
| Duplicate handling  | Return cached result from ledger                     |
| Data loss risk      | Same as wrapped strategy                             |
| Use case            | Shows how idempotency is a reusable layer, not a strategy |

**Implementation**: Decorator/wrapper pattern — `IdempotentStrategy(base_strategy)` wraps any other strategy.

---

## 8. Invariant Engine Design

### Supported Rule Types

| Rule Type               | Description                                              | Parameters                                |
|--------------------------|----------------------------------------------------------|-------------------------------------------|
| `numeric_minimum`        | Field value must be ≥ minimum                           | `field`, `minimum`                        |
| `numeric_maximum`        | Field value must be ≤ maximum                           | `field`, `maximum`                        |
| `non_negative`           | Field value must be ≥ 0                                 | `field`                                   |
| `unique_identifier`      | Field value must be unique across all entities of type   | `field`                                   |
| `required_field`         | Field must be present and non-null                      | `field`                                   |
| `allowed_transition`     | Field can only change between allowed value pairs        | `field`, `transitions` (list of [from, to]) |
| `exactly_once`           | An operation type must occur exactly once per entity     | `operation_type`                          |
| `referential_integrity`  | Referenced entity must exist                             | `reference_field`, `target_entity_type`   |
| `custom_comparison`      | Compare field values using a custom expression           | `expression`, `fields`                    |

### Rule Definition Structure

```python
@dataclass
class InvariantRule:
    rule_id: str            # References business_rules.id
    rule_type: str           # One of the supported types above
    name: str
    entity_type: str         # Which entity type this rule applies to
    field_name: str | None   # Target field (None for entity-level rules)
    parameters: dict         # Rule-type-specific parameters
    enabled: bool            # Whether to evaluate this rule
```

### Evaluation Scopes and Checkpoints

Invariants are evaluated at these checkpoints during simulation:

| Checkpoint              | When                                        | Scope                     |
|-------------------------|---------------------------------------------|---------------------------|
| **Post-event**          | After each event is processed               | Affected entity only      |
| **Post-sync-round**     | After all events at a logical clock tick     | All entities              |
| **Quiescence**          | When event queue is empty (simulation ends)  | All entities, all devices |
| **On-demand**           | When explicitly requested during investigation | Specified scope          |

**Evaluation scope**:
- **Entity scope**: Evaluate rules against one entity's state
- **Collection scope**: Evaluate rules across all entities of a type (e.g., uniqueness)
- **Cross-device scope**: Compare entity state across all devices (convergence check)

### Violation Record Structure

```python
@dataclass
class Violation:
    violation_id: str        # UUID
    rule_id: str             # Which rule was violated
    rule_type: str           # Type of the violated rule
    rule_name: str           # Human-readable rule name
    entity_type: str         # Affected entity type
    entity_id: str           # Affected entity ID
    field_name: str | None   # Affected field (if applicable)
    expected: str            # What the rule expected
    actual: str              # What was found
    event_id: str | None     # Which event triggered this violation
    checkpoint: str          # When the violation was detected
    device_id: str | None    # Which device's state violated (if device-specific)
    severity: str            # "error" or "warning"
    timestamp: str           # When detected (logical time)
```

### Safe Evaluation (No eval/exec)

The invariant engine **MUST NOT** use Python's `eval()`, `exec()`, or `compile()` for evaluating rules. Instead:

1. **Numeric rules**: Direct comparison operators (`>=`, `<=`, `==`, `!=`)
2. **String rules**: Python string methods (`is not None`, `len() > 0`)
3. **Transition rules**: Lookup table of allowed `(from_value, to_value)` pairs
4. **Custom comparison**: A restricted expression parser that supports only:
   - Field references (dot notation)
   - Arithmetic operators (`+`, `-`, `*`, `/`)
   - Comparison operators (`>`, `<`, `>=`, `<=`, `==`, `!=`)
   - Logical operators (`and`, `or`, `not`)
   - Parentheses for grouping
   - Numeric and string literals
   - **NO function calls, imports, attribute access beyond fields, or arbitrary code**

---

## 9. Replay and Versioning Design

### What Gets Persisted for Replay

The following data is stored in `simulation_runs.execution_trace` (JSON) to enable replay:

```python
@dataclass
class ReplayData:
    # Input snapshot (frozen at simulation time)
    scenario_snapshot: dict          # Complete scenario definition
    initial_state_snapshot: dict     # Initial state for all devices
    event_sequence_snapshot: list    # Ordered event descriptors
    rules_snapshot: list[dict]       # Business rules active at sim time
    random_seed: int                 # Seed used

    # Version info
    engine_version: str              # e.g., "1.0.0"
    strategy_version: str            # e.g., "lww-1.0", "transactional-1.2"
    schema_version: str              # e.g., "1.0"

    # Execution trace
    trace_entries: list[TraceEntry]  # Complete ordered trace
    final_authoritative_state: dict  # State at quiescence
    final_device_states: dict        # Per-device state at quiescence
    violations: list[Violation]      # All violations detected
    convergence_result: str          # converged / diverged / non_convergent
```

### Exact Replay vs Compatibility Replay

| Mode                  | Description                                           | When Used                          |
|-----------------------|-------------------------------------------------------|-------------------------------------|
| **Exact Replay**      | Reproduce the identical execution trace, bit for bit  | Verify determinism, debug specific step |
| **Compatibility Replay** | Re-run with updated engine/strategy but same inputs | Test new strategy version on old scenario |

**Exact Replay**:
- Uses the original `random_seed`, `engine_version`, `strategy_version`, `schema_version`
- Asserts that the new trace is identical to the stored trace
- Any divergence is a **determinism violation** bug

**Compatibility Replay**:
- Uses the original scenario and event sequence
- Uses the **current** engine and strategy versions
- Produces a new execution trace (may differ from original)
- Result is a new `SimulationRun` linked to the original via `replay_of_id`

### Version Tracking

```python
# Version triple stored on every SimulationRun
engine_version: str      # Version of the simulation engine code
strategy_version: str    # Version of the strategy implementation
schema_version: str      # Version of the event/state schema format
```

**Version compatibility rules**:
- Same `engine_version` + same `strategy_version` + same `schema_version` → exact replay MUST produce identical results
- Different `engine_version` or `strategy_version` → compatibility replay; results may differ
- Different `schema_version` → requires schema migration before replay

### Replay Creates New SimulationRun

Replay always creates a **new** `SimulationRun` row:

```
Original Run (id: "run-001")
    ↓ replay
New Run (id: "run-002", replay_of_id: "run-001")
```

- The original run is **never modified**.
- The new run stores its own `execution_trace`, `violations`, and `convergence_result`.
- The UI can show side-by-side comparison of original vs replay.
- If the original is deleted, `replay_of_id` is set to NULL (SET NULL cascade).

---

## 10. Data Flow

### Complete Data Flow Diagram

```
┌──────────┐     ┌──────────┐     ┌──────────────┐     ┌───────────────┐
│          │     │          │     │              │     │               │
│ Project  │────►│  Upload  │────►│   Analysis   │────►│   Findings    │
│ Creation │     │  Files   │     │  (parser)    │     │ (patterns,    │
│          │     │  (.py,   │     │              │     │  anti-patterns)│
└──────────┘     │  .js,    │     └──────────────┘     └───────┬───────┘
                 │  .zip)   │                                   │
                 └──────────┘                                   ▼
                                                       ┌───────────────┐
                                                       │ Business Rules│
                                                       │ (manual +     │
                                                       │  AI suggested │
                                                       │  + analysis   │
                                                       │  derived)     │
                                                       └───────┬───────┘
                                                               │
                                                               ▼
                                                       ┌───────────────┐
                                                       │   Scenarios   │
                                                       │ (devices,     │
                                                       │  initial state│
                                                       │  events)      │
                                                       └───────┬───────┘
                                                               │
                                                               ▼
                                                       ┌───────────────┐
                                                       │  Simulation   │
                                                       │  Engine       │
                                                       │  (strategy +  │
                                                       │   events)     │
                                                       └───────┬───────┘
                                                               │
                                              ┌────────────────┼────────────────┐
                                              ▼                ▼                ▼
                                     ┌──────────────┐ ┌──────────────┐ ┌──────────────┐
                                     │   Events     │ │  Invariant   │ │  Violations  │
                                     │  (lifecycle  │ │  Checks      │ │  (rule       │
                                     │   trace)     │ │  (per-event, │ │   breaches)  │
                                     └──────────────┘ │   quiescence)│ └──────┬───────┘
                                                      └──────────────┘        │
                                                                              ▼
                                                                     ┌──────────────┐
                                                                     │Investigation │
                                                                     │(event viewer,│
                                                                     │ state diff,  │
                                                                     │ causal graph)│
                                                                     └──────┬───────┘
                                                                            │
                                                               ┌────────────┼──────────┐
                                                               ▼                       ▼
                                                      ┌──────────────┐        ┌──────────────┐
                                                      │   Replay     │        │    Report    │
                                                      │ (exact or    │        │ (summary,    │
                                                      │  compat.)    │        │  comparison, │
                                                      └──────────────┘        │  export)     │
                                                                              └──────────────┘
```

### Linear Flow Summary

```
Project → Upload → Analysis → Findings → Business Rules → Scenarios
  → Simulation → Events → Invariant Checks → Violations
  → Investigation → Replay → Report
```

---

## 11. Security Boundaries

### Upload Validation Pipeline

```
File received
  │
  ├─ Check file size ≤ max upload size (configurable, default 50MB)
  │
  ├─ Check file extension whitelist: .py, .js, .ts, .swift, .kt, .java, .zip
  │
  ├─ If ZIP:
  │   ├─ Check uncompressed size ≤ max (prevent zip bombs)
  │   ├─ Check entry count ≤ max (prevent path exhaustion)
  │   ├─ Validate no path traversal in entry names (no "..", no absolute paths)
  │   ├─ Extract to isolated temp directory
  │   └─ Apply per-file validation to each extracted file
  │
  ├─ Compute content_hash (SHA-256) for deduplication
  │
  └─ Store validated file in project-scoped storage directory
```

### Safe Archive Extraction

- **No symlink following**: Extracted files must not be symlinks.
- **Path traversal protection**: All extracted paths are verified to be within the target directory. Any path containing `..` or starting with `/` is rejected.
- **Zip bomb detection**: Track total uncompressed bytes; abort if exceeding limit.
- **Entry count limit**: Maximum number of entries in a ZIP (default: 500).

### No Code Execution

**SyncSentry never executes uploaded user code.** All analysis is performed via:
- **AST parsing** (Python `ast` module for `.py` files)
- **Tree-sitter or regex-based** parsing for other languages
- **Pattern matching** against known sync patterns

This is a critical security boundary — the simulation engine simulates *sync behavior described by events*, not the actual user code.

### Safe Invariant Evaluation

- No `eval()`, `exec()`, or `compile()`
- Custom comparison expressions are parsed by a restricted expression evaluator
- Only field references, arithmetic, comparison, and logical operators are allowed
- No function calls, no imports, no attribute access beyond field names

### Backend-Only Secrets

- LLM API keys are stored in backend configuration only
- API keys are never sent to the frontend
- Settings endpoint exposes whether AI is *configured* (boolean) but not the keys
- Environment variables or `.env` file for secret storage (never committed)

### Input Validation

- All API inputs validated by Pydantic schemas with strict types
- String length limits enforced at schema level
- UUID format validation for all ID fields
- JSON payload size limits
- SQL injection prevented by SQLAlchemy parameterized queries

---

## 12. Consistency Model

### Key Definitions

| Term                       | Definition                                                                                |
|----------------------------|-------------------------------------------------------------------------------------------|
| **Temporary Divergence**   | Devices have different local states because events haven't propagated yet. This is **expected** in offline-first systems and is NOT a bug. |
| **Consistency Violation**  | A business rule is violated in the authoritative state after all events at a checkpoint have been processed. This IS a bug in the sync strategy. |
| **Non-Convergence**        | Devices fail to reach identical local states even after all events have been delivered and processed. This is a **critical** bug. |

### Consistency Checkpoints

Invariant evaluation occurs at defined checkpoints:

| Checkpoint           | Trigger                                       | What is checked                       |
|----------------------|-----------------------------------------------|---------------------------------------|
| **Post-event**       | After each event is applied to auth. state    | Rules on the affected entity          |
| **Post-tick**        | After all events at a logical clock tick      | All entity rules, collection rules    |
| **Quiescence**       | Event queue is empty                          | All rules + convergence check         |

### Quiescence Definition

The system reaches **quiescence** when:

1. The event queue is **empty** (no pending events).
2. No retries are scheduled.
3. All pending event lifecycles have reached a terminal state (`APPLIED`, `REJECTED`, or `RECONCILED`).

At quiescence, the simulation engine performs:
- Final invariant evaluation across all entities and all devices
- **Convergence check**: Compare every device's local state against the authoritative state
- Record the `convergence_result`:
  - `converged` — all device states match authoritative state
  - `diverged` — at least one device has temporary divergence (some events not fully reconciled — but this should not happen at quiescence, so it may indicate a bug)
  - `non_convergent` — devices have irreconcilable differences

### When Invariants Are Evaluated

```
Event processed
  ├── Post-event check: rules for affected entity
  │
  ├── If all events at this logical clock are done:
  │   └── Post-tick check: all entity rules + collection rules
  │
  └── If event queue is now empty:
      └── Quiescence check: ALL rules + convergence + cross-device comparison
```

Violations detected at any checkpoint are recorded and linked to the triggering event. Early violations do NOT stop the simulation — all events are processed to completion so the full picture of violations is captured.

---

## Appendix: Technology Choices

| Component          | Technology         | Rationale                                |
|--------------------|--------------------|------------------------------------------|
| Backend framework  | FastAPI            | Async-ready, Pydantic integration, auto OpenAPI docs |
| ORM                | SQLAlchemy 2.0     | Mature, flexible, excellent SQLite support |
| Database           | SQLite             | Zero-config, single-file, perfect for dev tool |
| Frontend framework | React 18+          | Component model, hooks, large ecosystem   |
| Frontend build     | Vite               | Fast HMR, TypeScript support             |
| Styling            | Tailwind CSS       | Utility-first, dark theme support         |
| State management   | React hooks + context | Simple, sufficient for this app scale  |
| Testing            | pytest             | Standard Python testing                   |
| API client         | Axios or fetch     | HTTP client with interceptors             |

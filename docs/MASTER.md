# SyncSentry V3.1 — Master Specification Summary

## Product Vision

**SyncSentry** is a developer tool for **reproducible synchronization testing** in offline-first applications. It provides a controlled environment to simulate, observe, replay, and validate the behavior of distributed data synchronization — exposing subtle bugs like lost updates, phantom conflicts, and silent data corruption that only manifest under specific timing and ordering conditions.

**Tagline:** *"Make sync bugs reproducible, visible, and fixable."*

## Core Problem

Offline-first applications must reconcile divergent state across replicas after periods of disconnection. Traditional testing cannot reliably reproduce the precise interleaving of events that triggers synchronization failures. SyncSentry fills this gap by providing deterministic simulation of sync scenarios with full observability.

## Key Priorities (Ordered)

1. **Correctness** — Every synchronization outcome must be explainable and verifiable against declared invariants
2. **Reproducibility** — Any scenario that produces a failure must be exactly replayable from its execution trace
3. **Observability** — The full lifecycle of every event (creation → delivery → processing → outcome) must be visible and queryable
4. **Developer Experience** — The tool must be approachable for developers unfamiliar with CRDT theory or formal verification
5. **Extensibility** — New sync strategies, invariant rules, and demo scenarios must be pluggable without modifying core engine code

## V3.1 Specification Sections Overview

| Section | Topic | Summary |
|---------|-------|---------|
| §5 | Event Model | event_id/operation_id separation, lifecycle states (created→queued→delivered→processed→confirmed/failed), duplicate handling via idempotency ledger, causal dependencies, retry policy with exponential backoff |
| §6 | Consistency Model | Defines temporary divergence (acceptable) vs. consistency violation (bug). Quiescence detection triggers convergence checks. All replicas must converge to identical state after quiescence. |
| §7 | Synchronization Strategies | Four built-in strategies: Last-Writer-Wins (LWW), Unsafe Additive Merge, Validated Transactional Merge, Idempotent Processing. Each with defined conflict resolution semantics. |
| §8 | Simulation Engine | Deterministic execution with seeded PRNG. Event scheduling with configurable delays, reordering, and duplication. Full execution trace capture for every simulation run. |
| §9 | Replay System | Exact replay (bit-identical re-execution) and compatibility replay (same logical outcome, different version). Version tracking for trace format evolution. |
| §10 | Inventory Demo | Primary demonstration scenario — a shared inventory system. Demo A: basic conflict. Demo B: concurrent stock adjustments with invariant violations. Demo C: multi-node partition and recovery. Additional scenarios for edge cases. |
| §11 | Invariant Engine | Rule types: quantity constraints, referential integrity, custom predicates. Continuous evaluation during simulation. Violation records with full context (which event, which rule, what state). |
| §12 | Code Analysis | Static analysis of sync-related code. Parser support for target languages. Finding types: potential race, missing conflict handler, unprotected write. Known limitations documented. |
| §13 | AI Integration | Provider abstraction layer (OpenAI, Anthropic, local models). Structured output parsing. Automatic fallback chain on provider failure. Used for analysis suggestions and natural-language invariant descriptions. |
| §14 | Application Modules | 10 core modules: (1) Event Store, (2) Sync Engine, (3) Strategy Manager, (4) Invariant Engine, (5) Replay Controller, (6) Simulation Runner, (7) Code Analyzer, (8) AI Service, (9) API Gateway, (10) Frontend Shell |
| §15 | Frontend | Dark theme, sidebar navigation, real-time event stream visualization. Integration rules: all state via API, no direct DB access from frontend, WebSocket for live updates. |
| §16 | API Contract | RESTful endpoints for all operations. Standardized error responses with error codes, messages, and recovery hints. Versioned API (v1). |
| §17 | Security | Upload validation (file type, size limits, content scanning). Path traversal protection on all file operations. No secrets in client-accessible responses. |
| §18 | Testing Requirements | Unit tests for all strategy implementations. Integration tests for end-to-end sync scenarios. Replay determinism tests. Invariant evaluation correctness tests. API contract tests. |
| §19 | Demo Sequence | Full guided demo: setup → create scenario → run simulation → observe divergence → trigger convergence → verify invariants → replay for confirmation |

## Demo Workflow (High-Level)

```
1. Developer defines an inventory scenario with 3 nodes
2. Nodes go offline and make conflicting stock adjustments
3. SyncSentry simulates reconnection with configurable event ordering
4. Invariant engine detects "stock went negative" violation
5. Developer switches strategy from LWW to Validated Transactional
6. Re-run shows violation prevented, with full event trace
7. Replay confirms identical outcome on repeated execution
8. Execution trace exported for CI integration
```

## Architecture Overview

```
┌─────────────────────────────────────────────────┐
│                 Frontend Shell                   │
│          (Dark Theme, Sidebar, WebSocket)        │
├─────────────────────────────────────────────────┤
│                  API Gateway (v1)                │
├──────┬──────┬──────┬──────┬──────┬──────────────┤
│Event │Sync  │Strat │Invar │Replay│  Simulation  │
│Store │Engine│Mgr   │Engine│Ctrl  │   Runner     │
├──────┴──────┴──────┴──────┴──────┴──────────────┤
│  Code Analyzer  │  AI Service  │  Database(s)   │
└─────────────────┴──────────────┴────────────────┘
```

## Technology Stack (Expected)

- **Backend:** Python (FastAPI)
- **Frontend:** React/TypeScript with dark theme
- **Database:** PostgreSQL + SQLAlchemy
- **Real-time:** WebSocket for live event streams
- **Containerization:** Docker + Docker Compose
- **AI:** Provider-abstracted (OpenAI/Anthropic/local)
- **Testing:** pytest, React Testing Library
- **Version Control:** Git with conventional commits

---

*This document is a living summary. Refer to the full V3.1 specification for normative requirements.*

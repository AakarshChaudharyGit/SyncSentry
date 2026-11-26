# SyncSentry — Requirements Traceability Matrix

> **Specification Version:** V3.1  
> **Status Key:** ⬜ NOT STARTED | 🟡 IN PROGRESS | ✅ COMPLETE | N/A Not Applicable  
> **Convention:** Implementation and Tests columns use planned locations (to be updated as code is written)

---

## Event Model (§5)

| Req ID | Requirement | V3.1 Section | Implementation | Tests | Status |
|--------|-------------|-------------|----------------|-------|--------|
| EVT-001 | event_id uniquely identifies each event instance | §5.1 | `src/models/event.py` — Event.event_id (UUID) | `tests/unit/test_event_model.py::test_event_id_uniqueness` | ⬜ NOT STARTED |
| EVT-002 | operation_id groups related events for idempotency | §5.1 | `src/models/event.py` — Event.operation_id | `tests/unit/test_event_model.py::test_operation_id_grouping` | ⬜ NOT STARTED |
| EVT-003 | event_id and operation_id are distinct identifiers | §5.1 | `src/schemas/event.py` — separate fields, separate generation | `tests/unit/test_event_model.py::test_id_separation` | ⬜ NOT STARTED |
| EVT-004 | Lifecycle states: created→queued→delivered→processed→confirmed/failed | §5.2 | `src/models/event.py` — LifecycleState enum, state machine | `tests/unit/test_event_lifecycle.py::test_valid_transitions` | ⬜ NOT STARTED |
| EVT-005 | Invalid lifecycle state transitions are rejected | §5.2 | `src/services/event_store.py` — transition validation | `tests/unit/test_event_lifecycle.py::test_invalid_transitions` | ⬜ NOT STARTED |
| EVT-006 | Lifecycle state history is tracked | §5.2 | `src/models/event.py` — EventStateHistory table | `tests/unit/test_event_lifecycle.py::test_state_history_recorded` | ⬜ NOT STARTED |
| EVT-007 | Duplicate events detected by operation_id via idempotency ledger | §5.3 | `src/services/idempotency.py` — IdempotencyLedger | `tests/unit/test_idempotency.py::test_duplicate_detection` | ⬜ NOT STARTED |
| EVT-008 | Duplicate delivery returns original result without re-processing | §5.3 | `src/services/idempotency.py` — cached result lookup | `tests/unit/test_idempotency.py::test_duplicate_returns_cached` | ⬜ NOT STARTED |
| EVT-009 | Idempotency ledger is persisted to database | §5.3 | `src/models/idempotency.py` — IdempotencyRecord model | `tests/integration/test_idempotency_persistence.py` | ⬜ NOT STARTED |
| EVT-010 | Causal dependencies declared per event | §5.4 | `src/models/event.py` — Event.causal_dependencies (list of event_ids) | `tests/unit/test_causal_deps.py::test_dependency_declaration` | ⬜ NOT STARTED |
| EVT-011 | Event delivery respects causal ordering | §5.4 | `src/services/sync_engine.py` — causal ordering enforcement | `tests/unit/test_causal_deps.py::test_causal_order_enforced` | ⬜ NOT STARTED |
| EVT-012 | Out-of-order events queued until dependencies met | §5.4 | `src/services/sync_engine.py` — dependency wait queue | `tests/unit/test_causal_deps.py::test_out_of_order_queuing` | ⬜ NOT STARTED |
| EVT-013 | Retry policy with exponential backoff on failure | §5.5 | `src/services/retry.py` — RetryPolicy class | `tests/unit/test_retry.py::test_exponential_backoff` | ⬜ NOT STARTED |
| EVT-014 | Configurable max retries, base delay, multiplier, jitter | §5.5 | `src/services/retry.py` — RetryConfig | `tests/unit/test_retry.py::test_config_parameters` | ⬜ NOT STARTED |
| EVT-015 | Events marked failed after max retries exhausted | §5.5 | `src/services/retry.py` — terminal failure transition | `tests/unit/test_retry.py::test_max_retries_exhaustion` | ⬜ NOT STARTED |

---

## Consistency Model (§6)

| Req ID | Requirement | V3.1 Section | Implementation | Tests | Status |
|--------|-------------|-------------|----------------|-------|--------|
| CON-001 | Temporary divergence is acceptable during sync | §6.1 | `src/services/consistency.py` — DivergenceType enum | `tests/unit/test_consistency.py::test_temporary_divergence_allowed` | ⬜ NOT STARTED |
| CON-002 | Consistency violation (permanent divergence) is a bug | §6.1 | `src/services/consistency.py` — violation detection | `tests/unit/test_consistency.py::test_violation_detected` | ⬜ NOT STARTED |
| CON-003 | Quiescence detection: no events in-flight, all replicas idle | §6.2 | `src/services/sync_engine.py` — quiescence_check() | `tests/unit/test_quiescence.py::test_quiescence_detection` | ⬜ NOT STARTED |
| CON-004 | Convergence check triggered after quiescence | §6.2 | `src/services/sync_engine.py` — post-quiescence convergence | `tests/unit/test_quiescence.py::test_convergence_after_quiescence` | ⬜ NOT STARTED |
| CON-005 | All replicas must converge to identical state after quiescence | §6.3 | `src/services/consistency.py` — state_comparison() | `tests/integration/test_convergence.py::test_all_replicas_identical` | ⬜ NOT STARTED |
| CON-006 | Divergence report includes per-replica state diff | §6.3 | `src/services/consistency.py` — DivergenceReport | `tests/unit/test_consistency.py::test_divergence_report_detail` | ⬜ NOT STARTED |

---

## Synchronization Strategies (§7)

| Req ID | Requirement | V3.1 Section | Implementation | Tests | Status |
|--------|-------------|-------------|----------------|-------|--------|
| STR-001 | Last-Writer-Wins (LWW) strategy implementation | §7.1 | `src/engine/strategies/lww.py` | `tests/unit/test_strategy_lww.py` | ⬜ NOT STARTED |
| STR-002 | LWW tie-breaking deterministically defined | §7.1 | `src/engine/strategies/lww.py` — tie_break() | `tests/unit/test_strategy_lww.py::test_tie_breaking` | ⬜ NOT STARTED |
| STR-003 | Unsafe Additive Merge strategy implementation | §7.2 | `src/engine/strategies/additive.py` | `tests/unit/test_strategy_additive.py` | ⬜ NOT STARTED |
| STR-004 | Additive merge applies all changes without validation | §7.2 | `src/engine/strategies/additive.py` — merge() | `tests/unit/test_strategy_additive.py::test_no_validation` | ⬜ NOT STARTED |
| STR-005 | Validated Transactional Merge strategy implementation | §7.3 | `src/engine/strategies/transactional.py` | `tests/unit/test_strategy_transactional.py` | ⬜ NOT STARTED |
| STR-006 | Transactional merge validates against invariants before applying | §7.3 | `src/engine/strategies/transactional.py` — validate_and_apply() | `tests/unit/test_strategy_transactional.py::test_invariant_check` | ⬜ NOT STARTED |
| STR-007 | Transactional merge rolls back on invariant violation | §7.3 | `src/engine/strategies/transactional.py` — rollback() | `tests/unit/test_strategy_transactional.py::test_rollback_on_violation` | ⬜ NOT STARTED |
| STR-008 | Idempotent Processing strategy implementation | §7.4 | `src/engine/strategies/idempotent.py` | `tests/unit/test_strategy_idempotent.py` | ⬜ NOT STARTED |
| STR-009 | Idempotent processing is duplicate-safe | §7.4 | `src/engine/strategies/idempotent.py` — apply() | `tests/unit/test_strategy_idempotent.py::test_duplicate_safe` | ⬜ NOT STARTED |
| STR-010 | Strategy Manager registers strategies by name | §7.5 | `src/engine/strategy_manager.py` — register() | `tests/unit/test_strategy_manager.py::test_registration` | ⬜ NOT STARTED |
| STR-011 | Strategy Manager selects strategy per simulation config | §7.5 | `src/engine/strategy_manager.py` — select() | `tests/unit/test_strategy_manager.py::test_selection` | ⬜ NOT STARTED |

---

## Simulation Engine (§8)

| Req ID | Requirement | V3.1 Section | Implementation | Tests | Status |
|--------|-------------|-------------|----------------|-------|--------|
| SIM-001 | Deterministic execution with seeded PRNG | §8.1 | `src/engine/simulation.py` — SimulationRunner (seed param) | `tests/unit/test_simulation.py::test_deterministic_seed` | ⬜ NOT STARTED |
| SIM-002 | Same seed produces identical event ordering | §8.1 | `src/engine/simulation.py` — PRNG-driven scheduling | `tests/unit/test_simulation.py::test_seed_reproducibility` | ⬜ NOT STARTED |
| SIM-003 | Configurable event delivery delays | §8.2 | `src/engine/simulation.py` — delay_config | `tests/unit/test_simulation.py::test_configurable_delays` | ⬜ NOT STARTED |
| SIM-004 | Configurable event reordering | §8.2 | `src/engine/simulation.py` — reorder_config | `tests/unit/test_simulation.py::test_event_reordering` | ⬜ NOT STARTED |
| SIM-005 | Configurable event duplication injection | §8.2 | `src/engine/simulation.py` — duplication_config | `tests/unit/test_simulation.py::test_event_duplication` | ⬜ NOT STARTED |
| SIM-006 | Full execution trace captured for every run | §8.3 | `src/engine/trace.py` — ExecutionTrace | `tests/unit/test_trace.py::test_trace_completeness` | ⬜ NOT STARTED |
| SIM-007 | Trace includes all events, states, and decisions | §8.3 | `src/engine/trace.py` — TraceEntry with event/state/decision | `tests/unit/test_trace.py::test_trace_content` | ⬜ NOT STARTED |
| SIM-008 | Trace is serializable and persistable | §8.3 | `src/engine/trace.py` — serialize()/deserialize() | `tests/unit/test_trace.py::test_trace_serialization` | ⬜ NOT STARTED |

---

## Replay System (§9)

| Req ID | Requirement | V3.1 Section | Implementation | Tests | Status |
|--------|-------------|-------------|----------------|-------|--------|
| RPL-001 | Exact replay: bit-identical re-execution from trace | §9.1 | `src/engine/replay.py` — exact_replay() | `tests/unit/test_replay.py::test_exact_replay_identical` | ⬜ NOT STARTED |
| RPL-002 | Exact replay determinism verification via hash comparison | §9.1 | `src/engine/replay.py` — verify_determinism() | `tests/unit/test_replay.py::test_determinism_hash` | ⬜ NOT STARTED |
| RPL-003 | Compatibility replay: same logical outcome, different version | §9.2 | `src/engine/replay.py` — compatibility_replay() | `tests/unit/test_replay.py::test_compatibility_replay` | ⬜ NOT STARTED |
| RPL-004 | Trace format version tracking | §9.3 | `src/engine/trace.py` — TraceVersion | `tests/unit/test_trace.py::test_version_tracking` | ⬜ NOT STARTED |
| RPL-005 | Version migration between trace formats | §9.3 | `src/engine/trace.py` — migrate_trace() | `tests/unit/test_trace.py::test_version_migration` | ⬜ NOT STARTED |

---

## Inventory Demo (§10)

| Req ID | Requirement | V3.1 Section | Implementation | Tests | Status |
|--------|-------------|-------------|----------------|-------|--------|
| DEM-001 | Demo A: basic two-node conflict with resolution | §10.1 | `src/demos/inventory.py` — demo_a() | `tests/integration/test_demo.py::test_demo_a` | ⬜ NOT STARTED |
| DEM-002 | Demo B: concurrent stock adjustments with invariant violation | §10.2 | `src/demos/inventory.py` — demo_b() | `tests/integration/test_demo.py::test_demo_b` | ⬜ NOT STARTED |
| DEM-003 | Demo C: multi-node partition and recovery with convergence | §10.3 | `src/demos/inventory.py` — demo_c() | `tests/integration/test_demo.py::test_demo_c` | ⬜ NOT STARTED |
| DEM-004 | Additional edge case scenarios documented and runnable | §10.4 | `src/demos/inventory.py` — additional scenarios | `tests/integration/test_demo.py::test_edge_cases` | ⬜ NOT STARTED |
| DEM-005 | Demo scenarios are pre-loadable with one action | §10 | `src/demos/loader.py` — load_demo() | `tests/integration/test_demo.py::test_demo_loading` | ⬜ NOT STARTED |

---

## Invariant Engine (§11)

| Req ID | Requirement | V3.1 Section | Implementation | Tests | Status |
|--------|-------------|-------------|----------------|-------|--------|
| INV-001 | Quantity constraint rule type | §11.1 | `src/engine/invariants/quantity.py` | `tests/unit/test_invariant_quantity.py` | ⬜ NOT STARTED |
| INV-002 | Referential integrity rule type | §11.1 | `src/engine/invariants/referential.py` | `tests/unit/test_invariant_referential.py` | ⬜ NOT STARTED |
| INV-003 | Custom predicate rule type | §11.1 | `src/engine/invariants/custom.py` | `tests/unit/test_invariant_custom.py` | ⬜ NOT STARTED |
| INV-004 | Continuous evaluation during simulation | §11.2 | `src/engine/invariant_engine.py` — evaluate_continuous() | `tests/unit/test_invariant_engine.py::test_continuous_eval` | ⬜ NOT STARTED |
| INV-005 | Violation records with full context | §11.3 | `src/models/violation.py` — ViolationRecord | `tests/unit/test_invariant_engine.py::test_violation_context` | ⬜ NOT STARTED |
| INV-006 | Violation records include: event, rule, state before/after, timestamp | §11.3 | `src/models/violation.py` — all context fields | `tests/unit/test_invariant_engine.py::test_violation_fields` | ⬜ NOT STARTED |
| INV-007 | Violations are persisted and queryable | §11.3 | `src/services/invariant_service.py` — query violations | `tests/integration/test_invariant_persistence.py` | ⬜ NOT STARTED |

---

## Code Analysis (§12)

| Req ID | Requirement | V3.1 Section | Implementation | Tests | Status |
|--------|-------------|-------------|----------------|-------|--------|
| CDA-001 | Parser support for target languages (Python minimum) | §12.1 | `src/analysis/parsers/python_parser.py` | `tests/unit/test_parser_python.py` | ⬜ NOT STARTED |
| CDA-002 | Finding type: potential race condition | §12.2 | `src/analysis/findings.py` — FindingType.POTENTIAL_RACE | `tests/unit/test_findings.py::test_potential_race` | ⬜ NOT STARTED |
| CDA-003 | Finding type: missing conflict handler | §12.2 | `src/analysis/findings.py` — FindingType.MISSING_CONFLICT_HANDLER | `tests/unit/test_findings.py::test_missing_handler` | ⬜ NOT STARTED |
| CDA-004 | Finding type: unprotected write | §12.2 | `src/analysis/findings.py` — FindingType.UNPROTECTED_WRITE | `tests/unit/test_findings.py::test_unprotected_write` | ⬜ NOT STARTED |
| CDA-005 | Known limitations documented | §12.3 | `docs/code_analysis_limitations.md` | N/A (documentation) | ⬜ NOT STARTED |
| CDA-006 | Findings include source location (file, line, column) | §12.2 | `src/analysis/findings.py` — SourceLocation | `tests/unit/test_findings.py::test_source_location` | ⬜ NOT STARTED |

---

## AI Integration (§13)

| Req ID | Requirement | V3.1 Section | Implementation | Tests | Status |
|--------|-------------|-------------|----------------|-------|--------|
| AI-001 | Provider abstraction layer supporting multiple providers | §13.1 | `src/ai/provider.py` — AIProvider abstract class | `tests/unit/test_ai_provider.py::test_abstraction` | ⬜ NOT STARTED |
| AI-002 | OpenAI provider implementation | §13.1 | `src/ai/providers/openai.py` | `tests/unit/test_ai_openai.py` | ⬜ NOT STARTED |
| AI-003 | Anthropic provider implementation | §13.1 | `src/ai/providers/anthropic.py` | `tests/unit/test_ai_anthropic.py` | ⬜ NOT STARTED |
| AI-004 | Local model provider support | §13.1 | `src/ai/providers/local.py` | `tests/unit/test_ai_local.py` | ⬜ NOT STARTED |
| AI-005 | Structured output parsing from AI responses | §13.2 | `src/ai/output_parser.py` — parse_structured() | `tests/unit/test_ai_output.py::test_structured_parsing` | ⬜ NOT STARTED |
| AI-006 | Validation of AI output against expected schema | §13.2 | `src/ai/output_parser.py` — validate_output() | `tests/unit/test_ai_output.py::test_output_validation` | ⬜ NOT STARTED |
| AI-007 | Automatic fallback chain on provider failure | §13.3 | `src/ai/fallback.py` — FallbackChain | `tests/unit/test_ai_fallback.py::test_fallback_chain` | ⬜ NOT STARTED |
| AI-008 | Configurable fallback chain order | §13.3 | `src/ai/fallback.py` — chain configuration | `tests/unit/test_ai_fallback.py::test_chain_config` | ⬜ NOT STARTED |
| AI-009 | Logging of fallback events | §13.3 | `src/ai/fallback.py` — fallback event logging | `tests/unit/test_ai_fallback.py::test_fallback_logging` | ⬜ NOT STARTED |

---

## Application Modules (§14)

| Req ID | Requirement | V3.1 Section | Implementation | Tests | Status |
|--------|-------------|-------------|----------------|-------|--------|
| MOD-001 | Module 1: Event Store — event persistence and retrieval | §14.1 | `src/services/event_store.py` | `tests/unit/test_event_store.py` | ⬜ NOT STARTED |
| MOD-002 | Module 2: Sync Engine — event delivery orchestration | §14.2 | `src/services/sync_engine.py` | `tests/unit/test_sync_engine.py` | ⬜ NOT STARTED |
| MOD-003 | Module 3: Strategy Manager — strategy registration and selection | §14.3 | `src/engine/strategy_manager.py` | `tests/unit/test_strategy_manager.py` | ⬜ NOT STARTED |
| MOD-004 | Module 4: Invariant Engine — rule evaluation and violation tracking | §14.4 | `src/engine/invariant_engine.py` | `tests/unit/test_invariant_engine.py` | ⬜ NOT STARTED |
| MOD-005 | Module 5: Replay Controller — exact and compatibility replay | §14.5 | `src/engine/replay.py` | `tests/unit/test_replay.py` | ⬜ NOT STARTED |
| MOD-006 | Module 6: Simulation Runner — deterministic simulation execution | §14.6 | `src/engine/simulation.py` | `tests/unit/test_simulation.py` | ⬜ NOT STARTED |
| MOD-007 | Module 7: Code Analyzer — static analysis of sync code | §14.7 | `src/analysis/analyzer.py` | `tests/unit/test_analyzer.py` | ⬜ NOT STARTED |
| MOD-008 | Module 8: AI Service — provider-abstracted AI integration | §14.8 | `src/ai/service.py` | `tests/unit/test_ai_service.py` | ⬜ NOT STARTED |
| MOD-009 | Module 9: API Gateway — REST endpoints and WebSocket | §14.9 | `src/api/` (all route modules) | `tests/integration/test_api.py` | ⬜ NOT STARTED |
| MOD-010 | Module 10: Frontend Shell — UI with dark theme and sidebar | §14.10 | `frontend/src/` | `frontend/tests/` | ⬜ NOT STARTED |
| MOD-011 | All 10 modules connected via dependency injection | §14 | `src/main.py` — DI container setup | `tests/integration/test_module_wiring.py` | ⬜ NOT STARTED |
| MOD-012 | No circular dependencies between modules | §14 | Architecture enforcement | `tests/unit/test_no_circular_deps.py` | ⬜ NOT STARTED |

---

## Frontend (§15)

| Req ID | Requirement | V3.1 Section | Implementation | Tests | Status |
|--------|-------------|-------------|----------------|-------|--------|
| FE-001 | Dark theme applied across all UI components | §15.1 | `frontend/src/theme/dark.ts` | `frontend/tests/test_theme.tsx` | ⬜ NOT STARTED |
| FE-002 | Sidebar navigation with links to all major views | §15.2 | `frontend/src/components/Sidebar.tsx` | `frontend/tests/test_sidebar.tsx` | ⬜ NOT STARTED |
| FE-003 | Real-time event stream visualization via WebSocket | §15.3 | `frontend/src/components/EventStream.tsx` | `frontend/tests/test_event_stream.tsx` | ⬜ NOT STARTED |
| FE-004 | All state accessed via API — no direct DB access from frontend | §15.4 | `frontend/src/api/` — API client layer | Code review verification | ⬜ NOT STARTED |
| FE-005 | WebSocket used for live updates only | §15.4 | `frontend/src/hooks/useWebSocket.ts` | `frontend/tests/test_websocket.tsx` | ⬜ NOT STARTED |
| FE-006 | Responsive and accessible layout | §15.5 | `frontend/src/styles/` — responsive breakpoints, ARIA | `frontend/tests/test_accessibility.tsx` | ⬜ NOT STARTED |

---

## API Contract (§16)

| Req ID | Requirement | V3.1 Section | Implementation | Tests | Status |
|--------|-------------|-------------|----------------|-------|--------|
| API-001 | Event CRUD endpoints (GET/POST/PUT/DELETE /api/v1/events) | §16.1 | `src/api/routes/events.py` | `tests/integration/test_api_events.py` | ⬜ NOT STARTED |
| API-002 | Simulation endpoints (POST /api/v1/simulations, GET status) | §16.2 | `src/api/routes/simulations.py` | `tests/integration/test_api_simulations.py` | ⬜ NOT STARTED |
| API-003 | Replay endpoints (POST /api/v1/replays, GET comparison) | §16.3 | `src/api/routes/replays.py` | `tests/integration/test_api_replays.py` | ⬜ NOT STARTED |
| API-004 | Invariant endpoints (CRUD /api/v1/invariants, GET violations) | §16.4 | `src/api/routes/invariants.py` | `tests/integration/test_api_invariants.py` | ⬜ NOT STARTED |
| API-005 | Strategy endpoints (GET /api/v1/strategies, PUT selection) | §16.5 | `src/api/routes/strategies.py` | `tests/integration/test_api_strategies.py` | ⬜ NOT STARTED |
| API-006 | Analysis endpoints (POST /api/v1/analysis, GET findings) | §16.6 | `src/api/routes/analysis.py` | `tests/integration/test_api_analysis.py` | ⬜ NOT STARTED |
| API-007 | AI endpoints (POST /api/v1/ai/analyze, GET suggestions) | §16.7 | `src/api/routes/ai.py` | `tests/integration/test_api_ai.py` | ⬜ NOT STARTED |
| API-008 | Demo endpoints (GET /api/v1/demos, POST launch) | §16.8 | `src/api/routes/demos.py` | `tests/integration/test_api_demos.py` | ⬜ NOT STARTED |
| API-009 | WebSocket endpoint (WS /api/v1/ws) | §16.9 | `src/api/websocket.py` | `tests/integration/test_api_websocket.py` | ⬜ NOT STARTED |
| API-010 | Standardized error responses with error code, message, recovery hint | §16.10 | `src/api/errors.py` — ErrorResponse schema | `tests/unit/test_error_responses.py` | ⬜ NOT STARTED |
| API-011 | API versioning (v1 prefix on all routes) | §16.10 | `src/api/routes/__init__.py` — v1 router prefix | `tests/integration/test_api_versioning.py` | ⬜ NOT STARTED |
| API-012 | Request validation with descriptive error messages | §16.10 | `src/api/middleware/validation.py` | `tests/unit/test_request_validation.py` | ⬜ NOT STARTED |

---

## Security (§17)

| Req ID | Requirement | V3.1 Section | Implementation | Tests | Status |
|--------|-------------|-------------|----------------|-------|--------|
| SEC-001 | Upload file type validation (allowlist) | §17.1 | `src/api/middleware/upload.py` — validate_file_type() | `tests/unit/test_upload_validation.py::test_type_allowlist` | ⬜ NOT STARTED |
| SEC-002 | Upload file size limits enforced | §17.1 | `src/api/middleware/upload.py` — validate_file_size() | `tests/unit/test_upload_validation.py::test_size_limit` | ⬜ NOT STARTED |
| SEC-003 | Upload content scanning for malicious payloads | §17.1 | `src/api/middleware/upload.py` — scan_content() | `tests/unit/test_upload_validation.py::test_content_scan` | ⬜ NOT STARTED |
| SEC-004 | Path traversal protection on all file operations | §17.2 | `src/utils/path_safety.py` — sanitize_path() | `tests/unit/test_path_safety.py::test_traversal_blocked` | ⬜ NOT STARTED |
| SEC-005 | `../` sequences rejected in file paths | §17.2 | `src/utils/path_safety.py` — reject_dotdot() | `tests/unit/test_path_safety.py::test_dotdot_rejected` | ⬜ NOT STARTED |
| SEC-006 | No secrets exposed in client-accessible API responses | §17.3 | `src/api/middleware/response_filter.py` | `tests/integration/test_no_secret_leaks.py` | ⬜ NOT STARTED |
| SEC-007 | No stack traces in production error responses | §17.3 | `src/api/errors.py` — production error handler | `tests/unit/test_error_responses.py::test_no_stacktrace` | ⬜ NOT STARTED |
| SEC-008 | No internal paths exposed in responses | §17.3 | `src/api/middleware/response_filter.py` | `tests/integration/test_no_path_leaks.py` | ⬜ NOT STARTED |

---

## Testing Requirements (§18)

| Req ID | Requirement | V3.1 Section | Implementation | Tests | Status |
|--------|-------------|-------------|----------------|-------|--------|
| TST-001 | Unit tests for all strategy implementations | §18.1 | N/A (meta-requirement) | `tests/unit/test_strategy_*.py` | ⬜ NOT STARTED |
| TST-002 | Integration tests for end-to-end sync scenarios | §18.2 | N/A (meta-requirement) | `tests/integration/test_sync_e2e.py` | ⬜ NOT STARTED |
| TST-003 | Replay determinism tests (N runs same seed → identical) | §18.3 | N/A (meta-requirement) | `tests/integration/test_replay_determinism.py` | ⬜ NOT STARTED |
| TST-004 | Invariant evaluation correctness tests | §18.4 | N/A (meta-requirement) | `tests/unit/test_invariant_*.py` | ⬜ NOT STARTED |
| TST-005 | API contract tests for all endpoints | §18.5 | N/A (meta-requirement) | `tests/integration/test_api_*.py` | ⬜ NOT STARTED |
| TST-006 | Frontend component tests | §18.6 | N/A (meta-requirement) | `frontend/tests/` | ⬜ NOT STARTED |
| TST-007 | Security tests (upload, path traversal, secret leaks) | §18.7 | N/A (meta-requirement) | `tests/unit/test_upload_validation.py`, `test_path_safety.py` | ⬜ NOT STARTED |
| TST-008 | >90% code coverage target for core engine | §18.8 | Coverage configuration in pytest/CI | Coverage reports | ⬜ NOT STARTED |

---

## Demo Sequence (§19)

| Req ID | Requirement | V3.1 Section | Implementation | Tests | Status |
|--------|-------------|-------------|----------------|-------|--------|
| DSQ-001 | Setup: initialize demo environment with inventory data | §19.1 | `src/demos/setup.py` — init_demo_env() | `tests/e2e/test_demo_sequence.py::test_setup` | ⬜ NOT STARTED |
| DSQ-002 | Create scenario: define nodes, items, conflict conditions | §19.2 | `src/demos/scenario.py` — create_scenario() | `tests/e2e/test_demo_sequence.py::test_create_scenario` | ⬜ NOT STARTED |
| DSQ-003 | Run simulation: execute with selected strategy and seed | §19.3 | `src/demos/runner.py` — run_demo_simulation() | `tests/e2e/test_demo_sequence.py::test_run_simulation` | ⬜ NOT STARTED |
| DSQ-004 | Observe divergence: show per-replica state during sync | §19.4 | Frontend event stream + API state endpoint | `tests/e2e/test_demo_sequence.py::test_observe_divergence` | ⬜ NOT STARTED |
| DSQ-005 | Trigger convergence: quiescence → convergence check | §19.5 | `src/services/sync_engine.py` — triggered by simulation completion | `tests/e2e/test_demo_sequence.py::test_convergence` | ⬜ NOT STARTED |
| DSQ-006 | Verify invariants: show which rules passed/failed | §19.6 | `src/engine/invariant_engine.py` + API + Frontend | `tests/e2e/test_demo_sequence.py::test_verify_invariants` | ⬜ NOT STARTED |
| DSQ-007 | Replay: re-execute from trace and confirm determinism | §19.7 | `src/engine/replay.py` + API + Frontend | `tests/e2e/test_demo_sequence.py::test_replay` | ⬜ NOT STARTED |
| DSQ-008 | Full sequence executable end-to-end without manual intervention | §19 | Demo script or API sequence | `tests/e2e/test_demo_sequence.py::test_full_sequence` | ⬜ NOT STARTED |

---

## Traceability Summary

| Category | Section | Requirement Count | Covered | Not Started |
|----------|---------|------------------|---------|-------------|
| Event Model | §5 | 15 | 0 | 15 |
| Consistency Model | §6 | 6 | 0 | 6 |
| Synchronization Strategies | §7 | 11 | 0 | 11 |
| Simulation Engine | §8 | 8 | 0 | 8 |
| Replay System | §9 | 5 | 0 | 5 |
| Inventory Demo | §10 | 5 | 0 | 5 |
| Invariant Engine | §11 | 7 | 0 | 7 |
| Code Analysis | §12 | 6 | 0 | 6 |
| AI Integration | §13 | 9 | 0 | 9 |
| Application Modules | §14 | 12 | 0 | 12 |
| Frontend | §15 | 6 | 0 | 6 |
| API Contract | §16 | 12 | 0 | 12 |
| Security | §17 | 8 | 0 | 8 |
| Testing | §18 | 8 | 0 | 8 |
| Demo Sequence | §19 | 8 | 0 | 8 |
| **Total** | | **126** | **0** | **126** |

---

*This matrix is updated as requirements are implemented and tested. Every row must reach ✅ COMPLETE status before Phase 8 delivery.*

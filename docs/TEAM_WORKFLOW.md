# SyncSentry — Team Workflow and Module Ownership

---

## Module Ownership

Each of the 10 application modules (V3.1 §14) has a designated owner responsible for implementation, testing, and documentation.

| Module # | Module Name | Owner | Backup | Key Responsibilities |
|----------|-------------|-------|--------|---------------------|
| 1 | **Event Store** | @backend-lead | @db-engineer | Event persistence, lifecycle state transitions, event_id/operation_id management |
| 2 | **Sync Engine** | @sync-engineer | @backend-lead | Orchestrate sync between replicas, deliver events, detect quiescence |
| 3 | **Strategy Manager** | @sync-engineer | @backend-lead | Register/select strategies (LWW, Unsafe Additive, Validated Transactional, Idempotent), apply conflict resolution |
| 4 | **Invariant Engine** | @invariant-owner | @backend-lead | Rule registration, continuous evaluation, violation recording, constraint types |
| 5 | **Replay Controller** | @replay-engineer | @sync-engineer | Exact replay, compatibility replay, trace versioning, determinism verification |
| 6 | **Simulation Runner** | @sim-engineer | @sync-engineer | Deterministic execution, PRNG seeding, event scheduling, delay/reorder/duplicate injection |
| 7 | **Code Analyzer** | @analysis-engineer | @ai-engineer | Static analysis, parser support, finding types, limitation documentation |
| 8 | **AI Service** | @ai-engineer | @analysis-engineer | Provider abstraction, structured output parsing, fallback chain, prompt management |
| 9 | **API Gateway** | @api-engineer | @backend-lead | REST endpoints (v1), error responses, request validation, WebSocket support |
| 10 | **Frontend Shell** | @frontend-lead | @api-engineer | Dark theme UI, sidebar navigation, real-time event visualization, API integration |

### Cross-Cutting Ownership

| Area | Owner | Responsibilities |
|------|-------|-----------------|
| **Database Models** | @db-engineer | SQLAlchemy models, migrations, schema design |
| **Shared Schemas** | @api-engineer | Pydantic schemas used across modules, API contracts |
| **Event Model (§5)** | @backend-lead | Core event types, lifecycle states, idempotency ledger |
| **Consistency Model (§6)** | @sync-engineer | Divergence vs. violation definitions, convergence verification |
| **Docker & Infrastructure** | @devops-lead | Dockerfiles, docker-compose, CI/CD pipeline |
| **Testing Framework** | @qa-lead | Test infrastructure, coverage targets, CI integration |
| **Documentation** | @docs-lead | Planning docs, API docs, user guides |
| **Security (§17)** | @security-owner | Upload validation, path traversal, secret handling |

---

## Git Workflow

### Branch Strategy

```
main (protected)
 ├── develop (integration branch)
 │    ├── feature/P2-module-event-store
 │    ├── feature/P3-simulation-engine
 │    ├── feature/P4-connect-modules
 │    ├── fix/event-duplicate-handling
 │    └── docs/update-traceability
 └── release/v1.0
```

### Branch Naming Convention

| Type | Pattern | Example |
|------|---------|---------|
| Feature | `feature/<phase>-<description>` | `feature/P3-simulation-engine` |
| Bug fix | `fix/<description>` | `fix/event-lifecycle-transition` |
| Documentation | `docs/<description>` | `docs/api-endpoint-reference` |
| Test | `test/<description>` | `test/replay-determinism` |
| Refactor | `refactor/<description>` | `refactor/strategy-interface` |
| Hotfix | `hotfix/<description>` | `hotfix/path-traversal-guard` |

### Commit Message Format

Use [Conventional Commits](https://www.conventionalcommits.org/):

```
<type>(<scope>): <short description>

[optional body]

[optional footer(s)]
```

**Types:** `feat`, `fix`, `docs`, `test`, `refactor`, `chore`, `ci`, `perf`, `style`

**Scopes:** `event-store`, `sync-engine`, `strategy`, `invariant`, `replay`, `simulation`, `analyzer`, `ai`, `api`, `frontend`, `db`, `docker`, `docs`

**Examples:**
```
feat(event-store): add idempotency ledger for duplicate detection
fix(sync-engine): correct quiescence detection timing
test(replay): add exact replay determinism verification
docs(api): document error response codes for v1 endpoints
```

### Pull Request Rules

1. **All changes go through PRs** — no direct commits to `main` or `develop`
2. **Minimum 1 review** required from module owner or backup
3. **Cross-module changes** require review from all affected module owners
4. **PR description must include:**
   - What changed and why
   - Which V3.1 requirements are addressed (by Req ID)
   - Testing done
   - Screenshots for frontend changes
5. **CI must pass** before merge (tests, lint, type checks)
6. **Squash merge** to `develop`; merge commit to `main` (preserves history)

### Review Responsibilities

| Reviewer Role | What to Check |
|---------------|--------------|
| Module Owner | Correctness, adherence to V3.1 spec, test coverage |
| API Owner | Schema compatibility, endpoint contract compliance |
| Security Owner | Input validation, secret exposure, path traversal |
| QA Lead | Test quality, edge cases, determinism |

---

## Development Process

### Phase Workflow

```
Phase Start
  ├── Review IMPLEMENTATION_PLAN.md tasks for this phase
  ├── Assign tasks to owners
  ├── Create feature branches
  ├── Development (with continuous testing)
  ├── PR reviews and merges to develop
  ├── Integration testing on develop
  ├── Update PROJECT_STATUS.md
  ├── Update REQUIREMENTS_TRACEABILITY.md status
  └── Phase exit criteria met → merge develop to main
```

### Daily Workflow

1. Pull latest `develop`
2. Work on assigned tasks in feature branch
3. Run local tests before pushing
4. Create PR when task is complete
5. Address review feedback
6. Update task status in IMPLEMENTATION_PLAN.md after merge

### Communication

- **Blockers:** Post immediately — do not wait
- **Cross-module interfaces:** Discuss before implementing; agree on schemas first
- **Breaking changes:** Announce to all affected owners before merging
- **Status updates:** Update PROJECT_STATUS.md at minimum weekly

---

## Conflict Resolution

1. **Code conflicts:** Resolved by the PR author by rebasing on latest `develop`
2. **Design disagreements:** Escalate to V3.1 spec; if spec is ambiguous, document the decision
3. **Priority conflicts:** Phase tasks take precedence; discuss scope changes before starting unplanned work

---

*This workflow is effective from Phase 0 and evolves as the team grows.*

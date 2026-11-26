# SyncSentry — Workspace Rules

> **Scope:** These rules apply to all contributors working in the SyncSentry project workspace.  
> **Enforcement:** Violations should be flagged in code review. Automated checks where possible.

---

## 1. Workspace Safety

### Do Not Modify
- **`docs/MASTER.md`** — Treat as read-only reference to the V3.1 spec. Changes require team consensus.
- **`docs/REQUIREMENTS_TRACEABILITY.md`** — Only update status columns; do not remove or renumber requirement rows.
- **Migration files** — Once a database migration has been applied, never edit it. Create a new migration instead.
- **`docker-compose.yml`** base services — Do not remove or rename base service definitions. Add overrides in `docker-compose.override.yml`.
- **Lock files** (`package-lock.json`, `poetry.lock`, `pnpm-lock.yaml`) — Do not manually edit. Use package manager commands to update.
- **Generated files** — Any file marked with `# AUTO-GENERATED — DO NOT EDIT` must not be manually modified.

### Safe to Modify
- Source code under `src/` and `frontend/src/`
- Test files under `tests/` and `frontend/tests/`
- Documentation drafts (not MASTER.md)
- Configuration files (with PR review)
- Docker override files

---

## 2. .gitignore Contents

The project `.gitignore` must include at minimum:

```gitignore
# Python
__pycache__/
*.py[cod]
*$py.class
*.egg-info/
dist/
build/
.eggs/
*.egg
.venv/
venv/
env/

# Node / Frontend
node_modules/
.next/
frontend/build/
frontend/dist/

# IDE
.vscode/
.idea/
*.swp
*.swo
*~
.DS_Store
Thumbs.db

# Environment and Secrets
.env
.env.local
.env.*.local
*.pem
*.key
*.crt

# Database
*.sqlite3
*.db
data/

# Docker
docker-compose.override.yml

# Test / Coverage
.coverage
htmlcov/
.pytest_cache/
coverage/
.nyc_output/

# Build artifacts
*.log
tmp/
scratch/

# AI provider keys
ai_config.local.json
```

---

## 3. Secret Handling

### Rules
1. **Never commit secrets** — API keys, database passwords, provider tokens, or any credential must NEVER appear in version control.
2. **Use `.env` files** — All secrets go in `.env` (gitignored). Provide `.env.example` with placeholder values.
3. **Environment variables only** — Application code reads secrets from environment variables, never from hardcoded strings or checked-in config files.
4. **AI provider keys** — OpenAI, Anthropic, and other AI provider API keys must be stored in environment variables (`OPENAI_API_KEY`, `ANTHROPIC_API_KEY`, etc.). Never log or expose them in API responses.
5. **No secrets in Docker images** — Use Docker secrets or environment variables at runtime. Never bake secrets into image layers.
6. **Rotate on exposure** — If a secret is accidentally committed, rotate it immediately, even after force-pushing the removal.

### .env.example Template
```env
# Database
DATABASE_URL=postgresql://user:password@localhost:5432/syncsentry
DATABASE_TEST_URL=postgresql://user:password@localhost:5432/syncsentry_test

# AI Providers
OPENAI_API_KEY=sk-your-key-here
ANTHROPIC_API_KEY=sk-ant-your-key-here
AI_PROVIDER=openai

# Application
APP_SECRET_KEY=change-me-in-production
APP_DEBUG=true
APP_PORT=8000

# Frontend
REACT_APP_API_URL=http://localhost:8000/api/v1
REACT_APP_WS_URL=ws://localhost:8000/ws
```

---

## 4. File Organization Rules

```
project-root/
├── docs/                    # Planning and reference documents
├── src/                     # Backend source code
│   ├── models/              # Database models (SQLAlchemy)
│   ├── schemas/             # Pydantic schemas (shared contracts)
│   ├── services/            # Business logic services
│   ├── api/                 # API route handlers
│   ├── engine/              # Simulation and sync engine
│   ├── analysis/            # Code analysis module
│   └── ai/                  # AI integration module
├── frontend/                # React/TypeScript frontend
│   ├── src/
│   └── public/
├── tests/                   # Backend tests
│   ├── unit/
│   ├── integration/
│   └── e2e/
├── migrations/              # Database migrations
├── docker/                  # Dockerfiles
├── scripts/                 # Utility scripts
├── WORKSPACE_RULES.md       # This file
├── docker-compose.yml
├── .env.example
└── .gitignore
```

---

## 5. Branch and Commit Rules

- See `docs/TEAM_WORKFLOW.md` for full Git workflow
- **Never force-push to `main`**
- **Never commit directly to `main`** — all changes via pull request
- Use conventional commit messages: `feat:`, `fix:`, `docs:`, `test:`, `refactor:`, `chore:`

---

## 6. Dependency Management

- **Backend:** Use `poetry` or `pip` with pinned versions in `requirements.txt` / `pyproject.toml`
- **Frontend:** Use `pnpm` with lockfile committed
- **New dependencies** require justification in the PR description
- **No unnecessary dependencies** — prefer standard library where feasible

---

## 7. Code Quality Gates

Before merging any PR:
- [ ] All existing tests pass
- [ ] New code has corresponding tests
- [ ] No secrets in diff
- [ ] Linter passes (ruff/eslint)
- [ ] Type checks pass (mypy/tsc)
- [ ] WORKSPACE_RULES.md not violated

---

*These rules are effective immediately and apply to all phases of development.*

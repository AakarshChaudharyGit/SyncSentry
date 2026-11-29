from fastapi import FastAPI, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from app.core.config import settings
from app.api.health import router as health_router
from app.api.projects import router as projects_router
from app.api.uploads import router as uploads_router
from app.api.rules import router as rules_router
from app.api.scenarios import router as scenarios_router
from app.api.simulations import router as simulations_router
from app.api.analysis import router as analysis_router
from app.api.reports import router as reports_router
from app.api.dashboard import router as dashboard_router
from app.api.benchmarks import router as benchmarks_router

app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.VERSION,
    description="Reproducible Synchronization Testing for Offline-First Applications"
)

# CORS configuration for React frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register all API routers
app.include_router(health_router)
app.include_router(projects_router)
app.include_router(uploads_router)
app.include_router(rules_router)
app.include_router(scenarios_router)
app.include_router(simulations_router)
app.include_router(analysis_router)
app.include_router(reports_router)
app.include_router(dashboard_router)
app.include_router(benchmarks_router)

@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={
            "error": {
                "code": "INTERNAL_SERVER_ERROR",
                "message": str(exc),
                "details": []
            }
        }
    )

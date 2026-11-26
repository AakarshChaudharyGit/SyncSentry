from pathlib import Path
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    PROJECT_NAME: str = "SyncSentry"
    VERSION: str = "3.1.0"
    DEBUG: bool = True
    ENVIRONMENT: str = "development"
    
    # Paths
    BASE_DIR: Path = Path(__file__).resolve().parent.parent.parent
    DATA_DIR: Path = BASE_DIR / "data"
    DATABASE_URL: str = f"sqlite:///{BASE_DIR / 'data' / 'syncsentry.db'}"
    UPLOAD_DIR: Path = BASE_DIR / "data" / "uploads"
    STORAGE_DIR: Path = BASE_DIR / "data" / "storage"
    TRACE_DIR: Path = BASE_DIR / "data" / "traces"
    
    # Engine & Strategy Defaults
    DEFAULT_RANDOM_SEED: int = 42
    ENGINE_VERSION: str = "1.0.0"
    STRATEGY_VERSION: str = "1.0.0"
    SCHEMA_VERSION: str = "1.0.0"
    
    # AI Provider
    AI_PROVIDER: str = "none"  # "none", "gemini", "openai"
    AI_API_KEY: str = ""
    AI_MODEL: str = "gemini-1.5-flash"
    
    class Config:
        env_file = ".env"
        extra = "ignore"

settings = Settings()

# Ensure required directories exist
for p in [settings.DATA_DIR, settings.UPLOAD_DIR, settings.STORAGE_DIR, settings.TRACE_DIR]:
    p.mkdir(parents=True, exist_ok=True)

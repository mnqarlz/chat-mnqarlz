import time
import uuid
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware

from backend.app.config.settings import settings
from backend.app.config.logging import logger
from backend.app.core.exceptions import register_exception_handlers
from backend.app.core.database import verify_database_connection
from backend.app.api.v1.chat import router as chat_router


# ---------------------------------------------------------------------------
# Application State (shared across requests)
# ---------------------------------------------------------------------------

_db_status: str = "initialising"


# ---------------------------------------------------------------------------
# Lifespan – Startup / Shutdown
# ---------------------------------------------------------------------------

@asynccontextmanager
async def lifespan(app: FastAPI):
    """
    FastAPI lifespan context manager.

    Startup:
      - Verify PostgreSQL connection via a lightweight SELECT 1 probe.
      - Log active provider configuration.

    Shutdown:
      - Log shutdown event (connection pool is disposed automatically).
    """
    global _db_status

    logger.info("=" * 60)
    logger.info(f"  {settings.APP_NAME}")
    logger.info(f"  Environment : {settings.ENVIRONMENT}")
    logger.info(f"  Provider    : {settings.DEFAULT_PROVIDER}")
    logger.info(f"  API Prefix  : {settings.API_PREFIX}")
    logger.info("=" * 60)

    # Verify database connection
    db_ok = await verify_database_connection()
    _db_status = "healthy" if db_ok else "unhealthy"

    if not db_ok:
        logger.warning(
            "PostgreSQL is unreachable on startup. "
            "Run: docker compose up -d\n"
            "The application will continue but /health will report database=unhealthy."
        )

    logger.info(f"ChatPTP startup complete | database={_db_status} | provider={settings.DEFAULT_PROVIDER}")

    yield  # Application runs here

    logger.info("ChatPTP shutdown — releasing resources.")


# ---------------------------------------------------------------------------
# FastAPI Application
# ---------------------------------------------------------------------------

app = FastAPI(
    title=settings.APP_NAME,
    version="2.0.0",
    docs_url="/docs" if settings.ENVIRONMENT == "development" else None,
    redoc_url="/redoc" if settings.ENVIRONMENT == "development" else None,
    lifespan=lifespan,
)

# Configure CORS Middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register global exception handlers
register_exception_handlers(app)


# ---------------------------------------------------------------------------
# Structured Request Logging Middleware
# ---------------------------------------------------------------------------

@app.middleware("http")
async def log_requests(request: Request, call_next):
    request_id = str(uuid.uuid4())
    start_time = time.time()

    logger.info(f"Incoming Request [{request_id}] - {request.method} {request.url.path}")

    response = await call_next(request)

    process_time_ms = round((time.time() - start_time) * 1000, 2)
    logger.info(
        f"Completed Request [{request_id}] - {request.method} {request.url.path} "
        f"- Status: {response.status_code} - Latency: {process_time_ms}ms - Provider: {settings.DEFAULT_PROVIDER}"
    )

    response.headers["X-Request-ID"] = request_id
    response.headers["X-Response-Time"] = f"{process_time_ms}ms"
    return response


# ---------------------------------------------------------------------------
# API Routers
# ---------------------------------------------------------------------------

app.include_router(chat_router, prefix=settings.API_PREFIX)


# ---------------------------------------------------------------------------
# Health Check Endpoint
# ---------------------------------------------------------------------------

@app.get("/health", tags=["System"])
async def health_check():
    """
    System Health Diagnostic Endpoint.

    Returns the operational status of all platform components:
    - status      : Overall platform health ('healthy' | 'degraded' | 'unhealthy')
    - database    : PostgreSQL connectivity status
    - provider    : Active AI provider name
    - environment : Runtime environment
    - application : Platform name
    """
    overall = "healthy" if _db_status == "healthy" else "degraded"

    return {
        "status": overall,
        "database": _db_status,
        "provider": settings.DEFAULT_PROVIDER,
        "environment": settings.ENVIRONMENT,
        "application": settings.APP_NAME,
    }


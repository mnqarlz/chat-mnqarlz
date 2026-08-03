"""
ChatPTP Enterprise AI Platform
Async Database Infrastructure – Phase 2A

Provides:
  - AsyncEngine with connection pool
  - AsyncSessionLocal session factory
  - get_db() FastAPI dependency injection
  - verify_database_connection() startup probe

No SQLite fallback. Production PostgreSQL only.
"""

from contextlib import asynccontextmanager
from typing import AsyncGenerator

from sqlalchemy import text
from sqlalchemy.ext.asyncio import (
    AsyncEngine,
    AsyncSession,
    async_sessionmaker,
    create_async_engine,
)
from sqlalchemy.exc import OperationalError, SQLAlchemyError

from backend.app.config.settings import settings
from backend.app.config.logging import logger


# ---------------------------------------------------------------------------
# Engine
# ---------------------------------------------------------------------------

engine: AsyncEngine = create_async_engine(
    settings.DATABASE_URL,
    echo=False,                 # Set True for SQL query logging in dev
    pool_size=5,                # Base connection pool size
    max_overflow=10,            # Additional connections under peak load
    pool_pre_ping=True,         # Verify connections before checkout
    pool_recycle=1800,          # Recycle idle connections every 30 min
)


# ---------------------------------------------------------------------------
# Session Factory
# ---------------------------------------------------------------------------

AsyncSessionLocal: async_sessionmaker[AsyncSession] = async_sessionmaker(
    bind=engine,
    class_=AsyncSession,
    expire_on_commit=False,     # Prevent attribute expiry after commit
    autocommit=False,
    autoflush=False,
)


# ---------------------------------------------------------------------------
# Dependency Injection
# ---------------------------------------------------------------------------

async def get_db() -> AsyncGenerator[AsyncSession, None]:
    """
    FastAPI dependency providing an async database session per request.

    Usage:
        @router.get("/example")
        async def example(db: AsyncSession = Depends(get_db)):
            ...
    """
    async with AsyncSessionLocal() as session:
        try:
            yield session
            await session.commit()
        except SQLAlchemyError as exc:
            await session.rollback()
            logger.error(f"Database session error — rolled back: {exc}")
            raise
        finally:
            await session.close()


# ---------------------------------------------------------------------------
# Startup Probe
# ---------------------------------------------------------------------------

async def verify_database_connection() -> bool:
    """
    Lightweight startup probe that verifies PostgreSQL reachability.

    Executes a minimal SELECT 1 query against the configured database.
    Logs a clear error and returns False if the database cannot be reached.
    Does NOT raise — allows the application to start and report 'unhealthy'
    via the /health endpoint rather than crashing on startup.

    Returns:
        True if the database is reachable, False otherwise.
    """
    try:
        async with engine.connect() as conn:
            await conn.execute(text("SELECT 1"))
        logger.info(
            "Database connection verified — PostgreSQL is reachable at "
            f"[{settings.DATABASE_URL.split('@')[-1]}]"
        )
        return True
    except OperationalError as exc:
        logger.error(
            "Database connection FAILED — PostgreSQL is unreachable. "
            f"Ensure Docker Compose is running: docker compose up -d\n"
            f"Details: {exc}"
        )
        return False
    except Exception as exc:
        logger.error(f"Unexpected database verification error: {exc}")
        return False


# ---------------------------------------------------------------------------
# Context Manager (for non-DI usage e.g. background tasks)
# ---------------------------------------------------------------------------

@asynccontextmanager
async def get_db_context() -> AsyncGenerator[AsyncSession, None]:
    """
    Async context manager for obtaining a database session outside of
    FastAPI's DI system (e.g. background tasks, lifespan startup).

    Usage:
        async with get_db_context() as db:
            result = await db.execute(...)
    """
    async with AsyncSessionLocal() as session:
        try:
            yield session
            await session.commit()
        except SQLAlchemyError as exc:
            await session.rollback()
            logger.error(f"Database context session error — rolled back: {exc}")
            raise
        finally:
            await session.close()

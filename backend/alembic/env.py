"""
ChatPTP Enterprise AI Platform – Alembic Migration Environment
Phase 2A

Reads DATABASE_URL from ChatPTP settings (environment variable).
Uses psycopg2 (synchronous) for Alembic migrations while the application
runtime uses asyncpg (asynchronous).

No ORM metadata is registered in Phase 2A — migrations environment is
prepared and verified. Conversation / Message tables will be added in Phase 3.
"""

import os
import sys
from logging.config import fileConfig

from sqlalchemy import engine_from_config, pool
from alembic import context

# ---------------------------------------------------------------------------
# Ensure backend package is importable from the Alembic working directory
# ---------------------------------------------------------------------------
# Alembic is run from: backend/
# ChatPTP package root is also: backend/
# So we add the parent directory (project root) to sys.path so that
# `from backend.app.config.settings import settings` resolves correctly.
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..")))

from backend.app.config.settings import settings  # noqa: E402

# ---------------------------------------------------------------------------
# Alembic Config
# ---------------------------------------------------------------------------

config = context.config

# Interpret the config file for Python logging.
if config.config_file_name is not None:
    fileConfig(config.config_file_name)

# ---------------------------------------------------------------------------
# Inject DATABASE_URL from settings (overrides alembic.ini placeholder)
# Alembic uses synchronous psycopg2 — convert asyncpg DSN to psycopg2.
# ---------------------------------------------------------------------------

def _get_sync_database_url() -> str:
    """
    Converts the async DATABASE_URL (asyncpg) to a synchronous psycopg2 URL
    for Alembic's synchronous migration runner.

    asyncpg DSN  : postgresql+asyncpg://...
    psycopg2 DSN : postgresql+psycopg2://...
    """
    url = settings.DATABASE_URL
    return url.replace("postgresql+asyncpg://", "postgresql+psycopg2://")


config.set_main_option("sqlalchemy.url", _get_sync_database_url())

# ---------------------------------------------------------------------------
# ORM Metadata
# Phase 2A: No entities registered yet — migrations environment is prepared.
# Phase 3+: Import Base.metadata from ORM entities and assign below.
#
# Example (Phase 3):
#   from backend.app.entities.base import Base
#   target_metadata = Base.metadata
# ---------------------------------------------------------------------------

target_metadata = None


# ---------------------------------------------------------------------------
# Offline Migration Mode
# ---------------------------------------------------------------------------

def run_migrations_offline() -> None:
    """
    Run migrations in 'offline' mode (generates SQL without a live DB connection).
    Useful for reviewing migration SQL before applying to production.
    """
    url = config.get_main_option("sqlalchemy.url")
    context.configure(
        url=url,
        target_metadata=target_metadata,
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
    )

    with context.begin_transaction():
        context.run_migrations()


# ---------------------------------------------------------------------------
# Online Migration Mode
# ---------------------------------------------------------------------------

def run_migrations_online() -> None:
    """
    Run migrations in 'online' mode (requires live PostgreSQL connection).
    Uses NullPool to avoid connection pool overhead during migration runs.
    """
    connectable = engine_from_config(
        config.get_section(config.config_ini_section, {}),
        prefix="sqlalchemy.",
        poolclass=pool.NullPool,
    )

    with connectable.connect() as connection:
        context.configure(
            connection=connection,
            target_metadata=target_metadata,
            compare_type=True,      # Detect column type changes in autogenerate
            compare_server_default=True,  # Detect server default changes
        )

        with context.begin_transaction():
            context.run_migrations()


# ---------------------------------------------------------------------------
# Entry Point
# ---------------------------------------------------------------------------

if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()


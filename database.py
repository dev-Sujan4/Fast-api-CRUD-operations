import os
from pathlib import Path

from dotenv import load_dotenv
from sqlalchemy import create_engine
from sqlalchemy.engine import make_url
from sqlalchemy.exc import ArgumentError
from sqlalchemy.orm import sessionmaker

load_dotenv(Path(__file__).with_name(".env"), interpolate=False)


def get_database_url():
    value = os.environ.get("DATABASE_URL")
    if not value:
        raise RuntimeError("Set DATABASE_URL to your PostgreSQL connection URL.")

    try:
        url = make_url(value)
    except (ArgumentError, ValueError):
        raise RuntimeError(
            "DATABASE_URL is invalid. Use your actual PostgreSQL connection URL "
            "with a numeric port if one is specified."
        ) from None

    if url.drivername == "postgresql":
        url = url.set(drivername="postgresql+pg8000")
    return url


engine = create_engine(get_database_url(), pool_pre_ping=True)
SessionLocal = sessionmaker(bind=engine, expire_on_commit=False)

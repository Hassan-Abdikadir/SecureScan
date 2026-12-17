import asyncio
from contextlib import asynccontextmanager
from datetime import datetime, timedelta, timezone
import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes import auth, governance, health, scans, settings as settings_routes, watchlist
from app.core.config import get_settings
from app.db.database import SessionLocal, init_db
from app.db.models import WatchlistRecord

settings = get_settings()


async def _background_watchlist_loop() -> None:
    """24/7 passive monitoring scheduler for authorized watchlist targets."""
    while True:
        await asyncio.sleep(60)
        db = SessionLocal()
        try:
            now = datetime.now(timezone.utc)
            targets = db.query(WatchlistRecord).all()
            for t in targets:
                due = (
                    t.last_checked_at is None
                    or (
                        t.last_checked_at.replace(tzinfo=timezone.utc)
                        + timedelta(minutes=t.interval_minutes)
                    )
                    <= now
                )
                if due:
                    try:
                        await watchlist.check_watchlist_target_now(t.id, db)
                    except Exception:
                        continue
        finally:
            db.close()


@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_db()
    db = SessionLocal()
    try:
        auth.seed_default_admin(db)
    finally:
        db.close()

    monitor_task = None
    if os.getenv("VERCEL") != "1":
        monitor_task = asyncio.create_task(_background_watchlist_loop())
    try:
        yield
    finally:
        if monitor_task is not None:
            monitor_task.cancel()
            try:
                await monitor_task
            except asyncio.CancelledError:
                pass


app = FastAPI(
    title=settings.app_name,
    version=settings.app_version,
    description="Defensive web application security assessment and vulnerability monitoring API.",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health.router, prefix="/api/v1")
app.include_router(auth.router, prefix="/api/v1")
app.include_router(scans.router, prefix="/api/v1")
app.include_router(watchlist.router, prefix="/api/v1")
app.include_router(settings_routes.router, prefix="/api/v1")
app.include_router(governance.router, prefix="/api/v1")

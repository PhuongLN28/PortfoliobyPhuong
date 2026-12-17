import logging
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from apscheduler.schedulers.background import BackgroundScheduler
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import get_settings
from app.routers import admin, public
from app.scheduler import run_due_job

logging.basicConfig(level=logging.INFO)


@asynccontextmanager
async def lifespan(_: FastAPI) -> AsyncIterator[None]:
    scheduler: BackgroundScheduler | None = None
    if get_settings().run_scheduler:
        scheduler = BackgroundScheduler(timezone="UTC")
        scheduler.add_job(run_due_job, "interval", minutes=1, max_instances=1, coalesce=True)
        scheduler.start()
    try:
        yield
    finally:
        if scheduler:
            scheduler.shutdown(wait=False)


app = FastAPI(title="phuong.ai API", version="0.1.0", lifespan=lifespan)

# Admin chỉ được Studio gọi từ server (server-to-server) nên không cần CORS cho trình duyệt.
app.add_middleware(
    CORSMiddleware,
    allow_origins=get_settings().cors_origin_list,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)

app.include_router(public.router)
app.include_router(admin.router)


@app.get("/health", tags=["meta"])
def health() -> dict[str, str]:
    return {"status": "ok"}

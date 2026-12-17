"""Job mỗi phút: chuyển bài `scheduled` đã đến giờ sang `published`."""

import logging

from sqlalchemy import select
from sqlalchemy.orm import Session

from app import revalidate
from app.db import SessionLocal
from app.models import Post, Status
from app.services import as_utc, utcnow

log = logging.getLogger(__name__)


def publish_due_posts(db: Session) -> list[str]:
    now = utcnow()
    due = db.scalars(select(Post).where(Post.status == Status.scheduled)).all()
    slugs: list[str] = []
    for post in due:
        if post.scheduled_at is not None and as_utc(post.scheduled_at) <= now:
            post.status = Status.published
            post.published_at = as_utc(post.scheduled_at)
            post.scheduled_at = None
            slugs.append(post.slug)
    if slugs:
        db.commit()
    return slugs


def run_due_job() -> None:
    with SessionLocal() as db:
        slugs = publish_due_posts(db)
    if slugs:
        log.info("Đã publish bài theo lịch: %s", slugs)
        revalidate.notify(slugs)

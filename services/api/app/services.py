"""Logic dùng chung: slug, thống kê bài, lọc."""

import math
import re
import unicodedata
import uuid
from datetime import UTC, datetime

from sqlalchemy import Text, cast, or_, select
from sqlalchemy.orm import Session

from app.models import Post

_WORD = re.compile(r"[^\W_]+(?:['’][^\W_]+)*", re.UNICODE)


def slugify(text: str) -> str:
    text = text.replace("đ", "d").replace("Đ", "D")
    text = unicodedata.normalize("NFKD", text)
    text = "".join(c for c in text if not unicodedata.combining(c))
    text = re.sub(r"[^a-zA-Z0-9]+", "-", text).strip("-").lower()
    return text[:80].strip("-") or "post"


def unique_slug(db: Session, base: str, exclude_id: uuid.UUID | None = None) -> str:
    """Trùng slug thì thêm hậu tố -2, -3…"""
    base = slugify(base)
    candidate, n = base, 1
    while True:
        stmt = select(Post.id).where(Post.slug == candidate)
        if exclude_id is not None:
            stmt = stmt.where(Post.id != exclude_id)
        if db.execute(stmt).first() is None:
            return candidate
        n += 1
        candidate = f"{base}-{n}"


def compute_stats(content_md: str) -> tuple[int, int]:
    """(word_count, reading_minutes): số từ / 200, làm tròn lên."""
    words = len(_WORD.findall(content_md))
    return words, math.ceil(words / 200)


def utcnow() -> datetime:
    return datetime.now(UTC)


def as_utc(dt: datetime) -> datetime:
    return dt.replace(tzinfo=UTC) if dt.tzinfo is None else dt.astimezone(UTC)


def escape_like(q: str) -> str:
    return q.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")


def search_clause(q: str):
    pattern = f"%{escape_like(q.strip())}%"
    return or_(
        Post.title.ilike(pattern, escape="\\"),
        Post.excerpt.ilike(pattern, escape="\\"),
        Post.slug.ilike(pattern, escape="\\"),
        cast(Post.tags, Text).ilike(pattern, escape="\\"),
    )

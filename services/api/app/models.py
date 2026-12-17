import enum
import uuid
from datetime import date, datetime

from sqlalchemy import (
    ARRAY,
    JSON,
    Boolean,
    Date,
    DateTime,
    Enum,
    ForeignKey,
    Integer,
    Text,
    UniqueConstraint,
    Uuid,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db import Base


class Category(enum.StrEnum):
    llm = "llm"
    cv = "cv"
    edge = "edge"
    backend = "backend"
    career = "career"


class Status(enum.StrEnum):
    draft = "draft"
    scheduled = "scheduled"
    published = "published"


def _enum(cls: type[enum.Enum], length: int) -> Enum:
    # VARCHAR thay vì native ENUM: thêm giá trị mới không cần ALTER TYPE.
    return Enum(
        cls,
        native_enum=False,
        length=length,
        values_callable=lambda e: [m.value for m in e],
    )


# Postgres: text[]; SQLite (chỉ dùng trong test): JSON.
TagsType = ARRAY(Text).with_variant(JSON(), "sqlite")


class Post(Base):
    __tablename__ = "posts"

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    title: Mapped[str] = mapped_column(Text)
    subtitle: Mapped[str | None] = mapped_column(Text, nullable=True)
    slug: Mapped[str] = mapped_column(Text, unique=True, index=True)
    category: Mapped[Category] = mapped_column(_enum(Category, 20), default=Category.llm)
    tags: Mapped[list[str]] = mapped_column(TagsType, default=list)
    excerpt: Mapped[str] = mapped_column(Text, default="")
    seo_description: Mapped[str | None] = mapped_column(Text, nullable=True)
    cover_url: Mapped[str | None] = mapped_column(Text, nullable=True)
    content_md: Mapped[str] = mapped_column(Text, default="")
    status: Mapped[Status] = mapped_column(_enum(Status, 20), default=Status.draft, index=True)
    is_public: Mapped[bool] = mapped_column(Boolean, default=True)
    featured: Mapped[bool] = mapped_column(Boolean, default=False)
    published_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    scheduled_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    reading_minutes: Mapped[int] = mapped_column(Integer, default=0)
    word_count: Mapped[int] = mapped_column(Integer, default=0)
    views: Mapped[int] = mapped_column(Integer, default=0)
    # Bài mẫu từ seed: xoá được bằng `python -m app.seed --remove`.
    is_seed: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )

    view_log: Mapped[list["PostView"]] = relationship(
        back_populates="post", cascade="all, delete-orphan", passive_deletes=True
    )


class PostView(Base):
    """Mỗi (bài, IP đã băm, ngày) một dòng: giới hạn 1 lượt xem / IP / ngày."""

    __tablename__ = "post_views"
    __table_args__ = (UniqueConstraint("post_id", "ip_hash", "day", name="uq_post_view_daily"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    post_id: Mapped[uuid.UUID] = mapped_column(
        Uuid, ForeignKey("posts.id", ondelete="CASCADE"), index=True
    )
    ip_hash: Mapped[str] = mapped_column(Text)
    day: Mapped[date] = mapped_column(Date)

    post: Mapped[Post] = relationship(back_populates="view_log")

import uuid
from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.models import Category, Status


def _check_url(v: str | None) -> str | None:
    if v is None or v == "":
        return None
    if not (v.startswith("https://") or v.startswith("http://") or v.startswith("/")):
        raise ValueError("URL phải bắt đầu bằng http://, https:// hoặc /")
    return v


def _clean_tags(v: list[str]) -> list[str]:
    seen: list[str] = []
    for t in v:
        t = t.strip()
        if t and t.lower() not in (s.lower() for s in seen):
            seen.append(t[:40])
    if len(seen) > 10:
        raise ValueError("Tối đa 10 tags")
    return seen


class PostSummary(BaseModel):
    """Trường công khai dùng cho Blog Card."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    title: str
    subtitle: str | None
    slug: str
    category: Category
    tags: list[str]
    excerpt: str
    cover_url: str | None
    featured: bool
    published_at: datetime | None
    reading_minutes: int


class PostPublic(PostSummary):
    seo_description: str | None
    content_md: str
    word_count: int
    updated_at: datetime


class PublicPostPage(BaseModel):
    items: list[PostSummary]
    total: int
    page: int
    page_size: int


class PostAdmin(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    title: str
    subtitle: str | None
    slug: str
    category: Category
    tags: list[str]
    excerpt: str
    seo_description: str | None
    cover_url: str | None
    content_md: str
    status: Status
    is_public: bool
    featured: bool
    published_at: datetime | None
    scheduled_at: datetime | None
    reading_minutes: int
    word_count: int
    views: int
    is_seed: bool
    created_at: datetime
    updated_at: datetime


class AdminPostPage(BaseModel):
    items: list[PostAdmin]
    total: int
    page: int
    page_size: int


class PostCreate(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    subtitle: str | None = Field(default=None, max_length=300)
    slug: str | None = Field(default=None, max_length=120)
    category: Category = Category.llm
    tags: list[str] = []
    excerpt: str = Field(default="", max_length=600)
    seo_description: str | None = Field(default=None, max_length=300)
    cover_url: str | None = None
    content_md: str = Field(default="", max_length=300_000)
    is_public: bool = True
    featured: bool = False

    _url = field_validator("cover_url")(_check_url)
    _tags = field_validator("tags")(_clean_tags)


class PostUpdate(BaseModel):
    """PATCH: chỉ các trường được gửi mới đổi."""

    title: str | None = Field(default=None, min_length=1, max_length=200)
    subtitle: str | None = Field(default=None, max_length=300)
    slug: str | None = Field(default=None, max_length=120)
    category: Category | None = None
    tags: list[str] | None = None
    excerpt: str | None = Field(default=None, max_length=600)
    seo_description: str | None = Field(default=None, max_length=300)
    cover_url: str | None = None
    content_md: str | None = Field(default=None, max_length=300_000)
    is_public: bool | None = None
    featured: bool | None = None

    _url = field_validator("cover_url")(_check_url)

    @field_validator("tags")
    @classmethod
    def _tags(cls, v: list[str] | None) -> list[str] | None:
        return None if v is None else _clean_tags(v)


class PublishRequest(BaseModel):
    """Bỏ trống = publish ngay. Có `scheduled_at` ở tương lai = lên lịch."""

    scheduled_at: datetime | None = None


class Counts(BaseModel):
    all: int
    published: int
    drafts: int
    scheduled: int


class PresignRequest(BaseModel):
    filename: str = Field(min_length=1, max_length=200)
    content_type: str
    size: int | None = Field(default=None, ge=1)


class PresignResponse(BaseModel):
    upload_url: str
    public_url: str
    key: str
    headers: dict[str, str]


class ViewResponse(BaseModel):
    views: int
    counted: bool

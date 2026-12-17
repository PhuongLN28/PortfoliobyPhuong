import uuid
from datetime import timedelta

import boto3
from botocore.client import Config
from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Query, Response
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app import revalidate
from app.auth import require_admin
from app.config import get_settings
from app.db import get_db
from app.models import Category, Post, Status
from app.schemas import (
    AdminPostPage,
    Counts,
    PostAdmin,
    PostCreate,
    PostUpdate,
    PresignRequest,
    PresignResponse,
    PublishRequest,
)
from app.services import as_utc, compute_stats, search_clause, unique_slug, utcnow

router = APIRouter(prefix="/admin", tags=["admin"], dependencies=[Depends(require_admin)])

SORTS = {
    "updated_desc": Post.updated_at.desc(),
    "updated_asc": Post.updated_at.asc(),
    "created_desc": Post.created_at.desc(),
    "title_asc": Post.title.asc(),
    "views_desc": Post.views.desc(),
}


def _get_or_404(db: Session, post_id: uuid.UUID) -> Post:
    post = db.get(Post, post_id)
    if post is None:
        raise HTTPException(status_code=404, detail="Post not found")
    return post


def _unset_other_featured(db: Session, keep: Post) -> None:
    others = db.scalars(select(Post).where(Post.featured.is_(True), Post.id != keep.id)).all()
    for o in others:
        o.featured = False


def _is_live(post: Post) -> bool:
    return post.status == Status.published


@router.get("/posts", response_model=AdminPostPage)
def list_posts(
    status: Status | None = None,
    category: Category | None = None,
    q: str | None = Query(default=None, max_length=100),
    sort: str = "updated_desc",
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    db: Session = Depends(get_db),
) -> AdminPostPage:
    if sort not in SORTS:
        raise HTTPException(status_code=422, detail=f"sort phải là một trong {sorted(SORTS)}")
    where = []
    if status:
        where.append(Post.status == status)
    if category:
        where.append(Post.category == category)
    if q and q.strip():
        where.append(search_clause(q))
    total = db.scalar(select(func.count()).select_from(Post).where(*where)) or 0
    rows = db.scalars(
        select(Post)
        .where(*where)
        .order_by(SORTS[sort], Post.id)
        .limit(page_size)
        .offset((page - 1) * page_size)
    ).all()
    return AdminPostPage(
        items=[PostAdmin.model_validate(r) for r in rows],
        total=total,
        page=page,
        page_size=page_size,
    )


@router.get("/posts/counts", response_model=Counts)
def counts(db: Session = Depends(get_db)) -> Counts:
    rows = dict(db.execute(select(Post.status, func.count()).group_by(Post.status)).all())
    published = rows.get(Status.published, 0)
    drafts = rows.get(Status.draft, 0)
    scheduled = rows.get(Status.scheduled, 0)
    return Counts(
        all=published + drafts + scheduled, published=published, drafts=drafts, scheduled=scheduled
    )


@router.post("/posts", response_model=PostAdmin, status_code=201)
def create_post(body: PostCreate, bg: BackgroundTasks, db: Session = Depends(get_db)) -> Post:
    words, minutes = compute_stats(body.content_md)
    post = Post(
        **body.model_dump(exclude={"slug"}),
        slug=unique_slug(db, body.slug or body.title),
        status=Status.draft,
        word_count=words,
        reading_minutes=minutes,
    )
    db.add(post)
    db.flush()
    if post.featured:
        _unset_other_featured(db, post)
    db.commit()
    return post


@router.get("/posts/{post_id}", response_model=PostAdmin)
def get_post(post_id: uuid.UUID, db: Session = Depends(get_db)) -> Post:
    return _get_or_404(db, post_id)


@router.patch("/posts/{post_id}", response_model=PostAdmin)
def update_post(
    post_id: uuid.UUID, body: PostUpdate, bg: BackgroundTasks, db: Session = Depends(get_db)
) -> Post:
    post = _get_or_404(db, post_id)
    old_slug = post.slug
    data = body.model_dump(exclude_unset=True)
    new_slug = data.pop("slug", None)
    # Trường không được null trong DB: bỏ qua nếu client gửi null.
    for field in ("title", "category", "tags", "excerpt", "content_md", "is_public", "featured"):
        if field in data and data[field] is None:
            data.pop(field)
    for key, value in data.items():
        setattr(post, key, value)
    if new_slug:
        post.slug = unique_slug(db, new_slug, exclude_id=post.id)
    if "content_md" in data:
        post.word_count, post.reading_minutes = compute_stats(post.content_md)
    if data.get("featured"):
        _unset_other_featured(db, post)
    db.commit()
    if _is_live(post):
        bg.add_task(revalidate.notify, [old_slug, post.slug])
    return post


@router.delete("/posts/{post_id}", status_code=204)
def delete_post(post_id: uuid.UUID, bg: BackgroundTasks, db: Session = Depends(get_db)) -> Response:
    post = _get_or_404(db, post_id)
    was_live, slug = _is_live(post), post.slug
    db.delete(post)
    db.commit()
    if was_live:
        bg.add_task(revalidate.notify, [slug])
    return Response(status_code=204)


@router.post("/posts/{post_id}/publish", response_model=PostAdmin)
def publish_post(
    post_id: uuid.UUID,
    bg: BackgroundTasks,
    body: PublishRequest | None = None,
    db: Session = Depends(get_db),
) -> Post:
    post = _get_or_404(db, post_id)
    if not post.title.strip():
        raise HTTPException(status_code=422, detail="Bài cần có tiêu đề trước khi publish")
    now = utcnow()
    when = as_utc(body.scheduled_at) if body and body.scheduled_at else None
    if when and when > now + timedelta(seconds=5):
        post.status = Status.scheduled
        post.scheduled_at = when
        post.published_at = None
    else:
        post.status = Status.published
        post.published_at = post.published_at or now
        post.scheduled_at = None
    db.commit()
    if _is_live(post):
        bg.add_task(revalidate.notify, [post.slug])
    return post


@router.post("/posts/{post_id}/unpublish", response_model=PostAdmin)
def unpublish_post(post_id: uuid.UUID, bg: BackgroundTasks, db: Session = Depends(get_db)) -> Post:
    post = _get_or_404(db, post_id)
    was_live = _is_live(post)
    post.status = Status.draft
    post.published_at = None
    post.scheduled_at = None
    db.commit()
    if was_live:
        bg.add_task(revalidate.notify, [post.slug])
    return post


@router.post("/posts/{post_id}/duplicate", response_model=PostAdmin, status_code=201)
def duplicate_post(post_id: uuid.UUID, db: Session = Depends(get_db)) -> Post:
    src = _get_or_404(db, post_id)
    copy = Post(
        title=f"{src.title} (copy)",
        subtitle=src.subtitle,
        slug=unique_slug(db, f"{src.slug}-copy"),
        category=src.category,
        tags=list(src.tags),
        excerpt=src.excerpt,
        seo_description=src.seo_description,
        cover_url=src.cover_url,
        content_md=src.content_md,
        status=Status.draft,
        is_public=src.is_public,
        featured=False,
        word_count=src.word_count,
        reading_minutes=src.reading_minutes,
    )
    db.add(copy)
    db.commit()
    return copy


ALLOWED_IMAGE_TYPES = {
    "image/png": ".png",
    "image/jpeg": ".jpg",
    "image/webp": ".webp",
    "image/gif": ".gif",
    "image/avif": ".avif",
}
MAX_UPLOAD_BYTES = 10 * 1024 * 1024


@router.post("/uploads/presign", response_model=PresignResponse)
def presign_upload(body: PresignRequest) -> PresignResponse:
    s = get_settings()
    if not (
        s.s3_endpoint
        and s.s3_bucket
        and s.s3_access_key
        and s.s3_secret_key
        and s.s3_public_base_url
    ):
        raise HTTPException(status_code=503, detail="Chưa cấu hình lưu trữ ảnh (S3)")
    ext = ALLOWED_IMAGE_TYPES.get(body.content_type)
    if ext is None:  # SVG cố ý bị loại (rủi ro XSS khi mở trực tiếp).
        raise HTTPException(status_code=415, detail="Chỉ nhận ảnh PNG, JPEG, WebP, GIF, AVIF")
    if body.size is not None and body.size > MAX_UPLOAD_BYTES:
        raise HTTPException(status_code=413, detail="Ảnh tối đa 10 MB")
    now = utcnow()
    key = f"posts/{now:%Y/%m}/{uuid.uuid4().hex}{ext}"
    client = boto3.client(
        "s3",
        endpoint_url=s.s3_endpoint,
        aws_access_key_id=s.s3_access_key,
        aws_secret_access_key=s.s3_secret_key,
        region_name="auto",
        config=Config(signature_version="s3v4"),
    )
    url = client.generate_presigned_url(
        "put_object",
        Params={"Bucket": s.s3_bucket, "Key": key, "ContentType": body.content_type},
        ExpiresIn=300,
    )
    return PresignResponse(
        upload_url=url,
        public_url=f"{s.s3_public_base_url.rstrip('/')}/{key}",
        key=key,
        headers={"Content-Type": body.content_type},
    )

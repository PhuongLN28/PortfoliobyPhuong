import hashlib

from fastapi import APIRouter, Depends, HTTPException, Query, Request
from sqlalchemy import func, select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.config import get_settings
from app.db import get_db
from app.models import Category, Post, PostView, Status
from app.schemas import PostPublic, PostSummary, PublicPostPage, ViewResponse
from app.services import search_clause, utcnow

router = APIRouter(prefix="/public", tags=["public"])


def _visible():
    """Điều kiện duy nhất để một bài được lộ ra công khai."""
    return (Post.status == Status.published) & (Post.is_public.is_(True))


@router.get("/posts", response_model=PublicPostPage)
def list_posts(
    category: Category | None = None,
    q: str | None = Query(default=None, max_length=100),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=9, ge=1, le=100),
    exclude_featured: bool = False,
    db: Session = Depends(get_db),
) -> PublicPostPage:
    where = [_visible()]
    if category:
        where.append(Post.category == category)
    if q and q.strip():
        where.append(search_clause(q))
    if exclude_featured:
        where.append(Post.featured.is_(False))
    total = db.scalar(select(func.count()).select_from(Post).where(*where)) or 0
    rows = db.scalars(
        select(Post)
        .where(*where)
        .order_by(Post.published_at.desc(), Post.created_at.desc())
        .limit(page_size)
        .offset((page - 1) * page_size)
    ).all()
    return PublicPostPage(
        items=[PostSummary.model_validate(r) for r in rows],
        total=total,
        page=page,
        page_size=page_size,
    )


@router.get("/posts/featured", response_model=PostSummary | None)
def featured_post(db: Session = Depends(get_db)) -> PostSummary | None:
    post = db.scalars(
        select(Post)
        .where(_visible(), Post.featured.is_(True))
        .order_by(Post.published_at.desc())
        .limit(1)
    ).first()
    return PostSummary.model_validate(post) if post else None


def _get_visible(db: Session, slug: str) -> Post:
    post = db.scalars(select(Post).where(_visible(), Post.slug == slug)).first()
    if post is None:
        raise HTTPException(status_code=404, detail="Post not found")
    return post


@router.get("/posts/{slug}", response_model=PostPublic)
def get_post(slug: str, db: Session = Depends(get_db)) -> PostPublic:
    return PostPublic.model_validate(_get_visible(db, slug))


def _client_ip(request: Request) -> str:
    if get_settings().trust_proxy:
        fwd = request.headers.get("x-forwarded-for")
        if fwd:
            return fwd.split(",")[0].strip()
    return request.client.host if request.client else "unknown"


@router.post("/posts/{slug}/view", response_model=ViewResponse)
def count_view(slug: str, request: Request, db: Session = Depends(get_db)) -> ViewResponse:
    """Tăng lượt xem, tối đa 1 lần / IP / ngày. IP chỉ lưu dạng băm."""
    post = _get_visible(db, slug)
    ip_hash = hashlib.sha256(
        f"{get_settings().view_salt}:{_client_ip(request)}".encode()
    ).hexdigest()
    counted = True
    try:
        with db.begin_nested():
            db.add(PostView(post_id=post.id, ip_hash=ip_hash, day=utcnow().date()))
            db.flush()
    except IntegrityError:
        counted = False
    if counted:
        db.execute(update(Post).where(Post.id == post.id).values(views=Post.views + 1))
    db.commit()
    db.refresh(post)
    return ViewResponse(views=post.views, counted=counted)

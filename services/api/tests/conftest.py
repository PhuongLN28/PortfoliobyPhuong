import os

# Phải đặt trước khi import app.
os.environ.setdefault("DATABASE_URL", "sqlite+pysqlite:///:memory:")
os.environ["ADMIN_API_TOKEN"] = "test-admin-token"
os.environ["RUN_SCHEDULER"] = "false"
os.environ["VIEW_SALT"] = "test-salt"
# Test không được phụ thuộc file .env của máy dev (vd. S3 giả, URL revalidate): biến môi trường
# ưu tiên hơn .env, nên đặt rỗng = "chưa cấu hình". Test nào cần cấu hình thì tự truyền Settings.
for _name in (
    "S3_ENDPOINT",
    "S3_BUCKET",
    "S3_ACCESS_KEY",
    "S3_SECRET_KEY",
    "S3_PUBLIC_BASE_URL",
    "WEB_REVALIDATE_URL",
    "REVALIDATE_SECRET",
):
    os.environ[_name] = ""

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402
from sqlalchemy import create_engine  # noqa: E402
from sqlalchemy.orm import sessionmaker  # noqa: E402
from sqlalchemy.pool import StaticPool  # noqa: E402

from app import revalidate  # noqa: E402
from app.db import Base, get_db  # noqa: E402
from app.main import app  # noqa: E402

AUTH = {"Authorization": "Bearer test-admin-token"}


@pytest.fixture
def engine():
    url = os.environ.get("TEST_DATABASE_URL")
    if url:  # Chạy trên Postgres thật: kiểm tra cả ARRAY và kiểu cột.
        eng = create_engine(url)
    else:
        eng = create_engine(
            "sqlite+pysqlite:///:memory:",
            connect_args={"check_same_thread": False},
            poolclass=StaticPool,
        )
    Base.metadata.drop_all(eng)
    Base.metadata.create_all(eng)
    yield eng
    Base.metadata.drop_all(eng)


@pytest.fixture
def session_factory(engine):
    return sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)


@pytest.fixture
def db(session_factory):
    with session_factory() as s:
        yield s


@pytest.fixture
def revalidated(monkeypatch):
    """Ghi lại các lần gọi revalidate thay vì gọi HTTP thật."""
    calls: list[list[str]] = []
    monkeypatch.setattr(revalidate, "notify", lambda slugs=(): calls.append(list(slugs)))
    return calls


@pytest.fixture
def client(session_factory, revalidated):
    def _get_db():
        with session_factory() as s:
            yield s

    app.dependency_overrides[get_db] = _get_db
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.clear()


@pytest.fixture
def auth():
    return AUTH


def make_post(client, **overrides):
    body = {"title": "Hello World", "excerpt": "An excerpt", "content_md": "some words here"}
    body.update(overrides)
    r = client.post("/admin/posts", json=body, headers=AUTH)
    assert r.status_code == 201, r.text
    return r.json()

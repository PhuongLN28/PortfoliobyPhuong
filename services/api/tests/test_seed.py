from app import seed
from app.models import Post

from .conftest import AUTH


def test_seed_is_idempotent_public_safe_and_removable(client, db, session_factory, monkeypatch):
    monkeypatch.setattr(seed, "SessionLocal", session_factory)
    assert seed.seed() == len(seed.SEED)
    assert seed.seed() == 0  # chạy lại không nhân đôi

    public = client.get("/public/posts", params={"page_size": 100}).json()
    assert public["total"] == 7  # chỉ 7 bài đã publish, 2 bản nháp không lộ ra
    assert client.get("/public/posts/featured").json()["slug"] == "tables-from-tender-docs-llm"
    assert client.get("/public/posts/deepstream-jetson-guide").status_code == 404

    # Bài thật do chủ site viết không bị seed.remove đụng tới.
    real = client.post("/admin/posts", json={"title": "Real post"}, headers=AUTH).json()
    assert seed.remove() == len(seed.SEED)
    assert db.query(Post).count() == 1
    assert str(db.query(Post).one().id) == real["id"]

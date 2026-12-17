from datetime import timedelta

from app.models import Post, Status
from app.scheduler import publish_due_posts
from app.services import utcnow

from .conftest import AUTH, make_post


def test_create_computes_slug_and_stats(client):
    p = make_post(client, title="Trích xuất bảng bằng LLM", content_md="word " * 250)
    assert p["slug"] == "trich-xuat-bang-bang-llm"
    assert p["status"] == "draft"
    assert p["word_count"] == 250
    assert p["reading_minutes"] == 2


def test_duplicate_slug_gets_suffix(client):
    a = make_post(client, title="Same title")
    b = make_post(client, title="Same title")
    c = make_post(client, title="Same title")
    assert (a["slug"], b["slug"], c["slug"]) == ("same-title", "same-title-2", "same-title-3")


def test_patch_updates_stats_and_slug_conflict(client):
    a = make_post(client, title="First")
    b = make_post(client, title="Second")
    r = client.patch(f"/admin/posts/{b['id']}", json={"slug": "first"}, headers=AUTH)
    assert r.json()["slug"] == "first-2"
    r = client.patch(f"/admin/posts/{a['id']}", json={"content_md": "w " * 500}, headers=AUTH)
    assert r.json()["word_count"] == 500
    assert r.json()["reading_minutes"] == 3


def test_patch_ignores_null_for_required_fields(client):
    a = make_post(client, title="Keep me")
    r = client.patch(f"/admin/posts/{a['id']}", json={"title": None, "excerpt": None}, headers=AUTH)
    assert r.status_code == 200
    assert r.json()["title"] == "Keep me"


def test_rejects_bad_cover_url(client):
    r = client.post(
        "/admin/posts",
        json={"title": "x", "cover_url": "javascript:alert(1)"},
        headers=AUTH,
    )
    assert r.status_code == 422


def test_tags_are_deduped_and_limited(client):
    p = make_post(client, tags=["LLM", "llm", " RAG ", ""])
    assert p["tags"] == ["LLM", "RAG"]
    r = client.post(
        "/admin/posts", json={"title": "x", "tags": [str(i) for i in range(11)]}, headers=AUTH
    )
    assert r.status_code == 422


def test_only_one_featured(client):
    a = make_post(client, title="A", featured=True)
    b = make_post(client, title="B", featured=True)
    assert client.get(f"/admin/posts/{a['id']}", headers=AUTH).json()["featured"] is False
    assert client.get(f"/admin/posts/{b['id']}", headers=AUTH).json()["featured"] is True


def test_counts_and_filters(client):
    a = make_post(client, title="Alpha LLM", category="llm", tags=["rag"])
    b = make_post(client, title="Beta CV", category="cv")
    make_post(client, title="Gamma", category="cv")
    client.post(f"/admin/posts/{a['id']}/publish", headers=AUTH)
    future = (utcnow() + timedelta(days=1)).isoformat()
    client.post(f"/admin/posts/{b['id']}/publish", json={"scheduled_at": future}, headers=AUTH)

    assert client.get("/admin/posts/counts", headers=AUTH).json() == {
        "all": 3,
        "published": 1,
        "drafts": 1,
        "scheduled": 1,
    }

    def titles(**params):
        r = client.get("/admin/posts", params=params, headers=AUTH).json()
        return sorted(i["title"] for i in r["items"]), r["total"]

    assert titles(status="draft") == (["Gamma"], 1)
    assert titles(status="published") == (["Alpha LLM"], 1)
    assert titles(category="cv") == (["Beta CV", "Gamma"], 2)
    assert titles(q="rag") == (["Alpha LLM"], 1)  # tìm theo tag
    assert titles(q="%") == ([], 0)  # ký tự đặc biệt LIKE không khớp tất cả
    r = client.get(
        "/admin/posts", params={"sort": "title_asc", "page_size": 2}, headers=AUTH
    ).json()
    assert [i["title"] for i in r["items"]] == ["Alpha LLM", "Beta CV"]
    assert r["total"] == 3
    assert client.get("/admin/posts", params={"sort": "bogus"}, headers=AUTH).status_code == 422


def test_publish_unpublish_cycle_and_revalidate(client, revalidated):
    p = make_post(client, title="Cycle")
    r = client.post(f"/admin/posts/{p['id']}/publish", headers=AUTH)
    assert r.json()["status"] == "published"
    assert r.json()["published_at"] is not None
    assert revalidated[-1] == ["cycle"]
    r = client.post(f"/admin/posts/{p['id']}/unpublish", headers=AUTH)
    assert r.json()["status"] == "draft"
    assert r.json()["published_at"] is None
    assert revalidated[-1] == ["cycle"]


def test_editing_published_post_revalidates_old_and_new_slug(client, revalidated):
    p = make_post(client, title="Old name")
    client.post(f"/admin/posts/{p['id']}/publish", headers=AUTH)
    client.patch(f"/admin/posts/{p['id']}", json={"slug": "new-name"}, headers=AUTH)
    assert revalidated[-1] == ["old-name", "new-name"]


def test_editing_draft_does_not_revalidate(client, revalidated):
    p = make_post(client, title="Quiet")
    client.patch(f"/admin/posts/{p['id']}", json={"excerpt": "x"}, headers=AUTH)
    assert revalidated == []


def test_schedule_and_publish_due(client, db, revalidated):
    p = make_post(client, title="Later")
    future = (utcnow() + timedelta(hours=2)).isoformat()
    r = client.post(f"/admin/posts/{p['id']}/publish", json={"scheduled_at": future}, headers=AUTH)
    assert r.json()["status"] == "scheduled"
    assert client.get("/public/posts/later").status_code == 404
    assert publish_due_posts(db) == []  # chưa đến giờ

    row = db.get(Post, __import__("uuid").UUID(p["id"]))
    row.scheduled_at = utcnow() - timedelta(minutes=1)
    db.commit()
    assert publish_due_posts(db) == ["later"]
    db.refresh(row)
    assert row.status == Status.published
    assert row.scheduled_at is None
    assert client.get("/public/posts/later").status_code == 200


def test_delete_and_duplicate(client, revalidated):
    p = make_post(client, title="Dup me", featured=True, tags=["a"])
    d = client.post(f"/admin/posts/{p['id']}/duplicate", headers=AUTH).json()
    assert d["title"] == "Dup me (copy)"
    assert d["slug"] == "dup-me-copy"
    assert d["status"] == "draft" and d["featured"] is False and d["tags"] == ["a"]
    assert client.delete(f"/admin/posts/{p['id']}", headers=AUTH).status_code == 204
    assert client.get(f"/admin/posts/{p['id']}", headers=AUTH).status_code == 404


def test_deleting_published_post_revalidates(client, revalidated):
    p = make_post(client, title="Gone")
    client.post(f"/admin/posts/{p['id']}/publish", headers=AUTH)
    client.delete(f"/admin/posts/{p['id']}", headers=AUTH)
    assert revalidated[-1] == ["gone"]

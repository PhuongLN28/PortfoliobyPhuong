from .conftest import AUTH, make_post


def publish(client, post):
    r = client.post(f"/admin/posts/{post['id']}/publish", headers=AUTH)
    assert r.status_code == 200
    return r.json()


def test_public_never_returns_drafts(client):
    d = make_post(client, title="Secret draft", featured=True)
    assert client.get("/public/posts").json() == {
        "items": [],
        "total": 0,
        "page": 1,
        "page_size": 9,
    }
    assert client.get(f"/public/posts/{d['slug']}").status_code == 404
    assert client.get("/public/posts/featured").json() is None
    assert client.post(f"/public/posts/{d['slug']}/view").status_code == 404
    assert client.get("/public/posts", params={"q": "secret"}).json()["total"] == 0


def test_public_hides_scheduled_and_non_public(client):
    from datetime import timedelta

    from app.services import utcnow

    s = make_post(client, title="Scheduled one")
    client.post(
        f"/admin/posts/{s['id']}/publish",
        json={"scheduled_at": (utcnow() + timedelta(days=1)).isoformat()},
        headers=AUTH,
    )
    h = make_post(client, title="Hidden one", is_public=False)
    publish(client, h)
    assert client.get("/public/posts").json()["total"] == 0
    assert client.get("/public/posts/hidden-one").status_code == 404
    # bật công khai thì thấy
    client.patch(f"/admin/posts/{h['id']}", json={"is_public": True}, headers=AUTH)
    assert client.get("/public/posts/hidden-one").status_code == 200


def test_published_visible_then_gone_after_unpublish(client):
    p = make_post(client, title="Visible", content_md="# Hi\n\nbody")
    publish(client, p)
    r = client.get("/public/posts/visible")
    assert r.status_code == 200
    body = r.json()
    assert body["content_md"] == "# Hi\n\nbody"
    assert "views" not in body and "status" not in body and "is_seed" not in body
    client.post(f"/admin/posts/{p['id']}/unpublish", headers=AUTH)
    assert client.get("/public/posts/visible").status_code == 404


def test_list_filters_pagination_and_exclude_featured(client):
    for i in range(5):
        publish(client, make_post(client, title=f"Post {i}", category="cv" if i < 3 else "llm"))
    f = publish(client, make_post(client, title="Star", featured=True, category="llm"))
    r = client.get("/public/posts", params={"page_size": 4}).json()
    assert r["total"] == 6 and len(r["items"]) == 4
    r2 = client.get("/public/posts", params={"page_size": 4, "page": 2}).json()
    assert len(r2["items"]) == 2
    assert client.get("/public/posts", params={"category": "cv"}).json()["total"] == 3
    assert client.get("/public/posts", params={"exclude_featured": True}).json()["total"] == 5
    assert client.get("/public/posts", params={"q": "star"}).json()["items"][0]["slug"] == f["slug"]
    assert client.get("/public/posts/featured").json()["slug"] == f["slug"]
    assert client.get("/public/posts", params={"page_size": 101}).status_code == 422


def test_view_counted_once_per_ip_per_day(client):
    p = publish(client, make_post(client, title="Viewed"))
    a = client.post(f"/public/posts/{p['slug']}/view").json()
    b = client.post(f"/public/posts/{p['slug']}/view").json()
    assert a == {"views": 1, "counted": True}
    assert b == {"views": 1, "counted": False}
    assert client.get(f"/admin/posts/{p['id']}", headers=AUTH).json()["views"] == 1

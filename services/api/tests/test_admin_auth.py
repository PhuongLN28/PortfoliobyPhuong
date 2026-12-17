import pytest

ROUTES = [
    ("get", "/admin/posts"),
    ("get", "/admin/posts/counts"),
    ("post", "/admin/posts"),
    ("get", "/admin/posts/00000000-0000-0000-0000-000000000000"),
    ("patch", "/admin/posts/00000000-0000-0000-0000-000000000000"),
    ("delete", "/admin/posts/00000000-0000-0000-0000-000000000000"),
    ("post", "/admin/posts/00000000-0000-0000-0000-000000000000/publish"),
    ("post", "/admin/posts/00000000-0000-0000-0000-000000000000/unpublish"),
    ("post", "/admin/posts/00000000-0000-0000-0000-000000000000/duplicate"),
    ("post", "/admin/uploads/presign"),
]


@pytest.mark.parametrize(("method", "path"), ROUTES)
def test_missing_token_is_401(client, method, path):
    assert getattr(client, method)(path).status_code == 401


@pytest.mark.parametrize(("method", "path"), ROUTES)
def test_wrong_token_is_401(client, method, path):
    r = getattr(client, method)(path, headers={"Authorization": "Bearer nope"})
    assert r.status_code == 401


def test_wrong_scheme_is_401(client):
    r = client.get("/admin/posts", headers={"Authorization": "Basic test-admin-token"})
    assert r.status_code == 401


def test_empty_bearer_is_401(client):
    assert client.get("/admin/posts", headers={"Authorization": "Bearer "}).status_code == 401


def test_correct_token_ok(client, auth):
    assert client.get("/admin/posts", headers=auth).status_code == 200


def test_unconfigured_token_fails_closed(client, monkeypatch):
    from app import auth as auth_module

    class Empty:
        admin_api_token = ""

    monkeypatch.setattr(auth_module, "get_settings", lambda: Empty())
    r = client.get("/admin/posts", headers={"Authorization": "Bearer "})
    assert r.status_code == 401
    r = client.get("/admin/posts", headers={"Authorization": "Bearer anything"})
    assert r.status_code == 401

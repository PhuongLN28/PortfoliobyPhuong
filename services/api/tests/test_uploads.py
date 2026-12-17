from app.config import Settings
from app.routers import admin

from .conftest import AUTH

S3 = Settings(
    s3_endpoint="https://example.r2.cloudflarestorage.com",
    s3_bucket="bucket",
    s3_access_key="AK",
    s3_secret_key="SK",
    s3_public_base_url="https://cdn.example.com/",
)


def test_presign_503_when_not_configured(client):
    r = client.post(
        "/admin/uploads/presign",
        json={"filename": "a.png", "content_type": "image/png"},
        headers=AUTH,
    )
    assert r.status_code == 503


def test_presign_ok(client, monkeypatch):
    monkeypatch.setattr(admin, "get_settings", lambda: S3)
    r = client.post(
        "/admin/uploads/presign",
        json={"filename": "cover.png", "content_type": "image/png", "size": 1000},
        headers=AUTH,
    )
    assert r.status_code == 200
    body = r.json()
    assert body["key"].startswith("posts/") and body["key"].endswith(".png")
    assert body["public_url"] == f"https://cdn.example.com/{body['key']}"
    assert "X-Amz-Signature" in body["upload_url"]
    assert body["headers"] == {"Content-Type": "image/png"}


def test_presign_rejects_svg_and_oversize(client, monkeypatch):
    monkeypatch.setattr(admin, "get_settings", lambda: S3)
    svg = client.post(
        "/admin/uploads/presign",
        json={"filename": "x.svg", "content_type": "image/svg+xml"},
        headers=AUTH,
    )
    assert svg.status_code == 415
    big = client.post(
        "/admin/uploads/presign",
        json={"filename": "x.png", "content_type": "image/png", "size": 11 * 1024 * 1024},
        headers=AUTH,
    )
    assert big.status_code == 413

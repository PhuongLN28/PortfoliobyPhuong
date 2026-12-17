import httpx

from app import revalidate
from app.config import get_settings


def _configure(monkeypatch):
    settings = get_settings()
    monkeypatch.setattr(settings, "web_revalidate_url", "http://web.test/api/revalidate")
    monkeypatch.setattr(settings, "revalidate_secret", "s3cret")
    monkeypatch.setattr(revalidate.time, "sleep", lambda _s: None)


def test_notify_sends_secret_tags_and_paths(monkeypatch):
    _configure(monkeypatch)
    sent = {}

    def fake_post(url, json, headers, timeout):
        sent.update(url=url, json=json, headers=headers)
        return httpx.Response(200, request=httpx.Request("POST", url))

    monkeypatch.setattr(revalidate.httpx, "post", fake_post)
    revalidate.notify(["a", "b", "a"])
    assert sent["url"] == "http://web.test/api/revalidate"
    assert sent["headers"] == {"x-revalidate-secret": "s3cret"}
    assert sent["json"] == {"tags": ["posts"], "paths": ["/blog", "/blog/a", "/blog/b"]}


def test_notify_retries_transient_failures(monkeypatch):
    _configure(monkeypatch)
    calls = []

    def flaky_post(url, json, headers, timeout):
        calls.append(1)
        if len(calls) < 3:
            raise httpx.ReadTimeout("slow cold start")
        return httpx.Response(200, request=httpx.Request("POST", url))

    monkeypatch.setattr(revalidate.httpx, "post", flaky_post)
    revalidate.notify(["x"])
    assert len(calls) == 3


def test_notify_gives_up_quietly_after_retries(monkeypatch):
    _configure(monkeypatch)
    calls = []

    def dead_post(url, json, headers, timeout):
        calls.append(1)
        raise httpx.ConnectError("down")

    monkeypatch.setattr(revalidate.httpx, "post", dead_post)
    # Không được raise: thao tác của Studio không hỏng chỉ vì web đang tắt.
    revalidate.notify(["x"])
    assert len(calls) == len(revalidate.RETRY_DELAYS) + 1


def test_notify_skipped_when_not_configured(monkeypatch):
    settings = get_settings()
    monkeypatch.setattr(settings, "web_revalidate_url", "")

    def boom(*_a, **_k):
        raise AssertionError("must not call the web")

    monkeypatch.setattr(revalidate.httpx, "post", boom)
    revalidate.notify(["x"])

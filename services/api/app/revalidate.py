"""Báo cho web công khai làm mới cache (ISR theo yêu cầu) sau khi bài thay đổi."""

import logging
import time
from collections.abc import Iterable

import httpx

from app.config import get_settings

log = logging.getLogger(__name__)

# Web có thể đang khởi động lạnh hoặc deploy dở: thử lại vài lần rồi mới bỏ cuộc.
RETRY_DELAYS = (1.0, 3.0)
TIMEOUT = 10.0


def notify(slugs: Iterable[str] = ()) -> None:
    settings = get_settings()
    if not settings.web_revalidate_url or not settings.revalidate_secret:
        log.info("Revalidate bị bỏ qua: chưa cấu hình WEB_REVALIDATE_URL/REVALIDATE_SECRET")
        return
    paths = ["/blog", *(f"/blog/{s}" for s in dict.fromkeys(slugs))]
    for attempt in range(len(RETRY_DELAYS) + 1):
        try:
            httpx.post(
                settings.web_revalidate_url,
                json={"tags": ["posts"], "paths": paths},
                headers={"x-revalidate-secret": settings.revalidate_secret},
                timeout=TIMEOUT,
            ).raise_for_status()
            return
        except httpx.HTTPError:
            if attempt == len(RETRY_DELAYS):
                # Không làm hỏng thao tác của Studio; ISR sẽ tự làm mới theo chu kỳ dự phòng.
                log.exception("Gọi revalidate thất bại sau %d lần thử", attempt + 1)
                return
            log.warning("Gọi revalidate lỗi, thử lại sau %.0fs", RETRY_DELAYS[attempt])
            time.sleep(RETRY_DELAYS[attempt])

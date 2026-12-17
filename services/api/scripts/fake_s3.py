"""S3 giả rất nhỏ cho dev/CI: nhận PUT presigned và phục vụ lại bằng GET. KHÔNG dùng cho production.

Không kiểm tra chữ ký; chỉ đủ để chạy thử luồng upload ảnh của Studio mà không cần bucket thật.

    python scripts/fake_s3.py            # cổng 9100
    S3_ENDPOINT=http://localhost:9100 S3_BUCKET=media S3_ACCESS_KEY=x S3_SECRET_KEY=y \
    S3_PUBLIC_BASE_URL=http://localhost:9100/media uvicorn app.main:app
"""

import sys
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlsplit

STORE: dict[str, tuple[str, bytes]] = {}
MAX_BYTES = 12 * 1024 * 1024


class Handler(BaseHTTPRequestHandler):
    def _cors(self) -> None:
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, PUT, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "*")

    def _key(self) -> str:
        return urlsplit(self.path).path

    def do_OPTIONS(self) -> None:  # noqa: N802
        self.send_response(204)
        self._cors()
        self.end_headers()

    def do_PUT(self) -> None:  # noqa: N802
        length = int(self.headers.get("Content-Length", 0))
        if length > MAX_BYTES:
            self.send_response(413)
            self._cors()
            self.end_headers()
            return
        STORE[self._key()] = (
            self.headers.get("Content-Type", "application/octet-stream"),
            self.rfile.read(length),
        )
        self.send_response(200)
        self._cors()
        self.end_headers()

    def do_GET(self) -> None:  # noqa: N802
        item = STORE.get(self._key())
        if item is None:
            self.send_response(404)
            self._cors()
            self.end_headers()
            return
        content_type, body = item
        self.send_response(200)
        self._cors()
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, fmt: str, *args) -> None:
        sys.stderr.write("fake-s3: " + fmt % args + "\n")


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 9100
    print(f"fake S3 listening on http://localhost:{port}", flush=True)
    ThreadingHTTPServer(("127.0.0.1", port), Handler).serve_forever()

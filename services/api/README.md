# API (`api.phuong.ai`)

FastAPI + SQLAlchemy 2 + Alembic + Postgres. Public API cho blog, Admin API cho Studio (Bearer `ADMIN_API_TOKEN`).

## Chạy cục bộ

```bash
# 1. Postgres (cổng 5434 trên host)
docker compose up -d postgres            # chạy ở thư mục gốc repo

# 2. Python 3.12 + phụ thuộc
cd services/api
uv venv --python 3.12 && uv pip install -e ".[dev]"    # hoặc: python -m venv .venv && pip install -e ".[dev]"
cp .env.example .env                                    # điền ADMIN_API_TOKEN, REVALIDATE_SECRET...

# 3. Migration + dữ liệu mẫu (tuỳ chọn) + chạy
alembic upgrade head
python -m app.seed                       # 9 bài mẫu (is_seed=true). Xoá: python -m app.seed --remove
uvicorn app.main:app --reload --port 8000
```

OpenAPI: http://localhost:8000/docs

## Kiểm tra

```bash
ruff check . && ruff format --check .
pytest                                   # SQLite mặc định
TEST_DATABASE_URL=postgresql+psycopg://phuong:phuong@localhost:5434/phuong_test pytest   # Postgres thật
```

## Upload ảnh (S3-compatible)

`POST /admin/uploads/presign` trả presigned URL (PUT). Cần `S3_ENDPOINT`, `S3_BUCKET`, `S3_ACCESS_KEY`, `S3_SECRET_KEY`, `S3_PUBLIC_BASE_URL`; thiếu thì trả 503.
Chỉ nhận PNG/JPEG/WebP/GIF/AVIF, tối đa 10 MB (SVG bị loại vì rủi ro XSS).

- Bucket phải bật **CORS** cho `PUT` từ origin của Studio.
- Dev không cần bucket thật: `python scripts/fake_s3.py` (cổng 9100) rồi dùng các `S3_*` trong `.env.example`. **Không dùng cho production.**

## Revalidate web

Sau khi publish / unpublish / sửa bài đã publish / xoá, API gọi `WEB_REVALIDATE_URL` với header `x-revalidate-secret` (thử lại 3 lần nếu lỗi tạm thời). Bài `scheduled` được chuyển sang `published` bởi job APScheduler chạy mỗi phút (`RUN_SCHEDULER=true`; chỉ bật ở **một** instance).

## Triển khai

`Dockerfile` chạy `alembic upgrade head` rồi `uvicorn`. `fly.toml` là ví dụ cho Fly.io. Xem [`docs/DEPLOY.md`](../../docs/DEPLOY.md).

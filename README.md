# phuong.ai

Website cá nhân của **Ly Nhat Phuong** (AI Engineer): trang Portfolio, Blog công khai và **Studio** để viết và quản lý bài, cùng một **API** phía sau.

## Giới thiệu project

- **Portfolio** (`/`): giới thiệu, kinh nghiệm, dự án, kỹ năng, bài viết mới và liên hệ; có nút tải CV.
- **Blog** (`/blog`, `/blog/[slug]`): danh sách bài có lọc theo chủ đề và tìm kiếm, trang bài có mục lục, đếm lượt xem, RSS, sitemap và ảnh OG.
- **Studio**: đăng nhập, danh sách bài (lọc, tìm, sắp xếp, nhân bản, huỷ publish, xoá), trình soạn thảo Tiptap lưu Markdown với tự lưu, slash menu, upload ảnh bìa và ảnh trong bài, lên lịch đăng.
- **API**: endpoint công khai cho blog và endpoint admin cho Studio.

### Cấu trúc thư mục

| Thư mục             | Nội dung                                                                     | Cổng dev |
| ------------------- | ---------------------------------------------------------------------------- | -------- |
| `apps/web`          | Next.js: Portfolio, Blog, RSS, sitemap, OG image                             | 3000     |
| `apps/studio`       | Next.js + Auth.js: đăng nhập, quản lý bài, Editor                            | 3001     |
| `services/api`      | FastAPI + SQLAlchemy + Alembic + Postgres: API public và admin               | 8000     |
| `packages/ui`       | Design tokens, Tailwind preset, font, component dùng chung                   | —        |
| `packages/markdown` | Render Markdown → HTML an toàn (sanitize, tô màu code) dùng chung web/Studio | —        |
| `packages/config`   | `tsconfig` cơ sở                                                             | —        |
| `e2e`               | Kiểm thử Playwright toàn luồng                                               | —        |
| `docs`, `scripts`   | Hướng dẫn triển khai, script verify và backup                                | —        |

### Kiến trúc

```
Trình duyệt ── phuong.ai (web) ── API_URL ──▶ api.phuong.ai (FastAPI) ──▶ Postgres
      │                                          ▲   │
      │ POST /public/posts/{slug}/view (đếm lượt) │   └─▶ POST phuong.ai/api/revalidate (ISR)
      │                                          │
      └── studio.phuong.ai (Studio, sau Cloudflare Access) ── Bearer ADMIN_API_TOKEN (chỉ server)
```

- Web đọc bài qua API công khai (không bao giờ thấy bài nháp), render ISR; khi publish, huỷ publish, sửa hoặc xoá bài, API gọi `/api/revalidate` nên thay đổi hiện ra trong vài giây.
- Studio gọi API **ở server** bằng `ADMIN_API_TOKEN`; trình duyệt chỉ nói chuyện với route handler của Studio (cần phiên đăng nhập và cùng origin).
- Bài lưu dạng Markdown (`content_md`); trang đọc và preview trong Studio dùng chung `@phuong/markdown` nên hiển thị giống hệt nhau.

## Công nghệ sử dụng

| Lớp         | Công nghệ                                                                                             |
| ----------- | ----------------------------------------------------------------------------------------------------- |
| Web, Studio | Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS 3.4 (preset chung `@phuong/ui`)           |
| Font        | Inter, Space Grotesk, JetBrains Mono (tự host bằng `@fontsource`)                                     |
| Studio      | Auth.js v5 (email + mật khẩu, GitHub tuỳ chọn), Tiptap 3 + `tiptap-markdown`                          |
| Markdown    | unified / remark / rehype (`remark-gfm`, `rehype-sanitize`), Shiki                                    |
| API         | Python 3.12, FastAPI, Pydantic 2, SQLAlchemy 2, Alembic, psycopg 3, APScheduler, boto3                |
| Dữ liệu     | PostgreSQL 16; ảnh lưu ở kho S3-compatible (Cloudflare R2) qua presigned URL                          |
| Công cụ     | pnpm workspaces + Turborepo, ESLint, Prettier, Ruff, Docker                                           |
| Kiểm thử    | Vitest, pytest, Playwright + axe-core                                                                 |
| CI/CD       | GitHub Actions                                                                                        |
| Triển khai  | Vercel (web, Studio), Fly.io / Railway / Render (API), Postgres managed, Cloudflare (R2, DNS, Access) |

## Cách chạy project

**Yêu cầu:** Node ≥ 22, pnpm (`npm i -g pnpm`), Docker (cho Postgres), Python 3.12 (khuyến nghị [`uv`](https://docs.astral.sh/uv/)).

### 1. Cài phụ thuộc và bật Postgres

```bash
pnpm install

# Postgres (cổng 5434 trên máy, tránh đụng Postgres cài sẵn ở 5432/5433)
docker compose up -d postgres
```

### 2. API (cổng 8000)

```bash
cd services/api
uv venv --python 3.12 && uv pip install -e ".[dev]"   # hoặc: python -m venv .venv && pip install -e ".[dev]"
cp .env.example .env                                   # điền ADMIN_API_TOKEN, REVALIDATE_SECRET
.venv/Scripts/python -m alembic upgrade head           # Linux/macOS: .venv/bin/python
.venv/Scripts/python -m app.seed                       # bài mẫu (tuỳ chọn; xoá bằng: -m app.seed --remove)
.venv/Scripts/python -m uvicorn app.main:app --reload --port 8000
```

Tài liệu OpenAPI: http://localhost:8000/docs

### 3. Web và Studio (cổng 3000 và 3001)

Mở terminal khác, ở thư mục gốc repo:

```bash
cp apps/web/.env.example apps/web/.env.local
cp apps/studio/.env.example apps/studio/.env.local
pnpm --filter studio hash-password "mật-khẩu-12-ký-tự-trở-lên"   # dán dòng in ra vào apps/studio/.env.local

pnpm dev          # web http://localhost:3000, Studio http://localhost:3001
```

Trong `apps/studio/.env.local` đặt `ALLOWED_EMAILS` là email của bạn và `AUTH_SECRET` (`openssl rand -base64 32`).
`ADMIN_API_TOKEN` (API ↔ Studio) và `REVALIDATE_SECRET` (API ↔ Web) phải **giống nhau** ở mọi nơi dùng. Không commit file `.env*` (trừ `.env.example`).

### Upload ảnh khi chạy local

API cần các biến `S3_*`. Không có bucket thật thì chạy kho S3 giả (chỉ dùng cho dev) rồi dùng các giá trị `S3_*` trong `services/api/.env.example`:

```bash
python services/api/scripts/fake_s3.py     # cổng 9100
```

### Lệnh thường dùng

| Lệnh                               | Tác dụng                                                                                            |
| ---------------------------------- | --------------------------------------------------------------------------------------------------- |
| `pnpm dev`                         | Chạy web và Studio ở chế độ dev                                                                     |
| `pnpm build`                       | Build web và Studio                                                                                 |
| `pnpm lint` / `typecheck` / `test` | ESLint / TypeScript / Vitest (qua Turborepo)                                                        |
| `pnpm format` / `format:check`     | Prettier                                                                                            |
| `pnpm lint:api` / `test:api`       | Ruff / pytest của API                                                                               |
| `pnpm test:e2e`                    | Playwright (cần Postgres, API, web, Studio đang chạy; thêm `E2E_EMAIL`, `E2E_PASSWORD`)             |
| `pnpm verify`                      | Chạy toàn bộ: lint → format → typecheck → test → build → ruff + pytest → e2e (tắt dev server trước) |

## Cách deploy

Mỗi thành phần deploy riêng. Bản đầy đủ (kèm Cloudflare Access, backup, checklist) nằm ở [`docs/DEPLOY.md`](docs/DEPLOY.md).

| Thành phần       | Domain             | Nơi chạy                                         | Thư mục        |
| ---------------- | ------------------ | ------------------------------------------------ | -------------- |
| Portfolio + Blog | `phuong.ai`        | Vercel (project 1)                               | `apps/web`     |
| Studio           | `studio.phuong.ai` | Vercel (project 2) + Cloudflare Access           | `apps/studio`  |
| API              | `api.phuong.ai`    | Fly.io / Railway / Render                        | `services/api` |
| Database         | —                  | Postgres managed (Neon, Supabase, Fly Postgres…) | —              |
| Ảnh              | `cdn.phuong.ai`    | Cloudflare R2 (hoặc S3-compatible)               | —              |

**Thứ tự:** Postgres → API (kèm migration) → bucket ảnh → Web → Studio → DNS + Cloudflare Access → backup.

Tạo secret ngẫu nhiên, mỗi cái một giá trị riêng:

```bash
openssl rand -hex 32      # ADMIN_API_TOKEN, REVALIDATE_SECRET, VIEW_SALT
openssl rand -base64 32   # AUTH_SECRET
```

### API (ví dụ Fly.io, đã có `services/api/fly.toml`)

```bash
cd services/api
fly launch --no-deploy --copy-config
fly secrets set \
  DATABASE_URL='postgresql+psycopg://USER:PASS@HOST:5432/DB?sslmode=require' \
  ADMIN_API_TOKEN='...' REVALIDATE_SECRET='...' VIEW_SALT='...' \
  S3_ENDPOINT='https://<account>.r2.cloudflarestorage.com' S3_BUCKET='...' \
  S3_ACCESS_KEY='...' S3_SECRET_KEY='...' S3_PUBLIC_BASE_URL='https://cdn.phuong.ai'
fly deploy
fly certs add api.phuong.ai
```

- Migration (`alembic upgrade head`) chạy qua `release_command` trước khi bản mới nhận lưu lượng. Railway/Render dùng `Dockerfile` có sẵn, nó tự chạy migration khi khởi động.
- Chỉ **một** instance đặt `RUN_SCHEDULER=true` (job publish bài đã lên lịch).
- `TRUST_PROXY=true` chỉ khi API đứng sau proxy đáng tin (Fly, Cloudflare).
- Kiểm tra: `curl https://api.phuong.ai/health` trả `{"status":"ok"}`; `curl https://api.phuong.ai/admin/posts` phải trả **401**.

### Bucket ảnh (Cloudflare R2)

Tạo bucket, gắn domain `cdn.phuong.ai`, tạo API token (Object Read & Write) và bật CORS để trình duyệt PUT ảnh từ Studio:

```json
[
  {
    "AllowedOrigins": ["https://studio.phuong.ai"],
    "AllowedMethods": ["PUT"],
    "AllowedHeaders": ["Content-Type"],
    "MaxAgeSeconds": 3600
  }
]
```

### Web (Vercel, Root Directory = `apps/web`)

Bật "Include source files outside of the Root Directory" để dùng `packages/*`.

| Biến                   | Giá trị                 |
| ---------------------- | ----------------------- |
| `API_URL`              | `https://api.phuong.ai` |
| `NEXT_PUBLIC_API_URL`  | `https://api.phuong.ai` |
| `NEXT_PUBLIC_SITE_URL` | `https://phuong.ai`     |
| `REVALIDATE_SECRET`    | cùng giá trị với API    |

File CV nằm ở `apps/web/public/LyNhatPhuong-CV.pdf`.

### Studio (Vercel, Root Directory = `apps/studio`)

| Biến                    | Giá trị                                                                                |
| ----------------------- | -------------------------------------------------------------------------------------- |
| `API_URL`               | `https://api.phuong.ai`                                                                |
| `ADMIN_API_TOKEN`       | cùng giá trị với API (**không** đặt tiền tố `NEXT_PUBLIC_`)                            |
| `AUTH_SECRET`           | `openssl rand -base64 32`                                                              |
| `ALLOWED_EMAILS`        | email của bạn                                                                          |
| `OWNER_PASSWORD_HASH`   | `pnpm --filter studio hash-password "..."` (bỏ dấu `\` trước `$` khi nhập trên Vercel) |
| `AUTH_GITHUB_ID/SECRET` | tuỳ chọn; callback `https://studio.phuong.ai/api/auth/callback/github`                 |
| `NEXT_PUBLIC_WEB_URL`   | `https://phuong.ai`                                                                    |

### Cloudflare Access và backup

- Đặt **Cloudflare Access** (Zero Trust → Applications → Self-hosted) trước `studio.phuong.ai`, policy Allow theo email của bạn, để người lạ bị chặn trước cả trang đăng nhập.
- Bật backup tự động của nhà cung cấp Postgres; có thêm `scripts/backup-db.sh` (pg_dump → gzip → tuỳ chọn tải lên bucket) để sao lưu độc lập.
- Vercel tự deploy khi `main` đổi. Workflow `.github/workflows/ci.yml` chạy lint, test, build, pytest (Postgres thật) và e2e cho mọi push và Pull Request.

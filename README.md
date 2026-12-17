# phuong.ai

Monorepo của **phuong.ai**: Portfolio + Blog công khai, **Studio** (viết và quản lý bài) và **API**.
Kế hoạch gốc: [`PLAN.md`](PLAN.md). Quyết định thiết kế/kỹ thuật: [`DECISIONS.md`](DECISIONS.md). Triển khai: [`docs/DEPLOY.md`](docs/DEPLOY.md).

| Thư mục             | Nội dung                                                                    | Cổng dev |
| ------------------- | --------------------------------------------------------------------------- | -------- |
| `apps/web`          | Next.js 15: Portfolio `/`, Blog `/blog`, `/blog/[slug]`, RSS, sitemap, OG   | 3000     |
| `apps/studio`       | Next.js 15 + Auth.js: đăng nhập, quản lý bài, Editor (Tiptap, lưu Markdown) | 3001     |
| `services/api`      | FastAPI + SQLAlchemy + Alembic + Postgres: API public và admin              | 8000     |
| `packages/ui`       | Design tokens, Tailwind preset, component dùng chung                        | —        |
| `packages/markdown` | Render Markdown → HTML an toàn (sanitize, Shiki) dùng chung web và Studio   | —        |
| `packages/config`   | `tsconfig` cơ sở                                                            | —        |
| `e2e`               | Playwright: đăng nhập → tạo bài → publish → thấy ở `/blog` → unpublish → ẩn | —        |

## Chạy cục bộ

Cần: Node ≥ 22, pnpm (`npm i -g pnpm`), Docker (cho Postgres), Python 3.12 (khuyến nghị [`uv`](https://docs.astral.sh/uv/)).

```bash
pnpm install

# Postgres (cổng 5434 trên host, tránh đụng Postgres cài sẵn ở 5432/5433)
docker compose up -d postgres

# API
cd services/api
uv venv --python 3.12 && uv pip install -e ".[dev]"      # hoặc python -m venv .venv && pip install -e ".[dev]"
cp .env.example .env                                      # điền ADMIN_API_TOKEN, REVALIDATE_SECRET
.venv/Scripts/python -m alembic upgrade head              # Linux/macOS: .venv/bin/python
.venv/Scripts/python -m app.seed                          # bài mẫu (xoá được: --remove)
cd ../..

# Web + Studio: tạo .env.local từ .env.example ở mỗi app
cp apps/web/.env.example apps/web/.env.local
cp apps/studio/.env.example apps/studio/.env.local
pnpm --filter studio hash-password "mật-khẩu-12-ký-tự-trở-lên"   # dán dòng in ra vào apps/studio/.env.local

pnpm dev                                                  # web :3000, studio :3001 (API: chạy riêng, xem services/api/README.md)
```

`ADMIN_API_TOKEN` (API ↔ Studio) và `REVALIDATE_SECRET` (API ↔ Web) phải **trùng nhau** giữa các nơi dùng. Mỗi app có `.env.example`; không bao giờ commit `.env*`.

## Lệnh thường dùng

| Lệnh                                         | Tác dụng                                                                                                      |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `pnpm verify`                                | **Cổng trước khi push**: lint → format → typecheck → test → build → ruff + pytest → e2e. Dừng ở lỗi đầu tiên. |
| `pnpm verify --skip-e2e`                     | Như trên, bỏ Playwright (cần DB + API + web + studio đang chạy).                                              |
| `pnpm lint` / `typecheck` / `test` / `build` | Từng bước riêng (qua Turborepo).                                                                              |
| `pnpm format` / `format:check`               | Prettier.                                                                                                     |
| `pnpm lint:api` / `test:api`                 | Ruff / pytest của API.                                                                                        |
| `pnpm test:e2e`                              | Playwright. Máy dev dùng lại server đang chạy và Microsoft Edge có sẵn; CI dùng Chromium.                     |

Tài khoản test cho E2E đọc từ `E2E_EMAIL` / `E2E_PASSWORD` (biến môi trường hoặc `apps/studio/.env.local`).
Test upload ảnh cần API có `S3_*`; dev dùng `python services/api/scripts/fake_s3.py` (xem `services/api/README.md`).

## Kiến trúc ngắn

```
Trình duyệt ── phuong.ai (web) ── API_URL ──▶ api.phuong.ai (FastAPI) ──▶ Postgres
      │                                          ▲   │
      │ POST /public/posts/{slug}/view (đếm lượt) │   └─▶ POST phuong.ai/api/revalidate (ISR)
      │                                          │
      └── studio.phuong.ai (Studio, sau Cloudflare Access) ── Bearer ADMIN_API_TOKEN (chỉ server)
```

- Web đọc bài qua API công khai (không bao giờ có bài draft), render ISR theo tag `posts`; API gọi `/api/revalidate` khi publish/unpublish/sửa/xoá nên bài hiện trong vài giây.
- Studio gọi API **ở server** bằng `ADMIN_API_TOKEN`; trình duyệt chỉ nói chuyện với route handler của Studio (cần phiên + cùng origin).
- Bài lưu dạng Markdown (`content_md`); trang đọc và preview dùng chung `@phuong/markdown` và `PostArticle` nên giống hệt nhau.

## Kết quả kiểm tra

Chạy ngày 2026-12-17 trên máy dev (Windows 11, Node 25, Edge/Chrome, Postgres 16 trong Docker).

**`pnpm verify`: 10/10 bước xanh** (lint, format, typecheck, test, build, ruff check, ruff format, pytest, e2e).

| Hạng mục                   | Kết quả                                                                                                                                             |
| -------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| Vitest                     | 72 test: web 10, studio 55 (gồm 24 tổ hợp roundtrip Markdown), markdown 7                                                                           |
| pytest (API)               | 56 test trên SQLite; CI chạy lại trên Postgres + kiểm tra migration up/down/up                                                                      |
| Playwright e2e             | 26 test: đăng nhập, tạo → publish → hiện ở `/blog` → unpublish → biến mất → xoá, hẹn giờ, upload ảnh, a11y, v.v.                                    |
| axe (WCAG 2 A/AA)          | 0 vi phạm ở web và Studio (trang chủ, `/blog`, bài, `/login`, `/posts`, Editor), **trừ luật `color-contrast` tắt có chủ đích** (giữ màu Figma, D11) |
| Không tràn ngang           | Web và Studio ở 375 / 768 / 1024 / 1440px                                                                                                           |
| Lighthouse (desktop, prod) | `/`, `/blog`, `/blog/<slug>`: Performance 99–100, Accessibility 95–96 (chỉ trượt `color-contrast`, D11), Best Practices 100, SEO 100; CLS ≤ 0,025   |
| Lighthouse (mobile, prod)  | Accessibility 96, Best Practices 100, SEO 100. **Performance dao động 83–96** giữa các lần chạy (TBT), chưa ổn định ≥ 95                            |
| So với Figma ở 1440px      | Trang chủ, Blog list, Sign in, Posts, Editor khớp bố cục và token; khác biệt đã ghi trong `DECISIONS.md`                                            |
| Docker                     | `docker compose build api` + `up api`: `/health` OK, `/public/posts` trả dữ liệu, `/admin/*` trả 401 khi thiếu token                                |
| Bí mật trong bundle client | Không có giá trị bí mật nào trong `.next/static` của web và Studio                                                                                  |

Chưa kiểm tra được (cần tài khoản hoặc thứ chưa có): deploy thật lên Vercel / Fly / Cloudflare Access và upload lên bucket R2 thật
(e2e dùng S3 giả). CI GitHub Actions (web/studio/packages, API với Postgres, e2e) đã chạy xanh trên `main` sau khi đẩy lên GitHub.

## Việc cần chủ site

Chỉ còn tài khoản deploy (Vercel, Fly.io/Railway/Render, R2, Cloudflare); xem [`docs/DEPLOY.md`](docs/DEPLOY.md) và cuối [`DECISIONS.md`](DECISIONS.md). Chưa deploy gì.

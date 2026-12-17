# Triển khai (PLAN Phase 9)

Đây là hướng dẫn từng bước. **Mình chưa deploy gì**: cần tài khoản và quyết định của chủ site (xem PLAN §8.6: hỏi trước khi thêm dịch vụ trả phí hoặc đổi cấu trúc domain).

| Thành phần       | Domain             | Nơi chạy (ví dụ)                                 | Thư mục        |
| ---------------- | ------------------ | ------------------------------------------------ | -------------- |
| Portfolio + Blog | `phuong.ai`        | Vercel (project 1)                               | `apps/web`     |
| Studio           | `studio.phuong.ai` | Vercel (project 2) + Cloudflare Access           | `apps/studio`  |
| API              | `api.phuong.ai`    | Fly.io / Railway / Render                        | `services/api` |
| Database         | —                  | Postgres managed (Neon, Supabase, Fly Postgres…) | —              |
| Ảnh              | `cdn.phuong.ai`    | Cloudflare R2 (hoặc S3-compatible)               | —              |

DNS đặt ở Cloudflare.

## 0. Thứ tự làm

1. Postgres → 2. API (+ migration) → 3. Bucket ảnh → 4. Web → 5. Studio → 6. DNS + Cloudflare Access → 7. Backup → 8. Kiểm tra cuối.

Tạo các secret ngẫu nhiên (mỗi cái một giá trị riêng, không dùng lại):

```bash
openssl rand -hex 32      # ADMIN_API_TOKEN, REVALIDATE_SECRET, VIEW_SALT
openssl rand -base64 32   # AUTH_SECRET
```

`ADMIN_API_TOKEN` phải **giống nhau** ở API và Studio. `REVALIDATE_SECRET` phải giống nhau ở API và Web.

## 1. Postgres

Tạo database managed và lấy chuỗi kết nối dạng `postgresql+psycopg://USER:PASS@HOST:5432/DB?sslmode=require`.
Bật backup tự động hằng ngày của nhà cung cấp (xem mục 7).

## 2. API (`services/api`)

Ví dụ Fly.io (đã có sẵn `services/api/fly.toml`):

```bash
cd services/api
fly launch --no-deploy --copy-config          # chọn tên app + region, giữ fly.toml
fly secrets set \
  DATABASE_URL='postgresql+psycopg://...' \
  ADMIN_API_TOKEN='...' REVALIDATE_SECRET='...' VIEW_SALT='...' \
  S3_ENDPOINT='https://<account>.r2.cloudflarestorage.com' S3_BUCKET='...' \
  S3_ACCESS_KEY='...' S3_SECRET_KEY='...' S3_PUBLIC_BASE_URL='https://cdn.phuong.ai'
fly deploy
fly certs add api.phuong.ai
```

- `release_command = "alembic upgrade head"` chạy migration **trước** khi bản mới nhận lưu lượng.
- Chỉ chạy **1 instance** có `RUN_SCHEDULER=true` (job publish bài lên lịch). Nếu scale ngang, đặt `RUN_SCHEDULER=false` ở các instance còn lại.
- `TRUST_PROXY=true` chỉ khi API thật sự đứng sau proxy đáng tin (Fly, Cloudflare) để lấy IP thật cho việc đếm lượt xem.
- Railway/Render: dùng `Dockerfile` có sẵn (nó tự chạy migration khi khởi động) và đặt cùng các biến môi trường.

Kiểm tra: `curl https://api.phuong.ai/health` → `{"status":"ok"}`; `https://api.phuong.ai/docs` liệt kê đủ endpoint; `curl https://api.phuong.ai/admin/posts` phải trả **401**.

## 3. Bucket ảnh (Cloudflare R2)

1. Tạo bucket, bật public access qua domain `cdn.phuong.ai` (R2 → Settings → Custom Domains).
2. Tạo API token (Object Read & Write cho bucket đó) → `S3_ACCESS_KEY` / `S3_SECRET_KEY`.
3. Bật **CORS** để trình duyệt PUT ảnh từ Studio:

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

## 4. Web (`apps/web` → `phuong.ai`)

Vercel → Add New Project → chọn repo, **Root Directory = `apps/web`** (bật "Include source files outside of the Root Directory" để dùng `packages/*`).

| Biến                   | Giá trị                 |
| ---------------------- | ----------------------- |
| `API_URL`              | `https://api.phuong.ai` |
| `NEXT_PUBLIC_API_URL`  | `https://api.phuong.ai` |
| `NEXT_PUBLIC_SITE_URL` | `https://phuong.ai`     |
| `REVALIDATE_SECRET`    | cùng giá trị với API    |

Thêm domain `phuong.ai` (và `www` → redirect). File CV nằm ở `apps/web/public/LyNhatPhuong-CV.pdf` (nút "Download CV" trỏ tới đây).

## 5. Studio (`apps/studio` → `studio.phuong.ai`)

Project Vercel thứ hai, **Root Directory = `apps/studio`**.

| Biến                    | Giá trị                                                                                    |
| ----------------------- | ------------------------------------------------------------------------------------------ |
| `API_URL`               | `https://api.phuong.ai`                                                                    |
| `ADMIN_API_TOKEN`       | cùng giá trị với API (**không** đặt tiền tố `NEXT_PUBLIC_`)                                |
| `AUTH_SECRET`           | `openssl rand -base64 32`                                                                  |
| `ALLOWED_EMAILS`        | email của bạn                                                                              |
| `OWNER_PASSWORD_HASH`   | `pnpm --filter studio hash-password "..."` (bỏ dấu `\` trước `$` khi nhập trên Vercel)     |
| `AUTH_GITHUB_ID/SECRET` | tuỳ chọn; GitHub OAuth App có callback `https://studio.phuong.ai/api/auth/callback/github` |
| `NEXT_PUBLIC_WEB_URL`   | `https://phuong.ai`                                                                        |

## 6. Cloudflare Access cho `studio.phuong.ai`

Mục tiêu: người lạ bị chặn **trước cả trang login**.

1. Cloudflare Zero Trust → Access → Applications → **Add an application → Self-hosted**.
2. Application domain: `studio.phuong.ai`.
3. Policy: **Allow**, Include → **Emails** → email của bạn. Cách đăng nhập: One-time PIN (gửi mã qua email) hoặc GitHub.
4. Đặt session duration hợp lý (vd. 24 giờ).
5. Kiểm tra: mở `https://studio.phuong.ai` bằng trình duyệt ẩn danh / máy lạ → phải thấy màn hình Cloudflare Access chứ không phải trang `Sign in to Studio`.

Studio vẫn có lớp đăng nhập riêng (Auth.js + `ALLOWED_EMAILS`); Access là lớp ngoài cùng.

## 7. Backup Postgres hằng ngày

- **Chính**: bật backup tự động của nhà cung cấp Postgres (Neon/Supabase/Fly đều có), giữ ≥ 7 ngày.
- **Dự phòng độc lập**: `scripts/backup-db.sh` (pg_dump → gzip → tuỳ chọn tải lên bucket). Đặt cron hằng ngày trên một máy bạn kiểm soát, **hoặc** lập lịch trong CI của bạn. Script không nằm trong GitHub Actions mặc định vì sẽ cần đưa `DATABASE_URL` production vào secret của repo.
- Thử khôi phục định kỳ: `gunzip -c backups/phuong-*.sql.gz | psql "$TEST_DATABASE_URL"`.

## 8. Kiểm tra cuối (tiêu chí "Done khi" của Phase 9)

- [ ] `https://phuong.ai`, `https://studio.phuong.ai`, `https://api.phuong.ai/health` đều chạy HTTPS.
- [ ] Từ máy lạ, `studio.phuong.ai` bị Cloudflare Access chặn.
- [ ] Đăng nhập Studio → tạo bài → Publish → bài hiện ở `phuong.ai/blog` trong vài giây.
- [ ] Upload ảnh trong Editor chạy (CORS bucket đúng).
- [ ] Lên lịch 2 phút sau → bài tự publish.
- [ ] `curl https://api.phuong.ai/admin/posts` → 401; `https://phuong.ai/blog/<slug-draft>` → 404.
- [ ] Xoá bài mẫu nếu không muốn giữ: `python -m app.seed --remove` (chạy với `DATABASE_URL` production) — **chỉ** xoá bài có `is_seed=true`.
- [ ] Có ít nhất một bản backup khôi phục thử thành công.

## CI/CD

- `.github/workflows/ci.yml` chạy lint, typecheck, test, build, ruff + pytest (Postgres thật, kèm migration lên/xuống) và Playwright e2e cho mọi push và Pull Request.
- Vercel tự deploy khi `main` đổi. Migration API chạy qua `release_command` trước khi bản mới nhận lưu lượng.
- Nên bật **branch protection** cho `main`: yêu cầu CI xanh trước khi merge.

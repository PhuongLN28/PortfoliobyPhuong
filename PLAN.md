# PLAN — phuong.ai (Portfolio + Blog + Studio)

> Kế hoạch triển khai cho Claude Code. Đọc toàn bộ file này trước khi bắt đầu, làm **lần lượt từng Phase**, và chỉ chuyển Phase khi đạt hết tiêu chí "Done khi".

---

## 0. Bối cảnh

Website cá nhân của **Ly Nhat Phuong**, AI Engineer (Python, LLM, Computer Vision, Edge AI). Gồm 3 phần:

| Phần | Domain | Ai dùng | Mô tả |
|---|---|---|---|
| Portfolio + Blog | `phuong.ai` | Công khai | Trang giới thiệu một trang dài, danh sách blog, trang đọc bài |
| Studio | `studio.phuong.ai` | Chỉ chủ site | Đăng nhập, quản lý bài, soạn và publish bài |
| API | `api.phuong.ai` | Hai app trên gọi vào | FastAPI + PostgreSQL |

Kiến trúc đã chốt (**cách 2**): Studio là **app riêng ở subdomain riêng**, dùng chung API và database với site công khai. Site công khai **chỉ đọc** bài đã publish, mọi thao tác ghi đi qua Studio.

---

### Repository

- Repo: `https://github.com/PhuongLN28/PortfoliobyPhuong.git`
- Nhánh chính: `main`
- Quy trình đẩy code: xem **mục 9**. Tóm tắt: **chỉ push khi code chạy được và toàn bộ test pass.**

---

## 1. Nguồn thiết kế (Figma)

- File: `https://www.figma.com/design/Wrb0JBZsD25hlSQZCOS54z/Porfolio`
- `fileKey`: `Wrb0JBZsD25hlSQZCOS54z`

**Quy tắc:** Trước khi code một màn hình hay component, gọi Figma MCP `get_design_context` (và `get_screenshot` để đối chiếu) với `fileKey` và `nodeId` tương ứng bên dưới. Output của MCP chỉ là **tham chiếu**: chuyển sang Tailwind + component của dự án, không copy nguyên absolute positioning.

### Màn hình

| Màn hình | nodeId | Route |
|---|---|---|
| Portfolio — Ly Nhat Phuong | `6:25` | `phuong.ai/` |
| Blog — List (public) | `9:106` | `phuong.ai/blog` |
| Studio — Sign in | `14:150` | `studio.phuong.ai/login` |
| Studio — Posts | `14:215` | `studio.phuong.ai/posts` |
| Blog — Editor (private) | `10:147` | `studio.phuong.ai/posts/[id]/edit` và `/posts/new` |

### Components (frame "Components", nodeId `6:2`)

| Component | nodeId | Props (TEXT) |
|---|---|---|
| Chip | `6:3` | Label |
| Section Header | `6:5` | Eyebrow, Title |
| Experience Item | `6:8` | Period, Company, Role, Body, Stack |
| Project Card | `6:16` | Category, No, Title, Description, Stack |
| Blog Card | `9:98` | Cover, Meta, Title, Excerpt, Date |
| Post Row | `14:200` | Thumb, Title, Slug, Status, Category, Updated, Views |

### Chưa có trong Figma, tự suy ra từ hệ thống thiết kế hiện có

- **Trang đọc bài** `phuong.ai/blog/[slug]`: dùng typography và bố cục cột 720px của vùng "Document" trong Editor (`10:147`), cộng Nav và Footer của Portfolio.
- **Responsive** (mobile/tablet): thiết kế chỉ có desktop 1440px, xem mục 3.4.
- **Trang 404**, trạng thái loading, empty và error.

---

## 2. Tech stack

| Lớp | Công nghệ | Ghi chú |
|---|---|---|
| Monorepo | pnpm workspaces + Turborepo | |
| Web công khai | Next.js (App Router) + TypeScript + Tailwind CSS | SSG/ISR, revalidate theo yêu cầu khi publish |
| Studio | Next.js (App Router) + TypeScript + Tailwind CSS | Toàn bộ trang render động, có auth |
| UI dùng chung | `packages/ui` | Tokens, Chip, Button, SectionHeader, BlogCard… |
| Editor | Tiptap (ProseMirror) | Toolbar, slash menu "/", code block, ảnh |
| Render Markdown | remark/rehype + Shiki | Tô màu code block, dùng trên web công khai |
| Auth Studio | Auth.js (NextAuth): GitHub OAuth + Credentials | Chỉ cho phép email trong `ALLOWED_EMAILS` |
| API | FastAPI + SQLAlchemy 2 + Alembic + Pydantic v2 | Python 3.11+ |
| Database | PostgreSQL | |
| Lưu ảnh | S3-compatible (Cloudflare R2 hoặc tương đương) | Upload bằng presigned URL |
| Bảo vệ thêm | Cloudflare Access trước `studio.phuong.ai` | Đã ghi trên màn hình Sign in |
| Test | Vitest + Playwright (web/studio), pytest (API) | |

Lý do chọn FastAPI: đúng stack chính của chủ site, và Studio sau này có thể gọi thêm LLM (gợi ý tiêu đề, tạo excerpt, gợi ý tags).

---

## 3. Design tokens (lấy từ Figma, phải dùng đúng)

### 3.1 Màu

```ts
// packages/ui/tokens.ts
export const colors = {
  bg:        '#FAFAF7', // nền trang
  bgAlt:     '#F1F4F7', // nền section Projects
  surface:   '#FFFFFF', // thẻ, panel
  surface2:  '#F0F5F9', // chip, hàng header bảng, mục đang chọn
  border:    '#E2E7EE',
  text:      '#0F172A', // chữ chính, nền panel tối trang Sign in
  muted:     '#5B6472', // chữ phụ
  accent:    '#0D9488', // teal: nút chính, link, eyebrow
  accentBright: '#5EEAD4', // teal sáng, chỉ dùng trên nền tối (code card, Sign in)
  violet:    '#7C3AED',
  codeBg:    '#121822', // nền code block / terminal card
  codeText:  '#E6EDF3',
  danger:    '#DC2626',
  // màu theo chủ đề (tint = nền bìa, ink = chữ)
  cat: {
    llm:     { tint: '#EFEAFE', ink: '#7C3AED' },
    cv:      { tint: '#E0F7F2', ink: '#0D9488' },
    edge:    { tint: '#FEF3DE', ink: '#B46509' },
    backend: { tint: '#E7F0FE', ink: '#2563EB' },
  },
  status: {
    draft:     { bg: '#FEF3DE', fg: '#B46509' },
    published: { bg: '#E0F7F2', fg: '#0D9488' },
    scheduled: { bg: '#E7F0FE', fg: '#2563EB' },
  },
};
```

Map toàn bộ vào `tailwind.config` (`theme.extend.colors`) để dùng như `bg-surface`, `text-muted`, `text-accent`…

### 3.2 Typography

Dùng `next/font/google`:

| Vai trò | Font | Weight dùng |
|---|---|---|
| Heading / display | **Space Grotesk** | 500, 700 |
| Body / UI | **Inter** | 400, 500, 600 |
| Mono (eyebrow, meta, code, chip) | **JetBrains Mono** | 400, 500 |

| Token | Font | Size / line-height / tracking |
|---|---|---|
| display-xl (tên ở hero) | Space Grotesk 700 | 88 / 100% / -3% |
| display-lg (CTA Contact) | Space Grotesk 700 | 72 / 105% / -3% |
| h1 (Section title) | Space Grotesk 700 | 48 / 110% / -2% |
| h2 (tiêu đề bài trong Editor) | Space Grotesk 700 | 44 / 115% / -2% |
| h3 (Company, card title) | Space Grotesk 700 | 22–28 / 120–125% / -1% |
| lead | Space Grotesk 500 | 30 / 135% / -1% |
| body-lg | Inter 400 | 18–21 / 165–175% |
| body | Inter 400 | 15–16 / 165% |
| eyebrow | JetBrains Mono 500 | 12–14, UPPERCASE, tracking +8% |
| mono-sm | JetBrains Mono 400 | 12–13 |

### 3.3 Spacing, radius, shadow

- Container: `max-width: 1440px`, padding ngang **120px** ở desktop.
- Section: padding dọc **96px** (Hero 120px trên), khoảng cách header→nội dung **48px**.
- Gap lưới thẻ: **24px**.
- Radius: chip/nút tròn `9999px`; nút vuông `10px`; input `10px`; card `20px`; featured card `24px`; bảng `14px`.
- Shadow thẻ: `0 4px 16px rgba(15,23,42,0.05)`. Shadow terminal card: `0 24px 48px rgba(15,23,42,0.18)`.
- Viền: `1px solid border`, các section ngăn nhau bằng viền trên.

### 3.4 Responsive (tự thiết kế theo nguyên tắc)

- Breakpoints Tailwind mặc định. Dưới `lg`: padding ngang 24px, section 64px.
- Hero: 2 cột ở `lg`, xếp dọc ở mobile (terminal card nằm dưới). Tên giảm còn 48–56px.
- Lưới Projects / Blog: 3 cột ở `lg`, 2 cột ở `md`, 1 cột ở mobile. Stats: 4 → 2 → 1.
- Experience Item: cột ngày nằm trên nội dung ở mobile.
- Nav: dưới `md` chuyển sang menu hamburger.
- Studio: tối thiểu 1024px; dưới mức đó ẩn panel phải (Post settings) thành drawer.

---

## 4. Cấu trúc thư mục

```
phuong-ai/
├─ apps/
│  ├─ web/                 # phuong.ai
│  │  ├─ app/
│  │  │  ├─ page.tsx                 # Portfolio
│  │  │  ├─ blog/page.tsx            # Blog list
│  │  │  ├─ blog/[slug]/page.tsx     # Đọc bài
│  │  │  ├─ api/revalidate/route.ts  # On-demand ISR
│  │  │  ├─ sitemap.ts, robots.ts, rss.xml/route.ts
│  │  ├─ content/profile.ts          # Toàn bộ nội dung portfolio (typed)
│  │  └─ public/LyNhatPhuong-CV-AIE.pdf
│  └─ studio/              # studio.phuong.ai
│     ├─ app/
│     │  ├─ login/page.tsx
│     │  ├─ posts/page.tsx
│     │  ├─ posts/new/page.tsx
│     │  ├─ posts/[id]/edit/page.tsx
│     │  └─ api/auth/[...nextauth]/route.ts
│     ├─ lib/api.ts                  # Gọi FastAPI từ server (dùng ADMIN_API_TOKEN)
│     └─ middleware.ts               # Chặn mọi route khi chưa đăng nhập
├─ packages/
│  ├─ ui/                  # tokens + components dùng chung
│  └─ config/              # tsconfig, eslint, tailwind preset
├─ services/
│  └─ api/                 # FastAPI
│     ├─ app/main.py, models.py, schemas.py, routers/{public,admin}.py
│     ├─ alembic/
│     └─ tests/
├─ docker-compose.yml      # postgres + api cho dev
└─ PLAN.md
```

---

## 5. Data model & API

### 5.1 Bảng `posts`

| Cột | Kiểu | Ghi chú |
|---|---|---|
| id | UUID PK | |
| title | text | |
| subtitle | text null | |
| slug | text unique | tự sinh từ title, sửa được |
| category | enum `llm \| cv \| edge \| backend \| career` | |
| tags | text[] | |
| excerpt | text | hiện trên Blog Card |
| seo_description | text null | |
| cover_url | text null | null → dùng bìa chữ theo category (như thiết kế) |
| content_md | text | nguồn chuẩn, Markdown |
| status | enum `draft \| scheduled \| published` | |
| is_public | bool | công tắc "Public" |
| featured | bool | tối đa 1 bài |
| published_at | timestamptz null | |
| scheduled_at | timestamptz null | |
| reading_minutes | int | tính lúc lưu: số từ / 200, làm tròn lên |
| word_count | int | |
| views | int default 0 | |
| created_at, updated_at | timestamptz | |

### 5.2 Endpoints

**Public** (không cần auth, chỉ trả bài `published` và `is_public`):

- `GET /public/posts?category=&q=&page=&page_size=9` → danh sách và tổng số
- `GET /public/posts/featured`
- `GET /public/posts/{slug}`
- `POST /public/posts/{slug}/view` → tăng views (giới hạn 1 lần/IP/ngày)

**Admin** (header `Authorization: Bearer <ADMIN_API_TOKEN>`, **chỉ** Studio server gọi):

- `GET /admin/posts?status=&category=&q=&sort=updated_desc&page=`
- `GET /admin/posts/counts` → `{all, published, drafts, scheduled}` cho tabs và sidebar
- `POST /admin/posts` · `GET/PATCH/DELETE /admin/posts/{id}`
- `POST /admin/posts/{id}/publish` · `POST /admin/posts/{id}/unpublish`
- `POST /admin/uploads/presign` → presigned URL để upload ảnh bìa và ảnh trong bài

Sau khi publish, unpublish hoặc sửa bài đã publish, API gọi `POST https://phuong.ai/api/revalidate` (kèm `REVALIDATE_SECRET`) để làm mới `/blog` và `/blog/[slug]`.

Bài `scheduled`: một job chạy mỗi phút (APScheduler trong API hoặc cron của nền tảng) chuyển sang `published` khi đến `scheduled_at`, rồi gọi revalidate.

### 5.3 Biến môi trường

```
# services/api
DATABASE_URL=
ADMIN_API_TOKEN=            # chuỗi ngẫu nhiên dài
S3_ENDPOINT= S3_BUCKET= S3_ACCESS_KEY= S3_SECRET_KEY= S3_PUBLIC_BASE_URL=
WEB_REVALIDATE_URL=https://phuong.ai/api/revalidate
REVALIDATE_SECRET=
CORS_ORIGINS=https://phuong.ai,https://studio.phuong.ai

# apps/web
API_URL=https://api.phuong.ai
REVALIDATE_SECRET=

# apps/studio
API_URL=https://api.phuong.ai
ADMIN_API_TOKEN=
AUTH_SECRET=
AUTH_GITHUB_ID= AUTH_GITHUB_SECRET=
ALLOWED_EMAILS=             # email của chủ site, phân tách bằng dấu phẩy
OWNER_PASSWORD_HASH=        # argon2/bcrypt, dùng cho đăng nhập email + mật khẩu
```

Không commit file `.env`. Tạo `.env.example` cho từng app.

---

## 6. Nội dung Portfolio (`apps/web/content/profile.ts`)

Lấy chữ chính xác từ Figma node `6:25`. Tóm tắt để đối chiếu:

- **Tên:** Ly Nhat Phuong · **Badge:** AI Engineer @ CTPL Technology
- **Lead:** "Building AI that sees, reads and reasons — from LLM pipelines to Computer Vision on the edge." (cụm "sees, reads and reasons" màu accent)
- **Stats:** 2+ years building AI products · 10+ AI projects delivered · 3 companies · 2–3 person teams led
- **Experience:**
  - 03/2026 — Now · CTPL Technology · AI Engineer
  - 03/2025 — 02/2026 · Xink Group · AI Engineer
  - 02/2024 — 03/2025 · FPT Software Quy Nhon · Fresher AI Engineer · FHM.QAI
- **Projects (6):** Bid Document Intelligence · Vision on AI Boxes · Virtual Lipstick & Nail Try-on · Hairstyle Recommender · Omnichannel AI Chatbots · Sports Broadcast Logo Detection
- **Skills:** 4 nhóm (Computer Vision, LLM & RAG, Backend & Data, Ways of working)
- **Contact:** GitHub `github.com/PhuongLN28` · LinkedIn `linkedin.com/in/phuong-ly-b9b62519b` · Facebook `facebook.com/ISTP28`

**Lưu ý:**
- Dự án outsource ở CTPL **không được ghi tên công ty khách hàng**, chỉ ghi "a construction survey, design & consulting company".
- **TODO chủ site:** email liên hệ (chưa có trong thiết kế), file CV PDF cho nút "Download CV".
- Terminal card ở Hero là **text có tô màu cú pháp** (không phải ảnh); con trỏ `▍` nhấp nháy bằng CSS.
- Nav: các link là anchor `#about`, `#experience`, `#projects`, `#skills`, `#contact`, riêng **Blogs** đi tới `/blog`. Cuộn mượt, link của section đang xem được tô màu.

---

## 7. Các Phase

### Phase 1: Khởi tạo monorepo
- pnpm + Turborepo, `apps/web`, `apps/studio`, `packages/ui`, `packages/config`, `services/api`.
- Tailwind preset chung chứa tokens ở mục 3. Cài 3 font bằng `next/font`.
- `docker-compose.yml` chạy Postgres và API cho môi trường dev.
- ESLint, Prettier, Ruff; script `pnpm dev` chạy song song web (3000), studio (3001) và api (8000).

**Done khi:** `pnpm dev` chạy được cả 3 service; trang trống của web và studio hiện đúng font và màu nền `#FAFAF7`.

### Phase 2: Thư viện UI (`packages/ui`)
Đọc Figma các node `6:3`, `6:5`, `6:8`, `6:16`, `9:98`, `14:200` rồi dựng:
- `Chip` (thêm biến thể `active`: nền accent, chữ trắng, như chip "All" ở Blog list)
- `Button` (`primary`, `outline`, `secondary`; `pill` hoặc `rounded`)
- `SectionHeader`, `ExperienceItem`, `ProjectCard`, `BlogCard` (bìa chữ theo category khi không có `cover_url`), `PostRow`, `StatusPill`, `Input`, `Select`, `Toggle`, `Checkbox`
- `Nav`, `Footer` (dùng chung cho web)

**Done khi:** có trang `/_ui` (chỉ ở dev) hiển thị mọi component, so với `get_screenshot` thì khớp màu, font, khoảng cách và radius.

### Phase 3: Trang Portfolio (`phuong.ai/`)
- Dựng theo node `6:25`: Nav, Hero (kèm 2 glow mờ và terminal card), Stats, About, Experience, Projects (nền `bgAlt`), Skills, Contact, Footer.
- Nội dung lấy từ `content/profile.ts`, không hard-code trong JSX.
- Responsive theo mục 3.4. Thêm metadata, OG image và favicon.

**Done khi:** desktop 1440px khớp screenshot Figma; Lighthouse Performance và Accessibility ≥ 95; không có layout shift do font.

### Phase 4: API (`services/api`)
- Models, migration Alembic, schemas, router `public` và `admin` theo mục 5.
- Tính `slug`, `word_count`, `reading_minutes` khi lưu; chặn trùng slug (thêm hậu tố `-2`, `-3`…).
- Presigned upload; job publish bài đã lên lịch; gọi revalidate.
- Seed **6 bài mẫu** đúng như Blog list (đánh dấu `is_seed=true` hoặc tạo bằng script riêng để dễ xoá).
- pytest cho các endpoint chính; kiểm tra admin trả 401 khi thiếu hoặc sai token.

**Done khi:** `pytest` xanh; `/docs` (OpenAPI) liệt kê đủ endpoint; public API không bao giờ trả bài draft.

### Phase 5: Blog công khai
- `/blog` theo node `9:106`: header, chip lọc category (`?category=`), ô tìm kiếm (`?q=`, debounce), Featured post, lưới "Latest posts", phân trang.
- `/blog/[slug]`: trang đọc bài, cột 720px, typography như vùng Document của Editor (`10:147`), code block nền `codeBg` tô màu bằng Shiki, có mục lục nếu bài có từ 3 heading trở lên, nút copy code, link "← All posts".
- SEO: `generateMetadata`, OG image tự sinh (tiêu đề + màu category), `sitemap.xml`, `rss.xml`, JSON-LD `BlogPosting`.
- ISR và route `/api/revalidate` kiểm tra secret.

**Done khi:** publish trong Studio thì bài hiện trên `/blog` trong vài giây mà không cần deploy lại; lọc, tìm kiếm và phân trang đều chạy; bài draft trả 404.

### Phase 6: Studio — Auth
- `/login` theo node `14:150`: panel tối bên trái, form bên phải (email, mật khẩu có Show, Forgot?, Remember this device, Sign in, Continue with GitHub).
- Auth.js: GitHub provider và Credentials (so với `OWNER_PASSWORD_HASH`). **Chỉ** email trong `ALLOWED_EMAILS` được vào; mọi email khác bị từ chối với thông báo chung chung.
- `middleware.ts` chặn mọi route trừ `/login` và `/api/auth/*`.
- Giới hạn số lần đăng nhập sai (rate limit theo IP).
- Thêm `noindex` cho toàn bộ Studio (meta + header `X-Robots-Tag`).
- "Forgot?": ghi chú trong README cách đặt lại `OWNER_PASSWORD_HASH`. Không xây luồng gửi mail reset.

**Done khi:** chưa đăng nhập thì mọi trang chuyển về `/login`; đăng nhập bằng GitHub với email lạ bị từ chối; token admin không bao giờ xuất hiện trong bundle phía trình duyệt.

### Phase 7: Studio — Quản lý bài
- `/posts` theo node `14:215`: top bar (search, avatar), sidebar (New post, bộ lọc kèm số đếm, Recent drafts, View live blog ↗), tabs All / Published / Drafts / Scheduled, lọc Category, Sort, bảng `PostRow`, phân trang.
- Menu "⋯" ở mỗi dòng: Edit, View live (nếu đã publish), Duplicate, Unpublish, Delete (hộp thoại xác nhận).
- Mọi lệnh gọi API chạy ở server (Server Actions hoặc Route Handlers), dùng `ADMIN_API_TOKEN`.

**Done khi:** số đếm ở tabs và sidebar khớp database; lọc, sort và tìm kiếm chạy; xoá cần xác nhận.

### Phase 8: Studio — Editor
Theo node `10:147`:
- **Top bar:** breadcrumb, trạng thái "Saved · x min ago", nút Preview (mở `phuong.ai/blog/[slug]?preview=<token>` hoặc trang preview trong Studio), nút Publish.
- **Document (720px):** vùng ảnh bìa (kéo thả hoặc bấm để upload), Title, Subtitle, thanh định dạng (H1, H2, B, I, U, Quote, Code, Link, Image, List), nội dung Tiptap, slash menu `/` (Text, Heading, Code block, Image, Quote, Divider), dòng trạng thái: số từ · thời gian đọc.
- **Post settings (340px):** pill trạng thái, URL slug, Category, Tags (chip + "+ Add tag"), Excerpt, SEO description, công tắc Public, Publish (Now / chọn ngày giờ), Delete draft.
- **Autosave:** debounce 1.5 giây, lưu khi rời trang, cảnh báo khi đang có thay đổi chưa lưu.
- Nội dung lưu dạng **Markdown** (`content_md`), dùng tiptap-markdown để chuyển đổi hai chiều.
- Hỗ trợ phím tắt Markdown (`##`, `**`, ```` ``` ````) và dán ảnh từ clipboard (tự upload).

**Done khi:** tạo bài mới, autosave, tải lại trang vẫn còn nội dung; upload ảnh chạy; Publish làm bài hiện ở `/blog`; lên lịch làm bài tự publish đúng giờ.

### Phase 9: Deploy
- `apps/web` → `phuong.ai`, `apps/studio` → `studio.phuong.ai` (ví dụ Vercel, hai project riêng trỏ vào cùng monorepo).
- `services/api` → `api.phuong.ai` (ví dụ Fly.io, Railway hoặc Render), Postgres managed.
- DNS qua Cloudflare; bật **Cloudflare Access** cho `studio.phuong.ai` (chỉ cho email của chủ site).
- CI (GitHub Actions): lint, typecheck, test cho mọi PR; chạy migration trước khi deploy API.
- Backup Postgres hằng ngày.

**Done khi:** cả 3 domain chạy HTTPS; vào `studio.phuong.ai` từ máy lạ thì bị Cloudflare Access chặn trước cả trang login.

### Phase 10: QA cuối
- So từng màn hình với `get_screenshot` của Figma ở 1440px.
- Kiểm tra 375px, 768px, 1024px.
- Accessibility: điều hướng được bằng bàn phím, focus ring dùng màu accent, contrast đạt AA, có alt cho ảnh.
- Playwright E2E: đăng nhập → tạo bài → publish → thấy bài ở `/blog` → unpublish → bài biến mất.

---

## 8. Quy tắc làm việc cho Claude Code

1. Luôn đọc Figma node tương ứng trước khi dựng UI; không đoán màu hay khoảng cách khi token đã có ở mục 3.
2. Không copy số liệu mẫu (lượt xem, tên bài mẫu) vào production. Bài mẫu chỉ có trong seed và phải xoá được.
3. Không để lộ `ADMIN_API_TOKEN`, secret hay `.env` ra client hoặc commit.
4. Mỗi Phase làm trên một branch riêng, commit nhỏ, viết test cho logic quan trọng. Chỉ push lên repo theo đúng quy trình ở mục 9.
5. Khi thiết kế chưa định nghĩa (trang đọc bài, mobile, 404, các trạng thái loading/empty/error), làm theo hệ thống token và ghi lại quyết định vào `DECISIONS.md`.
6. Hỏi chủ site trước khi: đổi tech stack, thêm dịch vụ trả phí, hoặc đổi cấu trúc domain.

---

## 9. Đẩy code lên GitHub

Repo: `https://github.com/PhuongLN28/PortfoliobyPhuong.git`

### 9.1 Thiết lập lần đầu (Phase 1)

```bash
git init -b main
git remote add origin https://github.com/PhuongLN28/PortfoliobyPhuong.git
git fetch origin
# Nếu remote đã có commit (README, LICENSE…): rebase lên đó, KHÔNG force push
git pull --rebase origin main || true
```

- Tạo `.gitignore` trước commit đầu tiên, tối thiểu gồm: `node_modules/`, `.next/`, `.turbo/`, `dist/`, `__pycache__/`, `.venv/`, `.pytest_cache/`, `.env`, `.env.*` (giữ lại `.env.example`), `*.log`, `.DS_Store`, `coverage/`, `playwright-report/`.
- Commit đầu tiên gồm khung monorepo, `PLAN.md` và `.gitignore`.

### 9.2 Cổng kiểm tra: phải pass hết mới được push

Tạo script `pnpm verify` ở thư mục gốc, chạy theo thứ tự và dừng ngay khi có lỗi:

```bash
pnpm lint            # ESLint + Prettier check (web, studio, ui)
pnpm typecheck       # tsc --noEmit cho mọi package TS
pnpm test            # Vitest
pnpm build           # build web + studio phải thành công
cd services/api && ruff check . && pytest   # lint + test API
pnpm test:e2e        # Playwright, bắt buộc từ Phase 5 trở đi
```

Quy tắc:
- **`pnpm verify` phải thoát với mã 0 thì mới được `git push`.** Có bất kỳ lỗi nào thì sửa trước, không push code hỏng.
- Không được tắt hay skip test, thêm `// @ts-ignore` hay `# noqa` chỉ để qua cổng. Nếu buộc phải làm vậy, ghi lý do vào `DECISIONS.md` và báo chủ site.
- Không commit secret: trước khi push, kiểm tra `git diff --cached` không chứa `.env`, token, mật khẩu hay khoá API.

### 9.3 Quy trình cho mỗi Phase

```bash
git checkout main && git pull --rebase origin main
git checkout -b phase-<số>-<tên-ngắn>        # ví dụ: phase-3-portfolio
# ... code, commit nhỏ theo Conventional Commits:
#     feat(web): add hero section
#     fix(api): prevent duplicate slugs
#     test(studio): cover login redirect
pnpm verify                                   # phải pass
git push -u origin phase-<số>-<tên-ngắn>
```

Khi Phase đạt hết tiêu chí "Done khi" **và** `pnpm verify` pass:

```bash
git checkout main
git merge --no-ff phase-<số>-<tên-ngắn> -m "Merge phase <số>: <tên>"
pnpm verify                                   # chạy lại trên main sau khi merge
git push origin main
git tag phase-<số> && git push origin phase-<số>
```

- Nếu chủ site muốn review trước khi merge, mở Pull Request (`gh pr create --base main`) thay vì merge thẳng, và chờ duyệt.
- **Không bao giờ** `git push --force` lên `main`.
- Push bị từ chối vì remote có commit mới: `git pull --rebase`, chạy lại `pnpm verify`, rồi mới push.
- Push bị từ chối vì thiếu quyền hoặc chưa đăng nhập: dừng lại và báo chủ site (cần `gh auth login` hoặc SSH key). Không tự tạo token.

### 9.4 CI trên GitHub

Thêm `.github/workflows/ci.yml` chạy đúng các bước của `pnpm verify` (cài Node, pnpm, Python, dựng service Postgres cho pytest) trên mọi push và Pull Request. Nhánh `main` chỉ được coi là ổn khi CI xanh. Nếu CI đỏ sau khi push, ưu tiên sửa ngay trước khi làm tiếp Phase sau.

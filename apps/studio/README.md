# Studio (`studio.phuong.ai`)

Không gian viết riêng của chủ site: đăng nhập, quản lý bài, soạn thảo (Tiptap, lưu Markdown), preview, publish / lên lịch.
Toàn bộ Studio là `noindex` (meta + header `X-Robots-Tag`) và mọi route đều cần đăng nhập, trừ `/login` và `/api/auth/*`.

## Chạy cục bộ

```bash
cp .env.example .env.local     # rồi điền giá trị (xem bên dưới)
pnpm --filter studio dev       # http://localhost:3001
```

## Đăng nhập

Hai cách, đều chỉ chấp nhận email trong `ALLOWED_EMAILS` (email khác bị từ chối bằng thông báo chung, không lộ email có tồn tại hay không):

1. **Email + mật khẩu**: so với `OWNER_PASSWORD_HASH` (bcrypt).
2. **GitHub**: chỉ hiện nút khi có `AUTH_GITHUB_ID` và `AUTH_GITHUB_SECRET`. Email của tài khoản GitHub phải nằm trong `ALLOWED_EMAILS`.

Đăng nhập sai quá 5 lần / 15 phút / IP sẽ bị chặn tạm thời. Không tick "Remember this device" thì phiên sống 1 ngày, tick thì 30 ngày.

## Quên mật khẩu / đặt lại `OWNER_PASSWORD_HASH`

Studio **không** gửi email đặt lại mật khẩu (theo PLAN). Đặt lại bằng cách tạo hash mới rồi cập nhật biến môi trường:

```bash
pnpm --filter studio hash-password "mật-khẩu-mới-từ-12-ký-tự"
# In ra: OWNER_PASSWORD_HASH=\$2b\$12\$...
```

- **Máy dev** (`.env.local`): dán nguyên dòng in ra (dấu `$` đã được escape thành `\$` vì Next.js mở rộng biến trong file `.env`).
- **Vercel / host khác** (biến môi trường nhập qua giao diện): dán giá trị **không có** dấu `\` (đổi `\$` thành `$`).

Sau đó redeploy (hoặc khởi động lại) Studio. Phiên cũ vẫn dùng được tới khi hết hạn; muốn đăng xuất mọi nơi, đổi `AUTH_SECRET`.

## Biến môi trường

Xem [`.env.example`](.env.example). Quan trọng:

| Biến                         | Ghi chú                                                                                              |
| ---------------------------- | ---------------------------------------------------------------------------------------------------- |
| `API_URL`, `ADMIN_API_TOKEN` | Chỉ dùng **phía server**. Token admin không bao giờ vào bundle trình duyệt (`import 'server-only'`). |
| `AUTH_SECRET`                | `openssl rand -base64 32`.                                                                           |
| `ALLOWED_EMAILS`             | Email chủ site, phân tách bằng dấu phẩy. Để trống = không ai vào được.                               |
| `NEXT_PUBLIC_WEB_URL`        | URL công khai của web (nút "View live").                                                             |

## Bảo vệ thêm bằng Cloudflare Access

Trong production hãy đặt **Cloudflare Access** trước `studio.phuong.ai` (chỉ cho email của chủ site) để người lạ bị chặn trước cả trang login. Xem [`docs/DEPLOY.md`](../../docs/DEPLOY.md).

## Cấu trúc

- `app/posts` danh sách; `app/posts/new` và `app/posts/[id]/edit` là Editor; `app/posts/[id]/preview` xem trước.
- `app/api/*` là các route handler gọi FastAPI bằng token admin (có kiểm tra phiên + same-origin).
- `components/editor/*` Editor; `lib/editor/*` logic thuần (extensions Tiptap, slash menu, payload autosave) có unit test.

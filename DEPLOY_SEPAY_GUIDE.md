# Hướng Dẫn Deploy Netlify & Gắn Thanh Toán Tự Động SePay (5 Phút)

> **Lưu ý quan trọng:** Vì dự án có dùng **Netlify Functions** (backend tự động kiểm tra chuyển khoản), bạn cần deploy bằng **GitHub + Netlify** hoặc **Netlify CLI** (không dùng kéo thả Netlify Drop vì Drop chỉ chạy web tĩnh, không chạy Functions).

---

## Bước 1: Đẩy code lên Netlify (Miễn phí 100%)

### Cách A — Qua GitHub (Khuyên dùng, dễ cập nhật nhất)
1. Tạo 1 repo GitHub mới (có thể để Private) và push toàn bộ thư mục `c:\Users\Admin\Desktop\MMO` lên GitHub.
2. Vào **https://app.netlify.com** → bấm **Add new site** → **Import an existing project** → chọn **GitHub** → chọn repo vừa tạo.
3. Netlify tự đọc file `netlify.toml` (Publish: `gift-web`, Functions: `netlify/functions`) → bấm **Deploy site**.
4. Sau 1 phút bạn có link web thật (VD: `https://linkqua2027.netlify.app`).

### Cách B — Qua lệnh Netlify CLI ngay trên máy
```powershell
npm install
npx netlify-cli login
npx netlify-cli init
npx netlify-cli deploy --prod
```

---

## Bước 2: Cài đặt biến môi trường trên Netlify
Vào **Site configuration → Environment variables → Add a variable** và thêm 4 biến sau (Scope chọn **All scopes / Functions**):

| Tên biến | Ví dụ giá trị | Ý nghĩa |
| :--- | :--- | :--- |
| `BANK_ACCOUNT` | `0123456789` | Số tài khoản ngân hàng nhận tiền của bạn |
| `BANK_NAME` | `MB` | Mã ngân hàng theo SePay (VD: `MB`, `VCB`, `TCB`, `ACB`, `BIDV`, `VPB`, `TPB`) |
| `BANK_OWNER` | `NGUYEN VAN A` | Tên chủ tài khoản (hiển thị cho khách yên tâm) |
| `SEPAY_WEBHOOK_KEY` | `linkqua_secret_2027` | Chuỗi bí mật tự đặt để xác thực Webhook từ SePay |
| `RESEND_API_KEY` *(tùy chọn)* | `re_xxxxxxxxx` | API Key miễn phí từ **resend.com** (3.000 mail/tháng) để tự động gửi bản sao link + QR vào email khách |
| `EMAIL_FROM` *(tùy chọn)* | `LinkQua <onboarding@resend.dev>` | Địa chỉ người gửi email (mặc định dùng `onboarding@resend.dev` để test, hoặc tên miền riêng của bạn) |

*(Tùy chọn: có thể thêm `PRICE_BASIC` = `39000`, `PRICE_PRO` = `59000` nếu muốn đổi giá bán mà không cần sửa code).*

Sau khi thêm biến xong, vào tab **Deploys → Trigger deploy → Deploy site** để biến môi trường có hiệu lực.

---

## Bước 3: Kết nối SePay để tự mở khóa sau 3 giây
1. Đăng ký tài khoản miễn phí tại **https://sepay.vn** và liên kết tài khoản ngân hàng nhận tiền của bạn (MBBank / Vietcombank / TPBank / ACB... đều hỗ trợ rất mượt).
2. Trong bảng điều khiển SePay → vào mục **WebHooks** → **Thêm WebHook**:
   - **Gọi đến URL:** `https://<ten-web-cua-ban>.netlify.app/api/sepay-webhook`
   - **Sự kiện:** Chỉ chọn **Có tiền vào** (`In`)
   - **Kiểu chứng thực:** Chọn **API Key** → nhập đúng chuỗi `SEPAY_WEBHOOK_KEY` bạn đã đặt ở Bước 2 (SePay sẽ gửi header `Authorization: Apikey <key>`).
   - **Request Content Type:** `application/json`
3. Bấm **Lưu**!

---

## Bước 4: Tự test 1 giao dịch thật trước khi đăng TikTok
1. Thay số Zalo hỗ trợ thật của bạn ở 2 file: `gift-web/index.html` và `gift-web/create.html` (tìm `zalo.me/0900000000`).
2. Muốn test thật mà không tốn 39k? Tạm đặt `PRICE_BASIC` = `2000` (2.000đ) trên Netlify → Deploy lại → vào `/create.html` tạo 1 thiệp → quét QR chuyển thử 2.000đ cho chính mình!
3. Thấy sau 3 giây màn hình tự nhảy sang **"Thanh toán thành công!"** và mở được link `card.html?id=LQ...` là hệ thống đã chạy hoàn hảo 100%!
4. Đổi lại `PRICE_BASIC` = `39000` → Deploy lại → Bắt đầu đăng TikTok & Threads theo `MARKETING_KIT.md`!

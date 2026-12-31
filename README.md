# SavePass

Ứng dụng quản lý mật khẩu cá nhân bằng **Next.js App Router + TypeScript**, API backend chạy chung source bằng Route Handlers, MongoDB Node.js Driver. Giao diện tiếng Việt, responsive, không có dữ liệu giả.

## Chạy ứng dụng

Yêu cầu Node.js 22+ và MongoDB local hoặc Atlas.

```bash
npm install
# Chỉ thực hiện nếu chưa có .env.local:
node scripts/init-env.mjs
npm run db:check
npm run dev
```

Mở http://localhost:3012. Mật khẩu mở két ngẫu nhiên được tạo ở dòng chú thích đầu tiên trong `.env.local`. File này được bỏ qua bởi Git và chỉ có quyền đọc/ghi cho chủ sở hữu khi tạo bằng script.

## Cài SavePass như PWA

Dự án có manifest `/manifest.webmanifest`, icon PNG 192×192 và 512×512, icon maskable cho Android và Apple touch icon 180×180. Khi cài, tên app là **SavePass** và mở trang `/` ở chế độ cửa sổ riêng (`standalone`).

Sau khi push Git và Vercel deploy thành công:

1. Mở tên miền **Production qua HTTPS** trên điện thoại. Cấu hình các biến môi trường như khi chạy web để đăng nhập và kết nối MongoDB.
2. Android / Chrome: mở menu **⋮ → Cài đặt ứng dụng / Thêm vào màn hình chính**; tên mục phụ thuộc phiên bản trình duyệt.
3. iPhone / Safari: mở **Chia sẻ → Thêm vào Màn hình chính**. Bật **Mở dưới dạng ứng dụng web** nếu máy hiển thị tùy chọn này, rồi chọn **Thêm**.
4. Mở SavePass từ icon trên màn hình chính và đăng nhập bằng mật khẩu mở két hiện tại.

Dùng domain Production chính thức, tránh URL Preview đang bật Vercel Authentication khiến người dùng phải đăng nhập Vercel trước. Manifest dùng đường dẫn tương đối nên không phải sửa source khi đổi domain.

App hiện **cần Internet** để đăng nhập và đọc/lưu dữ liệu. Chưa có service worker, chế độ offline hoặc cache dữ liệu két để dùng offline. Việc cài không tự tạo bản sao dữ liệu MongoDB trên thiết bị.

Kiểm tra sau deploy: `/manifest.webmanifest`, `/icons/icon-192.png`, `/icons/icon-512.png`, `/icons/icon-maskable-512.png` và `/apple-icon.png` phải truy cập được. Có thể xem thêm mục **Application → Manifest** trong Chrome DevTools.

Tham khảo: [PWA với Next.js](https://nextjs.org/docs/app/guides/progressive-web-apps), [thêm web app vào màn hình chính iPhone](https://support.apple.com/guide/iphone/turn-a-website-into-an-app-iph42ab2f3a7/ios).

## Kết nối MongoDB của bạn

Sửa `.env.local`:

```dotenv
MONGODB_URI=mongodb://127.0.0.1:27017
MONGODB_DB=save-pass
MONGODB_COLLECTION=save-pass-table
```

Tên database và collection khớp ảnh bạn cung cấp. Với Atlas, thay `MONGODB_URI` bằng connection string của cluster, cấu hình database user có quyền đọc/ghi database này và IP allowlist của máy chạy Next.js. Không đặt URI hoặc khóa trong biến có tiền tố `NEXT_PUBLIC_`. Collection được ghi khi lưu tài khoản đầu tiên; không cần seed hoặc xóa dữ liệu có sẵn. Các document phải theo schema của app này.

Khởi động lại server sau khi đổi biến môi trường. Chạy `npm run db:check` để kiểm tra kết nối thật. Nếu MongoDB chưa chạy, giao diện vẫn mở nhưng đăng nhập/lưu dữ liệu yêu cầu database hoạt động.

## Đổi mật khẩu mở két

Trong sidebar, chọn **Đổi mật khẩu mở két**, nhập mật khẩu hiện tại, mật khẩu mới và xác nhận. Mật khẩu mới cần từ 12–1024 ký tự, có chữ hoa, chữ thường, số, ký tự đặc biệt và không có khoảng trắng. Sau khi đổi, mọi phiên cũ hết hiệu lực; đăng nhập lại bằng mật khẩu mới.

Hash scrypt được lưu trong collection `save-pass-vault-settings`, document `primary`. `VAULT_PASSWORD_HASH` chỉ khởi tạo document khi chưa có cấu hình trong database. Sau đó, hash trong MongoDB được ưu tiên; không cần sửa biến Vercel hoặc deploy lại sau mỗi lần đổi mật khẩu. Các môi trường dùng cùng database và collection cấu hình này sẽ dùng chung mật khẩu mở két.

Việc đổi mật khẩu không thay đổi khóa mã hóa dữ liệu. Nếu quên mật khẩu, quản trị viên có thể tạo hash mới bằng `npm exec tsx scripts/hash-password.ts` rồi cập nhật trường `passwordHash` của document `primary` trong collection cấu hình qua kênh quản trị MongoDB. Chỉ sửa `VAULT_PASSWORD_HASH` trong env sẽ không ghi đè mật khẩu đã lưu trong MongoDB.

Giữ **ENCRYPTION_KEY** cố định và sao lưu riêng an toàn: mất khóa sẽ không giải mã được mật khẩu và ghi chú cũ. Không dùng lại khóa giữa các môi trường. `SESSION_SECRET` là khóa khác, độc lập với khóa mã hóa.

## Tính năng

- Thêm, xem, sửa, xóa tài khoản; xác nhận trước khi xóa.
- Tìm kiếm, phân loại và sắp xếp tài khoản.
- Hiện mật khẩu theo yêu cầu, tự ẩn sau 15 giây, sao chép tài khoản/mật khẩu.
- Tạo mật khẩu ngẫu nhiên 20 ký tự bằng Web Crypto.
- Mã hóa mật khẩu và ghi chú bằng AES-256-GCM với IV mới cho mỗi lần lưu. Tên tài khoản, username, URL và phân loại là metadata không mã hóa.
- Mật khẩu mở két được băm scrypt; phiên cookie HttpOnly, SameSite=Strict, thời hạn tuyệt đối 1 giờ; Secure ở production.
- API yêu cầu xác thực, kiểm tra origin khi thay đổi dữ liệu và giới hạn 10 lần mở khóa / mỗi khung 15 phút cho toàn bộ két bằng MongoDB.
- Danh sách không chứa mật khẩu đã giải mã; API trả Cache-Control: no-store.

Đây là két **một người dùng**, mã hóa phía server, không phải mô hình zero-knowledge. Server có khóa giải mã. Chỉ triển khai trên HTTPS, giữ URI/khóa ở secret store của môi trường triển khai. Nút khóa két xóa cookie tại trình duyệt hiện tại; đổi mật khẩu mở két hoặc SESSION_SECRET để thu hồi mọi cookie đã phát hành. Nội dung đã sao chép vào clipboard do hệ điều hành quản lý, không tự xóa.

## Cấu trúc

```text
src/app/                    Trang và layout Next.js
src/app/api/auth/           Đăng nhập, phiên, đăng xuất
src/app/api/passwords/      Liệt kê và tạo tài khoản
src/app/api/passwords/[id]/ Sửa và xóa
src/app/api/passwords/[id]/reveal/ Giải mã theo yêu cầu
src/app/api/health/         Kiểm tra MongoDB sau xác thực
src/components/vault.tsx    Giao diện quản lý
src/lib/                   MongoDB, mã hóa, auth và validation
scripts/                   Tạo cấu hình, băm mật khẩu, kiểm tra DB
```

## Kiểm tra và build

```bash
npm run typecheck
npm test
npm run build
```

Integration test dùng MongoDB tạm riêng (`mongodb-memory-server`, có tải MongoDB binary lần đầu), chạy Next.js test bằng Webpack trong thư mục tạm tại cổng 3219 và không ghi vào database của bạn. Kiểm tra mã hóa, API CRUD, bảo vệ origin, phiên và giới hạn đăng nhập.

Build production: `npm run build && npm start`. Cookie Secure cần HTTPS khi chạy production trong trình duyệt.

Tài liệu chính thức: [Next.js Route Handlers](https://nextjs.org/docs/app/api-reference/file-conventions/route), [MongoDB connection pools](https://www.mongodb.com/docs/drivers/node/current/connect/connection-options/connection-pools/).

## Ghi chú cá nhân

Menu **Ghi chú** lưu thông tin văn bản độc lập với tài khoản/mật khẩu. Mỗi ghi chú có tiêu đề (tối đa 120 ký tự), tài khoản không bắt buộc (tối đa 254 ký tự) và nội dung nhiều dòng (tối đa 10.000 ký tự). Có xem đầy đủ, thêm/sửa/xóa với xác nhận, sao chép, tìm trong tiêu đề/nội dung và sắp xếp. Không cần nhập email, website hoặc mật khẩu.

API `/api/notes` (GET/POST) và `/api/notes/[id]` (GET/PUT/DELETE) dùng cùng xác thực mở két và kiểm tra origin như API mật khẩu. Tiêu đề, tài khoản và nội dung được mã hóa AES-256-GCM bằng `ENCRYPTION_KEY` hiện tại, lưu trong collection `save-pass-notes` của database đã cấu hình. Collection được tạo khi lưu ghi chú đầu tiên; không cần thêm biến môi trường. Nội dung được giải mã sau khi xác thực để hiển thị và tìm kiếm; không lưu vào localStorage.

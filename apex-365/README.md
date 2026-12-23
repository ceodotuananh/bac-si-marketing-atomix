# APEX 365

**Personal Thinking & Business Growth Operating System.** THINK BEYOND LINEAR.

Ứng dụng web cá nhân gồm 12 module (Overview, Knowledge Center, Thinking OS, Intelligence OS, Decision Engine, Leverage Radar, Business OS, Compounding Engine, Daily Upgrade, Weekly & Monthly Review, 365 Evolution Plan, Analytics & Reports) và AI Coach.

## Chạy trên máy

Cần Node.js 20.19 trở lên.

```bash
cd apex-365
npm install
npm run dev
```

Mở địa chỉ hiện trong terminal. Không cần cấu hình gì: ứng dụng tự chạy ở **chế độ Local**.

## Hai chế độ lưu dữ liệu

| | Local (mặc định) | Supabase |
|---|---|---|
| Nơi lưu | IndexedDB của trình duyệt đang dùng | PostgreSQL |
| Đăng nhập | Không có | Email và mật khẩu |
| Nhiều thiết bị | Không đồng bộ | Có |
| Phân quyền | Ai mở được trình duyệt đều xem được | RLS: mỗi người chỉ thấy dữ liệu của mình |
| Mất dữ liệu khi | Xoá dữ liệu trình duyệt, dùng cửa sổ ẩn danh, đổi máy hoặc đổi tên miền | Dự án Supabase bị xoá |

Ở chế độ Local, hãy tải bản sao lưu JSON định kỳ trong **Cài đặt**. Tệp này cũng dùng để chuyển dữ liệu sang Supabase: đăng nhập, rồi vào Cài đặt, chọn tệp và bấm **Gộp vào dữ liệu hiện tại**.

## Bật Supabase

1. Tạo dự án tại supabase.com.
2. Mở SQL Editor, chạy lần lượt:
   - `supabase/migrations/20260101000000_apex365_schema.sql` (chạy một lần)
   - `supabase/seed.sql` (7 nhóm, 81 bài; chạy lại nhiều lần vẫn an toàn)
3. Sao chép `.env.example` thành `.env.local`, điền `VITE_SUPABASE_URL` và `VITE_SUPABASE_ANON_KEY` (publishable/anon key). **Không** dùng `service_role` hay secret key.
4. Trong Authentication, phần URL Configuration: đặt Site URL và Redirect URLs là tên miền của ứng dụng, để thư xác nhận và đặt lại mật khẩu dẫn về đúng nơi.
5. Khởi động lại `npm run dev` và tạo tài khoản.
6. Nếu chỉ mình bạn dùng: sau khi tạo tài khoản, tắt cho phép đăng ký mới trong phần cài đặt Authentication.

## Bật AI Coach

Đặt các biến này ở server (`.env.local` khi chạy trên máy, Environment Variables khi deploy). Không biến nào được có tiền tố `VITE_`.

| Biến | Ý nghĩa |
|---|---|
| `ANTHROPIC_API_KEY` | API key lấy từ Claude Console. Bắt buộc để AI trả lời trực tiếp. |
| `ANTHROPIC_MODEL` | Tuỳ chọn, để đổi model. |
| `AI_COACH_ALLOWED_EMAILS` | Khi dùng Supabase: danh sách email được gọi AI. Bỏ trống thì mọi tài khoản đều gọi được, chi phí tính cho bạn. |
| `AI_COACH_ACCESS_CODE` | Khi deploy ở chế độ Local: bắt buộc có một mã dài. Thiếu mã, endpoint từ chối mọi yêu cầu. |

- Không có API key, mọi phần khác vẫn chạy. AI Coach có nút **Sao chép prompt** để dán vào công cụ AI bạn đang dùng.
- Mặc định AI không đọc được dữ liệu nào. Bạn bật từng nguồn trong Cài đặt, chọn nguồn cho từng tin nhắn, và xem, sửa đúng nội dung sẽ gửi trước khi gửi. Hồ sơ, email và đường dẫn tài sản không được đính kèm tự động.
- Trong cùng một hội thoại, dữ liệu đã đính kèm trước đó được gửi lại cùng lịch sử trò chuyện.
- Model mặc định yêu cầu tổ chức của bạn cho phép lưu dữ liệu 30 ngày. Tổ chức dùng zero data retention cần đặt model khác trong `ANTHROPIC_MODEL`.
- Khi model chính từ chối một câu hỏi vì lý do an toàn, máy chủ được cấu hình để Anthropic tự chuyển sang model dự phòng.

## Deploy

**Vercel:** Import repository, đặt **Root Directory = `apex-365`**, thêm biến môi trường rồi deploy. Trang landing ở thư mục gốc repository là dự án riêng: hãy tạo dự án Vercel mới, đừng đổi Root Directory của dự án đang chạy.

**Netlify:** Đặt **Base directory = `apex-365`**. `netlify.toml` đã có lệnh build, thư mục xuất bản và function.

Biến `VITE_*` được đóng vào lúc build, nên đổi giá trị thì phải deploy lại.

## Kiểm thử

```bash
npm run typecheck
npm test             # logic, sao lưu, máy chủ AI Coach với API giả lập
npm run test:rls     # migration, seed, RLS, khoá ngoại trên PostgreSQL tạm
npm run test:e2e     # toàn bộ luồng chính trên trình duyệt, chế độ Local
npm run test:cloud   # đăng nhập, phân quyền, mất kết nối ở chế độ Supabase
```

`test:rls` và `test:cloud` cần PostgreSQL cài trên máy (đặt `PGBIN` nếu không nằm ở `/usr/lib/postgresql`). `test:e2e` và `test:cloud` cần Playwright kèm Chromium. Trong `test:cloud`, database và RLS là thật, còn Auth và REST của Supabase được giả lập.

## Cấu trúc

```
src/content/     81 bài lý thuyết, chương trình 12 tháng, thuật ngữ
src/data/        kiểu dữ liệu, store, repository Local và Supabase, ngữ cảnh gửi AI
src/lib/         ngày giờ, điểm đòn bẩy, chất lượng quyết định, chuỗi ngày, xuất tệp
src/components/  giao diện dùng chung, biểu đồ, khung trang
src/modules/     từng module
server/          prompt và xử lý AI Coach (api/ và netlify/functions/ chỉ gọi vào đây)
supabase/        migration và seed
```

Đổi backend: viết một lớp mới theo interface `Repository` trong `src/data/repository.ts`. Sửa bài lý thuyết: sửa trong `src/content/`, chạy `npm run seed:generate`, rồi chạy lại `seed.sql`.

## Cách tính các chỉ số

- **Leverage:** `L = (Impact × Scalability × Repeatability × Compounding) / (Risk × Time)`, với `Risk = 11 − Risk Control` và `Time = 11 − Time Efficiency`, vì hai tiêu chí này chấm theo chiều càng cao càng tốt. Leverage Index 0–100 là L trên thang logarit. Đây là công cụ sàng lọc nội bộ, không phải xác suất thành công và chưa được kiểm chứng khoa học.
- **Chất lượng quyết định:** chỉ xét quy trình và thông tin lúc quyết định. Kết quả không được tính vào điểm.
- **Chuỗi ngày:** cho phép nghỉ một ngày mà không đứt.

## Chưa có

- Tích hợp n8n.
- Nhắc việc qua email hoặc thông báo đẩy. Thông báo hiện chỉ có trong ứng dụng.
- Dùng offline: cần mạng để tải trang.
- Sửa cùng một bản ghi trên hai thiết bị cùng lúc: lần ghi sau thắng.

---
name: smp-system-announcement
description: Quy chuẩn tạo trang Thông báo hệ thống (System Announcement / Release Notes) chính thức cho SMP.
---

# SMP System Announcement Skill

Dùng skill này khi cần viết hoặc cập nhật một trang **Thông báo hệ thống** (`SYSTEM ANNOUNCEMENT`) / cập nhật tính năng mới trên `smp-math.com`.

## 1. Bố cục & Typography
- **Khung trang:** Dùng form **chế độ đọc** (`focus-mode`) — bỏ khung hộp (`border`, `box-shadow`, `background` của `.exam-paper`), ẩn `.side-widget`, `#left-sidebar-placeholder`, `.tags-comment-sidebar`, `.exam-meta`, `.site-footer`, `.mobile-bottom-nav`, `#smp-fb-fab`, và `#exit-focus-btn`.
- **Chiều rộng:** Nội dung và khối bình luận (`#smp-comments-wrapper`) cùng căn giữa ở `max-width: 850px`.
- **Font chữ:** Dùng **`'JetBrains Mono', monospace`** cho toàn bộ nội dung thông báo. Tuyệt đối **không** dùng font serif/toán học cho thông báo hệ thống (font đó chỉ dành cho bài viết Toán).
- **Không** thêm nút đóng tròn `X` nổi che nội dung.

## 2. Cấu trúc Header
```html
<div class="header-box">
    <div style="text-align: center;"><span class="rn-badge">SYSTEM ANNOUNCEMENT</span></div>
    <h1><b>Tiêu Đề Thông Báo</b></h1>
    <p class="rn-date">Month DD, YYYY</p>
</div>
```
- Nhãn trên cùng luôn là **`SYSTEM ANNOUNCEMENT`** (chữ in hoa, font `'JetBrains Mono'`, màu `var(--accent-cyan)`).
- Ngày tháng đặt **bên dưới tiêu đề**, định dạng tiếng Anh (`December 22, 2026`).
- Không dùng ký hiệu `$\S$` trong tiêu đề thông báo hệ thống.

## 3. Cấu trúc Nội dung (Item list)
Chia nội dung thành các section rõ ràng bằng `.rn-section-title` (ví dụ: *Tính năng & Trải nghiệm mới*, *Định hướng sắp tới*). Mỗi thay đổi là một `.rn-item` gồm:
- `.rn-item-icon`: icon SVG đơn sắc (`stroke="currentColor"`, kích thước `18x18px`).
- `.rn-item-title`: tiêu đề ngắn gọn, rõ ý.
- `.rn-item-desc`: mô tả tự nhiên, gần gũi, hạn chế lạm dụng **in đậm**.
- Nếu có tính năng có thể thử trực tiếp (như đổi nền), đặt các nút `.rn-bg-btn` ngay trong `.rn-item-body`.

## 4. Đồng bộ & Đẩy thông báo
1. Tạo/cập nhật file HTML (meta `category-name="SMP"`, `category-url="/home.html"`, `subcategory-name="Cập nhật"`).
2. Thêm bài viết vào `ALL_POSTS` trong `core/js/shared.js`.
3. Nếu cần đẩy thông báo mới tới toàn bộ người dùng, bump session key sync trong `core/js/notifications.js`.
4. Bump `CACHE_NAME` trong `service-worker.js`.
5. Stage đúng các file đã sửa (không dùng `git add .`), commit và push lên `origin/main`.

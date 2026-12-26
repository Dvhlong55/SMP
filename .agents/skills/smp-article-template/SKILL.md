---
name: smp-article-template
description: Standard HTML template, CSS classes, collapsible hint/solution markup, monochrome SVG icon rules, and editorial tone for SMP (Secrets of Mathematical Principles) articles in Code/SMP/posts/. Always follow this skill when creating or editing any SMP article.
---

# SMP Article Template Skill

Reference implementation: `Code/SMP/posts/math/vmo/chuoi-dieu-hoa-cho-olympiad.html` and `Code/SMP/posts/math/vmo/di-nguoc-de-tim-tat-ca-tu-cay-markov-den-day-pell.html`.

## 1. Required HTML Skeleton

```html
<!DOCTYPE html>
<html lang="vi">
<head>
    <link rel="manifest" href="/manifest.json">
    <meta name="theme-color" content="#121212">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="apple-mobile-web-app-capable" content="yes">
    <meta name="mobile-web-app-capable" content="yes">
    <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
    <meta name="apple-mobile-web-app-title" content="SMP">
    <link rel="apple-touch-icon" href="/core/image/favicon-192.png">
    <meta charset="UTF-8">
    <title>SMP — [Tên Bài Viết]</title>

    <meta name="post-id" content="[PascalCaseUniqueId]">
    <meta name="category-name" content="MATH">
    <meta name="category-url" content="/pages/toanhoc.html">
    <meta name="subcategory-name" content="VMO">
    <meta name="subcategory-filter" content="vmo">
    <meta name="solution-submit" content="false">

    <script src="/core/js/post-layout.js?v=12"></script>
    <!-- SMP SEO START -->
    <meta name="description" content="[Mô tả ngắn]">
    <meta property="og:title" content="SMP — [Tên Bài Viết]">
    <meta property="og:description" content="[Mô tả ngắn]">
    <meta property="og:image" content="https://smp-math.com/core/image/image_49b1a4.png">
    <meta property="og:url" content="https://smp-math.com/posts/math/vmo/[slug].html">
    <meta property="og:type" content="article">
    <meta property="og:site_name" content="Secrets of Mathematical Principles">
    <!-- SMP SEO END -->
</head>
<body>
    <div id="smp-post-content" style="display: none;">
        <div class="header-box">
            <h1><b>$\S$ [Tên Bài Viết]</b></h1>
            <h2 style="text-align: center; color: var(--exam-text-color); opacity: 0.8; font-style: italic;">Secrets of Mathematical Principles</h2>
            <h2 style="text-align: center; color: var(--exam-text-color); opacity: 0.8; font-style: italic;">[Month DD, YYYY]</h2>
        </div>

        <!-- Nội dung bài viết -->
    </div>
</body>
</html>
```

## 2. Standard Section & Environment Classes (DO NOT invent custom wrappers)

Taken verbatim from `chuoi-dieu-hoa-cho-olympiad.html`:

- **Lời dẫn (intro):**
  ```html
  <p style="font-style: italic; color: var(--text-muted); margin-bottom: 24px;"><b>Lời dẫn.</b> ...</p>
  ```
- **Main section heading:**
  ```html
  <h2 class="smp-section-title">§1. [Tên Mục]</h2>
  ```
- **Subsection heading:**
  ```html
  <h3 class="smp-subsection-title">§1.1 [Tên Mục Con]</h3>
  ```
- **Definition / Lemma / Theorem / Key Inequality (`smp-graybox`):**
  ```html
  <div class="smp-graybox">
      <b>Định lý / Bổ đề / Định nghĩa.</b> ...
  </div>
  ```
- **Extended Note / Remark / Conclusion (`smp-longnote`):**
  ```html
  <div class="smp-longnote">
      <b>Mở rộng / Lưu ý / Lời kết.</b> ...
  </div>
  ```
- **Problem / Example Header (`smp-problem-header` + `smp-problem-badge`):**
  ```html
  <h3 class="smp-problem-header"><span class="smp-problem-badge">Ví dụ 1</span></h3>
  <h3 class="smp-problem-header"><span class="smp-problem-badge">Bài 1</span> (Nguồn đề)</h3>
  ```

## 3. Collapsible Hint & Solution (REQUIRED for examples / exercises)

Always hide **Gợi ý** and **Lời giải** by default using `<details class="igo-hint-clean">` so readers click to expand only when needed:

```html
<details class="igo-hint-clean">
    <summary class="igo-hint-trigger"><span class="igo-arrow" aria-hidden="true"></span> Gợi ý</summary>
    <div class="igo-hint-content">
        <p>[Nội dung gợi ý ngắn gọn]</p>
    </div>
</details>

<details class="igo-hint-clean">
    <summary class="igo-hint-trigger"><span class="igo-arrow" aria-hidden="true"></span> Lời giải</summary>
    <div class="igo-hint-content">
        <p>[Nội dung lời giải chi tiết]</p>
    </div>
</details>
```

## 4. Icons & Images

- **NO raw Unicode emojis** (`↗`, `🎯`, `🔥`, etc.) — they render inconsistently on iOS/Android.
- Use **monochrome inline SVG** (`stroke="currentColor"`, `stroke-width="2"`, `fill="none"`, `aria-hidden="true"`).
- External/link arrow icon:
  ```html
  <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="display:inline-block;vertical-align:-2px;margin-right:4px;" aria-hidden="true"><path d="M7 17 17 7"/><path d="M7 7h10v10"/></svg>
  ```
- Prefer **WebP** images (`aspect-ratio: 16/9`, `object-fit: cover`). On `home.html` featured cards, embed `<img>` directly inside the card rather than hiding it under a dark CSS gradient.

## 5. Tone & Maintenance

- Write in **natural, warm, concise Vietnamese** suitable for a math student community. Avoid stiff corporate wording (*"triển khai"*, *"trụ cột"*, *"hạng mục"*).
- After adding a new post, run `python Code/SMP/tools/build_site.py` to refresh `core/data/posts-index.json` and bump `CACHE_NAME` in `service-worker.js` when updating `home.html` or core assets.

## 6. Card & Daily Challenge Standards

- **All `.card` components** across the site must place `.card-date` at the **top-left** and `.card-tag` at the **top-right** on the same horizontal row (enforced globally in `core/css/shared.css`).
- **Featured Hero (`.featured-hero`) on `home.html`:** use the cover image as a softened background (`linear-gradient(...)` + `url(...) center/cover`) with high-contrast bright text and subtle `text-shadow`.
- **Daily Challenge (`.challenge-card`) on `home.html`:**
  - Do **NOT** add a separate `<h3>` title above the problem statement.
  - Render `.challenge-problem` using the standard scientific serif font (`"Times New Roman", Times, serif`, matching SMP comments/hints).
  - Use a subtle border matching SMP Gợi ý (`border-left: 3px solid var(--border-light)`), not a harsh red bar.

## 7. Hệ thống Biến Màu & Theme (Single Source of Truth)

Toàn bộ màu của SMP **bắt buộc** khai báo tập trung tại **`core/css/shared.css`** (`:root`, `html.dark-mode`, `html.parchment-mode`). Mọi file CSS/HTML con chỉ được kế thừa qua `var(...)` — **tuyệt đối không hardcode mã màu brand/nền** (`#5ce1e6`, `#009eb3`, `#ab3334`, `#141414`, `#1e1e1e`, `#fbf5e6`, `#fffdf7`, ...).

| Biến | Light (`:root`) | Dark (`html.dark-mode`) | Parchment (`html.parchment-mode`) | Công dụng |
| :--- | :--- | :--- | :--- | :--- |
| `--main-bg` | `#fafaf8` | `#141414` | `#fbf5e6` | Nền trang chính |
| `--card-bg` | `#ffffff` | `#1e1e1e` | `#fffdf7` | Nền card / popup / panel |
| `--topbar-bg` | `#ffffff` | `#111111` | `#f4ecdc` | Nền thanh header |
| `--text-dark` | `#1a1a1a` | `#e8e8e8` | `#201610` | Chữ chính |
| `--text-muted` | `#6b6b6b` | `#9a9a9a` | `#745f4d` | Chữ phụ |
| `--accent-cyan` | `#009eb3` | `#5ce1e6` | `#ab3334` | Màu nhấn chính (chữ, viền, icon, stroke) |
| `--accent-cyan-dim` | `rgba(0,158,179,.15)` | `rgba(92,225,230,.15)` | `rgba(171,51,52,.12)` | Nền nhấn nhạt / hover / active soft |
| `--accent-solid` | `#009eb3` | `#0d9488` | `#ab3334` | Nền nút / pill active có chữ trắng |
| `--accent-solid-hover` | `#008698` | `#0f766e` | `#8e2a2b` | Trạng thái hover của `--accent-solid` |
| `--accent-gold` | `#c9a96e` | `#c9a96e` | `#c9933e` | Màu nhấn phụ (badge, viền đặc biệt) |
| `--border-light` | `#e8e4dc` | `#2e2e2e` | `#e5dac4` | Đường viền mảnh |

**Quy tắc khi thêm theme mới** (ví dụ `html.sepia-mode` hoặc `html.navy-mode`):
1. Chỉ thêm **1 block** `html.<ten-theme>-mode, body.<ten-theme>-mode { ... }` ngay dưới `parchment-mode` trong `core/css/shared.css` và gán lại các biến trong bảng trên.
2. **Không** viết thêm rule `html.<ten-theme>-mode .foo { color: #... }` rải rác trong `pages/*.html` hoặc `core/css/*.css`.
3. Khi viết component mới, luôn dùng:
   - Nền card/panel: `var(--card-bg)`
   - Nền active có chữ trắng: `var(--accent-solid)` (hover: `var(--accent-solid-hover)`)
   - Chữ/viền/icon nhấn: `var(--accent-cyan)`
   - Nền nhấn mờ / focus ring: `var(--accent-cyan-dim)`
4. Sau khi chỉnh `shared.css` hoặc file CSS lõi, nhớ bump `CACHE_NAME` trong `service-worker.js` và query `?v=` nếu cần bust cache.

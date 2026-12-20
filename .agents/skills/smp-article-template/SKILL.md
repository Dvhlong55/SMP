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

---
layout: ../../layouts/BaseLayout.astro
title: "SMP v2 — Demo Bài VMO Pre-Rendered Math (0ms)"
---

<article class="smp-card smp-prose">
<div style="display:flex; justify-content:space-between; align-items:center; gap:10px; margin-bottom:14px; font-family: var(--font-mono); font-size: 0.75rem;">
  <a href="/toanhoc" style="color: var(--text-muted); text-decoration: none;">← Kho Toán học</a>
  <span style="color: var(--accent);">BUILD-TIME PRE-RENDERED KATEX · 0MS MATHJAX RUNTIME</span>
</div>

# Một Số Bài Toán Dãy Số & Số Học Chọn Lọc

Tất cả công thức bên dưới đã được **dịch sẵn sang HTML tĩnh ngay lúc build** — khi bạn mở trang này, trình duyệt hiển thị ngay ở **frame 0 (`0ms` JavaScript)**, không nhảy bố cục và không tốn CPU trên iPad.

## Bài 1 (Dãy số truy hồi)

Cho dãy số $(u_n)$ xác định bởi $u_0 > 0$, $u_1 > 0$ và
$$u_{n+2} = 1 + \frac{u_{n+1}}{u_n} \qquad \forall n \ge 0.$$
Chứng minh rằng dãy số hội tụ về giới hạn $\varphi = \dfrac{1 + \sqrt{5}}{2}$ hoặc xác định tính chất tuần hoàn tiệm cận của đại lượng
$$I_n = \frac{(u_n + 1)(u_{n+1} + 1)}{u_n u_{n+1}}.$$

## Bài 2 (Số học — Định lý Lagrange)

Chứng minh rằng tồn tại hằng số thực dương $c$ sao cho với mọi số nguyên tố $p$, tồn tại nhiều nhất $c p^{2/3}$ số nguyên dương $n$ thỏa mãn
$$p \mid n! + 1.$$

</article>

/* ==========================================================================
   SMP — DỮ LIỆU LỘ TRÌNH SỐ HỌC (VMO → Số Học)
   --------------------------------------------------------------------------
   Cách cập nhật khi có bài viết mới:
     1. Tìm đúng chuyên đề (station) và ô (tile) tương ứng.
     2. Điền `url` (đường dẫn tuyệt đối, ví dụ '/posts/math/vmo/ten-bai.html').
   Ô nào KHÔNG có `url` sẽ tự động hiển thị nhãn "Đang cập nhật".
   Tiến độ của từng chuyên đề và của cả lộ trình được tính tự động.
   ========================================================================== */

window.SMP_ROADMAP_SOHOC = {
    id: 'so-hoc',
    title: 'Lộ Trình Số Học Olympic',
    kicker: 'VMO · Số Học',
    subtitle: 'Hệ thống chuyên đề và giáo trình chọn lọc bồi dưỡng thi Học sinh Giỏi Quốc gia (VMO), phân bố từ nền tảng đồng dư đến đa thức số học.',
    listUrl: '/pages/toanhoc.html?filter=vmo&sub=so-hoc',

    phases: [
        { id: 1, name: 'Nền tảng' },
        { id: 2, name: 'Chuyên sâu' },
        { id: 3, name: 'Ứng dụng' },
        { id: 4, name: 'Về đích' }
    ],

    stations: [
        /* ------------------------------------------------------------ 1 */
        {
            id: 1, phase: 1, icon: 'book',
            title: 'Chuyên đề II · Số học (Chuyên Toán)',
            tiles: [
                {
                    title: 'Nền tảng Số học Chuyên Toán THCS',
                    desc: 'Toàn bộ chuyên đề Số học Chuyên Toán THCS: Phép chia, ước chung - bội chung, đồng dư, số nguyên tố, số chính phương và phương trình nghiệm nguyên cơ bản.',
                    url: '/pages/roadmap-chuyen-toan.html#rm-station-5',
                    btnText: 'Xem lộ trình ↗'
                }
            ]
        },

        /* ------------------------------------------------------------ 2 */
        {
            id: 2, phase: 1, icon: 'mod',
            title: 'Hệ thặng dư',
            tiles: [
                {
                    title: '2.0 · Lý thuyết cơ sở',
                    desc: 'Hệ thặng dư đầy đủ, thu gọn, định lý Euler, Fermat nhỏ, Wilson và Định lý thặng dư Trung Hoa (CRT).',
                    url: '/posts/math/vmo/ly-thuyet-he-thang-du.html'
                },
                {
                    title: 'Hệ thặng dư đầy đủ & thu gọn',
                    desc: 'Nhắc lại phép chia, định nghĩa hệ thặng dư, tính bất biến khi tịnh tiến và nhân với số nguyên tố cùng nhau.',
                    url: '/posts/math/vmo/he-thang-du-day-du-va-thu-gon.html'
                },
                {
                    title: 'Định lý thặng dư Trung Hoa',
                    desc: 'Phương trình đồng dư tuyến tính, định lý thặng dư Trung Hoa (CRT) và các bài toán tồn tại hệ đồng dư.',
                    url: '/posts/math/vmo/phuong-trinh-he-phuong-trinh-dong-du.html'
                },
                {
                    title: 'Định lý Fermat nhỏ, Euler & Wilson',
                    desc: 'Chứng minh qua hệ thặng dư, các hệ quả thường dùng và kỹ thuật hạ bậc lũy thừa theo modulo.',
                    url: '/posts/math/vmo/wilson-fermat-euler.html'
                }
            ]
        },

        /* ------------------------------------------------------------ 3 */
        {
            id: 3, phase: 1, icon: 'lte',
            title: 'LTE & số mũ đúng $v_p$',
            tiles: [
                {
                    title: '3.0 · Lý thuyết cơ sở',
                    desc: 'Tính chất của $v_p(n)$, công thức Legendre, định lý Kummer và bổ đề nâng số mũ LTE.',
                    url: '/posts/math/vmo/ly-thuyet-lte-va-so-mu-dung.html'
                },
                {
                    title: 'Bổ đề LTE (Lifting The Exponent)',
                    desc: 'Phát biểu, chứng minh các trường hợp $p$ lẻ và $p = 2$, cùng những ứng dụng điển hình.',
                    url: '/posts/math/vmo/bo-de-nang-so-mu-lte.html'
                },
                {
                    title: 'Công thức Legendre',
                    desc: 'Tính $v_p(n!)$, liên hệ với tổng chữ số trong cơ số $p$ và các bài toán chia hết giai thừa.',
                    url: '/posts/math/vmo/dinh-ly-legendre.html'
                },
                {
                    title: 'Ước lượng hàm định giá $p$-adic',
                    desc: 'Bộ bài nâng cao thử thách tư duy về đánh giá $v_p$ trong các biểu thức lũy thừa và giai thừa.',
                    url: '/posts/math/vmo/uoc-luong-ham-dinh-gia-p-adic.html'
                }
            ]
        },

        /* ------------------------------------------------------------ 4 */
        {
            id: 4, phase: 1, icon: 'cycle',
            title: 'Cấp số nguyên & căn nguyên thủy',
            tiles: [
                {
                    title: '4.0 · Lý thuyết cơ sở',
                    desc: 'Định nghĩa, tính chất của $\\operatorname{ord}_m(a)$, sự tồn tại và số lượng căn nguyên thủy.',
                    url: '/posts/math/vmo/ly-thuyet-cap-va-can-nguyen-thuy.html'
                },
                {
                    title: 'Mở đầu cơ bản về cấp',
                    desc: 'Định nghĩa, tính chất nền tảng của cấp và những bài toán mở đầu điển hình.',
                    url: '/posts/math/vmo/mo-dau-co-ban-ve-cap.html'
                },
                {
                    title: 'Kĩ thuật xử lý lũy thừa $\\in \\mathcal{P}$',
                    desc: 'Khi biểu thức chứa lũy thừa là số nguyên tố: dùng cấp để khống chế số mũ và cơ số.',
                    url: '/posts/math/vmo/ki-thuat-xu-ly-luy-thua-in-p.html'
                },
                {
                    title: 'Căn nguyên thủy & ứng dụng',
                    desc: 'Sự tồn tại căn nguyên thủy, chỉ số (logarit rời rạc) và ứng dụng trong phương trình đồng dư.',
                    url: '/posts/math/vmo/can-nguyen-thuy-va-ung-dung.html'
                }
            ]
        },

        /* ------------------------------------------------------------ 5 */
        {
            id: 5, phase: 1, icon: 'sequence',
            title: 'Dãy số nguyên',
            tiles: [
                {
                    title: '5.0 · Lý thuyết cơ sở',
                    desc: 'Dãy truy hồi tuyến tính bậc 1–2, tính tuần hoàn modulo $m$, dãy Fibonacci và Lucas.',
                    url: '/posts/math/vmo/ly-thuyet-day-so-nguyen.html'
                },
                {
                    title: 'Phương trình đặc trưng',
                    desc: 'Tìm công thức tổng quát của dãy truy hồi tuyến tính qua phương trình đặc trưng.',
                    url: '/posts/math/vmo/phuong-trinh-dac-trung.html'
                },
                {
                    title: 'Tính tuần hoàn số dư',
                    desc: 'Dãy số nguyên modulo $m$ luôn tuần hoàn — khai thác chu kỳ để chứng minh chia hết.',
                    url: '/posts/math/vmo/tinh-tuan-hoan-so-du.html'
                },
                {
                    title: 'Dãy số & số chính phương',
                    desc: 'Chứng minh một dãy là dãy nguyên, các bài toán dãy liên quan đến số chính phương.',
                    url: '/posts/math/vmo/bien-doi-dai-so-voi-day-so.html'
                },
                {
                    title: 'Nhiều hơn về CTTQ',
                    desc: 'Các kỹ thuật nâng cao xác định công thức tổng quát và ứng dụng vào tính chất số học của dãy.',
                    url: '/posts/math/vmo/nhieu-hon-ve-cttq.html'
                }
            ]
        },

        /* ------------------------------------------------------------ 6 */
        {
            id: 6, phase: 1, icon: 'function',
            title: 'Hàm số học',
            tiles: [
                {
                    title: '6.0 · Lý thuyết cơ sở',
                    desc: 'Hàm nhân tính, tích chập Dirichlet, $\\tau(n), \\sigma(n), \\varphi(n), \\mu(n)$ và nghịch đảo Möbius.',
                    url: '/posts/math/vmo/ly-thuyet-ham-so-hoc.html'
                },
                {
                    title: 'Hàm phi Euler $\\varphi(n)$',
                    desc: 'Công thức tính, tính nhân tính, đẳng thức Gauss $\\sum_{d \\mid n} \\varphi(d) = n$ và các bài toán áp dụng.',
                    url: '/posts/math/vmo/ham-phi-euler.html'
                },
                {
                    title: 'Hàm số ước $\\tau(n)$ & tổng ước $\\sigma(n)$',
                    desc: 'Đếm số ước, tổng các ước và những bài toán đánh giá, phương trình liên quan.',
                    url: '/posts/math/vmo/ham-dem-so-va-tong-cac-uoc.html'
                },
                {
                    title: 'Hàm tổng chữ số $S(n)$',
                    desc: 'Tính chất đồng dư của tổng chữ số, đánh giá kích thước và bài toán biểu diễn thập phân.',
                    url: '/posts/math/vmo/ham-tong-cac-chu-so.html'
                }
            ]
        },

        /* ------------------------------------------------------------ 7 */
        {
            id: 7, phase: 2, icon: 'star',
            title: 'Số đặc biệt',
            tiles: [
                {
                    title: '7.0 · Lý thuyết cơ sở',
                    desc: 'Số Fermat, số Mersenne, số hoàn hảo, định lý Euclid–Euler và định lý Dirichlet.',
                    url: '/posts/math/vmo/ly-thuyet-so-dac-biet.html'
                },
                {
                    title: 'Số Fermat',
                    desc: 'Tính nguyên tố cùng nhau của các số Fermat, ước nguyên tố dạng $k \\cdot 2^{n+2} + 1$.',
                    url: '/posts/math/vmo/so-fermat.html'
                },
                {
                    title: 'Số Mersenne',
                    desc: 'Ước nguyên tố của $2^p - 1$, số nguyên tố Mersenne và các bài toán chia hết liên quan.',
                    url: '/posts/math/vmo/so-mersenne.html'
                },
                {
                    title: 'Số hoàn hảo',
                    desc: 'Định lý Euclid – Euler về số hoàn hảo chẵn và bài toán về ước số của số hoàn hảo.',
                    url: '/posts/math/vmo/so-hoan-hao.html'
                }
            ]
        },

        /* ------------------------------------------------------------ 8 */
        {
            id: 8, phase: 2, icon: 'binom',
            title: 'Số học nhị thức',
            tiles: [
                {
                    title: '8.0 · Lý thuyết cơ sở',
                    desc: 'Đồng nhất thức cơ bản, định lý Lucas, Babbage, Wolstenholme và nội suy Lagrange.',
                    url: '/posts/math/vmo/ly-thuyet-so-hoc-nhi-thuc.html'
                },
                {
                    title: 'Tính chất cơ bản của $\\binom{n}{k}$',
                    desc: 'Các đẳng thức, tính chia hết cơ bản và ước nguyên tố của hệ số nhị thức.',
                    url: '/posts/math/vmo/tinh-chat-co-ban-he-so-nhi-thuc.html'
                },
                {
                    title: 'Định lý Wolstenholme, Kummer & Lucas',
                    desc: 'Đồng dư của $\\binom{n}{k}$ theo modulo nguyên tố và lũy thừa nguyên tố.',
                    url: '/posts/math/vmo/dinh-ly-wolstenholme-kummer-lucas.html'
                },
                {
                    title: 'Đa thức Lagrange & đồng dư nâng cao',
                    desc: 'Liên hệ hệ số nhị thức với nội suy Lagrange, các đồng dư thức nâng cao.',
                    url: '/posts/math/vmo/da-thuc-lagrange-va-dong-du-nang-cao.html'
                }
            ]
        },

        /* ------------------------------------------------------------ 9 */
        {
            id: 9, phase: 2, icon: 'square',
            title: 'Thặng dư bậc hai',
            tiles: [
                {
                    title: '9.0 · Lý thuyết cơ sở',
                    desc: 'Ký hiệu Legendre, tiêu chuẩn Euler, bổ đề Gauss, luật tương hỗ Gauss và ký hiệu Jacobi.',
                    url: '/posts/math/vmo/ly-thuyet-thang-du-bac-hai.html'
                },
                {
                    title: 'Tiêu chuẩn Euler & kí hiệu Legendre',
                    desc: 'Nhận biết thặng dư bậc hai, tính chất nhân tính và các giá trị đặc biệt $\\left(\\frac{-1}{p}\\right)$, $\\left(\\frac{2}{p}\\right)$.',
                    url: '/posts/math/vmo/mo-dau-ve-thang-du-bac-hai.html'
                },
                {
                    title: 'Luật tương hỗ Gauss & kí hiệu Jacobi',
                    desc: 'Luật tương hỗ bậc hai, mở rộng sang kí hiệu Jacobi và ứng dụng vào chia hết, dãy số.',
                    url: '/posts/math/vmo/luat-tuong-ho-gauss-va-ky-hieu-jacobi.html'
                },
                {
                    title: 'Bổ đề Thue & biểu diễn số nguyên tố',
                    desc: 'Công cụ chứng minh tồn tại nghiệm đồng dư; khảo sát ước nguyên tố và biểu diễn số dạng $x^2 + dy^2$.',
                    url: '/posts/math/vmo/khao-sat-uoc-nguyen-to-va-bieu-dien-so.html'
                },
                {
                    title: 'Luyện tập về Thặng dư chính phương',
                    desc: 'Tuyển tập 16 bài toán phương trình nghiệm nguyên, hệ đồng dư và ứng dụng thặng dư chính phương chuyên sâu.',
                    url: '/posts/math/vmo/luyen-tap-ve-thang-du-chinh-phuong.html'
                }
            ]
        },

        /* ------------------------------------------------------------ 10 */
        {
            id: 10, phase: 3, icon: 'equation',
            title: 'Phương trình nghiệm nguyên',
            tiles: [
                {
                    title: '10.0 · Lý thuyết cơ sở',
                    desc: 'Phương trình tuyến tính, Pythagoras, Pell loại I–II và nguyên lý xuống thang vô hạn.',
                    url: '/posts/math/vmo/ly-thuyet-phuong-trinh-nghiem-nguyen.html'
                },
                {
                    title: 'Phương pháp cơ bản & bổ đề số học',
                    desc: 'Xét đồng dư, đánh giá, phân tích nhân tử và các bổ đề số học thường dùng.',
                    url: '/posts/math/vmo/phuong-trinh-nghiem-nguyen-co-ban.html'
                },
                {
                    title: 'Lùi vô hạn & phương trình Pythagore',
                    desc: 'Nguyên lý cực hạn, phương pháp lùi vô hạn Fermat và bộ ba Pythagore.',
                    url: '/posts/math/vmo/lui-vo-han-va-phuong-trinh-pythagore.html'
                },
                {
                    title: 'Phương trình chứa lũy thừa',
                    desc: 'Kết hợp cấp, LTE và đồng dư để giải phương trình mũ nghiệm nguyên.',
                    url: '/posts/math/vmo/phuong-trinh-chua-luy-thua.html'
                },
                {
                    title: 'Phương trình tuyến tính & định lý Sylvester',
                    desc: 'Phương trình $ax + by = c$, bài toán đồng xu Frobenius và các biến thể.',
                    url: '/posts/math/vmo/phuong-trinh-tuyen-tinh-va-dinh-ly-sylvester.html'
                },
                {
                    title: 'Phương trình Markov — Bước nhảy Viète',
                    desc: 'Tam thức bậc hai, nguyên lý cực hạn và kỹ thuật Vieta jumping.',
                    url: '/posts/math/vmo/phuong-trinh-markov-buoc-nhay-viete.html'
                },
                {
                    title: 'Phương trình Pell',
                    desc: 'Phương trình Pell loại I, II, III, kết hợp phương trình Markov và dãy truy hồi.',
                    url: '/posts/math/vmo/phuong-trinh-pell.html'
                }
            ]
        },

        /* ------------------------------------------------------------ 11 */
        {
            id: 11, phase: 3, icon: 'poly',
            title: 'Đa thức số học',
            tiles: [
                {
                    title: '11.0 · Lý thuyết cơ sở',
                    desc: 'Tính chất $\\mathbb{Z}[x]$, định lý Lagrange, Schur, bổ đề Gauss, Eisenstein và đa thức chia đường tròn.',
                    url: '/posts/math/vmo/ly-thuyet-da-thuc-so-hoc.html'
                },
                {
                    title: 'Khai thác tính chất cơ bản của đa thức hệ số nguyên',
                    desc: 'Tính chất $a - b \\mid P(a) - P(b)$, nghiệm hữu tỉ và các bài toán chia hết cơ bản.',
                    url: '/posts/math/vmo/da-thuc-he-so-nguyen.html'
                },
                {
                    title: 'Định lý Schur',
                    desc: 'Tập ước nguyên tố của $P(n)$, Định lý Schur về vô hạn ước nguyên tố và các bài toán liên quan.',
                    url: '/posts/math/vmo/uoc-nguyen-to-cua-da-thuc.html'
                },
                {
                    title: 'Bài tập về định lý Hensel',
                    desc: 'Kỹ thuật nâng nghiệm Hensel cho phương trình đồng dư theo modulo lũy thừa nguyên tố $p^k$.',
                    url: '/posts/math/vmo/dinh-ly-hensel.html'
                },
                {
                    title: 'Đa thức bất khả quy',
                    desc: 'Các tiêu chuẩn Eisenstein, Perron, số phức và tuyển tập 22 bài toán chứng minh bất khả quy trên $\\mathbb{Z}[x]$.',
                    url: '/posts/math/vmo/da-thuc-bat-kha-quy.html'
                },
                {
                    title: 'Đồng dư đa thức & định lý Lagrange',
                    desc: 'Số nghiệm của đa thức theo modulo nguyên tố, kết hợp định lý thặng dư Trung Hoa.',
                    url: '/posts/math/vmo/dong-du-da-thuc-va-dinh-ly-lagrange.html'
                },
                {
                    title: 'Số đại số & đa thức tối tiểu',
                    desc: 'Số đại số, số nguyên đại số, đa thức tối tiểu và tuyển tập 45 bài tập nâng cao.',
                    url: '/posts/math/vmo/so-dai-so-va-da-thuc-toi-tieu.html'
                }
            ]
        },

        /* ------------------------------------------------------------ 12 */
        {
            id: 12, phase: 3, icon: 'function',
            title: 'Số học giải tích',
            tiles: [
                {
                    title: '12.0 · Lý thuyết cơ sở',
                    desc: 'Phần nguyên, Hermite, Beatty, xấp xỉ Diophantine, PNT, định đề Bertrand và tổng Abel.',
                    url: '/posts/math/vmo/ly-thuyet-so-hoc-giai-tich.html'
                },
                {
                    title: 'Phương pháp tiệm cận',
                    desc: 'Phân tích tốc độ tăng trưởng (growth rate), đa thức và dãy số nguyên đủ lớn.',
                    url: '/posts/math/vmo/so-hoc-giai-tich-tiem-can.html'
                },
                {
                    title: 'Phương pháp dãy số nguyên',
                    desc: 'Dãy số nguyên hội tụ phải là dãy hằng, ứng dụng vào đa thức và số chính phương.',
                    url: '/posts/math/vmo/so-hoc-giai-tich-day-so-nguyen.html'
                },
                {
                    title: 'Phương pháp sàng lọc & tổng nghịch đảo',
                    desc: 'Sàng Eratosthenes, Chebyshev, định đề Bertrand, định giá ước nguyên tố và chuỗi nghịch đảo.',
                    url: '/posts/math/vmo/so-hoc-giai-tich-sang-loc-va-tong-nghich-dao.html'
                }
            ]
        },

        /* ------------------------------------------------------------ 13 */
        {
            id: 13, phase: 3, icon: 'equation',
            title: 'Phương trình hàm & số học',
            tiles: [
                {
                    title: '13.0 · Lý thuyết cơ sở',
                    desc: 'PTH Cauchy trên $\\mathbb{Z}/\\mathbb{Z}^+$, tính đơn điệu, bảo toàn chia hết/đồng dư và lặp hàm rời rạc.',
                    url: '/posts/math/vmo/ly-thuyet-phuong-trinh-ham-so-hoc.html'
                },
                {
                    title: 'Phương trình hàm có tính chất số học',
                    desc: 'Tuyển tập 22 bài toán xác định hàm trên tập nguyên gắn với chia hết, số nguyên tố và đồng dư.',
                    url: '/posts/math/vmo/phuong-trinh-ham-so-hoc.html'
                }
            ]
        },

        /* ------------------------------------------------------------ ★ */
        {
            id: 14, phase: 4, icon: 'trophy', label: '★',
            title: 'Luyện tập tổng hợp',
            tiles: [
                {
                    title: 'Problem Set 1',
                    desc: 'Tuyển tập bài toán Số học chuyên sâu từ Secrets of Mathematical Principles.',
                    url: '/posts/math/vmo/number-theory-set-1.html'
                },
                {
                    title: 'Problem Set 2',
                    desc: 'Bộ bài Số học chuyên sâu thứ hai, mức độ tương đương đề thi HSG Quốc gia.',
                    url: '/posts/math/vmo/number-theory-set-2.html'
                },
                {
                    title: 'Problem Set 3',
                    desc: 'Toàn bộ bài Số học trong các đề chọn đội tuyển HSG Quốc gia năm học 2026 – 2027.',
                    url: '/posts/math/vmo/tong-hop-so-hoc-tst-tinh-2026.html'
                },
                {
                    title: 'Problem Set 4',
                    desc: 'Bộ bài luyện tập tổng hợp: đồng dư, lũy thừa, phương trình nghiệm nguyên và biểu diễn tổng bình phương.',
                    url: '/posts/math/vmo/problem-set-1.html'
                },
                {
                    title: 'Problem Set 5',
                    desc: 'Nguyên đề 6 bài toán dãy số và số học chọn lọc từ kì thi HSGSO.',
                    url: '/posts/math/vmo/day-so-va-so-hoc-hsgso.html'
                },
                {
                    title: 'Problem Set 6',
                    desc: 'Problem Set 9 bài toán Số học chuyên sâu VMO 2024 – NT1.',
                    url: '/posts/math/vmo/vmo-2024-nt1.html'
                },
                {
                    title: 'Problem Set 7',
                    desc: 'Problem Set 10 bài toán tổng hợp ôn tập Số học Olympic.',
                    url: '/posts/math/vmo/on-tap-so-hoc.html'
                },
                {
                    title: 'Problem Set 8',
                    desc: 'Tuyển tập một số đề từ các cuộc thi quốc tế.',
                    url: '/posts/math/vmo/so-hoc-cay.html'
                }
            ]
        }
    ]
};

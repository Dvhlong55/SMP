/* ==========================================================================
   SMP — DỮ LIỆU LỘ TRÌNH HÌNH HỌC (VMO → Hình Học)
   --------------------------------------------------------------------------
   Cách cập nhật khi có bài viết mới:
     1. Tìm đúng chuyên đề (station) và ô (tile) tương ứng.
     2. Điền `url` (đường dẫn tuyệt đối, ví dụ '/posts/math/vmo/ten-bai.html').
   Ô nào KHÔNG có `url` sẽ tự động hiển thị nhãn "Đang biên soạn".
   ========================================================================== */

window.SMP_ROADMAP_HINHHOC = {
    id: 'hinh-hoc',
    title: 'Lộ Trình Hình Học Olympic',
    kicker: 'VMO · Hình Học',
    subtitle: 'Hệ thống chuyên đề bồi dưỡng Hình học phẳng Olympic (VMO), gồm Phần I (Công cụ & Phương pháp) và Phần II (Các mô hình, cấu hình & chuyên đề chuyên sâu).',
    listUrl: '/pages/toanhoc.html?filter=vmo&sub=hinh-hoc',
    phasePrefix: 'Phần',
    treeRoot: 'VMO · HÌNH HỌC OLYMPIC',
    quote: '“Hình học là nghệ thuật suy luận đúng đắn từ những hình vẽ không hoàn hảo.”',
    cite: '— Henri Poincaré —',

    phases: [
        { id: 1, name: 'Công cụ & Phương pháp' },
        { id: 2, name: 'Các mô hình, cấu hình & Chuyên đề' }
    ],

    stations: [
        /* ============================================================
           PHẦN I: CÔNG CỤ & PHƯƠNG PHÁP
           ============================================================ */
        {
            id: 1, phase: 1,
            title: 'Vector & Tâm tỉ cự',
            tiles: [
                { title: 'Các phép toán vector & Tích vô hướng', desc: '', url: null },
                { title: 'Hệ thức Jacobi – Leibniz & Quy tắc tâm tỉ cự', desc: '', url: null },
                { title: 'Ứng dụng chứng minh thẳng hàng, đồng quy, vuông góc', desc: '', url: null }
            ]
        },

        {
            id: 2, phase: 1,
            title: 'Biến đổi tỉ số & Định lý kinh điển',
            tiles: [
                { title: 'Bổ đề cát tuyến, Bổ đề tỉ số (Ratio Lemma) & Bổ đề hình thang', desc: '', url: null },
                { title: 'Định lý Sin, Cosin, Kỹ thuật Cotangent & Tỉ số diện tích', desc: '', url: null },
                { title: 'Định lý Menelaus, Ceva & Ceva dạng Sin', desc: '', url: null },
                { title: 'Định lý Stewart, Carnot, Ptolemy & Ptolemy mở rộng', desc: '', url: null },
                { title: 'Các tiêu chuẩn chứng minh vuông góc (Perpendicularity Criterion)', desc: '', url: null }
            ]
        },

        {
            id: 3, phase: 1,
            title: 'Phương tích & Trục đẳng phương',
            tiles: [
                { title: 'Định lý 4 điểm & Định lý hiệu phương tích', desc: '', url: null },
                { title: 'Phương tích, Trục đẳng phương & Tâm đẳng phương', desc: '', url: null },
                { title: 'Đường tròn điểm & Đường tròn trực giao', desc: '', url: null },
                { title: 'Chùm đường tròn đồng trục & Bổ đề đồng trục (Coaxality Lemma)', desc: '', url: null },
                { title: 'Tính tuyến tính của phương tích (Linearity of PoP)', desc: '', url: null },
                { title: 'Bổ đề bắn (Shooting Lemma)', desc: '', url: null }
            ]
        },

        {
            id: 4, phase: 1,
            title: 'Tỉ số kép & Hình học xạ ảnh',
            tiles: [
                { title: 'Vector, độ dài đại số & Từ tỉ số đơn đến tỉ số kép', desc: '', url: null },
                { title: 'Phép chiếu xuyên tâm, bảo toàn tỉ số kép & Phép chiếu trực giao', desc: '', url: null },
                { title: 'Hàng điểm điều hòa, chùm điều hòa & Tứ giác điều hòa', desc: '', url: null },
                { title: 'Định lý Con bướm (Butterfly) & Định lý đối hợp Desargues (DIT)', desc: '', url: null },
                { title: 'Định lý Desargues, Pappus, Pascal và Brianchon', desc: '', url: null },
                { title: 'Phương pháp điểm di động (Moving Points) & Đường di động (Moving Curves)', desc: '', url: null }
            ]
        },

        {
            id: 5, phase: 1,
            title: 'Cực, Đối cực & Phép đối ngẫu',
            tiles: [
                { title: 'Cực, đối cực & Định lý La Hire', desc: '', url: null },
                { title: 'Định lý Brokard & Tứ giác toàn phần nội tiếp', desc: '', url: null },
                { title: 'Phép đối ngẫu cực (Polar Duality) & Biến đổi góc đối ngẫu', desc: '', url: null }
            ]
        },

        {
            id: 6, phase: 1,
            title: 'Phép biến hình phẳng',
            tiles: [
                { title: 'Phép đối xứng, Phép tịnh tiến, Phép quay & Phép vị tự', desc: '', url: null },
                { title: 'Phép vị tự quay (Spiral Similarity) & Phép vị tự đảo', desc: '', url: null },
                { title: 'Phép nghịch đảo & Đường tròn trực giao', desc: '', url: null },
                { title: 'Phép nghịch đảo đối xứng ($\\sqrt{bc}$-inversion)', desc: '', url: null }
            ]
        },

        {
            id: 7, phase: 1,
            title: 'Công cụ Đại số – Tọa độ bổ trợ',
            tiles: [
                { title: 'Tọa độ Descartes (Cartesian Bashing)', desc: '', url: null },
                { title: 'Số phức trong hình học phẳng', desc: '', url: null },
                { title: 'Tọa độ tỉ cự (Barycentric Coordinates)', desc: '', url: null }
            ]
        },

        /* ============================================================
           PHẦN II: CÁC MÔ HÌNH, CẤU HÌNH & CHUYÊN ĐỀ
           ============================================================ */
        {
            id: 8, phase: 2,
            title: 'Đẳng giác & Liên hợp đẳng giác',
            tiles: [
                { title: 'Đường đối song & Đường đối trung', desc: '', url: null },
                { title: 'Điểm Humpty (HM point) và Điểm Dumpty', desc: '', url: null },
                { title: 'Liên hợp đẳng giác & Đường tròn bàn đạp (Pedal circle)', desc: '', url: null },
                { title: 'Bổ đề đường tròn qua hai điểm liên hợp đẳng giác', desc: '', url: null },
                { title: 'Định lý Fontené & Liên hợp đẳng cự (Isotomic)', desc: '', url: null },
                { title: 'Liên hợp đẳng giác trong tứ giác & Điểm Miquel', desc: '', url: null }
            ]
        },

        {
            id: 9, phase: 2,
            title: 'Tứ giác toàn phần & Simson – Steiner',
            tiles: [
                { title: 'Điểm Miquel & Đường tròn Miquel', desc: '', url: null },
                { title: 'Đường thẳng Gauss – Newton & Định lý Gauss – Bodenmiller (đường thẳng Aubert)', desc: '', url: null },
                { title: 'Đường thẳng Simson và Đường thẳng Steiner', desc: '', url: null },
                { title: 'Điểm và đường thẳng Anti-Steiner', desc: '', url: null },
                { title: 'Điểm phản xạ Euler (Euler reflection point)', desc: '', url: null },
                { title: 'Điểm Poncelet & Đường thẳng Steiner của tam giác', desc: '', url: null }
            ]
        },

        {
            id: 10, phase: 2,
            title: 'Mô hình Trực tâm & Đường tròn Euler',
            tiles: [
                { title: 'Đường tròn 9 điểm Euler & Đường thẳng Euler', desc: '', url: null },
                { title: 'Điểm $A$-queue & Các điểm đối xứng trực tâm', desc: '', url: null },
                { title: 'Hệ thức khoảng cách trực tâm (Orthocentric distances)', desc: '', url: null },
                { title: 'Điểm de Longchamps, Điểm Kosnita, Điểm Schiffler & Điểm Clawson', desc: '', url: null },
                { title: 'Định lý Feuerbach & Điểm Feuerbach', desc: '', url: null }
            ]
        },

        {
            id: 11, phase: 2,
            title: 'Mô hình Tâm nội tiếp – Bàng tiếp',
            tiles: [
                { title: 'Bổ đề Incenter – Excenter (Fact 5)', desc: '', url: null },
                { title: 'Tam giác tiếp điểm (Intouch & Extouch), Điểm Gergonne & Điểm Nagel', desc: '', url: null },
                { title: 'Đường tròn Mixtilinear (nội tiếp & ngoại tiếp)', desc: '', url: null },
                { title: 'Cấu hình Ngoại tiếp – Bàng tiếp (Circumcircle – Excircle)', desc: '', url: null },
                { title: 'Đường tròn Sharky – Devil & Bổ đề Sawayama – Thébault', desc: '', url: null },
                { title: 'Điểm Miquel của tam giác chân đường phân giác (Angle Bisector Miquel)', desc: '', url: null }
            ]
        },

        {
            id: 12, phase: 2,
            title: 'Đường tròn tiếp xúc & Cấu hình đặc biệt',
            tiles: [
                { title: 'Đường tròn Apollonius', desc: '', url: null },
                { title: 'Định lý Monge – d\'Alembert (dạng đường tròn) & Định lý Casey', desc: '', url: null },
                { title: 'Bổ đề Archimedes & Định lý Lyness', desc: '', url: null },
                { title: 'Tứ giác ngoại tiếp & Đường tròn nội tiếp tứ giác', desc: '', url: null },
                { title: 'Bổ đề điểm neo (Anchor Point Lemma)', desc: '', url: null }
            ]
        },

        {
            id: 13, phase: 2,
            title: 'Bài toán Điểm cố định & Quỹ tích',
            tiles: [
                { title: 'Các điểm cố định quen thuộc trong tam giác và tứ giác', desc: '', url: null },
                { title: 'Họ đường thẳng và đường tròn đi qua điểm cố định', desc: '', url: null },
                { title: 'Kỹ thuật dùng phép biến hình và bất biến tìm yếu tố cố định', desc: '', url: null },
                { title: 'Bài toán quỹ tích (tập hợp điểm)', desc: '', url: null }
            ]
        },

        {
            id: 14, phase: 2,
            title: 'Cực trị & Bất đẳng thức hình học',
            tiles: [
                { title: 'Phương pháp Đại số, Lượng giác & Bất đẳng thức Ptolemy', desc: '', url: null },
                { title: 'Các bất đẳng thức kinh điển: Euler ($R \\ge 2r$), Erdős – Mordell, Weitzenböck', desc: '', url: null },
                { title: 'Bài toán Fermat – Torricelli & Cực trị khoảng cách', desc: '', url: null },
                { title: 'Ứng dụng Vector và Phép biến hình trong cực trị hình học', desc: '', url: null }
            ]
        },

        {
            id: 15, phase: 2,
            title: 'Đường bậc hai (Conic) & Đường bậc ba (Cubic)',
            tiles: [
                { title: 'Tính chất quang học & Đẳng giác trên Conic', desc: '', url: null },
                { title: 'Pascal – Brianchon mở rộng, Hyperbola & Định lý Poncelet (Poncelet\'s Porism)', desc: '', url: null },
                { title: 'Sơ lược về đường bậc ba (Cubic curves) trong hình học phẳng', desc: '', url: null }
            ]
        }
    ]
};

// ============================================================================
//  ROAD2VMO TEST — EXAM DATA & FEATURE FLAGS (SMP-MATH)
//  Hướng dẫn vận hành:
//  1. Điền nội dung đề thi (LaTeX) vào trường `statement` của từng bài,
//     hoặc gắn link PDF đề thi vào `statementPdfUrl`.
//  2. Khi mới phát đề, giữ `isSolutionPublished: false`.
//  3. Sau buổi sửa bài cho lớp SMP (nếu có), đổi `isSolutionPublished: true`
//     và điền `rubric` + `solutionPdfUrl` để mở khóa Barem tự chấm điểm.
//  Cấu trúc chuẩn VMO (40 điểm / đợt):
//  - Ngày 1 (20đ): Bài 1 (5đ), Bài 2 (5đ), Bài 3 (5đ), Bài 4 (5đ).
//  - Ngày 2 (20đ): Bài 5 (7đ), Bài 6 (7đ), Bài 7 (6đ).
// ============================================================================

window.ROAD2VMO_EXAMS = {
    "1": {
        round: 1,
        id: "road2vmo-01",
        isLocked: false,
        title: "Road2VMO Test — Lần 1",
        subtitle: "Kỳ thi thử VMO trực tuyến (Đợt 1)",
        classroomUrl: "https://classroom.google.com/c/ODYxMTkzMzQwOTYx/a/ODkzODM0Mzc2Mjgy/details",
        fileNamingRule: "HoTen.pdf",
        scheduleNote: "Học sinh lớp VMO SMP bắt buộc hoàn thành và nộp bài vào Thứ 5. Thí sinh tự do có thể làm bài bất cứ lúc nào.",
        isSolutionPublished: false,
        solutionReleaseNote: "Đáp án & Barem tự chấm điểm Lần 1 sẽ được mở khóa sau buổi sửa bài trên lớp SMP (nếu có).",
        sessions: {
            morning: {
                key: "morning",
                label: "Ngày 1",
                vmoMinutes: 180,
                solutionPdfUrl: "",
                problems: [
                    {
                        code: "Bài 1",
                        maxScore: 5,
                        statement: "Cho số thực $a > 0$ và dãy số $(x_n)$ xác định như sau: $x_0 = a$ và $x_{n+1} = \\dfrac{x_n}{1 + (n+1)x_n^2}$ với mọi $n \\ge 0$. Với mỗi số tự nhiên $n$, đặt $s_n = x_0^2 + x_1^2 + \\cdots + x_n^2$. Chứng minh rằng $s_n$ có giới hạn hữu hạn khi $n$ tiến ra vô cùng.",
                        rubric: [
                            { step: "Ý 1: Thiết lập điều kiện / nhận xét mở đầu", points: 2.0 },
                            { step: "Ý 2: Chứng minh tính chất trung gian", points: 1.5 },
                            { step: "Ý 3: Hoàn tất lập luận và kết luận", points: 1.5 }
                        ]
                    },
                    {
                        code: "Bài 2",
                        maxScore: 5,
                        statement: "Cho tứ giác $ABCD$ nội tiếp một đường tròn có tâm nằm bên trong tứ giác này. Gọi $P$ là giao điểm của các đường chéo $AC$ và $BD$. Gọi $M$ và $N$ tương ứng là trung điểm của các cạnh $AD$ và $BC$. Đường thẳng $m$ đi qua $M$ và vuông góc với $AC$; đường thẳng $n$ đi qua $N$ và vuông góc với $BD$; và đường thẳng $p$ đi qua $P$ và vuông góc với $CD$. Chứng minh rằng các đường thẳng $m, n, p$ đồng quy.",
                        rubric: [
                            { step: "Ý 1: Xây dựng mô hình / biến đổi tương đương", points: 2.0 },
                            { step: "Ý 2: Xử lý trường hợp chính", points: 2.0 },
                            { step: "Ý 3: Kiểm tra biên và kết luận", points: 1.0 }
                        ]
                    },
                    {
                        code: "Bài 3",
                        maxScore: 5,
                        statement: "Xác định tất cả các số nguyên $k$ biểu diễn được dưới dạng $$k = \\frac{(a + b)^2}{4a(a - b)^2 + 4},$$ với $a, b$ là các số nguyên dương.",
                        rubric: [
                            { step: "Ý 1: Phân tích cấu hình / bất biến", points: 2.0 },
                            { step: "Ý 2: Chứng minh chặn trên hoặc đẳng thức đếm", points: 2.0 },
                            { step: "Ý 3: Chỉ ra dấu bằng / cấu hình thỏa mãn", points: 1.0 }
                        ]
                    },
                    {
                        code: "Bài 4",
                        maxScore: 5,
                        statement: "Tìm tất cả các hàm số $f : \\mathbb{R} \\to \\mathbb{R}$ sao cho với mọi số thực $x, y$, ta có $$f(yf(x) - x) = f(x)f(y) + 2x.$$",
                        rubric: [
                            { step: "Ý 1: Khảo sát hình học / tính chất mở đầu", points: 2.0 },
                            { step: "Ý 2: Hoàn tất chứng minh", points: 3.0 }
                        ]
                    }
                ]
            },
            afternoon: {
                key: "afternoon",
                label: "Ngày 2",
                vmoMinutes: 180,
                solutionPdfUrl: "",
                problems: [
                    {
                        code: "Bài 5",
                        maxScore: 6,
                        statement: "Cho số nguyên $n \\ge 2$. Tìm giá trị nhỏ nhất của $$(a_1 - a_2)^2 + (a_2 - a_3)^2 + \\cdots + (a_{n-1} - a_n)^2 + (a_n - a_1)^2,$$ trong đó $a_1, a_2, \\ldots, a_n$ là một hoán vị của $1, 2, \\ldots, n$.",
                        rubric: [
                            { step: "Ý 1: Đánh giá số học / tính chia hết cơ bản", points: 2.0 },
                            { step: "Ý 2: Sử dụng định lý / bổ đề cốt lõi", points: 2.0 },
                            { step: "Ý 3: Kết luận đầy đủ các nghiệm", points: 2.0 }
                        ]
                    },
                    {
                        code: "Bài 6",
                        maxScore: 7,
                        statement: "Ban đầu, người ta viết lên bảng các số $1, 2, \\ldots, 2022$, mỗi số một lần. Mỗi bước, người ta được phép chọn ra hai số đang có mặt ở trên bảng để xóa chúng đi, rồi viết lên bảng hiệu số (không âm) của chúng. Sau $2021$ bước, trên bảng chỉ còn một số. Hãy xác định tất cả các giá trị có thể có của số này.",
                        rubric: [
                            { step: "Ý 1: Chứng minh các điểm cùng thuộc đường tròn / thẳng hàng", points: 3.0 },
                            { step: "Ý 2: Hoàn tất chứng minh tính chất hình học", points: 4.0 }
                        ]
                    },
                    {
                        code: "Bài 7",
                        maxScore: 7,
                        statement: "Cho hai đường tròn $(O_1)$ và $(O_2)$ cắt nhau tại hai điểm phân biệt $A$ và $B$. Một đường thẳng đi qua $B$ cắt lại $(O_1)$ tại $C$ (khác $B$) và cắt lại $(O_2)$ tại $D$ (khác $B$). Tiếp tuyến của $(O_1)$ tại $C$ và tiếp tuyến của $(O_2)$ tại $D$ cắt nhau tại $E$. Đường thẳng $AE$ cắt đường tròn ngoại tiếp tam giác $AO_1O_2$ tại $F$. Chứng minh rằng độ dài của $EF$ và đường kính của đường tròn ngoại tiếp tam giác $AO_1O_2$ bằng nhau.",
                        rubric: [
                            { step: "Ý 1: Tìm cấu hình cực trị / giá trị tới hạn", points: 3.0 },
                            { step: "Ý 2: Chứng minh tính tối ưu", points: 4.0 }
                        ]
                    }
                ]
            }
        }
    },
    "2": {
        round: 2,
        id: "road2vmo-02",
        isLocked: true,
        title: "Road2VMO Test — Lần 2",
        subtitle: "Kỳ thi thử VMO trực tuyến (Đợt 2)",
        classroomUrl: "https://classroom.google.com/c/ODYxMTkzMzQwOTYx/a/OTAxNDA5NTE2MzQy/details",
        fileNamingRule: "HoTen.pdf",
        scheduleNote: "Học sinh lớp VMO SMP bắt buộc hoàn thành và nộp bài vào Thứ 5. Thí sinh tự do có thể làm bài bất cứ lúc nào.",
        isSolutionPublished: false,
        solutionReleaseNote: "Đáp án & Barem tự chấm điểm Lần 2 sẽ được mở khóa sau buổi sửa bài trên lớp SMP (nếu có).",
        sessions: {
            morning: {
                key: "morning",
                label: "Ngày 1",
                vmoMinutes: 180,
                solutionPdfUrl: "",
                problems: [
                    {
                        code: "Bài 1",
                        maxScore: 5,
                        statement: "",
                        rubric: [
                            { step: "Ý 1: Thiết lập phương trình / bất đẳng thức trung gian", points: 2.0 },
                            { step: "Ý 2: Chứng minh phần chính", points: 2.0 },
                            { step: "Ý 3: Kết luận", points: 1.0 }
                        ]
                    },
                    {
                        code: "Bài 2",
                        maxScore: 5,
                        statement: "",
                        rubric: [
                            { step: "Ý 1: Nhận xét bước đầu", points: 2.0 },
                            { step: "Ý 2: Chứng minh hoàn chỉnh", points: 3.0 }
                        ]
                    },
                    {
                        code: "Bài 3",
                        maxScore: 5,
                        statement: "",
                        rubric: [
                            { step: "Ý 1: Xây dựng song ánh / công thức truy hồi", points: 2.0 },
                            { step: "Ý 2: Tính toán và kết luận", points: 3.0 }
                        ]
                    },
                    {
                        code: "Bài 4",
                        maxScore: 5,
                        statement: "",
                        rubric: [
                            { step: "Ý 1: Thiết lập mô hình hình học", points: 2.0 },
                            { step: "Ý 2: Hoàn tất chứng minh", points: 3.0 }
                        ]
                    }
                ]
            },
            afternoon: {
                key: "afternoon",
                label: "Ngày 2",
                vmoMinutes: 180,
                solutionPdfUrl: "",
                problems: [
                    {
                        code: "Bài 5",
                        maxScore: 7,
                        statement: "",
                        rubric: [
                            { step: "Ý 1: Phân tích điều kiện số học", points: 2.5 },
                            { step: "Ý 2: Hoàn tất chứng minh", points: 4.5 }
                        ]
                    },
                    {
                        code: "Bài 6",
                        maxScore: 7,
                        statement: "",
                        rubric: [
                            { step: "Ý 1: Dựng điểm phụ / góc định hướng", points: 3.0 },
                            { step: "Ý 2: Chứng minh tính chất đích", points: 4.0 }
                        ]
                    },
                    {
                        code: "Bài 7",
                        maxScore: 6,
                        statement: "",
                        rubric: [
                            { step: "Ý 1: Đánh giá chặn", points: 2.5 },
                            { step: "Ý 2: Xây dựng ví dụ tối ưu", points: 3.5 }
                        ]
                    }
                ]
            }
        }
    },
    "3": {
        round: 3,
        id: "road2vmo-03",
        isLocked: true,
        title: "Road2VMO Test — Lần 3",
        subtitle: "Kỳ thi thử VMO trực tuyến (Đợt 3)",
        classroomUrl: "https://classroom.google.com/c/ODYxMTkzMzQwOTYx/a/ODkzODM0NzI2MjA3/details",
        fileNamingRule: "HoTen.pdf",
        scheduleNote: "Học sinh lớp VMO SMP bắt buộc hoàn thành và nộp bài vào Thứ 5. Thí sinh tự do có thể làm bài bất cứ lúc nào.",
        isSolutionPublished: false,
        solutionReleaseNote: "Đáp án & Barem tự chấm điểm Lần 3 sẽ được mở khóa sau buổi sửa bài trên lớp SMP (nếu có).",
        sessions: {
            morning: {
                key: "morning",
                label: "Ngày 1",
                vmoMinutes: 180,
                solutionPdfUrl: "",
                problems: [
                    {
                        code: "Bài 1",
                        maxScore: 5,
                        statement: "",
                        rubric: [
                            { step: "Ý 1: Phân tích giả thiết", points: 2.0 },
                            { step: "Ý 2: Chứng minh phần chính", points: 2.0 },
                            { step: "Ý 3: Kết luận", points: 1.0 }
                        ]
                    },
                    {
                        code: "Bài 2",
                        maxScore: 5,
                        statement: "",
                        rubric: [
                            { step: "Ý 1: Biến đổi hàm / dãy số", points: 2.0 },
                            { step: "Ý 2: Hoàn tất lập luận", points: 3.0 }
                        ]
                    },
                    {
                        code: "Bài 3",
                        maxScore: 5,
                        statement: "",
                        rubric: [
                            { step: "Ý 1: Thiết lập bất biến / đếm", points: 2.0 },
                            { step: "Ý 2: Kết luận", points: 3.0 }
                        ]
                    },
                    {
                        code: "Bài 4",
                        maxScore: 5,
                        statement: "",
                        rubric: [
                            { step: "Ý 1: Chứng minh bổ đề mở đầu", points: 2.0 },
                            { step: "Ý 2: Hoàn tất chứng minh", points: 3.0 }
                        ]
                    }
                ]
            },
            afternoon: {
                key: "afternoon",
                label: "Ngày 2",
                vmoMinutes: 180,
                solutionPdfUrl: "",
                problems: [
                    {
                        code: "Bài 5",
                        maxScore: 7,
                        statement: "",
                        rubric: [
                            { step: "Ý 1: Khảo sát đồng dư / ước nguyên tố", points: 3.0 },
                            { step: "Ý 2: Chứng minh hoàn chỉnh", points: 4.0 }
                        ]
                    },
                    {
                        code: "Bài 6",
                        maxScore: 7,
                        statement: "",
                        rubric: [
                            { step: "Ý 1: Chứng minh bổ đề hình học", points: 3.0 },
                            { step: "Ý 2: Suy ra kết quả bài toán", points: 4.0 }
                        ]
                    },
                    {
                        code: "Bài 7",
                        maxScore: 6,
                        statement: "",
                        rubric: [
                            { step: "Ý 1: Chỉ ra nghiệm / cấu hình", points: 2.5 },
                            { step: "Ý 2: Chứng minh duy nhất / tối ưu", points: 3.5 }
                        ]
                    }
                ]
            }
        }
    }
};

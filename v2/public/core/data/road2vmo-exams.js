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
        isLocked: false,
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
                        statement: "Cho số thực $a \\ge 1$ và xét dãy số $(x_n)$ xác định bởi: $$\\begin{cases} x_1 = a, \\\\ x_{n+1} = 1 + \\ln\\left(\\dfrac{x_n^2}{1 + \\ln(x_n)}\\right), \\quad \\forall n \\ge 1. \\end{cases}$$ <span style=\"display:block; margin-top:6px; padding-left:18px;\">1. Chứng minh rằng dãy số $(x_n)$ có giới hạn hữu hạn và tìm giới hạn đó.</span><span style=\"display:block; margin-top:4px; padding-left:18px;\">2. Với $a > 1$, tìm giới hạn $$\\lim_{n \\to +\\infty} \\sqrt{n}(x_n - 1).$$</span>",
                        rubric: [
                            { step: "Ý 1: Thiết lập phương trình / bất đẳng thức trung gian", points: 2.0 },
                            { step: "Ý 2: Chứng minh phần chính", points: 2.0 },
                            { step: "Ý 3: Kết luận", points: 1.0 }
                        ]
                    },
                    {
                        code: "Bài 2",
                        maxScore: 5,
                        statement: "Xét đa thức $f(x) = cx(x - 2)$, trong đó $c$ là một số thực dương. Với mọi $n \\in \\mathbb{Z}^+$, ký hiệu $g_n(x)$ là hàm hợp $n$ lần của $f$ và giả sử rằng phương trình $g_n(x) = 0$ có tất cả $2^n$ nghiệm đều là số thực.<span style=\"display:block; margin-top:6px; padding-left:18px;\">1. Với $c = 5$, tính theo $n$ tổng tất cả các nghiệm của phương trình $g_n(x) = 0$, trong đó mỗi nghiệm bội (nếu có) chỉ được tính một lần.</span><span style=\"display:block; margin-top:4px; padding-left:18px;\">2. Chứng minh rằng $c \\ge 1$.</span>",
                        rubric: [
                            { step: "Ý 1: Nhận xét bước đầu", points: 2.0 },
                            { step: "Ý 2: Chứng minh hoàn chỉnh", points: 3.0 }
                        ]
                    },
                    {
                        code: "Bài 3",
                        maxScore: 5,
                        statement: "Cho dãy số nguyên $(a_n)$ được xác định bởi $a_1 = 1$ và $$a_{n+1} = a_n^2 + n \\cdot a_n, \\quad \\forall n \\ge 1.$$ Gọi $S$ là tập hợp tất cả các số nguyên tố $p$ sao cho tồn tại chỉ số $i$ thỏa mãn $p \\mid a_i$.<span style=\"display:block; margin-top:6px; padding-left:18px;\">a) Chứng minh rằng $\\gcd(a_n, n) = 1$ với mọi $n \\ge 1$.</span><span style=\"display:block; margin-top:4px; padding-left:18px;\">b) Chứng minh rằng tập hợp $S$ là tập vô hạn và không trùng với tập hợp tất cả các số nguyên tố.</span>",
                        rubric: [
                            { step: "Ý 1: Xây dựng song ánh / công thức truy hồi", points: 2.0 },
                            { step: "Ý 2: Tính toán và kết luận", points: 3.0 }
                        ]
                    },
                    {
                        code: "Bài 4",
                        maxScore: 5,
                        statement: "Cho $X$ là một tập khác rỗng và $A_1, A_2, \\dots, A_n$ là $n$ tập con của $X$ sao cho:<span style=\"display:block; margin-top:6px; padding-left:18px;\">1. $|A_i| \\le 3, \\ \\forall i = 1, 2, \\dots, n$;</span><span style=\"display:block; margin-top:4px; padding-left:18px;\">2. Bất kỳ một phần tử nào của $X$ cũng nằm trong ít nhất $4$ tập trong số $A_1, A_2, \\dots, A_n$.</span><span style=\"display:block; margin-top:6px;\">Chứng minh rằng có thể chọn $\\left[\\frac{3n}{7}\\right]$ tập hợp trong số các tập $A_1, A_2, \\dots, A_n$ mà hợp của chúng bằng $X$.</span>",
                        rubric: [
                            { step: "Ý 1: Thiết lập mô hình / chọn tham lam", points: 2.0 },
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
                        statement: "Cho tam giác nhọn $ABC$ có trực tâm $H$ và các đường cao $AD, BE, CF$. Đường thẳng qua $D$ vuông góc với $AB$ cắt $AC$ tại $A_b$, đường thẳng qua $D$ vuông góc với $AC$ cắt $AB$ tại $A_c$. Gọi $X$ là tâm đường tròn ngoại tiếp tam giác $DA_bA_c$. Tương tự xác định các điểm $Y, Z$ (với $B_c, B_a$ là giao điểm của các đường thẳng qua $E$ vuông góc với $BC, BA$ với $BA, BC$ và $Y$ là tâm ngoại tiếp $\\triangle EB_cB_a$; $C_a, C_b$ là giao điểm của các đường thẳng qua $F$ vuông góc với $CA, CB$ với $CB, CA$ và $Z$ là tâm ngoại tiếp $\\triangle FC_aC_b$).<span style=\"display:block; margin-top:6px; padding-left:18px;\">1. Chứng minh rằng các đường thẳng $AX, BY, CZ$ đồng quy.</span><span style=\"display:block; margin-top:4px; padding-left:18px;\">2. Chứng minh rằng các đường thẳng $DX, EY, FZ$ đồng quy tại một điểm nằm trên đường thẳng Euler của tam giác $DEF$.</span>",
                        rubric: [
                            { step: "Ý 1: Dựng điểm phụ / góc định hướng", points: 3.0 },
                            { step: "Ý 2: Chứng minh tính chất đích", points: 4.0 }
                        ]
                    },
                    {
                        code: "Bài 6",
                        maxScore: 7,
                        statement: "Một kỳ thi Toán học gồm $130$ thí sinh.<span style=\"display:block; margin-top:6px; padding-left:18px;\">1. Giả sử kỳ thi có đúng $17$ bài toán và mỗi thí sinh giải được ít nhất $3$ bài toán. Chứng minh rằng tồn tại một bài toán có ít nhất $23$ thí sinh giải được.</span><span style=\"display:block; margin-top:4px; padding-left:18px;\">2. Giả sử với mỗi bài toán có tối đa $4$ thí sinh giải được, đồng thời bất kỳ $3$ thí sinh nào cũng cùng giải được tối đa $1$ bài toán. Chứng minh rằng luôn có thể chọn ra $10$ thí sinh sao cho trong nhóm đó không có $4$ thí sinh nào cùng giải được một bài toán.</span>",
                        rubric: [
                            { step: "Ý 1: Đếm hai cách", points: 2.5 },
                            { step: "Ý 2: Hoàn tất chứng minh tổ hợp", points: 4.5 }
                        ]
                    },
                    {
                        code: "Bài 7",
                        maxScore: 6,
                        statement: "Ký hiệu $\\{x\\}$ là phần lẻ của số thực $x$, tức là $\\{x\\} = x - \\lfloor x \\rfloor$, trong đó $\\lfloor x \\rfloor$ là số nguyên lớn nhất không vượt quá $x$. Chứng minh rằng:<span style=\"display:block; margin-top:6px; padding-left:18px;\">1. Với mọi số nguyên $n$, ta có $\\left\\{n\\sqrt{17}\\right\\} > \\frac{1}{2\\sqrt{17} \\cdot n}$.</span><span style=\"display:block; margin-top:4px; padding-left:18px;\">2. Giá trị $\\frac{1}{2\\sqrt{17}}$ là hằng số $c$ lớn nhất sao cho bất đẳng thức $\\left\\{n\\sqrt{17}\\right\\} > \\frac{c}{n}$ đúng với mọi số nguyên dương $n$.</span>",
                        rubric: [
                            { step: "Ý 1: Đánh giá chặn", points: 2.5 },
                            { step: "Ý 2: Chỉ ra dãy nghiệm Pell / tối ưu", points: 3.5 }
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

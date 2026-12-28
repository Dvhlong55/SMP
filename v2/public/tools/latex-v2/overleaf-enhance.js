// ========================================================
//   SMP LaTeX Editor — Overleaf Tabs + Searchable Boards
//   + Forum Auto-Snippets (obsidian-latex-suite)
// ========================================================
(function () {
  'use strict';

  // ── 1. Forum Auto-Snippets (ported 1:1 from smp-rich-editor.js) ──
  var MATH_AUTO_SNIPPETS = [
    { t: '<=>', r: '\\iff ', w: false },
    { t: '<->', r: '\\leftrightarrow ', w: false },
    { t: '===', r: '\\equiv ', w: false },
    { t: '...', r: '\\dots ', w: false },
    { t: 'notin', r: '\\not\\in ', w: true },
    { t: 'floor', r: '\\lfloor  \\rfloor', back: 8, w: true },
    { t: 'ceil', r: '\\lceil  \\rceil', back: 7, w: true },
    { t: 'eset', r: '\\emptyset ', w: true },
    { t: 'invs', r: '^{-1}', w: true },
    { t: 'sub=', r: '\\subseteq ', w: true },
    { t: 'sup=', r: '\\supseteq ', w: true },
    { t: '@eta', r: '\\eta', w: false },
    { t: 'ooo', r: '\\infty ', w: true },
    { t: 'inn', r: '\\in ', w: true },
    { t: '==>', r: '\\implies ', w: false },
    { t: '=>', r: '\\Rightarrow ', w: false },
    { t: '=<', r: '\\impliedby ', w: false },
    { t: '->', r: '\\to ', w: false },
    { t: '!>', r: '\\mapsto ', w: false },
    { t: '!=', r: '\\neq ', w: false },
    { t: '<=', r: '\\leq ', w: false },
    { t: '>=', r: '\\geq ', w: false },
    { t: '+-', r: '\\pm ', w: false },
    { t: '-+', r: '\\mp ', w: false },
    { t: '>>', r: '\\gg ', w: false },
    { t: '<<', r: '\\ll ', w: false },
    { t: '//', r: '\\frac{}{}', back: 3, w: false },
    { t: '**', r: '\\cdot ', w: false },
    { t: 'xx', r: '\\times ', w: true },
    { t: 'sq', r: '\\sqrt{}', back: 1, w: true },
    { t: 'sr', r: '^{2}', w: true },
    { t: 'cb', r: '^{3}', w: true },
    { t: 'lr', r: '\\left(  \\right)', back: 8, w: true },
    { t: 'RR', r: '\\mathbb{R}', w: true },
    { t: 'NN', r: '\\mathbb{N}', w: true },
    { t: 'ZZ', r: '\\mathbb{Z}', w: true },
    { t: 'QQ', r: '\\mathbb{Q}', w: true },
    { t: 'CC', r: '\\mathbb{C}', w: true },
    { t: '@a', r: '\\alpha', w: false },
    { t: '@b', r: '\\beta', w: false },
    { t: '@g', r: '\\gamma', w: false },
    { t: '@G', r: '\\Gamma', w: false },
    { t: '@d', r: '\\delta', w: false },
    { t: '@D', r: '\\Delta', w: false },
    { t: '@e', r: '\\epsilon', w: false },
    { t: ':e', r: '\\varepsilon', w: false },
    { t: '@z', r: '\\zeta', w: false },
    { t: '@t', r: '\\theta', w: false },
    { t: '@T', r: '\\Theta', w: false },
    { t: '@k', r: '\\kappa', w: false },
    { t: '@l', r: '\\lambda', w: false },
    { t: '@L', r: '\\Lambda', w: false },
    { t: '@p', r: '\\varphi', w: false },
    { t: '@s', r: '\\sigma', w: false },
    { t: '@S', r: '\\Sigma', w: false },
    { t: '@o', r: '\\omega', w: false },
    { t: '@O', r: '\\Omega', w: false }
  ];

  function isInsideMath(text, offset) {
    var i = 0;
    var inMath = false;
    var delim = '';
    while (i < offset) {
      if (text[i] === '\\' && i + 1 < offset) {
        var next = text[i + 1];
        if (!inMath && (next === '(' || next === '[')) {
          inMath = true;
          delim = next === '(' ? '\\)' : '\\]';
          i += 2;
          continue;
        }
        if (inMath && ((delim === '\\)' && next === ')') || (delim === '\\]' && next === ']'))) {
          inMath = false;
          delim = '';
          i += 2;
          continue;
        }
        i += 2;
        continue;
      }
      if (text[i] === '$') {
        if (text[i + 1] === '$') {
          if (!inMath) { inMath = true; delim = '$$'; }
          else if (delim === '$$') { inMath = false; delim = ''; }
          i += 2;
          continue;
        } else {
          if (!inMath) { inMath = true; delim = '$'; }
          else if (delim === '$') { inMath = false; delim = ''; }
          i += 1;
          continue;
        }
      }
      i += 1;
    }
    return inMath;
  }

  function attachAutoSnippets(cm) {
    if (!cm || cm._smpAutoSnipAttached) return;
    cm._smpAutoSnipAttached = true;

    cm.on('inputRead', function (instance, change) {
      if (change.origin !== '+input' || !change.text || change.text.length !== 1) return;
      var typed = change.text[0];
      if (!typed || typed.length !== 1) return;

      var cur = instance.getCursor();
      var fullText = instance.getValue();
      var absOffset = instance.indexFromPos(cur);
      if (!isInsideMath(fullText, absOffset)) return;

      var lineText = instance.getLine(cur.line);
      var before = lineText.slice(0, cur.ch);

      for (var i = 0; i < MATH_AUTO_SNIPPETS.length; i++) {
        var sn = MATH_AUTO_SNIPPETS[i];
        if (before.endsWith(sn.t)) {
          var startCh = cur.ch - sn.t.length;
          if (sn.w && startCh > 0 && /[a-zA-Z\\]/.test(lineText[startCh - 1])) continue;
          instance.replaceRange(sn.r, { line: cur.line, ch: startCh }, cur, '+smp-snip');
          var newCh = startCh + sn.r.length - (sn.back || 0);
          instance.setCursor({ line: cur.line, ch: newCh });
          return;
        }
      }
    });
  }

  // ── 2. Overleaf Multi-Tab System ──
  var TABS_KEY = 'smp_latex_v2_tabs';
  var tabsState = { activeId: 'tab_1', tabs: [{ id: 'tab_1', name: 'main.tex', content: '' }] };

  function loadTabs() {
    try {
      var raw = localStorage.getItem(TABS_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.tabs) && parsed.tabs.length > 0) {
          tabsState = parsed;
          return;
        }
      }
    } catch (e) {}
    var existing = localStorage.getItem('smp_latex_autosave') || '';
    tabsState = { activeId: 'tab_1', tabs: [{ id: 'tab_1', name: 'main.tex', content: existing }] };
  }

  function saveTabs() {
    try {
      localStorage.setItem(TABS_KEY, JSON.stringify(tabsState));
    } catch (e) {}
  }

  function getActiveTab() {
    return tabsState.tabs.find(function (t) { return t.id === tabsState.activeId; }) || tabsState.tabs[0];
  }

  function renderTabs(cm) {
    var bar = document.getElementById('ol-tabbar');
    if (!bar) return;
    bar.innerHTML = '';

    tabsState.tabs.forEach(function (tab) {
      var btn = document.createElement('div');
      btn.className = 'ol-tab' + (tab.id === tabsState.activeId ? ' active' : '');
      btn.title = 'Nhấp đúp để đổi tên tab';

      var label = document.createElement('span');
      label.textContent = tab.name;
      btn.appendChild(label);

      btn.addEventListener('click', function () {
        if (tab.id === tabsState.activeId) return;
        var cur = getActiveTab();
        if (cur && cm) cur.content = cm.getValue();
        tabsState.activeId = tab.id;
        saveTabs();
        if (cm) {
          cm.setValue(tab.content || '');
          cm.focus();
        }
        renderTabs(cm);
      });

      btn.addEventListener('dblclick', function (e) {
        e.stopPropagation();
        var nextName = prompt('Đổi tên tab:', tab.name);
        if (nextName && nextName.trim()) {
          tab.name = nextName.trim();
          saveTabs();
          renderTabs(cm);
        }
      });

      if (tabsState.tabs.length > 1) {
        var closeBtn = document.createElement('button');
        closeBtn.type = 'button';
        closeBtn.className = 'ol-tab-close';
        closeBtn.textContent = '×';
        closeBtn.title = 'Đóng tab';
        closeBtn.addEventListener('click', function (e) {
          e.stopPropagation();
          tabsState.tabs = tabsState.tabs.filter(function (t) { return t.id !== tab.id; });
          if (tabsState.activeId === tab.id) {
            tabsState.activeId = tabsState.tabs[0].id;
            if (cm) cm.setValue(tabsState.tabs[0].content || '');
          }
          saveTabs();
          renderTabs(cm);
        });
        btn.appendChild(closeBtn);
      }

      bar.appendChild(btn);
    });

    var addBtn = document.createElement('button');
    addBtn.type = 'button';
    addBtn.className = 'ol-tab-add';
    addBtn.textContent = '+';
    addBtn.title = 'Thêm tab mới';
    addBtn.addEventListener('click', function () {
      var cur = getActiveTab();
      if (cur && cm) cur.content = cm.getValue();
      var id = 'tab_' + Date.now().toString(36);
      var newTab = { id: id, name: 'bai-' + (tabsState.tabs.length + 1) + '.tex', content: '' };
      tabsState.tabs.push(newTab);
      tabsState.activeId = id;
      saveTabs();
      if (cm) {
        cm.setValue('');
        cm.focus();
      }
      renderTabs(cm);
    });
    bar.appendChild(addBtn);
  }

  // ── 3. Searchable LaTeX Dictionary Board ──
  var DICT_ITEMS = [
    // Chữ Hy Lạp
    { cat: 'Chữ Hy Lạp', sym: '$\\phi$', cmd: '\\phi', desc: 'phi (thẳng)', kw: 'phi hy lap greek' },
    { cat: 'Chữ Hy Lạp', sym: '$\\varphi$', cmd: '\\varphi', desc: 'varphi (cong)', kw: 'phi varphi hy lap greek' },
    { cat: 'Chữ Hy Lạp', sym: '$\\Phi$', cmd: '\\Phi', desc: 'Phi hoa', kw: 'phi hoa greek' },
    { cat: 'Chữ Hy Lạp', sym: '$\\alpha$', cmd: '\\alpha', desc: 'alpha', kw: 'alpha a greek' },
    { cat: 'Chữ Hy Lạp', sym: '$\\beta$', cmd: '\\beta', desc: 'beta', kw: 'beta b greek' },
    { cat: 'Chữ Hy Lạp', sym: '$\\gamma$', cmd: '\\gamma', desc: 'gamma', kw: 'gamma g greek' },
    { cat: 'Chữ Hy Lạp', sym: '$\\delta$', cmd: '\\delta', desc: 'delta thường', kw: 'delta d greek' },
    { cat: 'Chữ Hy Lạp', sym: '$\\Delta$', cmd: '\\Delta', desc: 'Delta (biệt thức / tam giác)', kw: 'delta tam giac biet thuc' },
    { cat: 'Chữ Hy Lạp', sym: '$\\varepsilon$', cmd: '\\varepsilon', desc: 'varepsilon', kw: 'epsilon varepsilon e' },
    { cat: 'Chữ Hy Lạp', sym: '$\\theta$', cmd: '\\theta', desc: 'theta (góc)', kw: 'theta goc' },
    { cat: 'Chữ Hy Lạp', sym: '$\\lambda$', cmd: '\\lambda', desc: 'lambda', kw: 'lambda l' },
    { cat: 'Chữ Hy Lạp', sym: '$\\mu$', cmd: '\\mu', desc: 'mu', kw: 'mu m' },
    { cat: 'Chữ Hy Lạp', sym: '$\\pi$', cmd: '\\pi', desc: 'pi', kw: 'pi' },
    { cat: 'Chữ Hy Lạp', sym: '$\\sigma$', cmd: '\\sigma', desc: 'sigma thường', kw: 'sigma s' },
    { cat: 'Chữ Hy Lạp', sym: '$\\Sigma$', cmd: '\\Sigma', desc: 'Sigma hoa', kw: 'sigma tong' },
    { cat: 'Chữ Hy Lạp', sym: '$\\omega$', cmd: '\\omega', desc: 'omega', kw: 'omega w' },
    { cat: 'Chữ Hy Lạp', sym: '$\\Omega$', cmd: '\\Omega', desc: 'Omega hoa', kw: 'omega w' },
    { cat: 'Chữ Hy Lạp', sym: '$\\psi$', cmd: '\\psi', desc: 'psi', kw: 'psi' },
    // Phân số, Căn & Lũy thừa
    { cat: 'Phân số & Căn', sym: '$\\frac{a}{b}$', cmd: '\\frac{a}{b}', desc: 'Phân số', kw: 'frac phan so chia' },
    { cat: 'Phân số & Căn', sym: '$\\dfrac{a}{b}$', cmd: '\\dfrac{a}{b}', desc: 'Phân số lớn', kw: 'dfrac phan so lon' },
    { cat: 'Phân số & Căn', sym: '$\\sqrt{x}$', cmd: '\\sqrt{x}', desc: 'Căn bậc hai', kw: 'sqrt can bac 2' },
    { cat: 'Phân số & Căn', sym: '$\\sqrt[n]{x}$', cmd: '\\sqrt[n]{x}', desc: 'Căn bậc n', kw: 'sqrt can bac n' },
    { cat: 'Phân số & Căn', sym: '$\\binom{n}{k}$', cmd: '\\binom{n}{k}', desc: 'Tổ hợp C(n,k)', kw: 'binom to hop cnk' },
    // Tổng, Tích, Giải tích
    { cat: 'Giải tích & Tổng', sym: '$\\sum_{i=1}^{n}$', cmd: '\\sum_{i=1}^{n}', desc: 'Tổng Sigma', kw: 'sum tong sigma' },
    { cat: 'Giải tích & Tổng', sym: '$\\prod_{i=1}^{n}$', cmd: '\\prod_{i=1}^{n}', desc: 'Tích Pi', kw: 'prod tich pi' },
    { cat: 'Giải tích & Tổng', sym: '$\\int_{a}^{b}$', cmd: '\\int_{a}^{b}', desc: 'Tích phân xác định', kw: 'int tich phan' },
    { cat: 'Giải tích & Tổng', sym: '$\\lim_{x \\to \\infty}$', cmd: '\\lim_{x \\to \\infty}', desc: 'Giới hạn lim', kw: 'lim gioi han' },
    { cat: 'Giải tích & Tổng', sym: '$\\infty$', cmd: '\\infty', desc: 'Vô cùng', kw: 'infty vo cung vo cuc' },
    { cat: 'Giải tích & Tổng', sym: '$\\partial$', cmd: '\\partial', desc: 'Đạo hàm riêng', kw: 'partial dao ham' },
    // BĐT, Số học & Logic
    { cat: 'BĐT, Số học & Logic', sym: '$\\le$', cmd: '\\le', desc: 'Nhỏ hơn hoặc bằng', kw: 'le leq nho hon bang bdt' },
    { cat: 'BĐT, Số học & Logic', sym: '$\\ge$', cmd: '\\ge', desc: 'Lớn hơn hoặc bằng', kw: 'ge geq lon hon bang bdt' },
    { cat: 'BĐT, Số học & Logic', sym: '$\\neq$', cmd: '\\neq', desc: 'Khác', kw: 'neq khac' },
    { cat: 'BĐT, Số học & Logic', sym: '$\\equiv$', cmd: '\\equiv', desc: 'Đồng dư', kw: 'equiv dong du mod' },
    { cat: 'BĐT, Số học & Logic', sym: '$\\pmod{m}$', cmd: '\\pmod{m}', desc: 'Modulo m', kw: 'pmod mod dong du' },
    { cat: 'BĐT, Số học & Logic', sym: '$\\mid$', cmd: '\\mid', desc: 'Chia hết (a | b)', kw: 'mid chia het uoc' },
    { cat: 'BĐT, Số học & Logic', sym: '$\\nmid$', cmd: '\\nmid', desc: 'Không chia hết', kw: 'nmid khong chia het' },
    { cat: 'BĐT, Số học & Logic', sym: '$\\lfloor x \\rfloor$', cmd: '\\lfloor x \\rfloor', desc: 'Phần nguyên sàn', kw: 'floor phan nguyen' },
    { cat: 'BĐT, Số học & Logic', sym: '$\\lceil x \\rceil$', cmd: '\\lceil x \\rceil', desc: 'Phần nguyên trần', kw: 'ceil phan nguyen tran' },
    { cat: 'BĐT, Số học & Logic', sym: '$\\forall$', cmd: '\\forall', desc: 'Với mọi', kw: 'forall voi moi' },
    { cat: 'BĐT, Số học & Logic', sym: '$\\exists$', cmd: '\\exists', desc: 'Tồn tại', kw: 'exists ton tai' },
    { cat: 'BĐT, Số học & Logic', sym: '$\\Rightarrow$', cmd: '\\Rightarrow', desc: 'Suy ra', kw: 'rightarrow implies suy ra' },
    { cat: 'BĐT, Số học & Logic', sym: '$\\Leftrightarrow$', cmd: '\\Leftrightarrow', desc: 'Tương đương', kw: 'leftrightarrow iff tuong duong' },
    // Tập hợp
    { cat: 'Tập hợp', sym: '$\\mathbb{N}$', cmd: '\\mathbb{N}', desc: 'Số tự nhiên', kw: 'N tu nhien tap hop' },
    { cat: 'Tập hợp', sym: '$\\mathbb{Z}$', cmd: '\\mathbb{Z}', desc: 'Số nguyên', kw: 'Z nguyen tap hop' },
    { cat: 'Tập hợp', sym: '$\\mathbb{Q}$', cmd: '\\mathbb{Q}', desc: 'Số hữu tỉ', kw: 'Q huu ti tap hop' },
    { cat: 'Tập hợp', sym: '$\\mathbb{R}$', cmd: '\\mathbb{R}', desc: 'Số thực', kw: 'R thuc tap hop' },
    { cat: 'Tập hợp', sym: '$\\mathbb{C}$', cmd: '\\mathbb{C}', desc: 'Số phức', kw: 'C phuc tap hop' },
    { cat: 'Tập hợp', sym: '$\\in$', cmd: '\\in', desc: 'Thuộc', kw: 'in thuoc' },
    { cat: 'Tập hợp', sym: '$\\notin$', cmd: '\\notin', desc: 'Không thuộc', kw: 'notin khong thuoc' },
    { cat: 'Tập hợp', sym: '$\\subset$', cmd: '\\subset', desc: 'Tập con', kw: 'subset tap con' },
    { cat: 'Tập hợp', sym: '$\\cup$', cmd: '\\cup', desc: 'Hợp', kw: 'cup hop' },
    { cat: 'Tập hợp', sym: '$\\cap$', cmd: '\\cap', desc: 'Giao', kw: 'cap giao' },
    { cat: 'Tập hợp', sym: '$\\emptyset$', cmd: '\\emptyset', desc: 'Tập rỗng', kw: 'emptyset rong' },
    // Hình học
    { cat: 'Hình học', sym: '$\\triangle ABC$', cmd: '\\triangle ', desc: 'Tam giác', kw: 'triangle tam giac hinh hoc' },
    { cat: 'Hình học', sym: '$\\angle ABC$', cmd: '\\angle ', desc: 'Góc', kw: 'angle goc hinh hoc' },
    { cat: 'Hình học', sym: '$\\widehat{ABC}$', cmd: '\\widehat{ABC}', desc: 'Góc mũ rộng', kw: 'widehat goc hinh hoc' },
    { cat: 'Hình học', sym: '$\\perp$', cmd: '\\perp', desc: 'Vuông góc', kw: 'perp vuong goc' },
    { cat: 'Hình học', sym: '$\\parallel$', cmd: '\\parallel', desc: 'Song song', kw: 'parallel song song' },
    { cat: 'Hình học', sym: '$\\overline{AB}$', cmd: '\\overline{AB}', desc: 'Đoạn thẳng / Gạch ngang', kw: 'overline doan thang' },
    { cat: 'Hình học', sym: '$\\vec{v}$', cmd: '\\vec{v}', desc: 'Vectơ', kw: 'vec vector vecto' },
    { cat: 'Hình học', sym: '$\\odot$', cmd: '\\odot', desc: 'Đường tròn', kw: 'odot duong tron' }
  ];

  // ── 4. Searchable Templates & Formatting Board ──
  var TEMPLATE_ITEMS = [
    {
      title: 'Bài toán (SMP)',
      kw: 'bai toan problem de bai',
      preview: '<b>Bài toán.</b> Cho $a, b, c > 0$. Chứng minh rằng:<div style="margin-top:4px;text-align:center;">$$\\frac{a}{b+c} + \\frac{b}{c+a} + \\frac{c}{a+b} \\ge \\frac{3}{2}$$</div>',
      code: '\\textbf{Bài toán.} Cho $a, b, c > 0$. Chứng minh rằng:\n\\[ \\frac{a}{b+c} + \\frac{b}{c+a} + \\frac{c}{a+b} \\ge \\frac{3}{2}. \\]'
    },
    {
      title: 'Lời giải',
      kw: 'loi giai solution chung minh',
      preview: '<b>Lời giải.</b><br/>Ta có: $\\text{VT} = \\dots \\ge \\text{VP}$.<br/>Đẳng thức xảy ra khi $a = b = c$. $\\blacksquare$',
      code: '\\textbf{Lời giải.}\nTa có:\n\\begin{align*}\n  \\text{VT} &= \\dots \\\\\n  &\\ge \\text{VP}.\n\\end{align*}\nĐẳng thức xảy ra khi và chỉ khi $a = b = c$. $\\blacksquare$'
    },
    {
      title: 'Bổ đề (Lemma)',
      kw: 'bo de lemma',
      preview: '<b>Bổ đề.</b> Nội dung bổ đề…',
      code: '\\textbf{Bổ đề.} '
    },
    {
      title: 'Định lý (Theorem)',
      kw: 'dinh ly theorem',
      preview: '<b>Định lý.</b> Nội dung định lý…',
      code: '\\textbf{Định lý.} '
    },
    {
      title: 'Hệ phương trình (cases)',
      kw: 'he phuong trinh cases',
      preview: '$$\\begin{cases} x + y = 5 \\\\ x^2 + y^2 = 13 \\end{cases}$$',
      code: '\\[\n\\begin{cases}\n  x + y = 5 \\\\\n  x^2 + y^2 = 13\n\\end{cases}\n\\]'
    },
    {
      title: 'Biến đổi nhiều dòng (align*)',
      kw: 'align nhieu dong bien doi',
      preview: '$$\\begin{aligned} A &= B \\\\ &= C \\end{aligned}$$',
      code: '\\[\n\\begin{aligned}\n  A &= B \\\\\n    &= C\n\\end{aligned}\n\\]'
    },
    {
      title: 'Ma trận vuông (pmatrix)',
      kw: 'ma tran matrix pmatrix',
      preview: '$$\\begin{pmatrix} a & b \\\\ c & d \\end{pmatrix}$$',
      code: '\\[\n\\begin{pmatrix}\n  a & b \\\\\n  c & d\n\\end{pmatrix}\n\\]'
    },
    {
      title: 'Chứng minh quy nạp',
      kw: 'quy nap induction chung minh',
      preview: '<b>Chứng minh bằng quy nạp.</b><br/>• <i>Bước cơ sở:</i> $n = 1$ đúng.<br/>• <i>Bước quy nạp:</i> Giả sử đúng đến $n = k$…',
      code: '\\textbf{Chứng minh bằng quy nạp.}\n- \\textit{Bước cơ sở:} Với $n = 1$, mệnh đề đúng.\n- \\textit{Bước quy nạp:} Giả sử mệnh đề đúng đến $n = k$. Ta chứng minh đúng với $n = k+1$...'
    },
    {
      title: 'In đậm',
      kw: 'in dam bold textbf',
      preview: '<b>Văn bản in đậm</b>',
      code: '\\textbf{}'
    },
    {
      title: 'In nghiêng',
      kw: 'in nghieng italic textit',
      preview: '<i>Văn bản in nghiêng</i>',
      code: '\\textit{}'
    },
    {
      title: 'Suy ra',
      kw: 'suy ra rightarrow implies',
      preview: '$A \\Rightarrow B$',
      code: '\\Rightarrow '
    },
    {
      title: 'Tương đương',
      kw: 'tuong duong leftrightarrow iff',
      preview: '$A \\Leftrightarrow B$',
      code: '\\Leftrightarrow '
    }
  ];

  function openBoard(kind) {
    var existing = document.getElementById('ol-board-modal');
    if (existing) existing.remove();

    var backdrop = document.createElement('div');
    backdrop.id = 'ol-board-modal';
    backdrop.className = 'ol-board-backdrop';

    var card = document.createElement('div');
    card.className = 'ol-board-card';

    var head = document.createElement('div');
    head.className = 'ol-board-head';
    head.innerHTML =
      '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="color:var(--text-muted);flex-shrink:0;"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>' +
      '<input type="text" class="ol-board-search" id="ol-board-search-input" placeholder="' +
      (kind === 'dict'
        ? 'Tra cứu từ điển LaTeX (vd: phi, phan so, tong, tam giac, mod)...'
        : 'Tìm mẫu định dạng / template (vd: bai toan, loi giai, he phuong trinh, quy nap)...') +
      '" />' +
      '<button type="button" class="smp-spin-close" id="ol-board-close" aria-label="Đóng" style="width:30px;height:30px;border-radius:50%;border:1px solid var(--border-light);background:transparent;color:var(--text-muted);display:inline-flex;align-items:center;justify-content:center;cursor:pointer;"><svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg></button>';

    var body = document.createElement('div');
    body.className = 'ol-board-body';

    card.appendChild(head);
    card.appendChild(body);
    backdrop.appendChild(card);
    backdrop.addEventListener('click', function (e) {
      if (e.target === backdrop) backdrop.remove();
    });
    document.body.appendChild(backdrop);

    var searchInput = document.getElementById('ol-board-search-input');
    document.getElementById('ol-board-close')?.addEventListener('click', function () {
      backdrop.remove();
    });

    function renderItems(q) {
      var query = (q || '').trim().toLowerCase();
      body.innerHTML = '';

      if (kind === 'dict') {
        var filtered = DICT_ITEMS.filter(function (it) {
          if (!query) return true;
          return (
            it.cmd.toLowerCase().indexOf(query) !== -1 ||
            it.desc.toLowerCase().indexOf(query) !== -1 ||
            it.kw.toLowerCase().indexOf(query) !== -1 ||
            it.cat.toLowerCase().indexOf(query) !== -1
          );
        });
        if (!filtered.length) {
          body.innerHTML = '<div style="text-align:center;color:var(--text-muted);padding:24px;font-family:\'JetBrains Mono\',monospace;font-size:0.82rem;">Không tìm thấy lệnh phù hợp với "' + query + '"</div>';
          return;
        }
        var groups = {};
        filtered.forEach(function (it) {
          if (!groups[it.cat]) groups[it.cat] = [];
          groups[it.cat].push(it);
        });
        Object.keys(groups).forEach(function (cat) {
          var sec = document.createElement('div');
          var title = document.createElement('div');
          title.className = 'ol-board-cat';
          title.textContent = cat;
          sec.appendChild(title);
          var grid = document.createElement('div');
          grid.className = 'ol-dict-grid';
          groups[cat].forEach(function (it) {
            var btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'ol-dict-item';
            btn.innerHTML =
              '<span class="ol-dict-sym">' + it.sym + '</span>' +
              '<span class="ol-dict-cmd">' + it.cmd + '</span>' +
              '<span class="ol-dict-desc">' + it.desc + '</span>';
            btn.addEventListener('click', function () {
              if (typeof window.insertSnip === 'function') window.insertSnip(it.cmd);
              backdrop.remove();
            });
            grid.appendChild(btn);
          });
          sec.appendChild(grid);
          body.appendChild(sec);
        });
        if (window.MathJax && typeof window.MathJax.typesetPromise === 'function') {
          if (typeof window.MathJax.typesetClear === 'function') window.MathJax.typesetClear([body]);
          window.MathJax.typesetPromise([body]).catch(function () {});
        }
      } else {
        var filteredTpl = TEMPLATE_ITEMS.filter(function (t) {
          if (!query) return true;
          return (
            t.title.toLowerCase().indexOf(query) !== -1 ||
            t.kw.toLowerCase().indexOf(query) !== -1 ||
            t.code.toLowerCase().indexOf(query) !== -1
          );
        });
        if (!filteredTpl.length) {
          body.innerHTML = '<div style="text-align:center;color:var(--text-muted);padding:24px;font-family:\'JetBrains Mono\',monospace;font-size:0.82rem;">Không tìm thấy mẫu phù hợp</div>';
          return;
        }
        var grid = document.createElement('div');
        grid.className = 'ol-tpl-grid';
        filteredTpl.forEach(function (t) {
          var btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'ol-tpl-card';
          btn.innerHTML =
            '<span class="ol-tpl-title">' + t.title + '</span>' +
            '<div class="ol-tpl-preview">' + (t.preview || t.title) + '</div>';
          btn.addEventListener('click', function () {
            if (typeof window.insertSnip === 'function') window.insertSnip(t.code);
            backdrop.remove();
          });
          grid.appendChild(btn);
        });
        body.appendChild(grid);
        if (window.MathJax && typeof window.MathJax.typesetPromise === 'function') {
          if (typeof window.MathJax.typesetClear === 'function') window.MathJax.typesetClear([body]);
          window.MathJax.typesetPromise([body]).catch(function () {});
        }
      }
    }

    renderItems('');
    if (searchInput) {
      searchInput.focus();
      searchInput.addEventListener('input', function () {
        renderItems(searchInput.value);
      });
    }
  }

  window.openLatexDictBoard = function () { openBoard('dict'); };
  window.openLatexTemplateBoard = function () { openBoard('template'); };

  // ── 5. Boot Enhancement after latex.js initializes CodeMirror ──
  function bootOverleafEnhance() {
    var cmEl = document.querySelector('.editor-pane .CodeMirror');
    var cm = cmEl && cmEl.CodeMirror ? cmEl.CodeMirror : (typeof window.cmEditor !== 'undefined' ? window.cmEditor : null);
    if (!cm) {
      setTimeout(bootOverleafEnhance, 120);
      return;
    }

    attachAutoSnippets(cm);
    loadTabs();
    var active = getActiveTab();
    if (active && active.content && !cm.getValue()) {
      cm.setValue(active.content);
    }
    renderTabs(cm);

    cm.on('change', function () {
      var cur = getActiveTab();
      if (cur) {
        cur.content = cm.getValue();
        saveTabs();
      }
    });

    // Refresh CodeMirror layout whenever Fullscreen mode toggles
    var obs = new MutationObserver(function () {
      setTimeout(function () { cm.refresh(); }, 50);
    });
    obs.observe(document.body, { attributes: true, attributeFilter: ['class'] });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { setTimeout(bootOverleafEnhance, 80); });
  } else {
    setTimeout(bootOverleafEnhance, 80);
  }
})();

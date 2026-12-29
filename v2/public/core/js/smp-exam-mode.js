// ========================================================
//   SMP Global Exam Mode — Road2VMO Unified Exam Layout
// ========================================================
(function () {
  'use strict';

  var STORAGE_KEY = 'smp_global_exam_room_v1';
  var PRESETS = [
    { name: 'Chuyên / HSG 9', minutes: 150 },
    { name: 'VMO', minutes: 180 },
    { name: 'HSG Tỉnh', minutes: 180 },
    { name: 'OTSV', minutes: 180 },
    { name: 'TST', minutes: 270 },
    { name: 'IMO', minutes: 270 },
    { name: 'IGO', minutes: 270 },
    { name: 'Đề ngắn', minutes: 90 }
  ];

  var tickTimer = null;
  var lastRenderedTime = '';

  function injectStyles() {
    if (document.getElementById('smp-exam-mode-css')) return;
    var s = document.createElement('style');
    s.id = 'smp-exam-mode-css';
    s.textContent = [
      /* Hide solutions / hints during exam */
      'body.smp-exam-hide-solutions details,',
      'body.smp-exam-hide-solutions .smp-collapsible,',
      'body.smp-exam-hide-solutions .solution-box,',
      'body.smp-exam-hide-solutions .hint-box { display: none !important; }',

      /* Unified Road2VMO-style 2-column Fullscreen Exam Layout */
      'body.focus-mode.smp-exam-active #exit-focus-btn,',
      'body.smp-exam-active #exit-focus-btn,',
      'body.smp-exam-active .exam-meta,',
      'body.smp-exam-active .giscus-section-outer,',
      'body.smp-exam-active #smp-feedback-btn { display: none !important; }',

      'body.focus-mode.smp-exam-active main {',
      '  max-width: 1380px !important;',
      '  width: 100% !important;',
      '  margin: 0 auto !important;',
      '  padding: 28px 318px 56px 36px !important;',
      '  box-sizing: border-box !important;',
      '}',

      'body.focus-mode.smp-exam-active .main-content-layout,',
      'body.focus-mode.smp-exam-active .main-articles-body {',
      '  display: block !important;',
      '  max-width: 100% !important;',
      '  width: 100% !important;',
      '  margin: 0 !important;',
      '  padding: 0 !important;',
      '}',

      'body.focus-mode.smp-exam-active .exam-paper {',
      '  max-width: 980px !important;',
      '  width: 100% !important;',
      '  margin: 0 auto !important;',
      '  background: var(--card-bg, #ffffff) !important;',
      '  border: 1px solid var(--border-light, rgba(0,0,0,0.09)) !important;',
      '  border-radius: 16px !important;',
      '  padding: 36px 48px !important;',
      '  box-shadow: 0 8px 30px rgba(0,0,0,0.05) !important;',
      '  font-size: var(--smp-exam-font, 1.12rem) !important;',
      '  line-height: 1.85 !important;',
      '}',
      'body.focus-mode.smp-exam-active .exam-paper p,',
      'body.focus-mode.smp-exam-active .exam-paper li,',
      'body.focus-mode.smp-exam-active .exam-paper .problem-statement {',
      '  font-size: inherit !important;',
      '}',

      /* Right Sticky Road2VMO-matching Timer Rail */
      '#smp-exam-rail {',
      '  position: fixed; top: 28px; right: max(22px, calc((100vw - 1380px) / 2 + 22px));',
      '  width: 268px; z-index: 100400;',
      '  display: flex; flex-direction: column; gap: 12px;',
      '  font-family: "JetBrains Mono", monospace;',
      '  animation: smpExamSlideIn 0.28s cubic-bezier(0.22, 1, 0.36, 1);',
      '}',
      '@keyframes smpExamSlideIn {',
      '  from { opacity: 0; transform: translateY(-8px); }',
      '  to { opacity: 1; transform: translateY(0); }',
      '}',
      '.smp-exam-timer-card {',
      '  background: var(--card-bg, #ffffff);',
      '  border: 1px solid var(--border-light, rgba(0,0,0,0.12));',
      '  border-radius: 14px; padding: 16px 18px;',
      '  box-shadow: 0 8px 24px rgba(0,0,0,0.06);',
      '}',
      '.smp-exam-timer-head {',
      '  display: flex; align-items: center; justify-content: space-between; gap: 8px;',
      '  margin-bottom: 10px;',
      '}',
      '.smp-exam-timer-label {',
      '  font-size: 0.72rem; font-weight: 700; letter-spacing: 0.06em;',
      '  text-transform: uppercase; color: var(--text-muted, #64748b);',
      '}',
      '.smp-exam-bell-btn {',
      '  width: 30px; height: 30px; border-radius: 8px;',
      '  border: 1px solid var(--border-light, rgba(0,0,0,0.12));',
      '  background: transparent; color: var(--text-muted, #64748b);',
      '  display: inline-flex; align-items: center; justify-content: center;',
      '  cursor: pointer; transition: all 0.16s;',
      '}',
      '.smp-exam-bell-btn:hover { border-color: var(--accent-cyan, #0ea5e9); color: var(--accent-cyan, #0ea5e9); }',
      '.smp-exam-bell-btn.muted { opacity: 0.45; }',
      '.smp-exam-clock {',
      '  font-size: 2.05rem; font-weight: 700; letter-spacing: 0.06em;',
      '  text-align: center; color: var(--accent-cyan, #0e8ba6);',
      '  font-variant-numeric: tabular-nums; line-height: 1.2;',
      '  padding: 6px 0 4px;',
      '}',
      '.smp-exam-timer-card.warning { border-color: rgba(239,68,68,0.5); }',
      '.smp-exam-timer-card.warning .smp-exam-clock { color: #ef4444; }',
      '.smp-exam-timer-card.paused .smp-exam-clock { opacity: 0.55; }',

      '.smp-exam-ctrl-row {',
      '  display: grid; grid-template-columns: 1fr auto auto; gap: 6px;',
      '}',
      '.smp-exam-ctrl-btn {',
      '  height: 36px; padding: 0 12px; border-radius: 10px;',
      '  border: 1px solid var(--border-light, rgba(0,0,0,0.12));',
      '  background: var(--card-bg, #ffffff); color: var(--text-dark, #1f2937);',
      '  font-family: inherit; font-size: 0.78rem; font-weight: 600;',
      '  cursor: pointer; transition: all 0.15s;',
      '}',
      '.smp-exam-ctrl-btn:hover { border-color: var(--accent-cyan, #0ea5e9); color: var(--accent-cyan, #0ea5e9); }',

      '.smp-exam-finish-btn {',
      '  width: 100%; height: 42px; border-radius: 10px;',
      '  border: 1px solid rgba(220, 38, 38, 0.32);',
      '  background: rgba(239, 68, 68, 0.12); color: #dc2626;',
      '  font-family: inherit; font-size: 0.82rem; font-weight: 700;',
      '  cursor: pointer; transition: all 0.16s;',
      '}',
      '.smp-exam-finish-btn:hover { background: rgba(239, 68, 68, 0.2); border-color: rgba(220, 38, 38, 0.55); }',

      /* Responsive Mobile Exam Bar */
      '@media (max-width: 980px) {',
      '  body.focus-mode.smp-exam-active main { padding: 72px 12px 32px !important; }',
      '  body.focus-mode.smp-exam-active .exam-paper { padding: 20px 18px !important; border-radius: 12px !important; }',
      '  #smp-exam-rail {',
      '    top: 8px; left: 10px; right: 10px; width: auto;',
      '    flex-direction: row; align-items: center; justify-content: space-between;',
      '    background: var(--card-bg, #ffffff); border: 1px solid var(--border-light);',
      '    border-radius: 12px; padding: 8px 12px; box-shadow: 0 8px 24px rgba(0,0,0,0.14);',
      '  }',
      '  .smp-exam-timer-card { border: none; padding: 0; box-shadow: none; background: transparent; display: flex; align-items: center; gap: 10px; }',
      '  .smp-exam-timer-head { margin: 0; }',
      '  .smp-exam-timer-label, .smp-exam-bell-btn, .smp-exam-font-btn { display: none; }',
      '  .smp-exam-clock { font-size: 1.15rem; padding: 0; }',
      '  .smp-exam-ctrl-row { display: flex; gap: 6px; }',
      '  .smp-exam-ctrl-btn { height: 32px; padding: 0 10px; font-size: 0.74rem; }',
      '  .smp-exam-finish-btn { width: auto; height: 32px; padding: 0 12px; font-size: 0.74rem; }',
      '}',

      /* Setup Modal */
      '.smp-exam-backdrop {',
      '  position: fixed; inset: 0; z-index: 100600; background: rgba(0,0,0,0.56);',
      '  backdrop-filter: blur(4px); display: flex; align-items: center; justify-content: center; padding: 16px;',
      '}',
      '.smp-exam-modal {',
      '  width: min(420px, 94vw); background: var(--card-bg, #fff); color: var(--text-dark, #1f2937);',
      '  border: 1px solid var(--border-light, rgba(0,0,0,0.14)); border-radius: 14px;',
      '  padding: 18px 20px; box-shadow: 0 24px 60px rgba(0,0,0,0.34); font-family: "JetBrains Mono", monospace;',
      '  animation: smpExamSlideIn 0.22s cubic-bezier(0.22, 1, 0.36, 1);',
      '}',
      '.smp-exam-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-bottom: 14px; }',
      '.smp-exam-seg { display: grid; grid-template-columns: 1fr 1fr; gap: 4px; padding: 3px; background: rgba(127,127,127,0.1); border-radius: 10px; margin-bottom: 14px; }',
      '.smp-exam-seg-btn { border: none; border-radius: 8px; padding: 8px 10px; background: transparent; color: var(--text-muted, #64748b); font-family: inherit; font-size: 0.8rem; font-weight: 600; cursor: pointer; transition: all 0.16s; }',
      '.smp-exam-seg-btn.active { background: var(--card-bg, #fff); color: var(--text-dark, #111827); box-shadow: 0 2px 8px rgba(0,0,0,0.12); }',
      '.smp-exam-presets { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; margin-bottom: 12px; }',
      '.smp-exam-preset { display: flex; align-items: center; justify-content: space-between; gap: 6px; padding: 7px 10px; border-radius: 8px; border: 1px solid var(--border-light, rgba(0,0,0,0.12)); background: transparent; color: var(--text-dark, #1f2937); font-family: inherit; font-size: 0.76rem; cursor: pointer; transition: all 0.15s; }',
      '.smp-exam-preset:hover, .smp-exam-preset.active { border-color: var(--accent-cyan, #0ea5e9); background: rgba(14,165,233,0.12); }',
      '.smp-exam-preset-time { font-size: 0.72rem; color: var(--accent-cyan, #0284c7); font-weight: 700; }',
      '.smp-exam-custom-row { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-bottom: 12px; font-size: 0.78rem; color: var(--text-muted, #64748b); }',
      '.smp-exam-custom-row input { width: 96px; padding: 6px 10px; border-radius: 8px; text-align: right; border: 1px solid var(--border-light, rgba(0,0,0,0.15)); background: transparent; color: var(--text-dark, #1f2937); font-family: inherit; font-size: 0.84rem; outline: none; }',
      '.smp-exam-custom-row input:focus { border-color: var(--accent-cyan, #0ea5e9); }',
      '.smp-exam-footer { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-top: 4px; }',
      '.smp-exam-start-btn { padding: 9px 20px; border-radius: 9px; border: none; background: var(--accent-cyan, #0284c7); color: #fff; font-family: inherit; font-size: 0.82rem; font-weight: 700; cursor: pointer; transition: opacity 0.15s; }',
      '.smp-exam-start-btn:hover { opacity: 0.9; }'
    ].join('\n');
    document.head.appendChild(s);
  }

  function playBell() {
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      var ctx = new AC();
      var osc = ctx.createOscillator();
      var gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, ctx.currentTime);
      gain.gain.setValueAtTime(0.18, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.9);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.9);
    } catch (e) {}
  }

  function playVoice(name) {
    try {
      var audio = new Audio('/core/audio/exam/' + name + '.wav');
      audio.volume = 0.95;
      var p = audio.play();
      if (p && typeof p.catch === 'function') {
        p.catch(function () { playBell(); });
      }
    } catch (e) {
      playBell();
    }
  }

  function loadAllRooms() {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}') || {}; }
    catch (e) { return {}; }
  }

  function saveAllRooms(map) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(map)); } catch (e) {}
  }

  function getRoomKey() {
    return window.location.pathname.replace(/\/+$/, '') || '/';
  }

  function getCurrentRoom() {
    return loadAllRooms()[getRoomKey()] || null;
  }

  function setCurrentRoom(room) {
    var map = loadAllRooms();
    if (room) map[getRoomKey()] = room;
    else delete map[getRoomKey()];
    saveAllRooms(map);
  }

  function formatHMS(totalSec) {
    var sec = Math.max(0, Math.floor(totalSec));
    var h = Math.floor(sec / 3600);
    var m = Math.floor((sec % 3600) / 60);
    var s = sec % 60;
    return [h, m, s].map(function (n) { return n < 10 ? '0' + n : '' + n; }).join(':');
  }

  function computeRemainingSec(room) {
    if (room.paused) return Math.max(0, room.remainingSec || 0);
    return Math.max(0, Math.ceil((room.endAt - Date.now()) / 1000));
  }

  function computeElapsedSec(room) {
    if (room.paused) return Math.max(0, room.elapsedSec || 0);
    return Math.max(0, Math.floor((Date.now() - room.startedAt) / 1000));
  }

  function showFinishModal(elapsedSec) {
    injectStyles();
    var old = document.getElementById('smp-exam-setup-modal');
    if (old) old.remove();
    var bd = document.createElement('div');
    bd.id = 'smp-exam-setup-modal';
    bd.className = 'smp-exam-backdrop';
    bd.innerHTML =
      '<div class="smp-exam-modal" style="max-width:340px; text-align:center;">' +
      '  <div class="smp-exam-head"><strong style="font-size:0.9rem;">Hoàn Thành</strong><button type="button" class="smp-spin-close" id="smp-exam-close" style="width:28px;height:28px;border-radius:50%;border:1px solid var(--border-light);background:transparent;color:var(--text-muted);display:inline-flex;align-items:center;justify-content:center;cursor:pointer;"><svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg></button></div>' +
      '  <div style="font-size:0.74rem; color:var(--text-muted); margin-bottom:4px;">THỜI GIAN LÀM BÀI</div>' +
      '  <div style="font-size:1.75rem; font-weight:700; color:var(--accent-cyan); margin:4px 0 16px;">' + formatHMS(elapsedSec) + '</div>' +
      '  <button type="button" class="smp-exam-start-btn" id="smp-exam-done-ok" style="width:100%;">Đóng</button>' +
      '</div>';
    bd.addEventListener('click', function (e) { if (e.target === bd) bd.remove(); });
    document.body.appendChild(bd);
    document.getElementById('smp-exam-close')?.addEventListener('click', function () { bd.remove(); });
    document.getElementById('smp-exam-done-ok')?.addEventListener('click', function () { bd.remove(); });
  }

  function exitExamRoom(showSummary) {
    if (tickTimer) { clearInterval(tickTimer); tickTimer = null; }
    var room = getCurrentRoom();
    var rail = document.getElementById('smp-exam-rail');
    if (rail) rail.remove();

    document.body.classList.remove('smp-exam-active', 'smp-exam-hide-solutions', 'focus-mode');
    var fBtn = document.getElementById('focus-mode-btn');
    if (fBtn) fBtn.classList.remove('active');
    var paper = document.querySelector('.exam-paper');
    if (paper) paper.style.removeProperty('--smp-exam-font');
    window.dispatchEvent(new Event('resize'));
    window.dispatchEvent(new Event('scroll'));

    if (showSummary && room) {
      var elapsedSec = room.mode === 'stopwatch'
        ? computeElapsedSec(room)
        : Math.max(0, room.durationSec - computeRemainingSec(room));
      setCurrentRoom(null);
      showFinishModal(elapsedSec);
    } else {
      setCurrentRoom(null);
    }
  }

  function mountExamRail(room) {
    injectStyles();
    var existing = document.getElementById('smp-exam-rail');
    if (existing) existing.remove();
    if (tickTimer) clearInterval(tickTimer);
    lastRenderedTime = '';

    document.body.classList.add('focus-mode', 'smp-exam-active');
    if (room.hideSolutions) document.body.classList.add('smp-exam-hide-solutions');

    var rail = document.createElement('aside');
    rail.id = 'smp-exam-rail';
    rail.innerHTML =
      '<div class="smp-exam-timer-card' + (room.paused ? ' paused' : '') + '" id="smp-exam-timer-card">' +
      '  <div class="smp-exam-timer-head">' +
      '    <span class="smp-exam-timer-label">' + (room.mode === 'stopwatch' ? 'THỜI GIAN LÀM BÀI' : 'THỜI GIAN CÒN LẠI') + '</span>' +
      '    <button type="button" class="smp-exam-bell-btn' + (room.sound === false ? ' muted' : '') + '" id="smp-exam-bell" title="Âm báo hết giờ" aria-label="Âm báo hết giờ">' +
      '      <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>' +
      '    </button>' +
      '  </div>' +
      '  <div class="smp-exam-clock" id="smp-exam-clock">--:--:--</div>' +
      '</div>' +
      '<div class="smp-exam-ctrl-row">' +
      '  <button type="button" class="smp-exam-ctrl-btn" id="smp-exam-pause">' + (room.paused ? 'Tiếp tục' : 'Tạm dừng') + '</button>' +
      '  <button type="button" class="smp-exam-ctrl-btn smp-exam-font-btn" id="smp-exam-font-dec" title="Giảm cỡ chữ">A-</button>' +
      '  <button type="button" class="smp-exam-ctrl-btn smp-exam-font-btn" id="smp-exam-font-inc" title="Tăng cỡ chữ">A+</button>' +
      '</div>' +
      '<button type="button" class="smp-exam-finish-btn" id="smp-exam-finish">Kết thúc &amp; Nộp bài</button>';

    document.body.appendChild(rail);

    var cardEl = document.getElementById('smp-exam-timer-card');
    var clockEl = document.getElementById('smp-exam-clock');
    var pauseBtn = document.getElementById('smp-exam-pause');
    var bellBtn = document.getElementById('smp-exam-bell');
    var finishBtn = document.getElementById('smp-exam-finish');
    var paperEl = document.querySelector('.exam-paper');
    var fontRem = 1.12;

    document.getElementById('smp-exam-font-dec')?.addEventListener('click', function () {
      fontRem = Math.max(0.88, Number((fontRem - 0.08).toFixed(2)));
      if (paperEl) paperEl.style.setProperty('--smp-exam-font', fontRem + 'rem');
    });
    document.getElementById('smp-exam-font-inc')?.addEventListener('click', function () {
      fontRem = Math.min(1.52, Number((fontRem + 0.08).toFixed(2)));
      if (paperEl) paperEl.style.setProperty('--smp-exam-font', fontRem + 'rem');
    });

    bellBtn?.addEventListener('click', function () {
      var cur = getCurrentRoom();
      if (!cur) return;
      cur.sound = cur.sound === false ? true : false;
      setCurrentRoom(cur);
      bellBtn.classList.toggle('muted', cur.sound === false);
    });

    function updateClock() {
      var cur = getCurrentRoom();
      if (!cur) {
        if (tickTimer) clearInterval(tickTimer);
        rail.remove();
        return;
      }
      if (cur.mode === 'stopwatch') {
        var txt = formatHMS(computeElapsedSec(cur));
        if (txt !== lastRenderedTime && clockEl) {
          clockEl.textContent = txt;
          lastRenderedTime = txt;
        }
        cardEl?.classList.remove('warning');
      } else {
        var rem = computeRemainingSec(cur);
        var txt2 = formatHMS(rem);
        if (txt2 !== lastRenderedTime && clockEl) {
          clockEl.textContent = txt2;
          lastRenderedTime = txt2;
        }
        cardEl?.classList.toggle('warning', rem > 0 && rem <= 900);
        if (!cur.paused) {
          cur.cues = cur.cues || {};
          var changed = false;
          if (!cur.cues.half && cur.durationSec >= 1200 && rem <= Math.floor(cur.durationSec / 2) && rem > 900) {
            cur.cues.half = true; changed = true;
            if (cur.sound !== false) playVoice('half');
            if (window.smpToast) window.smpToast('Đã trôi qua một nửa thời gian làm bài.', 'info');
          } else if (!cur.cues.min15 && cur.durationSec > 900 && rem <= 900 && rem > 300) {
            cur.cues.min15 = true; changed = true;
            if (cur.sound !== false) playVoice('min15');
            if (window.smpToast) window.smpToast('Còn 15 phút nữa là hết giờ làm bài.', 'info');
          } else if (!cur.cues.min5 && cur.durationSec > 300 && rem <= 300 && rem > 0) {
            cur.cues.min5 = true; changed = true;
            if (cur.sound !== false) playVoice('min5');
            if (window.smpToast) window.smpToast('Còn 5 phút cuối — kiểm tra lại bài nhé!', 'info');
          }
          if (changed) setCurrentRoom(cur);
        }
        if (rem <= 0 && !cur.paused) {
          if (cur.sound !== false) playVoice('end');
          if (window.smpToast) window.smpToast('Hết giờ làm bài!', 'info');
          exitExamRoom(true);
        }
      }
    }

    // Fixed Pause/Resume: snapshot remaining/elapsed BEFORE toggling paused flag!
    pauseBtn?.addEventListener('click', function () {
      var cur = getCurrentRoom();
      if (!cur) return;
      if (cur.paused) {
        if (cur.mode === 'stopwatch') {
          cur.startedAt = Date.now() - (cur.elapsedSec || 0) * 1000;
        } else {
          cur.endAt = Date.now() + (cur.remainingSec || 0) * 1000;
        }
        cur.paused = false;
        pauseBtn.textContent = 'Tạm dừng';
        cardEl?.classList.remove('paused');
      } else {
        if (cur.mode === 'stopwatch') {
          cur.elapsedSec = computeElapsedSec(cur);
        } else {
          cur.remainingSec = computeRemainingSec(cur);
        }
        cur.paused = true;
        pauseBtn.textContent = 'Tiếp tục';
        cardEl?.classList.add('paused');
      }
      setCurrentRoom(cur);
      lastRenderedTime = '';
      updateClock();
    });

    finishBtn?.addEventListener('click', function () { exitExamRoom(true); });

    updateClock();
    tickTimer = setInterval(updateClock, 250);
  }

  function openSetupModal() {
    injectStyles();
    var existing = document.getElementById('smp-exam-setup-modal');
    if (existing) { existing.remove(); return; }

    var activeRoom = getCurrentRoom();
    if (activeRoom) { mountExamRail(activeRoom); return; }

    var selectedMode = 'countdown';

    var bd = document.createElement('div');
    bd.id = 'smp-exam-setup-modal';
    bd.className = 'smp-exam-backdrop';

    var presetHtml = PRESETS.map(function (p, idx) {
      return (
        '<button type="button" class="smp-exam-preset' + (idx === 1 ? ' active' : '') + '" data-min="' + p.minutes + '">' +
        '  <span>' + p.name + '</span>' +
        '  <span class="smp-exam-preset-time">' + p.minutes + 'p</span>' +
        '</button>'
      );
    }).join('');

    bd.innerHTML =
      '<div class="smp-exam-modal">' +
      '  <div class="smp-exam-head">' +
      '    <strong style="font-size:0.92rem; display:inline-flex; align-items:center; gap:7px;"><svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--accent-cyan)" stroke-width="2"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2"/><path d="M9 2h6"/></svg> Phòng Thi</strong>' +
      '    <button type="button" class="smp-spin-close" id="smp-exam-close" aria-label="Đóng" style="width:30px;height:30px;border-radius:50%;border:1px solid var(--border-light);background:transparent;color:var(--text-muted);display:inline-flex;align-items:center;justify-content:center;cursor:pointer;"><svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg></button>' +
      '  </div>' +
      '  <div class="smp-exam-seg">' +
      '    <button type="button" class="smp-exam-seg-btn active" data-mode="countdown">Thi thật</button>' +
      '    <button type="button" class="smp-exam-seg-btn" data-mode="stopwatch">Tự luyện</button>' +
      '  </div>' +
      '  <div id="smp-exam-time-section">' +
      '    <div class="smp-exam-presets">' + presetHtml + '</div>' +
      '    <div class="smp-exam-custom-row">' +
      '      <label for="smp-exam-total-mins">Thời gian (phút)</label>' +
      '      <input type="number" id="smp-exam-total-mins" min="1" max="720" value="180" />' +
      '    </div>' +
      '  </div>' +
      '  <div class="smp-exam-footer">' +
      '    <label style="display:inline-flex; align-items:center; gap:6px; font-size:0.78rem; color:var(--text-muted); cursor:pointer;"><input type="checkbox" id="smp-exam-hide-sol" checked style="accent-color:var(--accent-cyan);" /> Ẩn lời giải</label>' +
      '    <button type="button" class="smp-exam-start-btn" id="smp-exam-start-btn">Bắt đầu</button>' +
      '  </div>' +
      '</div>';

    bd.addEventListener('click', function (e) { if (e.target === bd) bd.remove(); });
    document.body.appendChild(bd);

    var timeSec = document.getElementById('smp-exam-time-section');
    var minsInput = document.getElementById('smp-exam-total-mins');

    bd.querySelectorAll('.smp-exam-seg-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        selectedMode = btn.getAttribute('data-mode') || 'countdown';
        bd.querySelectorAll('.smp-exam-seg-btn').forEach(function (b) { b.classList.toggle('active', b === btn); });
        if (timeSec) timeSec.style.display = selectedMode === 'countdown' ? 'block' : 'none';
      });
    });

    bd.querySelectorAll('.smp-exam-preset').forEach(function (btn) {
      btn.addEventListener('click', function () {
        bd.querySelectorAll('.smp-exam-preset').forEach(function (b) { b.classList.remove('active'); });
        btn.classList.add('active');
        if (minsInput) minsInput.value = btn.getAttribute('data-min') || '180';
      });
    });

    document.getElementById('smp-exam-close')?.addEventListener('click', function () { bd.remove(); });

    document.getElementById('smp-exam-start-btn')?.addEventListener('click', function () {
      var mins = Math.max(1, parseInt(minsInput?.value || '180', 10) || 180);
      var totalSec = mins * 60;
      var hideSolutions = !!document.getElementById('smp-exam-hide-sol')?.checked;
      var now = Date.now();
      var room = {
        mode: selectedMode,
        durationSec: totalSec,
        startedAt: now,
        endAt: now + totalSec * 1000,
        paused: false,
        remainingSec: totalSec,
        elapsedSec: 0,
        hideSolutions: hideSolutions,
        sound: true
      };
      setCurrentRoom(room);
      bd.remove();
      mountExamRail(room);
    });
  }

  function bootExamMode() {
    var btn = document.getElementById('smp-exam-mode-btn');
    if (btn && !btn._examBound) {
      btn._examBound = true;
      btn.addEventListener('click', openSetupModal);
    }

    var active = getCurrentRoom();
    if (active) {
      mountExamRail(active);
    } else {
      var rail = document.getElementById('smp-exam-rail');
      if (rail) rail.remove();
      document.body.classList.remove('smp-exam-active', 'smp-exam-hide-solutions');
    }
  }

  window.openSmpExamMode = openSetupModal;
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootExamMode);
  } else {
    bootExamMode();
  }
  document.addEventListener('astro:page-load', bootExamMode);
})();

// ========================================================
//   SMP Video System — Lite YouTube Embed (Click-to-Load)
//   Reads /core/data/videos.json · Mini-Player · Timestamps
// ========================================================
(function () {
  'use strict';

  var videosCache = null;

  function loadVideos() {
    if (videosCache) return Promise.resolve(videosCache);
    return fetch('/core/data/videos.json')
      .then(function (r) { return r.ok ? r.json() : []; })
      .then(function (list) {
        videosCache = Array.isArray(list) ? list : [];
        return videosCache;
      })
      .catch(function () { return []; });
  }

  function parseTimeToSec(str) {
    var parts = String(str || '0').split(':').map(function (n) { return parseInt(n, 10) || 0; });
    if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
    if (parts.length === 2) return parts[0] * 60 + parts[1];
    return parts[0] || 0;
  }

  function mountIframe(stageEl, youtubeId, startSec) {
    var src = 'https://www.youtube.com/embed/' + encodeURIComponent(youtubeId) +
      '?rel=0&modestbranding=1&autoplay=1&enablejsapi=1' +
      (startSec > 0 ? '&start=' + startSec : '');
    stageEl.innerHTML =
      '<iframe src="' + src + '" title="SMP Video" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe>';
    stageEl._iframeLoaded = true;
  }

  function seekOrPlay(stageEl, youtubeId, startSec) {
    var iframe = stageEl.querySelector('iframe');
    if (iframe && iframe.contentWindow) {
      iframe.contentWindow.postMessage(
        JSON.stringify({ event: 'command', func: 'seekTo', args: [startSec, true] }),
        '*'
      );
      iframe.contentWindow.postMessage(
        JSON.stringify({ event: 'command', func: 'playVideo', args: [] }),
        '*'
      );
    } else {
      mountIframe(stageEl, youtubeId, startSec);
    }
  }

  function renderVideoWidget(el, item) {
    if (!item || el._smpVideoRendered) return;
    el._smpVideoRendered = true;

    var thumbUrl = item.thumbnailUrl || ('https://i.ytimg.com/vi/' + encodeURIComponent(item.youtubeId) + '/hqdefault.jpg');
    var stage = document.createElement('div');
    stage.className = 'smp-video-stage';

    if (item.isLocked) {
      stage.innerHTML =
        '<img class="smp-video-thumb" src="' + thumbUrl + '" alt="" loading="lazy" style="filter:blur(4px);opacity:0.45;" />' +
        '<div class="smp-video-locked">' +
        '  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>' +
        '  <div style="font-weight:700;font-size:0.88rem;">Video thuộc khóa học SMP</div>' +
        '  <div style="font-size:0.74rem;opacity:0.78;">Đăng ký khóa học để mở khóa bài giảng này.</div>' +
        '</div>';
    } else {
      stage.innerHTML =
        '<img class="smp-video-thumb" src="' + thumbUrl + '" alt="' + (item.title || '').replace(/"/g, '&quot;') + '" loading="lazy" />' +
        '<button type="button" class="smp-video-play-btn" aria-label="Phát video">' +
        '  <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><polygon points="6 4 20 12 6 20 6 4"/></svg>' +
        '</button>' +
        (item.duration ? '<span class="smp-video-duration">' + item.duration + '</span>' : '');
      stage.addEventListener('click', function () {
        if (!stage._iframeLoaded) mountIframe(stage, item.youtubeId, 0);
      });
    }

    var bar = document.createElement('div');
    bar.className = 'smp-video-bar';
    bar.innerHTML =
      '<span class="smp-video-bar-title">' + (item.title || 'Video bài giảng') + '</span>' +
      '<button type="button" class="smp-video-pin-btn" title="Ghim video góc dưới khi cuộn bài">' +
      '  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" x2="12" y1="17" y2="22"/><path d="M5 17h14v-1.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V6h1a2 2 0 0 0 0-4H8a2 2 0 0 0 0 4h1v4.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24Z"/></svg>' +
      '  <span>Ghim</span>' +
      '</button>';

    var pinBtn = bar.querySelector('.smp-video-pin-btn');
    pinBtn?.addEventListener('click', function () {
      var mini = el.classList.toggle('is-mini');
      pinBtn.classList.toggle('active', mini);
      var lbl = pinBtn.querySelector('span');
      if (lbl) lbl.textContent = mini ? 'Bỏ ghim' : 'Ghim';
    });

    el.innerHTML = '';
    el.appendChild(stage);
    el.appendChild(bar);

    if (!item.isLocked && Array.isArray(item.timestamps) && item.timestamps.length > 0) {
      var tsWrap = document.createElement('div');
      tsWrap.className = 'smp-video-timestamps';
      item.timestamps.forEach(function (ts) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'smp-video-ts-btn';
        b.innerHTML = '<span class="smp-video-ts-time">' + ts.time + '</span><span>' + ts.label + '</span>';
        b.addEventListener('click', function () {
          seekOrPlay(stage, item.youtubeId, parseTimeToSec(ts.time));
        });
        tsWrap.appendChild(b);
      });
      el.appendChild(tsWrap);
    }
  }

  function hydrateEmbeds() {
    var nodes = document.querySelectorAll('.smp-video-embed[data-video-id]');
    if (!nodes.length) return;
    loadVideos().then(function (list) {
      var byId = {};
      list.forEach(function (v) { if (v && v.id) byId[v.id] = v; });
      nodes.forEach(function (node) {
        var id = node.getAttribute('data-video-id');
        if (id && byId[id]) renderVideoWidget(node, byId[id]);
      });
    });
  }

  window.smpLoadVideos = loadVideos;
  window.smpRenderVideoWidget = renderVideoWidget;
  window.smpHydrateVideos = hydrateEmbeds;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', hydrateEmbeds);
  } else {
    hydrateEmbeds();
  }
  document.addEventListener('astro:page-load', hydrateEmbeds);
})();

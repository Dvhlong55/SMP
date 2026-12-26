// ========================================================
//   SMP v2 — Site Traffic & Live Online Presence Tracker
// ========================================================
(function () {
  'use strict';

  var VISITOR_KEY = 'smp_site_visitor_id';
  var SESSION_KEY = 'smp_site_session_counted';
  var pingTimer = null;

  function getHeaders(extra) {
    var headers = Object.assign({}, extra || {});
    try {
      var token = localStorage.getItem('smp_access_token');
      if (token) headers['Authorization'] = 'Bearer ' + token;
      if (token && localStorage.getItem('smp_username') === 'SMP') {
        localStorage.setItem('smp_owner_device', '1');
      }
      if (localStorage.getItem('smp_owner_device') === '1') {
        headers['X-SMP-Skip'] = '1';
      }
    } catch (e) {}
    return headers;
  }

  window.smpViewHeaders = getHeaders;

  function getVisitorId() {
    try {
      var vid = localStorage.getItem(VISITOR_KEY);
      if (!vid) {
        vid = 'v-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
        localStorage.setItem(VISITOR_KEY, vid);
      }
      return vid;
    } catch (e) {
      return 'v-anon-' + Math.random().toString(36).slice(2, 10);
    }
  }

  function getBackendUrl() {
    var isLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
    return window.API_BASE || (isLocal ? '' : 'https://smp-backend-kcwn.onrender.com');
  }

  function sendVisit() {
    try {
      getHeaders();
      if (localStorage.getItem('smp_owner_device') === '1') return;

      var vid = getVisitorId();
      var device = /Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent || '') ? 'mobile' : 'desktop';
      var path = window.location.pathname || '/';
      var newSession = false;
      try {
        if (sessionStorage.getItem(SESSION_KEY) !== '1') {
          sessionStorage.setItem(SESSION_KEY, '1');
          newSession = true;
        }
      } catch (e) {}

      fetch(getBackendUrl() + '/api/views/site/visit', {
        method: 'POST',
        headers: getHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ visitor_id: vid, path: path, device: device, new_session: newSession }),
        keepalive: true
      }).catch(function () {});
    } catch (e) {}
  }

  function sendPing() {
    try {
      if (document.visibilityState !== 'visible') return;
      getHeaders();
      if (localStorage.getItem('smp_owner_device') === '1') return;

      fetch(getBackendUrl() + '/api/views/site/ping', {
        method: 'POST',
        headers: getHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ visitor_id: getVisitorId(), path: window.location.pathname || '/' }),
        keepalive: true
      }).catch(function () {});
    } catch (e) {}
  }

  function boot() {
    setTimeout(sendVisit, 400);
    if (!pingTimer) {
      pingTimer = setInterval(sendPing, 60000);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
  document.addEventListener('astro:page-load', sendVisit);
})();

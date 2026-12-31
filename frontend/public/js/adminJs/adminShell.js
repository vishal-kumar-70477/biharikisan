/*
  Admin shell — loaded on every admin page, before the page's own script.

  Gives the pages one shared toolbox on window.AdminUI (DOM helper, fetch
  wrapper, modal, confirm dialog, toasts, formatters), and wires up the
  sidebar, header dropdowns, logout, and the Socket.IO notification bell.

  Socket events this file listens for (see "Socket.IO events" in the README
  notes you received with these files):
    "newApplication"  { id, type: "farmer" | "driver", name, submittedAt }   preferred
    "message"         [ ...applications ]   your current io.emit("message", result)
  It never prints Aadhaar numbers or document URLs in a notification.
*/
(function () {
  'use strict';

  var ROUTES = {
    farmer: '/biharikisan/admin/farmer-verification',
    driver: '/biharikisan/admin/driver-verification',
    logoutApi: '/biharikisan/auth/logout',   // same logout route the farmer dashboard uses
    afterLogout: '/'
  };

  var UI = (window.AdminUI = { ROUTES: ROUTES });
  var $ = function (id) { return document.getElementById(id); };

  /* ------------------------------------------------------------------ */
  /* Small helpers                                                       */
  /* ------------------------------------------------------------------ */

  // Safe DOM builder: text goes in as text nodes, never as HTML.
  function h(tag, props) {
    var el = document.createElement(tag);
    if (props) {
      Object.keys(props).forEach(function (k) {
        var v = props[k];
        if (v == null || v === false) return;
        if (k === 'class') el.className = v;
        else if (k === 'text') el.textContent = v;
        else if (k.slice(0, 2) === 'on' && typeof v === 'function') el.addEventListener(k.slice(2), v);
        else if (v === true) el.setAttribute(k, '');
        else el.setAttribute(k, v);
      });
    }
    for (var i = 2; i < arguments.length; i++) append(el, arguments[i]);
    return el;
  }
  function append(el, child) {
    if (child == null || child === false) return;
    if (Array.isArray(child)) { child.forEach(function (c) { append(el, c); }); return; }
    el.appendChild(child.nodeType ? child : document.createTextNode(String(child)));
  }
  function icon(name) { return h('i', { 'data-lucide': name }); }
  function icons() {
    if (window.lucide && typeof window.lucide.createIcons === 'function') {
      try { window.lucide.createIcons(); } catch (e) { /* icons are decoration only */ }
    }
  }

  var store = {
    get: function (k, fallback) { try { var v = window.localStorage.getItem(k); return v == null ? fallback : v; } catch (e) { return fallback; } },
    set: function (k, v) { try { window.localStorage.setItem(k, v); } catch (e) { /* storage blocked */ } },
    sget: function (k, fallback) { try { var v = window.sessionStorage.getItem(k); return v == null ? fallback : JSON.parse(v); } catch (e) { return fallback; } },
    sset: function (k, v) { try { window.sessionStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage blocked */ } }
  };

  function fmtDate(v) {
    if (!v) return '—';
    var d = new Date(v);
    if (isNaN(d)) return '—';
    return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  }
  function fmtDateTime(v) {
    var d = new Date(v);
    if (isNaN(d)) return '—';
    return d.toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
  }
  function relTime(v) {
    var d = new Date(v);
    if (isNaN(d)) return '';
    var s = Math.max(0, Math.round((Date.now() - d.getTime()) / 1000));
    if (s < 60) return 'just now';
    if (s < 3600) return Math.floor(s / 60) + ' min ago';
    if (s < 86400) return Math.floor(s / 3600) + ' h ago';
    return fmtDate(v);
  }
  function shortId(id) { return id ? 'BK-' + String(id).slice(-6).toUpperCase() : '—'; }
  function maskMobile(m) {
    var d = String(m == null ? '' : m).replace(/\D/g, '');
    if (!d) return '—';
    if (d.length <= 3) return '•••';
    return '•'.repeat(d.length - 3) + d.slice(-3);
  }
  function maskAadhar(v, reveal) {
    var d = String(v == null ? '' : v).replace(/\D/g, '');
    if (!d) return '—';
    if (reveal) return d.length === 12 ? d.replace(/(\d{4})(?=\d)/g, '$1 ') : d;
    return d.length >= 4 ? '•••• •••• ' + d.slice(-4) : '••••';
  }
  function safeUrl(u) {
    if (typeof u !== 'string' || !u.trim()) return '';
    try {
      var url = new URL(u, window.location.origin);
      return (url.protocol === 'http:' || url.protocol === 'https:') ? url.href : '';
    } catch (e) { return ''; }
  }
  function humanize(key) {
    var s = String(key).replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[_-]+/g, ' ').trim().toLowerCase();
    return s.charAt(0).toUpperCase() + s.slice(1);
  }
  function initials(name) {
    return String(name || '?').split(' ').filter(Boolean).map(function (n) { return n[0]; }).join('').substring(0, 2).toUpperCase() || '?';
  }
  function pageSize() {
    var n = parseInt(store.get('adm.pageSize', '8'), 10);
    return [8, 15, 25].indexOf(n) > -1 ? n : 8;
  }

  /* ------------------------------------------------------------------ */
  /* Network                                                             */
  /* ------------------------------------------------------------------ */

  // Never throws. Always resolves to { ok, status, data, invalid, network }.
  function fetchJSON(url, opts) {
    opts = opts || {};
    var headers = { Accept: 'application/json' };
    if (opts.body && !(opts.body instanceof FormData)) headers['Content-Type'] = 'application/json';
    var init = { method: opts.method || 'GET', credentials: 'include', headers: headers };
    if (opts.body) init.body = (opts.body instanceof FormData) ? opts.body : JSON.stringify(opts.body);

    return fetch(url, init).then(function (res) {
      return res.text().then(function (text) {
        var data = null, invalid = false;
        if (text) { try { data = JSON.parse(text); } catch (e) { invalid = true; } }
        return { ok: res.ok && !invalid, status: res.status, data: data, invalid: invalid, network: false };
      });
    }).catch(function () {
      return { ok: false, status: 0, data: null, invalid: false, network: true };
    });
  }

  function describeFailure(r) {
    if (r.network) return 'Could not reach the server. Check your connection and try again.';
    if (r.status === 401) return 'Your session has expired. Log in again.';
    if (r.status === 403) return 'This account is not allowed to do that.';
    if (r.invalid || r.status === 404) return 'This service is unavailable. Try again later.';
    if (r.data && r.data.message) return String(r.data.message);
    return 'The request failed. Please try again.';
  }

  /* ------------------------------------------------------------------ */
  /* Toasts                                                              */
  /* ------------------------------------------------------------------ */

  function toast(message, type) {
    var wrap = $('admToasts');
    if (!wrap) return;
    var t = h('div', { class: 'adm-toast adm-toast-' + (type || 'info'), role: type === 'error' ? 'alert' : 'status' }, message);
    wrap.appendChild(t);
    setTimeout(function () { t.remove(); }, type === 'error' ? 7000 : 4500);
  }

  /* ------------------------------------------------------------------ */
  /* Modal + confirm                                                     */
  /* ------------------------------------------------------------------ */

  var modalStack = [];

  function setModalFocus() {
    var active = modalStack[modalStack.length - 1];
    $('admApp').inert = Boolean(active);
    document.querySelector('.mobile-bottom-nav').inert = Boolean(active);
    modalStack.forEach(function (item) { item.el.inert = item !== active; });
  }

  function openModal(opts) {
    opts = opts || {};
    var prevFocus = document.activeElement;
    var titleId = 'admModalTitle' + Math.random().toString(36).slice(2, 7);
    var titleEl = h('h2', { id: titleId }, opts.title || '');
    var subEl = h('p', null, opts.subtitle || '');
    var body = h('div', { class: 'adm-modal-body' });
    var foot = h('div', { class: 'adm-modal-foot' });
    var api = {};
    var closeBtn = h('button', { class: 'adm-icon-btn', type: 'button', 'aria-label': 'Close', onclick: function () { api.close(); } }, icon('x'));
    var dialog = h('div', {
      class: 'adm-modal' + (opts.size ? ' adm-modal-' + opts.size : ''),
      role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': titleId, tabindex: '-1'
    }, h('div', { class: 'adm-modal-head' }, h('div', null, titleEl, subEl), closeBtn), body, foot);
    var overlay = h('div', { class: 'adm-overlay', onmousedown: function (e) { if (e.target === overlay) api.close(); } }, dialog);

    api.el = dialog;
    api.body = body;
    api.foot = foot;
    api.setTitle = function (t) { titleEl.textContent = t; };
    api.setSubtitle = function (t) { subEl.textContent = t || ''; };
    api.setContent = function (node) { body.textContent = ''; append(body, node); icons(); };
    api.setActions = function (nodes) { foot.textContent = ''; append(foot, nodes); foot.hidden = !foot.childNodes.length; icons(); };
    api.close = function () {
      var idx = modalStack.indexOf(api);
      if (idx === -1) return;
      modalStack.splice(idx, 1);
      overlay.remove();
      setModalFocus();
      if (!modalStack.length) document.body.style.overflow = '';
      if (prevFocus && typeof prevFocus.focus === 'function') prevFocus.focus();
      if (typeof opts.onClose === 'function') opts.onClose();
    };

    if (opts.content) api.setContent(opts.content);
    if (opts.actions) api.setActions(opts.actions); else foot.hidden = true;

    document.body.appendChild(overlay);
    document.body.style.overflow = 'hidden';
    modalStack.push(api);
    setModalFocus();
    icons();
    dialog.focus();
    return api;
  }

  document.addEventListener('keydown', function (e) {
    var top = modalStack[modalStack.length - 1];
    if (!top) return;
    if (e.key === 'Escape') { e.preventDefault(); top.close(); return; }
    if (e.key !== 'Tab') return;
    var focusable = top.el.querySelectorAll('a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])');
    if (!focusable.length) { e.preventDefault(); return; }
    var first = focusable[0], last = focusable[focusable.length - 1];
    if (e.shiftKey && (document.activeElement === first || document.activeElement === top.el)) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });

  // Resolves { confirmed: boolean, reason?: string }
  function confirmDialog(o) {
    return new Promise(function (resolve) {
      var done = false;
      var tone = o.tone || 'primary';
      var textarea = o.reason ? h('textarea', { class: 'adm-textarea', id: 'admConfirmReason', maxlength: '500', placeholder: o.reasonPlaceholder || '' }) : null;
      var err = h('p', { class: 'adm-form-error', role: 'alert' });
      var content = [h('p', { style: 'margin:0 0 14px' }, o.message || '')];
      if (textarea) content.push(h('label', { class: 'adm-form-label', for: 'admConfirmReason' }, o.reasonLabel || 'Reason'), textarea, err);

      var confirmBtn = h('button', { class: 'adm-btn adm-btn-' + tone, type: 'button' }, o.confirmLabel || 'Confirm');
      var cancelBtn = h('button', { class: 'adm-btn adm-btn-ghost', type: 'button' }, 'Cancel');
      var m = openModal({
        title: o.title || 'Are you sure?',
        content: content,
        actions: [cancelBtn, confirmBtn],
        onClose: function () { if (!done) { done = true; resolve({ confirmed: false }); } }
      });
      cancelBtn.addEventListener('click', function () { m.close(); });
      confirmBtn.addEventListener('click', function () {
        var reason = textarea ? textarea.value.trim() : '';
        if (textarea && o.reasonRequired !== false && reason.length < (o.minLength || 5)) {
          err.textContent = 'Write a reason of at least ' + (o.minLength || 5) + ' characters so the applicant knows what to fix.';
          textarea.focus();
          return;
        }
        done = true;
        m.close();
        resolve({ confirmed: true, reason: reason });
      });
      (textarea || confirmBtn).focus();
    });
  }

  /* ------------------------------------------------------------------ */
  /* Sidebar badge counts                                                */
  /* ------------------------------------------------------------------ */

  function setBadge(type, n) {
    var counts = store.sget('adm.badges', {});
    counts[type] = n;
    store.sset('adm.badges', counts);
    paintBadge(type, n);
  }
  function paintBadge(type, n) {
    document.querySelectorAll('[data-badge="' + type + '"]').forEach(function (el) {
      el.textContent = n > 99 ? '99+' : String(n);
      el.hidden = !(n > 0);
    });
  }

  // Reuse the table headings as labels when the rows stack on small screens.
  function labelRows(table) {
    var labels = Array.from(table.tHead.rows[0].cells, cell => cell.textContent);
    for (const row of table.tBodies[0].rows) {
      Array.from(row.cells).forEach(function (cell, index) {
        if (labels[index]) cell.dataset.label = labels[index];
        if (['Name', 'Email', 'Subject', 'Target', 'Action'].includes(labels[index])) cell.dataset.wide = '';
      });
    }
  }

  function applicationList(data) {
    if (!data || data.success === false) return null;
    var rows = Array.isArray(data) ? data : data.applications || data.data || data.items;
    return Array.isArray(rows) ? rows : null;
  }

  var searchListeners = [];
  function onSearch(callback) {
    if (typeof callback === 'function') searchListeners.push(callback);
  }

  /* ------------------------------------------------------------------ */
  /* Notifications                                                       */
  /* ------------------------------------------------------------------ */

  var NKEY = 'adm.notifs';
  var notifs = store.sget(NKEY, []);

  function unreadCount() { return notifs.filter(function (n) { return !n.read; }).length; }
  function saveNotifs() { store.sset(NKEY, notifs); }

  function notifHref(n) {
    var base = n.type === 'driver' ? ROUTES.driver : ROUTES.farmer;
    return n.id ? base + '?open=' + encodeURIComponent(n.id) : base;
  }

  function paintNotifs() {
    var count = $('admNotifCount');
    var list = $('admNotifList');
    var unread = unreadCount();
    if (count) { count.textContent = unread > 99 ? '99+' : String(unread); count.hidden = unread === 0; }
    if (!list) return;
    list.textContent = '';
    $('admNotifRead').hidden = !unread;
    if (!notifs.length) {
      list.appendChild(h('li', { class: 'adm-notif-empty' }, 'No new applications in this session.'));
      return;
    }
    notifs.slice(0, 8).forEach(function (n) {
      list.appendChild(h('li', null,
        h('button', {
          class: 'adm-notif-item' + (n.read ? '' : ' is-unread'), type: 'button',
          onclick: function () { n.read = true; saveNotifs(); window.location.href = notifHref(n); }
        },
          h('span', { class: 'adm-notif-dot' }),
          h('span', { class: 'adm-notif-body' },
            h('strong', null, n.title),
            h('span', null, (n.name ? n.name + ' · ' : '') + relTime(n.at))
          )
        )
      ));
    });
  }

  function pushNotification(n) {
    n.at = n.at || new Date().toISOString();
    n.read = false;
    notifs.unshift(n);
    notifs = notifs.slice(0, 30);
    saveNotifs();
    paintNotifs();
    document.dispatchEvent(new CustomEvent('adm:notification', { detail: n }));
    toast(n.title + (n.name ? ': ' + n.name : ''), 'info');
  }

  UI.getNotifications = function () { return notifs.slice(); };
  UI.notifHref = notifHref;

  /* ------------------------------------------------------------------ */
  /* Socket.IO                                                           */
  /* ------------------------------------------------------------------ */

  function setSocketState(text) { var el = $('admSocketState'); if (el) el.textContent = 'Live updates ' + text; }

  function connectSocket() {
    if (typeof window.io !== 'function') { setSocketState('not available'); return; }
    var socket;
    try { socket = window.io({ withCredentials: true }); } catch (e) { setSocketState('not available'); return; }

    socket.on('connect', function () { setSocketState('connected'); });
    socket.on('disconnect', function () { setSocketState('reconnecting'); });
    socket.on('connect_error', function () { setSocketState('not connected'); });

    // Preferred, privacy-safe event.
    socket.on('newApplication', function (p) {
      if (!p || typeof p !== 'object') return;
      var type = p.type === 'driver' ? 'driver' : 'farmer';
      pushNotification({
        type: type,
        id: typeof p.id === 'string' ? p.id : '',
        name: typeof p.name === 'string' ? p.name.slice(0, 80) : '',
        title: 'New ' + type + ' verification application',
        at: typeof p.submittedAt === 'string' ? p.submittedAt : undefined
      });
      document.dispatchEvent(new CustomEvent('adm:new-application', { detail: { type: type, id: p.id } }));
    });

    // Your current backend: io.emit("message", await getApplication()).
    socket.on('message', function (payload) {
      if (!Array.isArray(payload) || !payload.length) return;
      var last = payload[payload.length - 1] || {};
      pushNotification({
        type: 'farmer',
        id: last._id ? String(last._id) : '',
        name: typeof last.fullName === 'string' ? last.fullName.slice(0, 80) : '',
        title: 'New farmer verification application'
      });
      document.dispatchEvent(new CustomEvent('adm:applications', { detail: payload }));
    });
  }

  /* ------------------------------------------------------------------ */
  /* Sidebar, dropdowns, logout                                          */
  /* ------------------------------------------------------------------ */

  function initSidebar() {
    const app = $('admApp'), sidebar = $('admSidebar'), menu = $('admMenuBtn');
    const scrim = $('admScrim'), close = $('admCloseMenu');
    const bottom = document.querySelector('.mobile-bottom-nav');
    const more = bottom.querySelector('a[href="/biharikisan/admin/users"]');
    const desktop = matchMedia('(min-width: 1024px)');
    let previous;

    function showDrawer(open) {
      app.classList.toggle('adm-open', open);
      scrim.hidden = !open;
      sidebar.inert = !desktop.matches && !open;
      app.querySelector('.adm-main').inert = open;
      bottom.inert = open;
      menu.setAttribute('aria-expanded', String(desktop.matches ? !app.classList.contains('adm-collapsed') : open));
      more.setAttribute('aria-expanded', String(open));
      if (open) close.focus();
      else if (previous) {
        previous.focus({ preventScroll: true });
        previous = null;
      }
    }
    function syncWidth() {
      app.classList.toggle('adm-collapsed', desktop.matches && store.get('adm.collapsed', '0') === '1');
      showDrawer(false);
    }
    function toggle(e) {
      e.preventDefault();
      if (desktop.matches) {
        const collapsed = app.classList.toggle('adm-collapsed');
        store.set('adm.collapsed', collapsed ? '1' : '0');
        menu.setAttribute('aria-expanded', String(!collapsed));
        return;
      }
      previous = e.currentTarget;
      showDrawer(true);
    }
    more.setAttribute('aria-controls', 'admSidebar');
    more.setAttribute('role', 'button');
    more.addEventListener('keydown', e => { if (e.key === ' ') toggle(e); });
    more.addEventListener('click', toggle);
    menu.addEventListener('click', toggle);
    close.addEventListener('click', () => showDrawer(false));
    scrim.addEventListener('click', () => showDrawer(false));
    desktop.addEventListener('change', syncWidth);
    document.addEventListener('keydown', e => {
      if (scrim.hidden) return;
      if (e.key === 'Escape') showDrawer(false);
      if (e.key === 'Tab' && e.target === (e.shiftKey ? close : $('admLogout'))) {
        e.preventDefault();
        (e.shiftKey ? $('admLogout') : close).focus();
      }
    });
    syncWidth();
  }

  function initDropdown(wrapId, btnId, menuId) {
    var wrap = $(wrapId), btn = $(btnId), menu = $(menuId);
    if (!wrap || !btn || !menu) return;
    function close() { menu.hidden = true; btn.setAttribute('aria-expanded', 'false'); }
    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      var willOpen = menu.hidden;
      document.querySelectorAll('.adm-dropdown').forEach(function (item) {
        item.querySelector('.adm-menu').hidden = true;
        item.querySelector('button').setAttribute('aria-expanded', 'false');
      });
      menu.hidden = !willOpen;
      btn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
      if (willOpen && menuId === 'admNotifMenu') paintNotifs();
    });
    ['click','focusin'].forEach(type => document.addEventListener(type, e => {
      if (!menu.hidden && !wrap.contains(e.target)) close();
    }));
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !menu.hidden) { close(); btn.focus(); } });
  }

  function logout(e) {
    if (e) e.preventDefault();
    const finish = BkLoading.start(e.currentTarget);
    if (!finish) return;
    fetchJSON(ROUTES.logoutApi).then(function (r) {
      if (r.ok && r.data && r.data.success) window.location.href = ROUTES.afterLogout;
      else toast(describeFailure(r, ROUTES.logoutApi), 'error');
    }).finally(finish);
  }

  /* ------------------------------------------------------------------ */
  /* Boot                                                                */
  /* ------------------------------------------------------------------ */

  Object.assign(UI, {
    h: h, icon: icon, icons: icons, store: store, toast: toast, fetchJSON: fetchJSON, describeFailure: describeFailure,
    fmtDate: fmtDate, fmtDateTime: fmtDateTime, relTime: relTime, shortId: shortId, maskMobile: maskMobile,
    maskAadhar: maskAadhar, safeUrl: safeUrl, humanize: humanize, initials: initials, pageSize: pageSize,
    openModal: openModal, confirm: confirmDialog, setBadge: setBadge,
    labelRows: labelRows, applicationList: applicationList, onSearch: onSearch
  });

  function boot() {
    var counts = store.sget('adm.badges', {});
    Object.keys(counts).forEach(function (k) { paintBadge(k, counts[k]); });

    initSidebar();
    initDropdown('admNotifWrap', 'admNotifBtn', 'admNotifMenu');
    initDropdown('admProfileWrap', 'admProfileBtn', 'admProfileMenu');

    var readAll = $('admNotifRead');
    if (readAll) readAll.addEventListener('click', function () { notifs.forEach(function (n) { n.read = true; }); saveNotifs(); paintNotifs(); document.dispatchEvent(new Event("adm:read")); });

    var lo = $('admLogout'), lo2 = $('admLogoutMenu');
    if (lo) lo.addEventListener('click', logout);
    if (lo2) lo2.addEventListener('click', logout);

    var search = $('admGlobalSearch'), timer;
    if (search) search.addEventListener('input', function () {
      clearTimeout(timer);
      timer = setTimeout(function () {
        searchListeners.forEach(function (callback) { callback(search.value); });
      }, 150);
    });

    paintNotifs();
    connectSocket();
    icons();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();

/*
  Shared verification list + detail engine. farmerVerification.js and
  driverVerification.js only pass a config to AdminVerification.init().

  Expected API shape (adapt the endpoints in the config, not this file):
    GET   list            -> [ ...apps ]  or  { applications | data | items: [ ...apps ] }
    GET   detail(id)      -> app          or  { application | data: app }
    PATCH approve(id)     -> { success: true }
    PATCH reject(id)      body { reason }  -> { success: true }
  An app is read with these fields (all optional except an id):
    _id, fullName, email, mobileNo, address, gender, aadharNo, farmOwnership,
    status ("pending" | "approved" | "rejected", defaults to pending),
    createdAt, decidedAt, rejectionReason, plus document URLs.
*/
(function () {
  'use strict';
  var UI = window.AdminUI;
  var h = UI.h, icon = UI.icon;
  var $ = function (id) { return document.getElementById(id); };

  var STATUS_LABEL = { pending: 'Pending', approved: 'Approved', accepted: 'Approved', rejected: 'Rejected' };
  var NON_DOC_KEYS = ['_id', 'id', 'sellerId', 'driverId', '__v', 'email', 'profileImage'];

  function formatAddress(a) {
    if (!a) return '';
    if (typeof a === 'string') return a;
    if (typeof a === 'object') {
      return ['village', 'district', 'state', 'pincode'].map(function (k) { return a[k]; }).filter(Boolean).join(', ');
    }
    return '';
  }

  function normalize(raw) {
    raw = raw || {};
    var status = String(raw.status || 'pending').toLowerCase();
    if (status === 'accepted') status = 'approved';
    if (!STATUS_LABEL[status]) status = 'pending';
    return {
      id: String(raw._id || raw.id || raw.applicationId || ''),
      raw: raw,
      name: raw.fullName || raw.name || 'Unnamed applicant',
      email: raw.email || '',
      mobile: raw.mobileNo || raw.mobile || '',
      type: raw.farmOwnership || raw.farmOwnerShip || raw.vehicleType || raw.ownership || '',
      status: status,
      createdAt: raw.createdAt || raw.submittedAt || null,
      decidedAt: raw.decidedAt || raw.verifiedAt || null,
      reason: raw.rejectionReason || raw.reason || ''
    };
  }

  function extractList(data) {
    if (Array.isArray(data)) return data;
    if (data && typeof data === 'object') {
      return data.applications || data.data || data.items || [];
    }
    return [];
  }

  function init(cfg) {
    var els = {
      tbody: $('avTbody'), tableWrap: $('avTableWrap'), state: $('avState'),
      search: $('avSearch'), status: $('avStatus'), from: $('avFrom'), to: $('avTo'), refresh: $('avRefresh'),
        pager: $('avPager'), pagerInfo: $('avPagerInfo'), pagerBtns: $('avPagerBtns'), chips: $('avChips'),
        dates: $('avDates'), range: $('avRange'), resetDates: $('avResetDates')
    };
    var dateToggle = $('avDates');
    var dateRange = $('avRange');
    var dateReset = $('avResetDates');
    var S = {
      items: [], loading: false, error: '', page: 1, pageSize: UI.pageSize(),
      q: '', status: 'all', from: '', to: '', detailId: null, detail: null
    };
    if (dateToggle && dateRange) dateToggle.addEventListener('click', function () {
      dateRange.hidden = !dateRange.hidden;
      dateToggle.setAttribute('aria-expanded', String(!dateRange.hidden));
    });
    if (dateReset) dateReset.addEventListener('click', function () {
      els.from.value = '';
      els.to.value = '';
      S.from = '';
      S.to = '';
      resetPage();
    });

    /* ---------------- data ---------------- */

    function load() {
      if (!S.initialized) { S.initialized = true; S.loading = true; render(); }
      S.error = '';
      return UI.fetchJSON(cfg.endpoints.list).then(function (r) {
        S.loading = false;
        if (!r.ok) { S.items = []; S.error = UI.describeFailure(r, cfg.endpoints.list); }
        else S.items = extractList(r.data).map(normalize);
        sortItems();
        render();
        publishCounts();
      });
    }

    function sortItems() {
      var hasDates = S.items.some(function (i) { return i.createdAt; });
      if (hasDates) S.items.sort(function (a, b) { return new Date(b.createdAt || 0) - new Date(a.createdAt || 0); });
      else S.items.reverse(); // no dates: newest is last in the database order
    }

    function counts() {
      var c = { all: S.items.length, pending: 0, approved: 0, rejected: 0 };
      S.items.forEach(function (i) { c[i.status]++; });
      return c;
    }

    function publishCounts() { UI.setBadge(cfg.type, counts().pending); }

    function filtered() {
      var q = S.q.trim().toLowerCase();
      var from = S.from ? new Date(S.from + 'T00:00:00') : null;
      var to = S.to ? new Date(S.to + 'T23:59:59') : null;
      return S.items.filter(function (i) {
        if (S.status !== 'all' && i.status !== S.status) return false;
        if (q) {
          var hay = [i.name, i.email, i.mobile, i.id, UI.shortId(i.id)].join(' ').toLowerCase();
          if (hay.indexOf(q) === -1) return false;
        }
        if (from || to) {
          if (!i.createdAt) return false;
          var d = new Date(i.createdAt);
          if (from && d < from) return false;
          if (to && d > to) return false;
        }
        return true;
      });
    }

    /* ---------------- list rendering ---------------- */

    function badge(status) {
      return h('span', { class: 'adm-badge adm-badge-' + status }, STATUS_LABEL[status]);
    }

    function setState(node) {
      els.state.textContent = '';
      if (node) { els.state.appendChild(node); els.state.hidden = false; UI.icons(); }
      else els.state.hidden = true;
    }

    function stateBlock(iconName, title, text, extra, isError) {
      var wrap = h('div', { class: 'adm-state' + (isError ? ' adm-state-error' : '') }, icon(iconName), h('h3', null, title), h('p', null, text));
      if (extra) wrap.appendChild(extra);
      return wrap;
    }

    function render() {
      var c = counts();
      $('avCountAll').textContent = c.all;
      $('avCountPending').textContent = c.pending;
      $('avCountApproved').textContent = c.approved;
      $('avCountRejected').textContent = c.rejected;
      els.chips.querySelectorAll('.av-chip').forEach(function (button) {
        const selected = button.dataset.status === S.status;
        button.classList.toggle('is-active', selected);
        button.setAttribute('aria-pressed', String(selected));
      });

      els.tbody.textContent = '';
      els.pager.hidden = true;

      if (S.loading) {
        els.tableWrap.hidden = false;
        for (var i = 0; i < 4; i++) {
          var tr = h('tr', { class: 'av-skel-row' });
          for (var j = 0; j < 8; j++) tr.appendChild(h('td', null, h('div', { class: 'adm-skel', style: 'width:' + (50 + ((i + j) % 4) * 12) + '%' })));
          els.tbody.appendChild(tr);
        }
        setState(null);
        return;
      }

      if (S.error) {
        els.tableWrap.hidden = true;
        var retry = h('button', { class: 'adm-btn adm-btn-ghost adm-btn-sm', type: 'button', onclick: e => BkLoading.run(e.currentTarget, 'Retrying...', load) }, icon('refresh-cw'), 'Try again');
        setState(stateBlock('triangle-alert', 'Could not load ' + cfg.label + ' applications', S.error, retry, true));
        return;
      }

      var rows = filtered();
      if (!rows.length) {
        els.tableWrap.hidden = true;
        var anyFilter = S.q || S.status !== 'all' || S.from || S.to;
        setState(stateBlock('inbox', anyFilter ? 'No applications match these filters' : 'No ' + cfg.label + ' applications yet',
          anyFilter ? 'Clear the search or change the status and dates.' : 'New applications appear here as soon as they are submitted.'));
        return;
      }

      setState(null);
      els.tableWrap.hidden = false;

      var pages = Math.max(1, Math.ceil(rows.length / S.pageSize));
      if (S.page > pages) S.page = pages;
      var start = (S.page - 1) * S.pageSize;
      var pageRows = rows.slice(start, start + S.pageSize);

      pageRows.forEach(function (it) {
        els.tbody.appendChild(h('tr', null,
          h('td', { class: 'adm-cell-id' }, UI.shortId(it.id)),
          h('td', null, h('div', { class: 'adm-cell-person' }, h('span', { class: 'adm-avatar', 'aria-hidden': 'true' }, UI.initials(it.name)), h('strong', null, it.name))),
          h('td', null, it.email || '—'),
          h('td', { class: 'adm-cell-num' }, UI.maskMobile(it.mobile)),
          h('td', null, it.type || '—'),
          h('td', { class: 'adm-cell-num' }, UI.fmtDate(it.createdAt)),
          h('td', null, badge(it.status)),
          h('td', { class: 'adm-cell-actions' },
            h('button', { class: 'adm-btn adm-btn-ghost adm-btn-sm', type: 'button', 'aria-label': 'View ' + it.name, onclick: function () { openDetail(it.id); } }, icon('eye'), 'View'))
        ));
      });
      UI.labelRows(els.tableWrap.querySelector('table'));
      UI.icons();

      els.pager.hidden = false;
      els.pagerInfo.textContent = 'Showing ' + (start + 1) + '–' + (start + pageRows.length) + ' of ' + rows.length;
      els.pagerBtns.textContent = '';
      els.pagerBtns.appendChild(h('button', { class: 'adm-pager-btn', type: 'button', disabled: S.page === 1, 'aria-label': 'Previous page', onclick: function () { S.page--; render(); } }, 'Prev'));
      var first = Math.max(1, S.page - 2), last = Math.min(pages, first + 4);
      first = Math.max(1, last - 4);
      for (var p = first; p <= last; p++) {
        (function (n) {
          els.pagerBtns.appendChild(h('button', {
            class: 'adm-pager-btn' + (n === S.page ? ' is-current' : ''), type: 'button',
            'aria-current': n === S.page ? 'page' : null, onclick: function () { S.page = n; render(); }
          }, String(n)));
        })(p);
      }
      els.pagerBtns.appendChild(h('button', { class: 'adm-pager-btn', type: 'button', disabled: S.page === pages, 'aria-label': 'Next page', onclick: function () { S.page++; render(); } }, 'Next'));
    }

    /* ---------------- detail ---------------- */

    var modal = null;

    function docList(raw) {
      if (cfg.docFields && cfg.docFields.length) {
        return cfg.docFields.map(function (d) {
          var value = d.key.split('.').reduce(function (current, key) {
            return current && current[key];
          }, raw);
          return { key: d.key, label: d.label, url: value };
        });
      }
      // Fall back to any top-level field whose value is a link.
      return Object.keys(raw).filter(function (k) {
        return NON_DOC_KEYS.indexOf(k) === -1 && typeof raw[k] === 'string' && /^https?:\/\//i.test(raw[k]);
      }).map(function (k) { return { key: k, label: UI.humanize(k), url: raw[k] }; });
    }

    function isPdf(url) { return /\.pdf($|\?)/i.test(url); }

    function openLightbox(label, url) {
      var link = h('a', { class: 'adm-btn adm-btn-ghost adm-btn-sm', href: url, target: '_blank', rel: 'noopener noreferrer' }, icon('external-link'), 'Open in new tab');
      var img = h('img', { src: url, alt: label });
      UI.openModal({ title: label, size: 'lg', content: h('div', { class: 'av-lightbox' }, img, link) });
    }

    function docCard(d) {
      var url = UI.safeUrl(d.url);
      if (!url) {
        return h('div', { class: 'av-doc' },
          h('div', { class: 'av-doc-thumb', style: 'cursor:default' }, icon('file-x')),
          h('div', { class: 'av-doc-meta' }, h('strong', null, d.label), h('span', { class: 'av-doc-missing' }, 'Not provided')));
      }
      var pdf = isPdf(url);
      var thumb = pdf
        ? h('a', { class: 'av-doc-thumb', href: url, target: '_blank', rel: 'noopener noreferrer', 'aria-label': 'Open ' + d.label + ' as PDF' }, icon('file-text'))
        : h('button', { class: 'av-doc-thumb', type: 'button', 'aria-label': 'View ' + d.label, onclick: function () { openLightbox(d.label, url); } },
            h('img', { src: url, alt: d.label, loading: 'lazy' }));
      return h('div', { class: 'av-doc' }, thumb,
        h('div', { class: 'av-doc-meta' }, h('strong', null, d.label),
          h('div', { class: 'av-doc-actions' },
            pdf
              ? h('a', { class: 'adm-btn adm-btn-ghost adm-btn-sm', href: url, target: '_blank', rel: 'noopener noreferrer' }, 'View document')
              : h('button', { class: 'adm-btn adm-btn-ghost adm-btn-sm', type: 'button', onclick: function () { openLightbox(d.label, url); } }, 'View document'))));
    }

    function field(label, valueNode) { return h('div', null, h('dt', null, label), h('dd', null, valueNode)); }

    function aadhaarField(raw) {
      var shown = false;
      var text = h('span', null, UI.maskAadhar(raw.aadharNo, false));
      var btn = h('button', { class: 'av-reveal', type: 'button' }, icon('eye'), 'Show');
      btn.addEventListener('click', function () {
        shown = !shown;
        text.textContent = UI.maskAadhar(raw.aadharNo, shown);
        btn.textContent = '';
        btn.appendChild(icon(shown ? 'eye-off' : 'eye'));
        btn.appendChild(document.createTextNode(shown ? 'Hide' : 'Show'));
        UI.icons();
      });
      return field('Aadhaar number', [text, raw.aadharNo ? btn : null]);
    }

    function detailContent(it, note) {
      var raw = it.raw;
      var nodes = [];
      if (note) nodes.push(h('div', { class: 'adm-note' }, icon('info'), h('span', null, note)));

      nodes.push(h('div', { class: 'av-detail-top' },
        h('span', { class: 'av-detail-id' }, 'Application ' + UI.shortId(it.id) + ' · submitted ' + UI.fmtDate(it.createdAt)),
        badge(it.status)));

      nodes.push(h('section', { class: 'av-section' }, h('h3', null, 'Personal information'),
        h('dl', { class: 'av-fields' },
          field('Full name', it.name),
          field('Email', it.email || '—'),
          field('Mobile number', it.mobile ? String(it.mobile) : '—'),
          field('Address', formatAddress(raw.address) || '—'),
          field('Gender', raw.gender || '—'))));

      var farmFields = [
        field(cfg.type === 'farmer' ? 'Farm ownership' : 'Vehicle / licence type', it.type || '—')
      ];
      if (cfg.type === 'farmer') farmFields.push(aadhaarField(raw));
      if (cfg.type === 'driver') {
        farmFields.push(field('Driving licence number', raw.drivingLicense && raw.drivingLicense.licenseNumber || '—'));
        farmFields.push(field('Landmark', raw.landMark || '—'));
      }
      farmFields.push(field('Submitted on', UI.fmtDate(it.createdAt)), field('Current status', STATUS_LABEL[it.status]));
      nodes.push(h('section', { class: 'av-section' }, h('h3', null, cfg.type === 'farmer' ? 'Farm information' : 'Driver information'), h('dl', { class: 'av-fields' }, farmFields)));

      var docs = docList(raw);
      nodes.push(h('section', { class: 'av-section' }, h('h3', null, 'Uploaded documents'),
        docs.length ? h('div', { class: 'av-docs' }, docs.map(docCard)) : h('p', { class: 'adm-muted', style: 'margin:0' }, 'No documents came back with this application.')));

      if (it.status === 'approved') nodes.push(h('div', { class: 'av-decision av-decision-approved' }, icon('badge-check'), h('p', null, 'Approved' + (it.decidedAt ? ' on ' + UI.fmtDate(it.decidedAt) : '') + '.')));
      if (it.status === 'rejected') nodes.push(h('div', { class: 'av-decision av-decision-rejected' }, icon('circle-x'),
        h('p', null, 'Rejected' + (it.decidedAt ? ' on ' + UI.fmtDate(it.decidedAt) : '') + (it.reason ? '. Reason sent to the applicant: ' + it.reason : '.'))));

      return h('div', { class: 'av-detail' }, nodes);
    }

    function renderDetail(note) {
      if (!modal || !S.detail) return;
      var it = S.detail;
      modal.setTitle(it.name);
      modal.setSubtitle(UI.shortId(it.id) + ' · ' + cfg.label + ' application');
      modal.setContent(detailContent(it, note));

      var actions = [
        h('button', { class: 'adm-btn adm-btn-ghost adm-spacer', type: 'button', onclick: e => BkLoading.run(e.currentTarget, 'Refreshing...', () => refreshDetail()) }, icon('refresh-cw'), 'Refresh')
      ];
      if (it.status === 'pending') {
        actions.push(
          h('button', { class: 'adm-btn adm-btn-danger-ghost', type: 'button', onclick: e => decide('reject', e.currentTarget) }, icon('x'), 'Reject application'),
          h('button', { class: 'adm-btn adm-btn-success', type: 'button', onclick: e => decide('approve', e.currentTarget) }, icon('check'), 'Approve application')
        );
      }
      actions.push(h('button', { class: 'adm-btn adm-btn-ghost', type: 'button', onclick: function () { modal.close(); } }, 'Close'));
      modal.setActions(actions);
    }

    function openDetail(id) {
      var base = S.items.filter(function (i) { return i.id === id; })[0];
      if (!base) { UI.toast('That application is not in the list. Refresh and try again.', 'error'); return; }
      S.detailId = id; S.detail = base;
      modal = UI.openModal({ title: base.name, size: 'lg', onClose: function () { modal = null; S.detailId = null; S.detail = null; } });
      renderDetail();
      refreshDetail(true);
    }

    function refreshDetail(quiet) {
      if (!S.detailId) return Promise.resolve();
      var id = S.detailId;
      return UI.fetchJSON(cfg.endpoints.detail(id)).then(function (r) {
        if (S.detailId !== id) return;
        if (r.ok && r.data) {
          var raw = r.data.application || r.data.data || r.data;
          if (raw && typeof raw === 'object' && !Array.isArray(raw)) { S.detail = normalize(raw); renderDetail(); if (!quiet) UI.toast('Application refreshed', 'success'); return; }
        }
        // Detail route missing or unreadable: keep the data we already have, and say so.
        renderDetail('Showing the data from the list. ' + UI.describeFailure(r, cfg.endpoints.detail(':id')));
      });
    }

    function decide(action, button) {
      if (S.deciding) return;
      var it = S.detail;
      if (!it) return;
      var isApprove = action === 'approve';
      UI.confirm(isApprove ? {
        title: 'Approve this application?',
        message: 'Approve ' + it.name + '’s ' + cfg.label + ' application. They will be told it was approved.',
        confirmLabel: 'Approve', tone: 'success'
      } : {
        title: 'Reject this application?',
        message: 'Reject ' + it.name + '’s ' + cfg.label + ' application. They can fix the problem and apply again.',
        confirmLabel: 'Reject application', tone: 'danger', reason: true, reasonLabel: 'Reason for rejection',
        reasonPlaceholder: 'For example: the Aadhaar photo is blurred, please upload a clear one.'
      }).then(function (c) {
        if (!c.confirmed || S.deciding) return;
        const finish = BkLoading.start(button, isApprove ? 'Approving...' : 'Rejecting...');
        if (!finish) return;
        S.deciding = true;
        var endpoint = isApprove ? cfg.endpoints.approve(it.id) : cfg.endpoints.reject(it.id);
        return UI.fetchJSON(endpoint, { method: 'PATCH', body: isApprove ? undefined : { reason: c.reason } }).then(function (r) {
          if (!(r.ok && (!r.data || r.data.success !== false))) {
            UI.toast(UI.describeFailure(r, endpoint) + ' Nothing was changed.', 'error');
            return;
          }
          UI.toast(isApprove ? 'Application approved' : 'Application rejected', 'success');
          return load().then(function () {
            var fresh = S.items.filter(function (i) { return i.id === it.id; })[0];
            if (fresh && S.detailId === it.id) { S.detail = fresh; renderDetail(); refreshDetail(true); }
          });
        }).finally(() => { S.deciding = false; finish(); });
      });
    }

    /* ---------------- events ---------------- */

    function resetPage() { S.page = 1; render(); }

    els.search.addEventListener('input', function () { S.q = els.search.value; resetPage(); });
    els.status.addEventListener('change', function () { S.status = els.status.value; resetPage(); });
    els.from.addEventListener('change', function () { S.from = els.from.value; resetPage(); });
    els.to.addEventListener('change', function () { S.to = els.to.value; resetPage(); });
    if (els.dates) els.dates.addEventListener('click', function () {
      var open = els.range.hidden;
      els.range.hidden = !open;
      els.dates.setAttribute('aria-expanded', String(open));
      if (open) els.from.focus({ preventScroll: true });
    });
    if (els.resetDates) els.resetDates.addEventListener('click', function () {
      els.from.value = '';
      els.to.value = '';
      S.from = '';
      S.to = '';
      resetPage();
    });
    els.refresh.addEventListener('click', () => BkLoading.run(els.refresh, null, load));
    els.chips.addEventListener('click', function (e) {
      var b = e.target.closest('.av-chip');
      if (!b) return;
      S.status = b.dataset.status; els.status.value = S.status; resetPage();
    });
    UI.onSearch(function (v) { els.search.value = v; S.q = v; resetPage(); });

    // Live: a new application arrived over the socket.
    document.addEventListener('adm:applications', function (e) {
      if (cfg.type !== 'farmer') return;
      if (S.error) { // no list endpoint yet: fall back to the socket payload
        S.items = e.detail.map(normalize); S.error = ''; sortItems(); render(); publishCounts();
      } else load();
    });
    document.addEventListener('adm:new-application', function (e) {
      if (e.detail && e.detail.type === cfg.type) load();
    });

    load().then(function () {
      var open = new URLSearchParams(window.location.search).get('open');
      if (open) openDetail(open);
    });
  }

  window.AdminVerification = { init: init };
})();

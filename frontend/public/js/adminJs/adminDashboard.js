/*
  Dashboard overview.

  SAMPLE vs LIVE
  Only two things can be live today, and only if GET /biharikisan/admin/applications
  exists: the pending-farmer count and the verified-farmer count (derived from the
  application list), plus the verification chart and pending list. Everything else
  uses the SAMPLE object below and is tagged "Sample" on screen. Replace a sample
  value by setting live[key] when you have a real endpoint for it.
*/
(function () {
  'use strict';
  var UI = window.AdminUI, h = UI.h, icon = UI.icon, C = window.AdminCharts;
  var $ = function (id) { return document.getElementById(id); };

  var APPLICATIONS_ENDPOINT = '/biharikisan/admin/applications';

  var SAMPLE = {
    totals: {
      totalFarmers: 1284, pendingFarmers: 14, verifiedFarmers: 96,
      totalDrivers: 312, pendingDrivers: 7, totalBuyers: 906,
      totalProducts: 2140, totalOrders: 3875, activeDeliveries: 58, totalTransactions: 3412
    },
    months: ['May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct'],
    registrations: [
      { name: 'Farmers', color: '#2E7D32', values: [42, 58, 71, 90, 112, 138] },
      { name: 'Buyers',  color: '#1565C0', values: [30, 41, 55, 63, 80, 97] },
      { name: 'Drivers', color: '#EF6C00', values: [12, 15, 21, 26, 31, 38] }
    ],
    verification: { pending: 14, approved: 96, rejected: 9 },
    weekdays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    orders: [18, 24, 21, 30, 27, 35, 16],
    pending: [
      { name: 'Sample Farmer A', when: 'Sample date' },
      { name: 'Sample Farmer B', when: 'Sample date' },
      { name: 'Sample Farmer C', when: 'Sample date' }
    ],
    recentUsers: [
      ['Sample Name 1', 'Farmer', 'Sample date'], ['Sample Name 2', 'Buyer', 'Sample date'],
      ['Sample Name 3', 'Driver', 'Sample date'], ['Sample Name 4', 'Farmer', 'Sample date']
    ],
    recentOrders: [
      ['ORD-SAMPLE-1', 'Sample Buyer', 'Wheat', '₹ 12,000', 'pending'],
      ['ORD-SAMPLE-2', 'Sample Buyer', 'Potato', '₹ 8,400', 'completed'],
      ['ORD-SAMPLE-3', 'Sample Buyer', 'Onion', '₹ 5,250', 'delivered']
    ],
    feed: [
      'Sample: a farmer application was approved',
      'Sample: a new buyer registered',
      'Sample: a delivery was marked delivered'
    ]
  };

  var live = {};   // filled from real responses
  var CARDS = [
    ['totalFarmers', 'Total farmers', 'sprout'], ['pendingFarmers', 'Pending farmer applications', 'clock', true],
    ['verifiedFarmers', 'Verified farmers', 'badge-check'], ['totalDrivers', 'Total drivers', 'truck'],
    ['pendingDrivers', 'Pending driver verifications', 'clock', true], ['totalBuyers', 'Total buyers', 'shopping-bag'],
    ['totalProducts', 'Total products', 'package'], ['totalOrders', 'Total orders', 'clipboard-list'],
    ['activeDeliveries', 'Active deliveries', 'map-pin'], ['totalTransactions', 'Total transactions', 'wallet']
  ];

  function fmtNum(n) { return Number(n).toLocaleString('en-IN'); }

  function renderCards() {
    var wrap = $('ovStats');
    wrap.textContent = '';
    CARDS.forEach(function (c) {
      var isLive = live[c[0]] != null;
      var value = isLive ? live[c[0]] : SAMPLE.totals[c[0]];
      wrap.appendChild(h('div', { class: 'ov-stat' + (c[3] ? ' is-attn' : '') },
        h('div', { class: 'ov-stat-top' },
          h('span', { class: 'ov-stat-icon', 'aria-hidden': 'true' }, icon(c[2])),
          h('span', { class: 'adm-tag ' + (isLive ? 'adm-tag-live' : 'adm-tag-sample') }, isLive ? 'Live' : 'Sample')),
        h('div', { class: 'ov-stat-value' }, fmtNum(value)),
        h('div', { class: 'ov-stat-label' }, c[1])));
    });
    UI.icons();
  }

  function renderRegistrations() {
    C.line($('ovRegChart'), { labels: SAMPLE.months, series: SAMPLE.registrations, label: 'Sample user registrations per month, by role' });
    var lg = $('ovRegLegend');
    lg.textContent = '';
    SAMPLE.registrations.forEach(function (s) {
      lg.appendChild(h('span', null, h('i', { class: 'ov-swatch', style: 'background:' + s.color }), s.name));
    });
  }

  function renderVerification() {
    var v = live.verification || SAMPLE.verification;
    var segs = [
      { label: 'Pending', value: v.pending, color: '#F59E0B' },
      { label: 'Approved', value: v.approved, color: '#2E7D32' },
      { label: 'Rejected', value: v.rejected, color: '#DC2626' }
    ];
    C.donut($('ovVerifChart'), { segments: segs, center: 'applications', label: 'Farmer verification status' });
    var ul = $('ovVerifLegend');
    ul.textContent = '';
    segs.forEach(function (s) {
      ul.appendChild(h('li', null, h('span', null, h('i', { class: 'ov-swatch', style: 'background:' + s.color }), s.label), h('b', null, String(s.value))));
    });
    var tag = $('ovVerifTag');
    tag.className = 'adm-tag ' + (live.verification ? 'adm-tag-live' : 'adm-tag-sample');
    tag.textContent = live.verification ? 'Live' : 'Sample';
  }

  function renderOrders() {
    C.bars($('ovOrderChart'), { labels: SAMPLE.weekdays, values: SAMPLE.orders, color: '#6D28D9', label: 'Sample orders per weekday' });
  }

  function table(el, head, rows, badgeCol) {
    el.textContent = '';
    el.appendChild(h('thead', null, h('tr', null, head.map(function (t) { return h('th', { scope: 'col' }, t); }))));
    el.appendChild(h('tbody', null, rows.map(function (r) {
      return h('tr', null, r.map(function (cell, i) {
        if (i === badgeCol) return h('td', null, h('span', { class: 'adm-badge adm-badge-' + cell }, cell.charAt(0).toUpperCase() + cell.slice(1)));
        return h('td', { class: i === 0 ? 'adm-cell-id' : '' }, cell);
      }));
    })));
  }

  function renderPending() {
    var ul = $('ovPendingList'), tag = $('ovPendingTag');
    ul.textContent = '';
    var items = live.pendingList || SAMPLE.pending.map(function (p) { return { name: p.name, when: p.when }; });
    tag.className = 'adm-tag ' + (live.pendingList ? 'adm-tag-live' : 'adm-tag-sample');
    tag.textContent = live.pendingList ? 'Live' : 'Sample';
    if (!items.length) { ul.appendChild(h('li', { class: 'adm-muted' }, 'Nothing is waiting for review.')); return; }
    items.slice(0, 5).forEach(function (p) {
      var inner = [h('span', { class: 'adm-avatar', 'aria-hidden': 'true' }, UI.initials(p.name)), h('span', null, h('strong', null, p.name), h('small', null, p.when))];
      ul.appendChild(h('li', null, p.id ? h('a', { href: UI.ROUTES.farmer + '?open=' + encodeURIComponent(p.id) }, inner) : h('div', { style: 'display:flex;gap:10px;align-items:center' }, inner)));
    });
  }

  var feedItems = [];
  function renderFeed() {
    var ul = $('ovFeed'), tag = $('ovFeedTag');
    ul.textContent = '';
    var hasLive = feedItems.length > 0;
    tag.className = 'adm-tag ' + (hasLive ? 'adm-tag-live' : 'adm-tag-sample');
    tag.textContent = hasLive ? 'Live' : 'Sample';
    var rows = hasLive ? feedItems : SAMPLE.feed.map(function (t) { return { text: t, when: '' }; });
    rows.slice(0, 6).forEach(function (r) {
      ul.appendChild(h('li', null, h('span', { class: 'ov-feed-dot' }), h('span', null, r.text, r.when ? h('small', null, r.when) : null)));
    });
  }

  function loadApplications() {
    return UI.fetchJSON(APPLICATIONS_ENDPOINT).then(function (r) {
      if (!r.ok) {
        if (!live.verification) { renderVerification(); renderPending(); }
        return;
      }
      var list = Array.isArray(r.data) ? r.data : (r.data && (r.data.applications || r.data.data || r.data.items)) || [];
      var c = { pending: 0, approved: 0, rejected: 0 };
      var pend = [];
      list.forEach(function (a) {
        var st = String((a && a.status) || 'pending').toLowerCase();
        if (c[st] == null) st = 'pending';
        c[st]++;
        if (st === 'pending') pend.push({ id: String(a._id || ''), name: a.fullName || 'Unnamed applicant', when: UI.fmtDate(a.createdAt), t: a.createdAt });
      });
      pend.sort(function (a, b) { return new Date(b.t || 0) - new Date(a.t || 0); });
      live.pendingFarmers = c.pending;
      live.verifiedFarmers = c.approved;
      live.verification = c;
      live.pendingList = pend;
      UI.setBadge('farmer', c.pending);
      renderCards(); renderVerification(); renderPending();
    });
  }

  document.addEventListener('adm:notification', function (e) {
    feedItems.unshift({ text: e.detail.title + (e.detail.name ? ': ' + e.detail.name : ''), when: 'just now' });
    renderFeed();
  });
  document.addEventListener('adm:applications', loadApplications);
  document.addEventListener('adm:new-application', loadApplications);

  renderCards();
  renderRegistrations();
  BkLoading.skeleton($('ovVerifChart'), 'Loading verifications');
  renderOrders();
  const pendingItem = h('li');
  $('ovPendingList').replaceChildren(pendingItem);
  BkLoading.skeleton(pendingItem, 'Loading pending applications');
  renderFeed();
  table($('ovRegTable'), ['Name', 'Role', 'Registered'], SAMPLE.recentUsers);
  table($('ovOrderTable'), ['Order', 'Buyer', 'Crop', 'Amount', 'Status'], SAMPLE.recentOrders, 4);
  UI.icons();
  loadApplications();
})();

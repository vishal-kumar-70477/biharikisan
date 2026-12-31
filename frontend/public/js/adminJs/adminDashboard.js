(() => {
  'use strict';
  const UI = window.AdminUI;
  const { h, icon } = UI;
  const charts = window.AdminCharts;
  const byId = id => document.getElementById(id);
  const sources = {
    farmer: '/biharikisan/admin/applications',
    driver: '/biharikisan/admin/driver-applications'
  };
  const types = Object.keys(sources);
  const labels = { farmer: 'Farmer', driver: 'Driver' };
  const queues = {};
  const versions = {};

  function renderSummary(type, rows) {
    const counts = {
      pending: { label: 'Pending', value: 0, color: '#ab610b' },
      approved: { label: 'Approved', value: 0, color: '#17613e' },
      rejected: { label: 'Rejected', value: 0, color: '#ad3631' }
    };
    queues[type] = [];
    for (const row of rows) {
      let state = String(row.status || 'pending').toLowerCase();
      if (state === 'accepted') state = 'approved';
      if (!Object.hasOwn(counts, state)) state = 'pending';
      counts[state].value++;
      if (state === 'pending') queues[type].push({
        type, id: row._id || row.id, name: row.fullName || row.name || 'Unnamed applicant',
        date: row.createdAt || row.submittedAt
      });
    }
    UI.setBadge(type, counts.pending.value);
    const segments = Object.values(counts);
    const chart = h('div', { class: 'ov-donut' });
    charts.donut(chart, { segments, center: 'Total', label: rows.length + ' ' + type + ' applications' });
    const legend = h('dl', { class: 'ov-status' }, segments.map(s =>
      h('div', null, h('dt', null, h('i', { class: 'ov-swatch', style: 'background:' + s.color }), s.label),
        h('dd', null, s.value.toLocaleString('en-IN')))
    ));
    byId('ov-' + type).replaceChildren(h('div', { class: 'ov-breakdown' }, chart, legend));
  }

  function renderQueue() {
    const root = byId('ovPendingList');
    const rows = types.flatMap(type => queues[type] || []);
    const incomplete = types.some(type => !queues[type]);
    if (!rows.length) {
      root.replaceChildren(h('p', { class: 'adm-muted' }, incomplete
        ? 'The review list is incomplete. Retry the unavailable counts above.'
        : 'No applications are waiting for review.'));
      return;
    }
    rows.sort((a,b) => new Date(b.date || 0) - new Date(a.date || 0));
    const list = h('ul', { class: 'ov-pending' }, rows.slice(0,5).map(item => {
      const link = UI.ROUTES[item.type] + (item.id ? '?open=' + encodeURIComponent(item.id) : '');
      return h('li', null, h('a', { href: link },
        h('span', { class: 'adm-avatar', 'aria-hidden': 'true' }, UI.initials(item.name)),
        h('span', null, h('strong', null, item.name), h('small', null, labels[item.type] + ' · ' + UI.fmtDate(item.date))),
        icon('chevron-right')));
    }));
    root.replaceChildren(list);
    if (incomplete) root.append(h('p', { class: 'adm-muted' }, 'Only available applications are shown.'));
  }

  async function load(type) {
    const version = versions[type] = (versions[type] || 0) + 1;
    const result = await UI.fetchJSON(sources[type]);
    if (versions[type] !== version) return;
    const rows = result.ok && UI.applicationList(result.data);
    if (rows) renderSummary(type, rows);
    else {
      queues[type] = null;
      const retry = h('button', { class: 'adm-btn adm-btn-ghost', type: 'button',
        onclick: event => BkLoading.run(event.currentTarget, 'Retrying', () => load(type)) }, 'Retry');
      byId('ov-' + type).replaceChildren(h('div', { class: 'ov-error', role: 'alert' },
        h('p', { class: 'adm-muted' }, UI.describeFailure(result)), retry));
    }
    if (types.every(key => Object.hasOwn(queues, key))) renderQueue();
    UI.icons();
  }

  function renderFeed() {
    const items = UI.getNotifications().slice(0,5);
    const feed = byId('ovFeed');
    feed.replaceChildren(...items.map(item => h('li', null,
      h('a', { href: UI.notifHref(item) }, h('span', null, item.title,
        h('small', null, [item.name, UI.relTime(item.at)].filter(Boolean).join(' · ')))))));
    if (!items.length) feed.append(h('li', { class: 'adm-muted' }, 'New applications will appear here during this session.'));
  }

  // Examples are confined to the expandable preview, even when a request fails.
  function renderPreview() {
    const series = [
      { name: 'Farmers', color: '#17613e', values: [42,58,71,90,112,138] },
      { name: 'Buyers', color: '#265c87', values: [30,41,55,63,80,97] },
      { name: 'Drivers', color: '#9b570a', values: [12,15,21,26,31,38] }
    ];
    const totals = [['Farmers','1,284'],['Drivers','312'],['Buyers','906'],['Products','2,140'],
      ['Orders','3,875'],['Active deliveries','58'],['Transactions','3,412']];
    byId('ovTotals').replaceChildren(...totals.map(([name,n]) => h('div', null, h('dt', null,name), h('dd',null,n))));
    charts.line(byId('ovRegChart'), { labels: ['May','Jun','Jul','Aug','Sep','Oct'], series, label: 'Sample monthly registrations' });
    byId('ovRegLegend').replaceChildren(...series.map(s =>
      h('span', null, h('i', { class: 'ov-swatch', style: 'background:' + s.color }), s.name)));
    charts.bars(byId('ovOrderChart'), { labels: ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'],
      values: [18,24,21,30,27,35,16], color: '#17613e', label: 'Sample daily orders' });

    function table(id, columns, rows) {
      const el = byId(id);
      el.replaceChildren(h('thead', null, h('tr', null, columns.map(c => h('th', { scope:'col' }, c)))),
        h('tbody', null, rows.map(row => h('tr', null, row.map(value => h('td', null, value))))));
      UI.labelRows(el);
    }
    table('ovRegTable', ['Name','Role','Registered'], [
      ['Meena Kumari','Farmer','22 Oct'], ['Ajay Sinha','Buyer','21 Oct'], ['Ravi Das','Driver','20 Oct']
    ]);
    table('ovOrderTable', ['Order','Buyer','Crop','Amount','Status'], [
      ['BK-1043','Ajay Sinha','Wheat','₹12,000','Pending'], ['BK-1042','Kavita Devi','Potato','₹8,400','Delivered'],
      ['BK-1041','Md Asif','Onion','₹5,250','Delivered']
    ]);
  }

  function refresh() { return Promise.all(types.map(load)); }
  document.addEventListener('adm:notification', renderFeed);
  document.addEventListener('adm:applications', () => load('farmer'));
  document.addEventListener('adm:new-application', event => load(event.detail.type));
  byId('ovRefresh').onclick = event => BkLoading.run(event.currentTarget, 'Refreshing', refresh);
  types.forEach(type => BkLoading.skeleton(byId('ov-' + type), 'Loading ' + type + ' counts', 2));
  BkLoading.skeleton(byId('ovPendingList'), 'Loading applications', 2);
  renderFeed();
  renderPreview();
  refresh();
})();

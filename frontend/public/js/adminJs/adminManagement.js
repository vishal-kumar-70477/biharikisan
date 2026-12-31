/*
  Management pages. The page picks its config from <body data-section="...">.

  Nothing here is invented: each table asks its endpoint for rows and shows an
  honest "integration point" message when the endpoint is missing. Product and
  order columns use the real field names from your products and orders models.
*/
(function () {
  'use strict';
  var UI = window.AdminUI, h = UI.h, icon = UI.icon;
  var $ = function (id) { return document.getElementById(id); };
  var section = document.body.getAttribute('data-section');

  /* column.format: text (default) | date | money | mobile | badge | id */
  var CONFIG = {
    buyers: {
      title: 'Buyers', text: 'Everyone registered as a buyer. Suspend and reactivate only appear if the API supports them.',
      endpoint: '/biharikisan/admin/buyers', statusKey: 'status',
      columns: [['_id', 'Buyer ID', 'id'], ['fullName', 'Name'], ['email', 'Email'], ['mobileNo', 'Mobile', 'mobile'], ['createdAt', 'Registered', 'date'], ['status', 'Status', 'badge']]
    },
    users: {
      title: 'All users', text: 'Farmers, drivers, buyers and admins, as far as your permissions allow.',
      endpoint: '/biharikisan/admin/users', statusKey: 'status',
      columns: [['_id', 'User ID', 'id'], ['fullName', 'Name'], ['email', 'Email'], ['role', 'Role'], ['createdAt', 'Registered', 'date'], ['status', 'Status', 'badge']]
    },
    products: {
      title: 'Products', text: 'Every listed crop. Moderation controls need an API that supports them.',
      endpoint: '/biharikisan/admin/products', statusKey: 'status',
      columns: [['_id', 'Product ID', 'id'], ['productDesc', 'Crop'], ['sellerName', 'Seller'], ['productQuantity', 'Quantity'], ['productPrice', 'Price', 'money'], ['status', 'Status', 'badge']]
    },
    orders: {
      title: 'Orders', text: 'All orders with buyer and seller references.',
      endpoint: '/biharikisan/admin/orders', statusKey: 'orderStatus',
      columns: [['_id', 'Order ID', 'id'], ['quantity', 'Quantity'], ['priceAtOrder', 'Price at order', 'money'], ['totalAmount', 'Total', 'money'], ['deliveryAddress.district', 'District'], ['createdAt', 'Placed', 'date'], ['orderStatus', 'Status', 'badge']]
    },
    deliveries: {
      title: 'Deliveries', text: 'Delivery list, driver assignment and tracking, once a delivery API exists.',
      endpoint: '/biharikisan/admin/deliveries', statusKey: 'status',
      columns: [['_id', 'Delivery ID', 'id'], ['orderId', 'Order'], ['driverName', 'Driver'], ['createdAt', 'Created', 'date'], ['status', 'Status', 'badge']]
    },
    payments: {
      title: 'Transactions', text: 'Payments with their status, amount and date.',
      endpoint: '/biharikisan/admin/payments', statusKey: 'status',
      columns: [['_id', 'Transaction ID', 'id'], ['orderId', 'Order'], ['amount', 'Amount', 'money'], ['createdAt', 'Date', 'date'], ['status', 'Status', 'badge']]
    },
    complaints: {
      title: 'Complaints', text: 'Issues raised by users, with their resolution status.',
      endpoint: '/biharikisan/admin/complaints', statusKey: 'status',
      columns: [['_id', 'Complaint ID', 'id'], ['subject', 'Subject'], ['raisedBy', 'Raised by'], ['createdAt', 'Raised', 'date'], ['status', 'Status', 'badge']]
    },
    'activity-logs': {
      title: 'Activity logs', text: 'Recorded admin actions. Only real records are shown, nothing is generated here.',
      endpoint: '/biharikisan/admin/activity-logs',
      columns: [['createdAt', 'When', 'date'], ['adminName', 'Admin'], ['action', 'Action'], ['target', 'Target']]
    }
  };

  /* ---------------- helpers ---------------- */

  function pick(obj, path) {
    return path.split('.').reduce(function (o, k) { return o == null ? undefined : o[k]; }, obj);
  }

  function cell(value, format) {
    if (value == null || value === '') return h('td', null, '—');
    if (format === 'date') return h('td', { class: 'adm-cell-num' }, UI.fmtDate(value));
    if (format === 'money') return h('td', { class: 'adm-cell-num' }, '₹ ' + Number(value).toLocaleString('en-IN'));
    if (format === 'mobile') return h('td', { class: 'adm-cell-num' }, UI.maskMobile(value));
    if (format === 'id') return h('td', { class: 'adm-cell-id' }, UI.shortId(value));
    if (format === 'badge') {
      var v = String(value).toLowerCase();
      var cls = /^(pending|approved|rejected|active|suspended|delivered|completed|paid|failed|cancelled)$/.test(v) ? v : 'neutral';
      return h('td', null, h('span', { class: 'adm-badge adm-badge-' + cls }, v.charAt(0).toUpperCase() + v.slice(1)));
    }
    return h('td', null, String(value));
  }

  function stateBlock(iconName, title, text, isError, extra) {
    var wrap = h('div', { class: 'adm-state' + (isError ? ' adm-state-error' : '') }, icon(iconName), h('h3', null, title), h('p', null, text));
    if (extra) wrap.appendChild(extra);
    return wrap;
  }

  /* ---------------- generic table page ---------------- */

  function tablePage(cfg) {
    var S = { items: [], loading: false, error: '', q: '', status: 'all', page: 1, size: UI.pageSize() };
    var el = {
      intro: $('amIntro'), search: $('amSearch'), statusWrap: $('amStatusWrap'), status: $('amStatus'), refresh: $('amRefresh'),
      wrap: $('amTableWrap'), head: $('amHead'), body: $('amTbody'), state: $('amState'),
      pager: $('amPager'), info: $('amPagerInfo'), btns: $('amPagerBtns')
    };

    el.intro.appendChild(h('h2', null, cfg.title));
    el.intro.appendChild(h('p', null, cfg.text));
    el.intro.appendChild(h('code', { class: 'am-endpoint' }, 'GET ' + cfg.endpoint));
    cfg.columns.forEach(function (c) { el.head.appendChild(h('th', { scope: 'col' }, c[1])); });
    el.search.placeholder = 'Search ' + cfg.title.toLowerCase();
    if (cfg.statusKey) el.statusWrap.hidden = false;

    function extract(data) {
      if (Array.isArray(data)) return data;
      return (data && (data.data || data.items || data.results || data[section])) || [];
    }

    function load() {
      if (!S.initialized) { S.initialized = true; S.loading = true; draw(); }
      S.error = '';
      return UI.fetchJSON(cfg.endpoint).then(function (r) {
        S.loading = false;
        if (!r.ok) { S.items = []; S.error = UI.describeFailure(r, cfg.endpoint); }
        else {
          S.items = extract(r.data);
          if (cfg.statusKey) {
            var seen = {};
            S.items.forEach(function (i) { var v = pick(i, cfg.statusKey); if (v) seen[String(v).toLowerCase()] = 1; });
            var cur = el.status.value;
            el.status.textContent = '';
            el.status.appendChild(h('option', { value: 'all' }, 'All statuses'));
            Object.keys(seen).forEach(function (k) { el.status.appendChild(h('option', { value: k }, k.charAt(0).toUpperCase() + k.slice(1))); });
            el.status.value = seen[cur] ? cur : 'all'; S.status = el.status.value;
          }
        }
        draw();
      });
    }

    function filtered() {
      var q = S.q.trim().toLowerCase();
      return S.items.filter(function (i) {
        if (cfg.statusKey && S.status !== 'all' && String(pick(i, cfg.statusKey) || '').toLowerCase() !== S.status) return false;
        if (!q) return true;
        return cfg.columns.some(function (c) { var v = pick(i, c[0]); return v != null && String(v).toLowerCase().indexOf(q) > -1; });
      });
    }

    function setState(node) { el.state.textContent = ''; if (node) { el.state.appendChild(node); el.state.hidden = false; UI.icons(); } else el.state.hidden = true; }

    function draw() {
      el.body.textContent = ''; el.pager.hidden = true;
      if (S.loading) {
        el.wrap.hidden = false;
        for (var i = 0; i < 4; i++) {
          var tr = h('tr');
          cfg.columns.forEach(function () { tr.appendChild(h('td', null, h('div', { class: 'adm-skel' }))); });
          el.body.appendChild(tr);
        }
        setState(null); return;
      }
      if (S.error) {
        el.wrap.hidden = true;
        setState(stateBlock('plug-zap', 'Not connected yet', S.error, true, h('button', { class: 'adm-btn adm-btn-ghost adm-btn-sm', type: 'button', onclick: e => BkLoading.run(e.currentTarget, 'Retrying...', load) }, icon('refresh-cw'), 'Try again')));
        return;
      }
      var rows = filtered();
      if (!rows.length) {
        el.wrap.hidden = true;
        setState(stateBlock('inbox', S.q || S.status !== 'all' ? 'Nothing matches' : 'No records yet', S.q || S.status !== 'all' ? 'Clear the search or the status filter.' : 'Records appear here when the server returns them.'));
        return;
      }
      setState(null); el.wrap.hidden = false;
      var pages = Math.max(1, Math.ceil(rows.length / S.size));
      if (S.page > pages) S.page = pages;
      var start = (S.page - 1) * S.size, slice = rows.slice(start, start + S.size);
      slice.forEach(function (item) {
        el.body.appendChild(h('tr', null, cfg.columns.map(function (c) { return cell(pick(item, c[0]), c[2]); })));
      });
      UI.labelRows(el.wrap.querySelector('table'));
      el.pager.hidden = false;
      el.info.textContent = 'Showing ' + (start + 1) + '–' + (start + slice.length) + ' of ' + rows.length;
      el.btns.textContent = '';
      el.btns.appendChild(h('button', { class: 'adm-pager-btn', type: 'button', disabled: S.page === 1, onclick: function () { S.page--; draw(); } }, 'Prev'));
      el.btns.appendChild(h('button', { class: 'adm-pager-btn is-current', type: 'button', 'aria-current': 'page', disabled: true }, String(S.page) + ' / ' + pages));
      el.btns.appendChild(h('button', { class: 'adm-pager-btn', type: 'button', disabled: S.page === pages, onclick: function () { S.page++; draw(); } }, 'Next'));
    }

    el.search.addEventListener('input', function () { S.q = el.search.value; S.page = 1; draw(); });
    el.status.addEventListener('change', function () { S.status = el.status.value; S.page = 1; draw(); });
    el.refresh.addEventListener('click', () => BkLoading.run(el.refresh, null, load));
    UI.onSearch(function (v) { el.search.value = v; S.q = v; S.page = 1; draw(); });
    load();
  }

  /* ---------------- notifications page ---------------- */

  function notificationsPage() {
    var root = $('amNotifPage');
    function draw() {
      root.textContent = '';
      var list = UI.getNotifications();
      root.appendChild(h('div', { class: 'am-intro' },
        h('h2', null, 'Notifications'),
        h('p', null, 'New verification applications received while the admin console was open in this browser tab. There is no notifications API yet, so this list is not stored on the server.')));
      if (!list.length) { root.appendChild(h('div', { class: 'adm-state' }, icon('bell-off'), h('h3', null, 'Nothing yet'), h('p', null, 'New applications will appear here as they arrive.'))); UI.icons(); return; }
      root.appendChild(h('ul', { class: 'adm-notif-list am-notif-page', style: 'max-height:none' }, list.map(function (n) {
        return h('li', null, h('a', { class: 'adm-notif-item' + (n.read ? '' : ' is-unread'), href: UI.notifHref(n), style: 'text-decoration:none;color:inherit' },
          h('span', { class: 'adm-notif-dot' }),
          h('span', { class: 'adm-notif-body' }, h('strong', null, n.title), h('span', null, (n.name ? n.name + ' · ' : '') + UI.fmtDateTime(n.at)))));
      })));
      UI.icons();
    }
    draw();
    document.addEventListener('adm:notification', draw);
  }

  /* ---------------- settings page ---------------- */

  function settingsPage() {
    var root = $('amSettings');
    var collapse = h('input', { type: 'checkbox', id: 'setCollapsed', 'aria-labelledby': 'setCollapsedLabel' });
    collapse.checked = UI.store.get('adm.collapsed', '0') === '1';
    collapse.addEventListener('change', function () { UI.store.set('adm.collapsed', collapse.checked ? '1' : '0'); UI.toast('Saved. Applies from the next page.', 'success'); });

    var size = h('select', { id: 'setPageSize', 'aria-labelledby': 'setPageSizeLabel' },
      [8, 15, 25].map(function (n) { return h('option', { value: n }, n + ' rows'); }));
    size.value = String(UI.pageSize());
    size.addEventListener('change', function () { UI.store.set('adm.pageSize', size.value); UI.toast('Saved. Applies from the next page.', 'success'); });

    function row(id, title, text, control) {
      return h('div', { class: 'am-setting' }, h('div', null, h('h3', { id: id }, title), h('p', null, text)), control);
    }
    root.appendChild(h('div', { class: 'am-intro' }, h('h2', null, 'Interface preferences'), h('p', null, 'These are saved in this browser only.')));
    root.appendChild(row('setCollapsedLabel', 'Start with a compact sidebar', 'Show icons only on large screens.', h('label', { class: 'am-switch' }, collapse, h('span'))));
    root.appendChild(row('setPageSizeLabel', 'Rows per page', 'Used by every table in the admin console.', size));
    root.appendChild(h('div', { class: 'adm-note', style: 'margin-top:14px' }, icon('info'), h('span', null, 'Account settings such as changing your password need a backend endpoint that does not exist yet.')));
    UI.icons();
  }

  /* ---------------- reports page ---------------- */

  function reportsPage() {
    var root = $('amReports');
    var C = window.AdminCharts;
    root.appendChild(h('div', { class: 'am-intro' }, h('h2', null, 'Reports and analytics'),
      h('p', null, 'No reporting API exists yet. The figures and charts below are sample data so you can see the layout. They are not your business numbers.')));
    var from = h('input', { type: 'date', id: 'rpFrom' }), to = h('input', { type: 'date', id: 'rpTo' });
    root.appendChild(h('div', { class: 'am-range' },
      h('label', { class: 'adm-field adm-field-date' }, h('span', { class: 'adm-field-label' }, 'From'), from),
      h('label', { class: 'adm-field adm-field-date' }, h('span', { class: 'adm-field-label' }, 'To'), to),
      h('span', { class: 'adm-tag adm-tag-sample' }, 'Sample data')));
    [['Orders', '3,875'], ['Revenue', '₹ 48.6 L'], ['New users', '273'], ['Verification approvals', '96']].forEach(function () { /* values added below */ });
    root.appendChild(h('div', { class: 'am-cards' }, [['Orders', '3,875'], ['Revenue', '₹ 48.6 L'], ['New users', '273'], ['Approvals', '96']].map(function (c) {
      return h('div', { class: 'am-mini' }, h('b', null, c[1]), h('span', null, c[0] + ' (sample)'));
    })));
    var chart = h('div', { class: 'ov-chart' });
    root.appendChild(chart);
    C.line(chart, {
      labels: ['May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct'], label: 'Sample orders and new users per month',
      series: [{ name: 'Orders', color: '#17613e', values: [320, 410, 520, 610, 780, 935] }, { name: 'New users', color: '#265c87', values: [84, 114, 147, 179, 223, 273] }]
    });
    UI.icons();
  }

  /* ---------------- boot ---------------- */

  if (CONFIG[section]) tablePage(CONFIG[section]);
  else if (section === 'notifications') notificationsPage();
  else if (section === 'settings') settingsPage();
  else if (section === 'reports') reportsPage();
  // "profile" is rendered on the server (EJS), nothing to do here.
  UI.icons();
})();

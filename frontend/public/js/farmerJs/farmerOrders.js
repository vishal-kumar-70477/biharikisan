/* =========================================================
   BIHARI KISAN — Farmer Orders (frontend demo)

   File layout:
     1. DEMO DATA     – replace / delete when the backend is ready
     2. DATA LAYER    – OrdersApi (the only place that knows where data comes from)
     3. RENDERING     – pure HTML builders, no data fetching
     4. INTERACTION   – search, filters, "Process Order" clicks

   To connect the real backend later, only section 1 + 2 change.
   ========================================================= */

/* ---------------------------------------------------------
   1. DEMO DATA
   stage: 0 = Pending, 1 = Packing, 2 = Shifting,
          3 = Out for Delivery, 4 = Delivered
   --------------------------------------------------------- */
const DEMO_ORDERS = [
  {
    id: 'BK-ORD-1001',
    crop: 'Wheat',
    category: 'Grains',
    emoji: '🌾',
    image: 'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?q=80&w=600&auto=format&fit=crop',
    weightKg: 200,
    pricePerKg: 25,
    buyer: 'Rahul Kumar',
    buyerLocation: 'Durgapur, West Bengal',
    deliveryAddress: 'B-24, City Centre, Durgapur, West Bengal - 713216',
    orderDate: '2026-11-01',
    stage: 0
  },
  {
    id: 'BK-ORD-1002',
    crop: 'Basmati Rice',
    category: 'Grains',
    emoji: '🍚',
    image: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?q=80&w=600&auto=format&fit=crop',
    weightKg: 150,
    pricePerKg: 62,
    buyer: 'Sunita Devi',
    buyerLocation: 'Asansol, West Bengal',
    deliveryAddress: '12, Nehru Road, Burnpur, Asansol, West Bengal - 713325',
    orderDate: '2026-10-31',
    stage: 1
  },
  {
    id: 'BK-ORD-1003',
    crop: 'Potato',
    category: 'Vegetables',
    emoji: '🥔',
    image: 'https://images.unsplash.com/photo-1518977676601-b53f82aba655?q=80&w=600&auto=format&fit=crop',
    weightKg: 300,
    pricePerKg: 18,
    buyer: 'Amit Sharma',
    buyerLocation: 'Bardhaman, West Bengal',
    deliveryAddress: 'Station Bazar, Bardhaman, West Bengal - 713101',
    orderDate: '2026-10-30',
    stage: 3
  },
  {
    id: 'BK-ORD-1004',
    crop: 'Mustard',
    category: 'Oilseeds',
    emoji: '🌼',
    image: 'https://images.unsplash.com/photo-1471193945509-9ad0617afabf?q=80&w=600&auto=format&fit=crop',
    weightKg: 120,
    pricePerKg: 55,
    buyer: 'Priya Singh',
    buyerLocation: 'Kolkata, West Bengal',
    deliveryAddress: '45/2, Gariahat Road, Kolkata, West Bengal - 700029',
    orderDate: '2026-10-28',
    stage: 4
  },
  {
    id: 'BK-ORD-1005',
    crop: 'Wheat',
    category: 'Grains',
    emoji: '🌾',
    image: 'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?q=80&w=600&auto=format&fit=crop',
    weightKg: 500,
    pricePerKg: 24,
    buyer: 'Mohammad Imran',
    buyerLocation: 'Ranigunj, West Bengal',
    deliveryAddress: 'GT Road, Ranigunj, West Bengal - 713347',
    orderDate: '2026-11-01',
    stage: 0
  },
  {
    id: 'BK-ORD-1006',
    crop: 'Potato',
    category: 'Vegetables',
    emoji: '🥔',
    image: 'https://images.unsplash.com/photo-1518977676601-b53f82aba655?q=80&w=600&auto=format&fit=crop',
    weightKg: 80,
    pricePerKg: 20,
    buyer: 'Kavita Mondal',
    buyerLocation: 'Durgapur, West Bengal',
    deliveryAddress: 'Sector 2C, Bidhannagar, Durgapur, West Bengal - 713212',
    orderDate: '2026-10-29',
    stage: 2
  }
];

/* ---------------------------------------------------------
   2. DATA LAYER
   Swap the bodies below for fetch() calls to your real API,
   e.g. fetch('/farmer/api/orders') and
        fetch(`/farmer/api/orders/${id}/stage`, { method: 'PATCH', ... })
   Keep the same return shapes and nothing else needs to change.
   --------------------------------------------------------- */
const OrdersApi = {
  async fetchOrders() {
    const response = await fetch('/biharikisan/seller/orders', {
      credentials: 'same-origin'
    });
    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.message || 'Could not load orders');
    }

    const stageByStatus = {
  pending: 0,
  confirmed: 0,
  processing: 1,
  shipped: 2,
  delivered: 3
};

return data.orders.map(function (order) {
  const address = order.deliveryAddress || {};
  const location = [
    address.village,
    address.district,
    address.state
  ].filter(Boolean).join(', ') || 'Address not provided';

  return {
    id: String(order._id),
    crop: order.productDesc || 'Farm produce',
    category: 'Farm produce',
    emoji: '🌾',
    image: order.productImageUri || '',
    weightKg: Number(order.quantity),
    pricePerKg: Number(order.priceAtOrder),
    totalAmount: Number(order.totalAmount),
    buyer: address.name || 'Buyer',
    buyerLocation: location,
    deliveryAddress: location,
    orderDate: order.createdAt ? order.createdAt.slice(0, 10) : '',
    stage: stageByStatus[order.orderStatus],
    cancelled: order.orderStatus === 'cancelled'
  };
});
  },

  // This is still a placeholder; it does not save updates yet.
 async advanceOrder(orderId, nextStage) {
  const nextBackendStatus = {
    1: 'processing',
    2: 'shipped',
    3: 'delivered'
  }[nextStage];

  const response = await fetch('/biharikisan/seller/updateOrderStatus', {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      orderId: orderId,
      status: nextBackendStatus
    })
  });

  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(data.message || 'Could not update order');
  }

  return { id: orderId, stage: nextStage };
}
};

/* ---------------------------------------------------------
   3. RENDERING
   --------------------------------------------------------- */
const MAX_STAGE = 3;

const STATUS_LABELS = ['Confirmed', 'Preparing', 'Shipped', 'Delivered'];
const STATUS_CLASSES = ['is-pending', 'is-packing', 'is-out', 'is-delivered'];

const BUTTON_LABELS = ['Process Order', 'Mark as Shipped', 'Mark as Delivered', 'Completed'];
const BUTTON_ICONS = ['play', 'truck', 'circle-check', 'circle-check'];

const TRACK_STEPS = [
  { stage: 1, label: 'Preparing', icon: 'package' },
  { stage: 2, label: 'Shipped', icon: 'truck' },
  { stage: 3, label: 'Delivered', icon: 'circle-check' }
];

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, function (ch) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
  });
}

function formatMoney(n) {
  return '₹' + Number(n).toLocaleString('en-IN');
}

function formatDate(iso) {
  var d = new Date(iso + 'T00:00:00');
  if (isNaN(d)) return iso;
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' });
}

function stepState(stepStage, orderStage) {
  if (orderStage === MAX_STAGE) return 'is-done';          // everything finished
  if (stepStage < orderStage) return 'is-done';
  if (stepStage === orderStage) return 'is-current';
  return 'is-pending';
}

function stepStateText(state) {
  if (state === 'is-done') return 'Done';
  if (state === 'is-current') return 'In progress';
  return 'Pending';
}

function trackerHtml(order) {
  var steps = TRACK_STEPS.map(function (step) {
    var state = stepState(step.stage, order.stage);
    var icon = state === 'is-done' ? 'check' : step.icon;
    return (
      '<li class="orders-step ' + state + '">' +
        '<span class="orders-step-dot"><i data-lucide="' + icon + '"></i></span>' +
        '<span class="orders-step-label">' + step.label + '</span>' +
        '<span class="orders-step-state">' + stepStateText(state) + '</span>' +
      '</li>'
    );
  }).join('');

  return (
    '<div class="orders-track-wrap"' + (order.stage >= 1 ? '' : ' hidden') + '>' +
      '<div class="orders-track-title">Order Progress</div>' +
      '<ol class="orders-track">' + steps + '</ol>' +
    '</div>'
  );
}


function orderCardHtml(order) {

    // Calculate total order amount
    var total = (
        order.totalAmount !== undefined &&
        order.totalAmount !== null &&
        order.totalAmount !== '' &&
        Number.isFinite(Number(order.totalAmount))
    )
        ? Number(order.totalAmount)
        : Number(order.weightKg || 0) * Number(order.pricePerKg || 0);

    var finished = order.cancelled || order.stage >= MAX_STAGE;
    var btnIcon = order.cancelled ? 'circle-x' : BUTTON_ICONS[order.stage];
    var statusLabel = order.cancelled ? 'Cancelled' : STATUS_LABELS[order.stage];
    var statusClass = order.cancelled ? 'is-pending' : STATUS_CLASSES[order.stage];
    var buttonLabel = order.cancelled ? 'Cancelled' : BUTTON_LABELS[order.stage];

    return (

    '<article class="card orders-card" data-order-id="' + escapeHtml(order.id) + '">' +
      '<div class="orders-card-main">' +

        /* LEFT — crop */
        '<div class="orders-crop">' +
          '<div class="orders-crop-img-wrap">' +
            '<img class="orders-crop-img" src="' + escapeHtml(order.image) + '" alt="' + escapeHtml(order.crop) + '" loading="lazy" data-emoji="' + escapeHtml(order.emoji) + '">' +
          '</div>' +
          '<div class="orders-crop-text">' +
            '<div class="orders-crop-name">' + escapeHtml(order.crop) + '</div>' +
            '<div class="orders-crop-meta">' +
              '<span class="orders-category">' + escapeHtml(order.category) + '</span>' +
              '<span class="orders-id">' + escapeHtml(order.id) + '</span>' +
            '</div>' +
          '</div>' +
        '</div>' +

        /* MIDDLE — details */
        '<div class="orders-info">' +
          '<div class="orders-field"><span class="orders-label"><i data-lucide="user"></i>Buyer</span><span class="orders-value">' + escapeHtml(order.buyer) + '</span></div>' +
          '<div class="orders-field"><span class="orders-label"><i data-lucide="map-pin"></i>Location</span><span class="orders-value">' + escapeHtml(order.buyerLocation) + '</span></div>' +
          '<div class="orders-field"><span class="orders-label"><i data-lucide="scale"></i>Ordered Weight</span><span class="orders-value">' + order.weightKg + ' KG</span></div>' +
          '<div class="orders-field"><span class="orders-label"><i data-lucide="tag"></i>Price per KG</span><span class="orders-value">' + formatMoney(order.pricePerKg) + '/KG</span></div>' +
          '<div class="orders-field"><span class="orders-label"><i data-lucide="indian-rupee"></i>Total Amount</span><span class="orders-value orders-value--total">' + formatMoney(total) + '</span></div>' +
          '<div class="orders-field"><span class="orders-label"><i data-lucide="calendar"></i>Order Date</span><span class="orders-value">' + formatDate(order.orderDate) + '</span></div>' +
          '<div class="orders-field orders-field--full"><span class="orders-label"><i data-lucide="home"></i>Delivery Address</span><span class="orders-value">' + escapeHtml(order.deliveryAddress) + '</span></div>' +
        '</div>' +

        /* RIGHT — status + action */
        '<div class="orders-action">' +
          '<span class="orders-status ' + statusClass + '">' + statusLabel + '</span>' +
          '<button type="button" class="orders-btn' + (finished ? ' is-done' : '') + '" data-action="advance"' + (finished ? ' disabled' : '') + '>' +
           '<i data-lucide="' + btnIcon + '"></i>' + buttonLabel +
'</button>' +
        '</div>' +

      '</div>' +
      trackerHtml(order) +
    '</article>'
  );
}

/* ---------------------------------------------------------
   4. INTERACTION
   --------------------------------------------------------- */
(function () {
  var state = { orders: [], filter: 'all', query: '' };
  var busy = {};            // orderId -> true while a stage change is saving

  var listEl = document.getElementById('ordersList');
  var emptyEl = document.getElementById('ordersEmpty');
  var searchEl = document.getElementById('ordersSearch');
  var filtersEl = document.getElementById('ordersFilters');
  var toastEl = document.getElementById('ordersToast');
  var toastTimer = null;

  function refreshIcons() {
    if (window.lucide && typeof window.lucide.createIcons === 'function') {
      window.lucide.createIcons();
    }
  }

  /* ----- filters ----- */
  function matchesFilter(order, filter) {
    switch (filter) {
  case 'pending':    return order.stage === 0;
  case 'processing': return order.stage === 1;
  case 'out':        return order.stage === 2;
  case 'delivered':  return order.stage === 3;
  default:           return true;
}
  }

  function matchesQuery(order, query) {
    if (!query) return true;
    var q = query.toLowerCase();
    return (
      order.crop.toLowerCase().indexOf(q) !== -1 ||
      order.buyer.toLowerCase().indexOf(q) !== -1 ||
      order.id.toLowerCase().indexOf(q) !== -1
    );
  }

  function visibleOrders() {
    return state.orders.filter(function (o) {
      return matchesFilter(o, state.filter) && matchesQuery(o, state.query.trim());
    });
  }

  /* ----- counts ----- */
  function updateCounts() {
    var all = state.orders;
    var counts = {
      all: all.length,
      pending: all.filter(function (o) { return matchesFilter(o, 'pending'); }).length,
      processing: all.filter(function (o) { return matchesFilter(o, 'processing'); }).length,
      out: all.filter(function (o) { return matchesFilter(o, 'out'); }).length,
      delivered: all.filter(function (o) { return matchesFilter(o, 'delivered'); }).length
    };

    // Summary cards
    document.getElementById('ordersTotalCount').textContent = counts.all;
    document.getElementById('ordersPendingCount').textContent = counts.pending;
    document.getElementById('ordersProcessingCount').textContent = counts.processing;
    document.getElementById('ordersCompletedCount').textContent = counts.delivered;

    // Filter chips
    Object.keys(counts).forEach(function (key) {
      var el = document.querySelector('[data-chip-count="' + key + '"]');
      if (el) el.textContent = counts[key];
    });
  }

  /* ----- render ----- */
  function renderList() {
    var orders = visibleOrders();
    listEl.innerHTML = orders.map(orderCardHtml).join('');
    emptyEl.hidden = orders.length > 0;
    listEl.hidden = orders.length === 0;
    refreshIcons();
  }

  // Re-render ONE card in place so the list does not jump or drop the
  // card out of the current filter the moment its status changes.
  function renderSingleCard(order) {
    var current = listEl.querySelector('[data-order-id="' + order.id + '"]');
    if (!current) return;
    var wrapper = document.createElement('div');
    wrapper.innerHTML = orderCardHtml(order);
    var fresh = wrapper.firstElementChild;
    fresh.style.animation = 'none';   // no fade-in replay on updates
    current.replaceWith(fresh);
    refreshIcons();
  }

  /* ----- toast ----- */
  function showToast(message) {
    toastEl.textContent = message;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.hidden = true; }, 2600);
  }

  /* ----- advance an order by exactly one stage ----- */
  async function advanceOrder(orderId, button) {
    var order = state.orders.find(function (o) { return o.id === orderId; });
    if (!order || order.cancelled) return;
    if (order.stage >= MAX_STAGE) return;     // already delivered
    if (busy[orderId]) return;                // ignore double clicks

    const finish = BkLoading.start(button, 'Updating...');
    if (!finish) return;
    busy[orderId] = true;
    var nextStage = order.stage + 1;          // never skips a stage

    try {
      var saved = await OrdersApi.advanceOrder(orderId, nextStage);
      order.stage = saved && typeof saved.stage === 'number' ? saved.stage : nextStage;
      renderSingleCard(order);
      updateCounts();
      showToast(order.id + ' — ' + STATUS_LABELS[order.stage] + (order.stage === MAX_STAGE ? ' ✓' : ''));
    } catch (err) {
      showToast('Could not update order. Please try again.');
    } finally {
      finish();
      busy[orderId] = false;
    }
  }

  /* ----- events ----- */
  listEl.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-action="advance"]');
    if (!btn || btn.disabled) return;
    var card = btn.closest('[data-order-id]');
    if (card) advanceOrder(card.getAttribute('data-order-id'), btn);
  });

  // Broken crop image -> show the emoji instead
  listEl.addEventListener('error', function (e) {
    var img = e.target;
    if (!img || img.tagName !== 'IMG' || !img.classList.contains('orders-crop-img')) return;
    var span = document.createElement('span');
    span.className = 'orders-crop-emoji';
    span.textContent = img.getAttribute('data-emoji') || '🌾';
    img.replaceWith(span);
  }, true);

  searchEl.addEventListener('input', function () {
    state.query = searchEl.value;
    renderList();
  });

  filtersEl.addEventListener('click', function (e) {
    var chip = e.target.closest('.orders-chip');
    if (!chip) return;
    state.filter = chip.getAttribute('data-filter');
    filtersEl.querySelectorAll('.orders-chip').forEach(function (c) {
      var on = c === chip;
      c.classList.toggle('is-active', on);
      c.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    renderList();
  });

  /* ----- mobile sidebar toggle (same .open class the dashboard CSS uses) ----- */
  var hamburger = document.getElementById('hamburgerBtn');
  var sidebar = document.getElementById('sidebar') || document.querySelector('.sidebar');
  if (hamburger && sidebar) {
    hamburger.addEventListener('click', function (e) {
      e.stopPropagation();
      sidebar.classList.toggle('open');
    });
    document.addEventListener('click', function (e) {
      if (sidebar.classList.contains('open') && !sidebar.contains(e.target)) {
        sidebar.classList.remove('open');
      }
    });
  }

  /* ----- init ----- */
  async function init() {
    BkLoading.skeleton(listEl, 'Loading orders');
    try {
      state.orders = await OrdersApi.fetchOrders();
    } catch (err) {
      listEl.innerHTML = '<div class="orders-loading">Could not load orders. Please refresh.</div>';
      refreshIcons();
      return;
    }
    updateCounts();
    renderList();
  }

  init();
})();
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
        image: order.productImageUri || '',
        weightKg: Number(order.quantity),
        pricePerKg: Number(order.priceAtOrder),
        totalAmount: order.totalAmount,
        buyer: address.name || 'Buyer',
        buyerLocation: location,
        orderDate: order.createdAt ? order.createdAt.slice(0, 10) : '',
        stage: stageByStatus[order.orderStatus],
        pending: order.orderStatus === 'pending',
        cancelled: order.orderStatus === 'cancelled'
      };
    });
  },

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

// RENDERING
const MAX_STAGE = 3;

const STATUS_LABELS = ['Confirmed', 'Preparing', 'Shipped', 'Delivered'];
const STATUS_CLASSES = ['is-pending', 'is-packing', 'is-out', 'is-delivered'];

const BUTTON_LABELS = ['Process order', 'Mark as shipped', 'Mark as delivered', 'Completed'];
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
  var statusLabel = order.cancelled ? 'Cancelled' : order.pending && order.stage === 0 ? 'Pending' : STATUS_LABELS[order.stage];
  var statusClass = order.cancelled ? 'is-pending' : STATUS_CLASSES[order.stage];
  var buttonLabel = order.cancelled ? 'Cancelled' : BUTTON_LABELS[order.stage];

  return (
    '<article class="card orders-card" data-order-id="' + escapeHtml(order.id) + '">' +
      '<div class="orders-card-main">' +

        /* LEFT — crop */
        '<div class="orders-crop">' +
          '<div class="orders-crop-img-wrap">' +
            '<img class="orders-crop-img" src="' + escapeHtml(order.image) + '" alt="' + escapeHtml(order.crop) + '" loading="lazy">' +
          '</div>' +
          '<div class="orders-crop-text">' +
            '<div class="orders-crop-name">' + escapeHtml(order.crop) + '</div>' +
            '<div class="orders-crop-meta">' +
              '<span class="orders-id">' + escapeHtml(order.id) + '</span>' +
            '</div>' +
          '</div>' +
        '</div>' +

        /* MIDDLE — details */
        '<div class="orders-info">' +
          '<div class="orders-field"><span class="orders-label"><i data-lucide="user"></i>Buyer</span><span class="orders-value">' + escapeHtml(order.buyer) + '</span></div>' +
          '<div class="orders-field"><span class="orders-label"><i data-lucide="map-pin"></i>Delivery to</span><span class="orders-value">' + escapeHtml(order.buyerLocation) + '</span></div>' +
          '<div class="orders-field"><span class="orders-label"><i data-lucide="scale"></i>Quantity</span><span class="orders-value">' + order.weightKg + ' kg</span></div>' +
          '<div class="orders-field"><span class="orders-label"><i data-lucide="tag"></i>Price</span><span class="orders-value">' + formatMoney(order.pricePerKg) + ' / kg</span></div>' +
          '<div class="orders-field"><span class="orders-label"><i data-lucide="indian-rupee"></i>Total</span><span class="orders-value orders-value--total">' + formatMoney(total) + '</span></div>' +
          '<div class="orders-field"><span class="orders-label"><i data-lucide="calendar"></i>Order date</span><span class="orders-value">' + escapeHtml(formatDate(order.orderDate)) + '</span></div>' +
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

// INTERACTION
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

  // Keep the photo space when an image is missing.
  listEl.addEventListener('error', function (e) {
    var img = e.target;
    if (!img || img.tagName !== 'IMG' || !img.classList.contains('orders-crop-img')) return;
    var span = document.createElement('span');
    span.className = 'orders-no-photo';
    span.textContent = 'No photo';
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
      c.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    renderList();
  });

  /* ----- init ----- */
  async function init() {
    try {
      state.orders = await OrdersApi.fetchOrders();
    } catch (err) {
      listEl.innerHTML = '<div class="orders-loading"><p role="alert">Could not load orders.</p><button type="button" class="dashboard-retry">Retry</button></div>';
      listEl.querySelector("button").onclick = event => BkLoading.run(event.currentTarget, "Retrying", init);
      refreshIcons();
      return;
    }
    filtersEl.closest(".orders-toolbar").inert = false;
    updateCounts();
    renderList();
  }

  BkLoading.skeleton(listEl, "Loading orders");
  init();
})();

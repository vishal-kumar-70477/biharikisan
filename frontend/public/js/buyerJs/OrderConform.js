const paymentLabels = {
  upi: 'UPI', card: 'Debit or credit card', netbanking: 'Net banking',
  cod: 'Cash on delivery', wallet: 'Bihari Kisan Wallet'
};

function showStatus(id, value) {
  const element = document.getElementById(id);
  const status = String(value || 'Unavailable').replace(/_/g, ' ');
  element.textContent = status.charAt(0).toUpperCase() + status.slice(1);
  if (/^(cancelled|canceled|failed)$/i.test(status)) element.dataset.tone = 'error';
  if (/^(paid|successful|confirmed|delivered)$/i.test(status)) element.dataset.tone = 'success';
  if (/^pending$/i.test(status)) element.dataset.tone = 'warning';
}

function renderConfirmedOrder(order) {
  document.getElementById('orderId').textContent = order._id;
  const date = document.getElementById('orderDate');
  if (Number.isFinite(Date.parse(order.createdAt))) {
    date.dateTime = order.createdAt;
    date.textContent = new Date(order.createdAt).toLocaleDateString('en-IN', {
      day: 'numeric', month: 'long', year: 'numeric'
    });
  } else {
    date.textContent = 'Date unavailable';
  }
  const address = order.sellerAddress || {};
  const location = [address.village, address.district, address.state].filter(Boolean).join(', ');
  BuyerCheckout.showFarmer(order.sellerName, location);
  BuyerCheckout.showPhoto(order.productImageUri, order.productDesc);
  document.getElementById('productName').textContent = order.productDesc || 'Crop';
  document.getElementById('productQty').textContent = order.quantity + ' kg';
  document.getElementById('paymentMethod').textContent =
    paymentLabels[order.paymentMethod] || order.paymentMethod || 'Unavailable';
  document.getElementById('amountPaid').textContent = order.totalAmount == null
    ? 'Unavailable' : BuyerCheckout.rupees(order.totalAmount);
  showStatus('orderStatus', order.orderStatus);
  showStatus('paymentStatus', order.paymentStatus);
}

async function loadOrderFromBackend() {
  const state = document.getElementById('orderState');
  try {
    const saved = JSON.parse(localStorage.getItem('bkConfirmedOrder'));
    if (!saved?.orderId) {
      state.innerHTML = '<h1>No recent order</h1><p>View My orders to check your purchases.</p>';
      return;
    }
    const response = await fetch('/biharikisan/buyer/view-Order/' + saved.orderId, {
      credentials: 'include', headers: { Accept: 'application/json' }
    });
    const data = await response.json();
    if (!response.ok || !data.success || !data.order?._id) throw new Error('Order unavailable');
    renderConfirmedOrder(data.order);
    document.querySelector('[data-confirmation]').hidden = false;
    state.hidden = true;
  } catch {
    state.innerHTML = '<h1>Could not load your order</h1><button class="checkout-button" type="button">Retry</button>';
    state.querySelector('button').onclick = event =>
      BkLoading.run(event.currentTarget, 'Retrying', loadOrderFromBackend);
  }
}

BkLoading.skeleton(document.getElementById('orderState'), 'Loading order details', 2);
loadOrderFromBackend();

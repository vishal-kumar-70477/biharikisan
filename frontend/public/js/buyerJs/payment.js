const order = BuyerCheckout.loadOrder();
if (order) initPayment(order);

function initPayment(order) {
  BuyerCheckout.renderSummary(order);
  const methods = document.querySelector('.payment-options');
  const button = document.getElementById('placeOrderBtn');
  const error = document.getElementById('orderError');
  const note = document.getElementById('methodNote');

  methods.addEventListener('change', event => {
    note.textContent = event.target.value === 'cod'
      ? 'Pay when your order arrives.'
      : 'Choose how to pay. No money is collected here.';
  });

  button.addEventListener('click', async () => {
    const finish = BkLoading.start(button, 'Placing order');
    if (!finish) return;
    const paymentMethod = methods.querySelector('input:checked').value;
    error.hidden = true;
    methods.disabled = true;
    try {
      const response = await fetch('/biharikisan/buyer/place-Order/' + order.productId, {
        method: 'POST', credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ quantity: order.quantity, paymentMethod })
      });
      const data = await response.json();
      if (!response.ok || !data.success) {
        error.textContent = data.message || 'Could not place your order. Please try again.';
      } else {
        if (!data.orderId) {
          window.location.href = '/buyer/myOrder';
          return;
        }
        const confirmed = {
          ...order, paymentMethod, orderDate: new Date().toISOString(),
          total: order.subtotal + order.deliveryCharge + order.platformFee,
          orderId: data.orderId
        };
        try {
          localStorage.setItem('bkConfirmedOrder', JSON.stringify(confirmed));
          window.location.href = '/orderConform';
        } catch {
          window.location.href = '/buyer/myOrder';
        }
        return;
      }
    } catch {
      error.innerHTML = 'Could not confirm your order. Check <a href="/buyer/myOrder">My orders</a> before retrying.';
    }
    methods.disabled = false;
    finish();
    error.hidden = false;
    error.scrollIntoView({ block: 'nearest' });
  });
}

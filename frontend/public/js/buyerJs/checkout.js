// Shared by the buyer product, review, payment and receipt pages.
window.BuyerCheckout = (() => {
  const rupees = value => '₹' + Number(value).toLocaleString('en-IN');

  function loadOrder() {
    try {
      const order = JSON.parse(localStorage.getItem('bkOrder'));
      if (order?.productId && order.quantity > 0 && Number.isFinite(order.subtotal)) return order;
    } catch {
      // Storage can be unavailable in private browsing.
    }
    document.querySelector('main').innerHTML = `
      <div class="checkout-panel" role="status">
        <h1>No order to review</h1>
        <a href="/cart">Return to cart</a> or <a href="/allproduct">browse crops</a>.
      </div>`;
    return null;
  }

  function showPhoto(source, name) {
    const image = document.getElementById('itemImage');
    if (!source) {
      image.replaceWith('No photo');
      return;
    }
    image.alt = name || 'Crop';
    image.src = source;
  }

  function showFarmer(name, location) {
    const initials = name?.trim().split(/\s+/).slice(0, 2).map(word => word[0]).join('');
    document.getElementById('farmerAvatar').textContent = initials?.toUpperCase() || '–';
    document.getElementById('farmerName').textContent = name || 'Seller unavailable';
    document.getElementById('farmerLocation').textContent = location || '';
  }

  function renderSummary(order) {
    showPhoto(order.productImage, order.productName);
    document.getElementById('itemName').textContent = order.productName || 'Crop';
    document.getElementById('itemQty').textContent = order.quantity + ' ' + (order.unit || 'kg');
    document.getElementById('sumProduct').textContent = rupees(order.subtotal);
    document.getElementById('sumDelivery').textContent = rupees(order.deliveryCharge ?? 0);
    document.getElementById('sumPlatform').textContent = rupees(order.platformFee ?? 0);
    const total = order.total ?? order.subtotal + (order.deliveryCharge ?? 0) +
      (order.platformFee ?? 0) + (order.farmerSupportFee ?? 0);
    document.getElementById('sumTotal').textContent = rupees(total);
    // On small screens keep the total and action together. Always show additional fees.
    const fees = [order.deliveryCharge, order.platformFee, order.farmerSupportFee];
    const compact = window.matchMedia('(max-width: 42rem)').matches;
    document.querySelector('.checkout-breakdown').open = !compact || fees.some(fee => Number(fee) > 0);
  }

  return { rupees, loadOrder, showPhoto, showFarmer, renderSummary };
})();

const API_BASE = '/biharikisan/buyer';
const detail = document.getElementById('productDetail');
const productId = detail.dataset.id;
const photo = document.getElementById('mainImage');
const missingPhoto = document.getElementById('missingPhoto');
const loading = document.getElementById('productLoading');
const failure = document.getElementById('productFailure');
const feedback = document.getElementById('productFeedback');
const badge = document.getElementById('cartBadge');
const addButton = document.getElementById('addToCartBtn');
const buyButton = document.getElementById('buyNowBtn');
const minus = document.getElementById('qtyMinus');
const plus = document.getElementById('qtyPlus');
let product;
let quantity = 1;

function showCartCount(count) {
  if (!Number.isInteger(count) || count < 0) return;
  badge.textContent = count;
  badge.hidden = count === 0;
  badge.parentElement.setAttribute('aria-label', 'My cart, ' + count + ' items');
}

async function loadCartCount() {
  try {
    const response = await fetch(API_BASE + '/view-Cart', { credentials: 'include' });
    const data = await response.json();
    // A later add-to-cart response takes precedence over this initial request.
    if (response.ok && data.success && !badge.textContent) showCartCount(data.cartCount ?? data.items?.length);
  } catch {
    // The product can still be viewed if the count is unavailable.
  }
}

function updateQuantity(next) {
  const maximum = Math.floor(product.availableQuantity);
  quantity = Math.min(Math.max(next, 1), maximum);
  document.getElementById('qtyValue').textContent = quantity;
  document.getElementById('totalValue').textContent = BuyerCheckout.rupees(quantity * product.price);
  minus.disabled = quantity <= 1;
  plus.disabled = quantity >= maximum;
  if (!addButton.hasAttribute('aria-busy')) addButton.disabled = quantity === 0;
  if (!buyButton.hasAttribute('aria-busy')) buyButton.disabled = quantity === 0;
  feedback.hidden = true;
}

async function loadProduct() {
  try {
    const response = await fetch(API_BASE + '/order-Page/' + productId, { credentials: 'include' });
    const data = await response.json();
    if (!response.ok || data.price == null || data.availableQuantity == null ||
        !Number.isFinite(+data.price) || !Number.isFinite(+data.availableQuantity)) {
      throw new Error('Missing product information');
    }
    product = data;
    product.availableQuantity = Math.max(0, Number(data.availableQuantity));
    product.price = Number(data.price);
    product.productDesc ||= 'Fresh crop';
    product.sellerName ||= document.getElementById('farmerName').textContent || 'Seller unavailable';
    product.sellerAddress ||= document.getElementById('farmerLocation').textContent;
    document.title = product.productDesc + ' · Bihari Kisan';
    document.getElementById('productName').textContent = product.productDesc;
    BuyerCheckout.showFarmer(product.sellerName, product.sellerAddress);
    const price = document.getElementById('unitPrice');
    price.textContent = BuyerCheckout.rupees(product.price);
    const unit = document.createElement('small');
    unit.textContent = ' / kg';
    price.append(unit);
    const stock = document.getElementById('stock');
    stock.textContent = product.availableQuantity >= 1
      ? product.availableQuantity.toLocaleString('en-IN') + ' kg available' : 'Sold out';
    stock.classList.toggle('sold-out', product.availableQuantity < 1);
    photo.hidden = !product.productImageUri;
    missingPhoto.hidden = !photo.hidden;
    if (product.productImageUri) {
      photo.alt = product.productDesc;
      photo.src = product.productImageUri;
    }
    updateQuantity(1);
    failure.hidden = true;
    detail.hidden = false;
  } catch {
    failure.hidden = false;
  } finally {
    loading.hidden = true;
  }
}

function saveOrder() {
  const subtotal = quantity * product.price;
  localStorage.setItem('bkOrder', JSON.stringify({
    productId, productName: product.productDesc, productImage: product.productImageUri || '',
    sellerId: product.sellerId || '', sellerName: product.sellerName, sellerLocation: product.sellerAddress,
    quantity, unit: 'KG', pricePerUnit: product.price, subtotal,
    deliveryCharge: 0, platformFee: 0, farmerSupportFee: 0, total: subtotal
  }));
}

function showFeedback(message, error, linkToCart = false) {
  feedback.textContent = message;
  feedback.classList.toggle('checkout-error', error);
  if (linkToCart) {
    const link = document.createElement('a');
    link.href = '/cart';
    link.textContent = 'View cart';
    feedback.append(' ', link);
  }
  feedback.hidden = false;
  feedback.scrollIntoView({ block: 'nearest' });
}

addButton.addEventListener('click', () => BkLoading.run(addButton, 'Adding', async () => {
  feedback.hidden = true;
  const requested = quantity;
  try {
    const response = await fetch(API_BASE + '/add-To-Cart/' + productId, {
      method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ quantity: requested })
    });
    const data = await response.json();
    showCartCount(data.cartCount);
    if (!response.ok || !data.success) {
      showFeedback(data.message || 'Could not add this crop. Try again.', true, response.status === 409);
      return;
    }
    showFeedback(requested + ' kg added to your cart.', false, true);
  } catch {
    showFeedback('Could not confirm the update. Check your cart before retrying.', true, true);
  }
}));

buyButton.addEventListener('click', () => {
  const finish = BkLoading.start(buyButton, 'Preparing');
  if (!finish) return;
  try {
    saveOrder();
    window.addEventListener('pageshow', finish, { once: true });
    window.location.href = '/orderSummery';
  } catch {
    finish();
    showFeedback('Could not prepare checkout. Allow browser storage and try again.', true);
  }
});

photo.addEventListener('error', () => {
  photo.hidden = true;
  missingPhoto.hidden = false;
});
minus.addEventListener('click', () => updateQuantity(quantity - 1));
plus.addEventListener('click', () => updateQuantity(quantity + 1));
failure.querySelector('button').addEventListener('click', event =>
  BkLoading.run(event.currentTarget, 'Retrying', loadProduct));
BkLoading.skeleton(loading, 'Loading crop', 1, 'cards');
loadProduct();
loadCartCount();

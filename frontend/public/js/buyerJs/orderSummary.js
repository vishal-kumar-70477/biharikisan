const API_BASE = '/biharikisan/buyer';
const addressList = document.getElementById('addressList');
const modal = document.getElementById('addressModal');
const form = document.getElementById('addressForm');
const closeButton = document.getElementById('closeAddressModal');
const editButton = document.getElementById('changeAddressBtn');
const addButton = document.getElementById('addAddressBtn');
const continueButton = document.getElementById('continueBtn');
const notice = document.getElementById('addressNotice');
const warning = document.getElementById('addressWarning');
const formError = document.getElementById('addressError');
const order = BuyerCheckout.loadOrder();
let addresses = {};
let selectedKey;
let editing = false;

function selectAddress(key) {
  selectedKey = key;
  const steps = document.querySelectorAll('.checkout-steps li');
  const current = addresses[key] ? 2 : 1;
  steps.forEach((step, index) => {
    step.classList.toggle('is-done', index < current);
    if (index === current) step.setAttribute('aria-current', 'step');
    else step.removeAttribute('aria-current');
    step.querySelector('span').textContent = index < current ? '\u2713' : index + 1;
  });
  continueButton.disabled = !addresses[key];
  // The existing edit and placement endpoints use the primary address.
  editButton.hidden = !addresses.address;
  editButton.textContent = key === 'address2' ? 'Edit home' : 'Edit';
  warning.textContent = 'Orders currently ship to your home address. Edit Home to change the delivery location.';
  warning.hidden = key !== 'address2';
  try {
    if (key) localStorage.setItem('bkSelectedAddressKey', key);
  } catch {
    // Continue will report unavailable storage if it cannot save the order.
  }
}

function renderAddresses() {
  const keys = ['address', 'address2'].filter(key => addresses[key]?.village || addresses[key]?.district);
  if (!keys.includes(selectedKey)) selectedKey = keys[0];
  addressList.replaceChildren();
  addButton.hidden = keys.length === 2;

  if (!keys.length) {
    addressList.innerHTML = '<p>Add a delivery address to continue.</p>';
  }
  for (const key of keys) {
    const address = addresses[key];
    const label = document.createElement('label');
    label.className = 'address-option';
    const radio = document.createElement('input');
    radio.type = 'radio';
    radio.name = 'deliveryAddress';
    radio.value = key;
    radio.checked = key === selectedKey;
    radio.addEventListener('change', () => selectAddress(key));

    const text = document.createElement('span');
    const title = document.createElement('strong');
    title.textContent = key === 'address' ? 'Home' : 'Other';
    const line = document.createElement('small');
    line.textContent = [address.village, address.district, address.state, address.pincode]
      .filter(Boolean).join(', ');
    text.append(title, line);
    label.append(radio, text);
    addressList.append(label);
  }
  selectAddress(selectedKey);
}

async function loadAddresses() {
  try {
    const response = await fetch(API_BASE + '/view-Addresses', { credentials: 'include' });
    const data = await response.json();
    if (!response.ok || !data.success) throw new Error('Address lookup failed');
    addresses = data.addresses || {};
    renderAddresses();
  } catch {
    continueButton.disabled = true;
    editButton.hidden = addButton.hidden = true;
    addressList.innerHTML = `
      <p class="checkout-error" role="alert">Could not load your addresses.</p>
      <button type="button" class="checkout-link">Retry</button>`;
    addressList.querySelector('button').onclick = event =>
      BkLoading.run(event.currentTarget, 'Retrying', loadAddresses);
  }
}

function openForm(edit) {
  editing = edit;
  form.reset();
  formError.hidden = true;
  notice.hidden = true;
  document.getElementById('addressModalTitle').textContent = edit ? 'Edit home address' : 'Add address';
  if (edit) {
    for (const input of form.querySelectorAll('input')) {
      input.value = addresses.address[input.name] || '';
    }
  }
  modal.showModal();
}

editButton.onclick = () => openForm(true);
addButton.onclick = () => openForm(false);
closeButton.onclick = () => modal.close();
modal.addEventListener('cancel', event => {
  if (closeButton.disabled) event.preventDefault();
});
modal.addEventListener('click', event => {
  if (event.target !== modal || closeButton.disabled) return;
  const box = modal.getBoundingClientRect();
  if (event.clientX < box.left || event.clientX > box.right ||
      event.clientY < box.top || event.clientY > box.bottom) modal.close();
});

form.addEventListener('submit', event => {
  event.preventDefault();
  const fields = Array.from(form.querySelectorAll('input'));
  const address = {};
  for (const field of fields) {
    address[field.name] = field.value.trim();
    if (!address[field.name]) {
      formError.textContent = 'Complete all address fields.';
      formError.hidden = false;
      field.focus();
      return;
    }
  }
  BkLoading.run(form.querySelector('[type="submit"]'), 'Saving', async () => {
    formError.hidden = true;
    closeButton.disabled = true;
    fields.forEach(field => { field.readOnly = true; });
    try {
      const response = await fetch(API_BASE + (editing ? '/edit-Address' : '/add-Address'), {
        method: 'POST', credentials: 'include',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(editing ? { ...address, addressKey: 'address' } : address)
      });
      const data = await response.json();
      if (!response.ok || !data.success) {
        formError.textContent = data.message || 'Could not save your address. Try again.';
        formError.hidden = false;
        return;
      }
      if (editing) selectedKey = 'address';
      await loadAddresses();
      modal.close();
      notice.textContent = editing ? 'Home address updated.' : 'Address saved.';
      notice.hidden = false;
      if (!document.activeElement || document.activeElement === document.body) {
        addressList.querySelector('input:checked, button')?.focus();
      }
    } catch {
      formError.textContent = 'Could not confirm the update. Check your connection and try again.';
      formError.hidden = false;
    } finally {
      fields.forEach(field => { field.readOnly = false; });
      closeButton.disabled = false;
      if (!formError.hidden) formError.scrollIntoView({ block: 'nearest' });
    }
  });
});

continueButton.addEventListener('click', () => {
  const address = addresses[selectedKey];
  if (!address) return;
  const finish = BkLoading.start(continueButton, 'Opening payment');
  if (!finish) return;
  try {
    localStorage.setItem('bkOrder', JSON.stringify({
      ...order, deliveryAddress: address, selectedAddressKey: selectedKey
    }));
    localStorage.setItem('bkSelectedAddress', JSON.stringify(address));
    localStorage.setItem('bkSelectedAddressKey', selectedKey);
    window.addEventListener('pageshow', finish, { once: true });
    window.location.href = '/payment';
  } catch {
    finish();
    const error = document.getElementById('continueError');
    error.textContent = 'Could not save your selection. Allow browser storage and try again.';
    error.hidden = false;
  }
});

if (order) {
  BuyerCheckout.renderSummary(order);
  document.getElementById('itemSeller').textContent = order.sellerName || '';
  document.getElementById('itemLocation').textContent = order.sellerLocation || '';
  document.getElementById('itemPrice').textContent = BuyerCheckout.rupees(order.pricePerUnit) + ' / ' + (order.unit || 'kg');
  document.getElementById('itemSubtotal').textContent = BuyerCheckout.rupees(order.subtotal);
  document.getElementById('sumFarmerFee').textContent = BuyerCheckout.rupees(order.farmerSupportFee ?? 0);
  selectedKey = localStorage.getItem('bkSelectedAddressKey') || 'address';
  BkLoading.skeleton(addressList, 'Loading addresses', 1);
  loadAddresses();
}

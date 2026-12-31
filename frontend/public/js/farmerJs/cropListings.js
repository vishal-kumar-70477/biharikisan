// Shared inventory actions for My Farm and Sell Crop.
window.CropListings = (() => {
  const base = '/biharikisan/seller/';
  const byId = id => document.getElementById(id);
  const editDialog = byId('puEditOverlay');
  const deleteDialog = byId('puDeleteOverlay');
  const editForm = byId('puEditForm');
  const grid = byId('productGrid') || byId('puGrid');
  const inventory = Boolean(byId('productGrid'));
  const states = { active: 'Active', lowstock: 'Low stock', soldout: 'Sold out' };
  let listings = [];
  let selected;
  let render;
  let requestNumber = 0;

  async function request(path, method = 'GET', body) {
    const response = await fetch(base + path, { method, credentials: 'include', body });
    const result = await response.json().catch(() => ({}));
    if (!response.ok || !result.success) {
      throw new Error(result.message || 'Request failed. Please try again.');
    }
    return result;
  }

  function stockState(crop) {
    const quantity = Number(crop.productQuantity);
    if (crop.productQuantity == null || !Number.isFinite(quantity)) return null;
    return quantity <= 0 ? 'soldout' : quantity <= 10 ? 'lowstock' : 'active';
  }

  function price(crop) {
    return crop.productPrice == null ? 'Price unavailable'
      : '₹' + Number(crop.productPrice).toLocaleString('en-IN') + ' / kg';
  }

  function showMessage(element, text, error = false) {
    element.textContent = text;
    element.classList.toggle('is-error', error);
    element.hidden = !text;
  }

  function makeRow(crop) {
    const row = byId('cropRow').content.firstElementChild.cloneNode(true);
    row.dataset.id = crop._id;
    const photo = row.querySelector('img');
    photo.onerror = () => photo.replaceWith('No photo');
    if (crop.productImageUri) photo.src = crop.productImageUri;
    else photo.replaceWith('No photo');
    row.querySelector('h3').textContent = crop.productDesc || 'Untitled crop';
    const stock = stockState(crop);
    row.querySelector('.crop-stock').textContent = stock ? crop.productQuantity + ' kg' : 'Stock unavailable';
    const badge = row.querySelector('.crop-state');
    badge.hidden = !stock && !crop.localCopy;
    if (stock) badge.classList.add(stock);
    badge.textContent = crop.localCopy ? 'Local copy' : states[stock];
    row.querySelector('.crop-price').textContent = price(crop);
    if (inventory) {
      row.querySelector('.crop-actions > [data-action="delete"]').remove();
      if (stock === 'soldout' || crop.localCopy) row.querySelector('[data-action="mark-soldout"]').remove();
    } else {
      row.querySelector('[data-action="view"]').remove();
      row.querySelector('details').remove();
    }
    return row;
  }

  function showRows(crops) {
    grid.replaceChildren(...crops.map(makeRow));
    if (crops.length) return;
    const empty = document.createElement('div');
    empty.className = 'role-panel listing-empty';
    if (listings.length) {
      empty.textContent = 'No crops match your search and filters.';
    } else if (inventory) {
      empty.innerHTML = '<h2>No crops listed</h2><a class="role-link" href="/farmerProduct">List your first crop</a>';
    } else {
      empty.textContent = 'Your crops will appear here once listed.';
    }
    grid.append(empty);
  }

  function setFiltersEnabled(enabled) {
    byId('statGrid').inert = !enabled;
    document.querySelector('.farm-toolbar').inert = !enabled;
  }

  async function load() {
    const current = ++requestNumber;
    try {
      const result = await request('view-Products');
      if (!Array.isArray(result.data)) throw new Error('Listings unavailable.');
      if (current !== requestNumber) return;
      if (inventory) setFiltersEnabled(true);
      listings = result.data;
      render(listings);
    } catch {
      if (current !== requestNumber) return;
      grid.innerHTML = '<div class="role-panel listing-empty" role="alert"><p>Could not load your crops.</p><button class="dashboard-retry" type="button">Retry</button></div>';
      grid.querySelector('button').onclick = event => BkLoading.run(event.currentTarget, 'Retrying', load);
      document.querySelectorAll('#statGrid strong, #puCount').forEach(el => { el.textContent = '–'; });
      if (inventory) {
        setFiltersEnabled(false);
        byId('paginationRow').hidden = true;
      }
    }
  }

  function setupPicker(form, prefix) {
    const input = byId(prefix + 'FileInput');
    const zone = byId(prefix + 'Dropzone');
    const prompt = byId(prefix + 'DropzoneEmpty');
    const preview = byId(prefix + 'PreviewImg');
    const remove = byId(prefix + 'RemoveImg');
    const error = byId(prefix + 'FileError');
    let savedPhoto = '';
    let objectURL;

    function display(file) {
      if (objectURL) URL.revokeObjectURL(objectURL);
      objectURL = file ? URL.createObjectURL(file) : '';
      const src = objectURL || savedPhoto;
      preview.hidden = !src;
      prompt.hidden = Boolean(src);
      remove.hidden = !file;
      if (src) preview.src = src;
      else preview.removeAttribute('src');
      error.hidden = true;
    }

    function choose(file) {
      if (!file) return;
      if (!file.type.startsWith('image/')) {
        input.value = '';
        display(null);
        showMessage(error, 'Choose an image file.', true);
        return;
      }
      display(file);
    }

    input.addEventListener('change', () => choose(input.files[0]));
    preview.addEventListener('error', () => {
      preview.hidden = true;
      prompt.hidden = false;
    });
    for (const type of ['dragover', 'dragleave', 'drop']) {
      zone.addEventListener(type, event => {
        event.preventDefault();
        zone.classList.toggle('dragging', type === 'dragover');
        if (type === 'drop' && event.dataTransfer.files.length) {
          const transfer = new DataTransfer();
          transfer.items.add(event.dataTransfer.files[0]);
          input.files = transfer.files;
          choose(input.files[0]);
        }
      });
    }
    remove.onclick = () => {
      input.value = '';
      display(null);
      input.focus();
    };
    form.elements.productDesc.addEventListener('input', event => event.target.setCustomValidity(''));
    return source => {
      savedPhoto = source || '';
      form.reset();
      display(null);
    };
  }

  const resetEdit = setupPicker(editForm, 'puEdit');
  function openEdit(crop) {
    selected = crop;
    resetEdit(crop.productImageUri);
    const fields = editForm.elements;
    fields.productDesc.value = crop.productDesc || '';
    fields.productQuantity.value = crop.productQuantity ?? '';
    fields.productPrice.value = crop.productPrice ?? '';
    fields.productDesc.setCustomValidity('');
    editForm.querySelector(':scope > [role="alert"]').hidden = true;
    byId('editTitle').textContent = crop.localCopy ? 'Edit local copy' : 'Edit crop';
    fields.productImage.disabled = Boolean(crop.localCopy);
    byId('puEditDropzone').hidden = Boolean(crop.localCopy);
    editDialog.showModal();
  }

  function validDescription(form) {
    const field = form.elements.productDesc;
    field.setCustomValidity(field.value.trim() ? '' : 'Enter a crop description.');
    return form.reportValidity();
  }

  function cropData(form) {
    const body = new FormData(form);
    body.set('productDesc', form.elements.productDesc.value.trim());
    if (!form.elements.productImage.files.length) body.delete('productImage');
    return body;
  }

  async function mutate(dialog, button, label, operation) {
    const error = dialog.querySelector('[role="alert"]:not([id])');
    error.hidden = true;
    await BkLoading.run(button, label, async () => {
      try {
        await operation();
        dialog.close();
        await load();
      } catch (err) {
        showMessage(error, err.message, true);
        error.scrollIntoView({ block: 'nearest' });
      }
    });
  }

  editForm.addEventListener('submit', event => {
    event.preventDefault();
    if (!validDescription(editForm)) return;
    const body = cropData(editForm);
    if (selected.localCopy) {
      Object.assign(selected, Object.fromEntries(body));
      editDialog.close();
      render(listings);
      return;
    }
    mutate(editDialog, byId('puEditSubmitBtn'), 'Saving', () =>
      request('edit-Products/' + selected._id, 'PATCH', body));
  });

  byId('puDeleteConfirm').onclick = event => {
    if (selected.localCopy) {
      listings = listings.filter(crop => crop !== selected);
      deleteDialog.close();
      render(listings);
      return;
    }
    mutate(deleteDialog, event.currentTarget, 'Deleting', () =>
      request('delete-Products/' + selected._id, 'DELETE'));
  };

  document.querySelectorAll('.crop-dialog').forEach(dialog => {
    dialog.addEventListener('cancel', event => {
      if (dialog.querySelector('[aria-busy]')) event.preventDefault();
    });
    dialog.addEventListener('click', event => {
      if (dialog.querySelector('[aria-busy]')) return;
      if (event.target.closest('[data-close]')) dialog.close();
      if (event.target !== dialog) return;
      const box = dialog.getBoundingClientRect();
      if (event.clientX < box.left || event.clientX > box.right ||
          event.clientY < box.top || event.clientY > box.bottom) dialog.close();
    });
  });

  function closeMenus(except) {
    grid.querySelectorAll('details[open]').forEach(menu => {
      if (menu !== except && !menu.querySelector('[aria-busy]')) menu.open = false;
    });
  }

  document.addEventListener('click', event => closeMenus(event.target.closest('.crop-options')));
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    grid.querySelector('details[open] summary')?.focus();
    closeMenus();
  });

  function init(onRender, onAction) {
    render = onRender;
    if (inventory) setFiltersEnabled(false);
    grid.addEventListener('click', event => {
      const button = event.target.closest('[data-action]');
      if (!button) return;
      const id = button.closest('article').dataset.id;
      const crop = listings.find(item => String(item._id) === id);
      if (!crop) return;
      const action = button.dataset.action;
      if (action !== 'mark-soldout') closeMenus();
      if (action === 'edit') openEdit(crop);
      else if (action === 'delete') {
        selected = crop;
        byId('puDeleteProductName').textContent = crop.productDesc || 'this crop';
        deleteDialog.querySelector('[role="alert"]').hidden = true;
        deleteDialog.showModal();
      } else onAction?.(action, crop, button);
    });
    BkLoading.skeleton(grid, 'Loading crops');
    load();
  }

  return { init, load, request, showRows, price, stockState, showMessage, setupPicker, validDescription, cropData, openEdit };
})();

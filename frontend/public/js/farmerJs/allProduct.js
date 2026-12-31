(() => {
  const byId = id => document.getElementById(id);
  const { showRows, price, stockState, showMessage } = CropListings;
  const filters = byId('statGrid');
  const search = byId('searchInput');
  const category = byId('categoryFilter');
  const sort = byId('sortFilter');
  const pagination = byId('paginationControls');
  const toast = byId('toast');
  const detail = byId('viewModalOverlay');
  const pageSize = 9;
  let crops = [];
  let page = 1;
  let status = 'all';
  let ready = false;
  let hideToast;

  function notify(message, error = false) {
    showMessage(toast, message, error);
    clearTimeout(hideToast);
    hideToast = setTimeout(() => { toast.hidden = true; }, 4000);
  }

  function render() {
    if (!ready) return;
    const query = search.value.trim().toLowerCase();
    const filtered = crops.filter(crop =>
      (status === 'all' || stockState(crop) === status) &&
      (category.value === 'all' || crop.category === category.value) &&
      (crop.productDesc || '').toLowerCase().includes(query)
    );
    // The seller API returns listings in insertion order.
    switch (sort.value) {
      case 'newest': filtered.reverse(); break;
      case 'price-asc': filtered.sort((a,b) => a.productPrice - b.productPrice); break;
      case 'price-desc': filtered.sort((a,b) => b.productPrice - a.productPrice); break;
      case 'stock-asc': filtered.sort((a,b) => a.productQuantity - b.productQuantity); break;
    }
    const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
    page = Math.min(page, totalPages);
    const start = (page - 1) * pageSize;
    showRows(filtered.slice(start, start + pageSize));
    byId('paginationRow').hidden = totalPages < 2;
    byId('paginationInfo').textContent = 'Page ' + page + ' of ' + totalPages;
    pagination.replaceChildren();
    for (const [label, target] of [['Previous', page - 1], ['Next', page + 1]]) {
      const button = document.createElement('button');
      button.textContent = label;
      button.disabled = target < 1 || target > totalPages;
      button.onclick = () => {
        page = target;
        render();
        search.focus({ preventScroll: true });
        filters.scrollIntoView({ block: 'start' });
      };
      pagination.append(button);
    }
  }

  function updateListings(items) {
    crops = items;
    ready = true;
    const previous = category.value;
    const categories = [...new Set(crops.map(crop => crop.category).filter(Boolean))];
    category.replaceChildren(new Option('All categories', 'all'), ...categories.map(name => new Option(name, name)));
    if (categories.includes(previous)) category.value = previous;
    category.hidden = !categories.length;
    filters.querySelectorAll('button').forEach(button => {
      const key = button.dataset.filter;
      const count = crops.filter(crop => key === 'all' || stockState(crop) === key).length;
      button.querySelector('strong').textContent = count;
    });
    render();
  }

  function viewCrop(crop) {
    const body = byId('viewModalBody');
    body.replaceChildren();
    if (crop.productImageUri) {
      const image = new Image();
      image.alt = crop.productDesc || 'Crop';
      image.src = crop.productImageUri;
      image.onerror = () => image.replaceWith('No photo');
      body.append(image);
    }
    const name = document.createElement('strong');
    name.textContent = crop.productDesc;
    body.append(name);
    const rows = [
      ['Stock', stockState(crop) ? crop.productQuantity + ' kg' : 'Unavailable'], ['Price', price(crop)],
      ['Category', crop.category], ['Views', crop.viewCount], ['Orders', crop.orderCount]
    ];
    for (const [label, value] of rows) {
      if (value == null) continue;
      const line = document.createElement('p');
      const text = document.createElement('span');
      text.textContent = value;
      line.append(label, text);
      body.append(line);
    }
    byId('viewEditBtn').onclick = () => {
      detail.close();
      CropListings.openEdit(crop);
    };
    detail.showModal();
  }

  function onAction(action, crop, button) {
    if (action === 'view') viewCrop(crop);
    if (action === 'duplicate') {
      // As before, copies exist only in this browser until the listings are refreshed.
      crops.push({ ...crop, _id: 'tmp-' + Date.now(), localCopy: true,
        productDesc: crop.productDesc + ' (Copy)', viewCount: null, orderCount: null });
      updateListings(crops);
      notify('Local copy created. Refreshing the listings will discard it.');
    }
    if (action === 'mark-soldout') {
      BkLoading.run(button, 'Updating', async () => {
        const body = new FormData();
        body.set('productDesc', crop.productDesc);
        body.set('productPrice', crop.productPrice);
        body.set('productQuantity', '0');
        try {
          await CropListings.request('edit-Products/' + crop._id, 'PATCH', body);
          notify('Crop marked sold out.');
          await CropListings.load();
        } catch (error) {
          button.closest('details').open = false;
          notify(error.message, true);
        }
      });
    }
  }

  filters.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    status = button.dataset.filter;
    filters.querySelectorAll('button').forEach(el => el.setAttribute('aria-pressed', String(button === el)));
    page = 1;
    render();
  });
  search.oninput = category.onchange = sort.onchange = () => {
    page = 1;
    render();
  };
  CropListings.init(updateListings, onAction);
})();

(() => {
  const grid = document.getElementById('topProductsGrid');
  const counts = ['totalProductCount', 'farmLow', 'farmSold'].map(id => document.getElementById(id));

  function cropRow(product) {
    const row = document.createElement('article');
    row.className = 'farm-list-row';
    row.innerHTML = '<div class="product-mini-img"></div><div><strong></strong><p></p></div><b></b>';
    const photo = row.firstElementChild;
    if (product.productImageUri) {
      const image = document.createElement('img');
      image.loading = 'lazy';
      image.alt = '';
      image.src = product.productImageUri;
      photo.append(image);
    } else photo.textContent = 'No photo';
    row.querySelector('strong').textContent = product.productDesc || 'Untitled crop';
    row.querySelector('p').textContent = product.productQuantity == null
      ? 'Quantity unavailable' : product.productQuantity + ' kg';
    row.querySelector('b').textContent = product.productPrice == null
      ? 'Price unavailable' : '₹' + Number(product.productPrice).toLocaleString('en-IN') + ' / kg';
    return row;
  }

  async function loadCrops() {
    try {
      const response = await fetch('/biharikisan/seller/view-Products', { credentials: 'include' });
      const result = await response.json();
      if (!response.ok || !result.success || !Array.isArray(result.data)) throw new Error();
      const crops = result.data;
      // Use the same stock thresholds as My Farm.
      const low = crops.filter(p => p.productQuantity > 0 && p.productQuantity <= 10);
      const sold = crops.filter(p => p.productQuantity != null && p.productQuantity <= 0);
      [crops, low, sold].forEach((group, i) => { counts[i].textContent = group.length; });
      grid.replaceChildren(...crops.slice(-3).reverse().map(cropRow));
      if (!crops.length) grid.innerHTML = '<p class="farm-state">Your crops will appear here once listed.</p>';
    } catch {
      counts.forEach(el => { el.textContent = '–'; });
      grid.innerHTML = '<div class="farm-state" role="alert"><p>Could not load your crops.</p><button type="button" class="dashboard-retry">Retry</button></div>';
      grid.querySelector('button').onclick = event => BkLoading.run(event.currentTarget, 'Retrying', loadCrops);
    }
  }

  counts.forEach(el => BkLoading.skeleton(el, 'Loading count', 1, 'count'));
  BkLoading.skeleton(grid, 'Loading crops');
  loadCrops();
})();

function safeCreateIcons(){
    if(window.lucide && typeof lucide.createIcons === 'function'){
      try{ lucide.createIcons(); } catch(err){}
    }
  }
  safeCreateIcons();
  const hamburgerBtn = document.getElementById('hamburgerBtn');
  const sidebar = document.getElementById('sidebar');
  hamburgerBtn?.addEventListener('click', () => {
    if (!sidebar) return;
    const open = sidebar.classList.toggle('open');
    hamburgerBtn.setAttribute('aria-expanded', String(open));
  });

const logoutBtn = document.getElementById("logoutBtn");

logoutBtn.addEventListener("click", async (e) => {
    e.preventDefault();

    if (logoutBtn.hasAttribute('aria-busy')) return;
    const label = logoutBtn.querySelector('.label');
    const original = label?.textContent;
    logoutBtn.setAttribute('aria-busy', 'true');
    if (label) label.textContent = 'Signing out...';
    try {
        const response = await fetch('/biharikisan/auth/logout', { credentials: 'include' });
        const result = await response.json();
        if (!response.ok || !result.success) throw new Error(result.message || 'Please try again.');
        window.location.href = '/';
    } catch (error) {
        logoutBtn.removeAttribute('aria-busy');
        if (label) label.textContent = original;
        alert('Could not sign out. ' + error.message);
    }
});

async function loadTotalProducts(retry = false) {
    const count = document.getElementById('totalProductCount');
    if (!count) return;
    if (!retry) BkLoading.skeleton(count, 'Loading product count', 1, 'count');
    try {
        const response = await fetch('/biharikisan/seller/count-Products', { credentials:'include' });
        const result = await response.json();
        if (!response.ok || !result.success || result.totalProducts == null) throw new Error('Count unavailable');
        count.textContent = result.totalProducts;
    } catch {
        count.innerHTML = 'Unavailable <button class="dashboard-retry" type="button">Retry count</button>';
        count.querySelector('button').onclick = e => BkLoading.run(e.currentTarget, 'Retrying...', () => loadTotalProducts(true));
    }
}

loadTotalProducts();


// =============================================================
// NEW — Top Products (dashboard preview of the seller's own listings)
// Pulls the same data as the Sell My Crop page, shows the first few.
// =============================================================

function escapeHTMLDash(str) {
    const d = document.createElement("div");
    d.textContent = str == null ? "" : String(str);
    return d.innerHTML.replaceAll('"', '&quot;');
}

function formatPriceDash(v) {
    const n = Number(v);
    if (v == null || v === '' || !Number.isFinite(n)) return 'Price unavailable';
    return `₹${n.toLocaleString("en-IN")}`;
}

function topProductCardHTML(p) {
    const img = p.productImageUri || "";
    return `
      <div class="product-mini-card">
        <div class="product-mini-img">
          ${img ? `<img src="${escapeHTMLDash(img)}" alt="${escapeHTMLDash(p.productDesc || "Product")}" loading="lazy">` : "No photo"}
        </div>
        <div class="product-mini-body">
          <div class="product-mini-desc">${escapeHTMLDash(p.productDesc || "Untitled product")}</div>
          <div class="product-mini-meta">
            <span class="product-mini-qty">${p.productQuantity == null ? "Quantity unavailable" : escapeHTMLDash(p.productQuantity) + " kg"}</span>
            <span class="product-mini-price">${formatPriceDash(p.productPrice)}</span>
          </div>
        </div>
      </div>
    `;
}

async function loadTopProducts(retry = false) {
    const grid = document.getElementById("topProductsGrid");
    if (!grid) return;

    if (!retry) BkLoading.skeleton(grid, 'Loading products', 3, 'cards');

    try {
        const response = await fetch(
            "/biharikisan/seller/view-Products",
            {
                method: "GET",
                credentials: "include"
            }
        );

        const result = await response.json();

        if (!response.ok || !result.success || !Array.isArray(result.data)) throw new Error('Products unavailable');
        const products = result.data;

        if (products.length === 0) {
            grid.innerHTML = `
              <div class="top-products-empty">
                <i data-lucide="package-open"></i>
                <div>No products listed yet — <a href="/farmerProduct" style="color:var(--secondary); font-weight:700;">list your first crop</a>.</div>
              </div>
            `;
            safeCreateIcons();
            return;
        }

        // Show the 3 most recently added products on the dashboard
        const preview = products.slice(-3).reverse();
        grid.innerHTML = preview.map(topProductCardHTML).join("");
        safeCreateIcons();

    } catch (error) {
        grid.innerHTML = '<div class="top-products-empty dashboard-error">Could not load products. <button type="button" class="dashboard-retry">Retry</button></div>';
        grid.querySelector('button').onclick = e => BkLoading.run(e.currentTarget, 'Retrying...', () => loadTopProducts(true));
    }
}

loadTopProducts();

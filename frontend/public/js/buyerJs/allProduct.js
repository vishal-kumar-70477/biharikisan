// ---- Config: adjust these to match your backend routes ----
const API_BASE = "/biharikisan/buyer";

const PRODUCTS_ENDPOINT = `${API_BASE}/browse-Products`;
const SEARCH_ENDPOINT = `${API_BASE}/search`;

// ---- State ----
let allProducts = [];
let searchTerm = "";


// ---- DOM refs ----
const skeletonGrid = document.getElementById("skeletonGrid");
const productGrid = document.getElementById("productGrid");
const emptyState = document.getElementById("emptyState");
const emptyTitle = document.getElementById("emptyTitle");
const emptySub = document.getElementById("emptySub");
const errorBanner = document.getElementById("errorBanner");
const searchInput = document.getElementById("searchInput");
const searchForm = document.getElementById("productSearchForm");
const searchButton = document.getElementById("searchButton");


// ---- Helpers ----
function currency(n) {
  return `\u20B9${Number(n).toLocaleString("en-IN")}`;
}


function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str ?? "";
  return div.innerHTML.replaceAll('"', '&quot;');
}


function renderSkeletons(count = 6) {
  skeletonGrid.innerHTML = Array.from({ length: count })
    .map(
      () => `
      <div class="skeleton-card">
        <div class="skeleton-img"></div>

        <div class="skeleton-body">
          <div class="skeleton-line" style="width:40%"></div>
          <div class="skeleton-line" style="width:85%"></div>
          <div class="skeleton-line" style="width:60%"></div>
          <div class="skeleton-btn"></div>
        </div>
      </div>`
    )
    .join("");
}


function showError(message) {
  const retry = document.createElement('button');
  retry.type = 'button';
  retry.className = 'dashboard-retry';
  retry.textContent = 'Retry';
  retry.addEventListener('click', () => BkLoading.run(retry, 'Retrying...', () => fetchProducts(true)));
  errorBanner.replaceChildren(message + ' ', retry);
  errorBanner.classList.remove("hidden");
}


function hideError() {
  errorBanner.classList.add("hidden");
}


// ---- Fetch products ----
async function fetchProducts(retry = false) {
  if (!retry) {
    renderSkeletons();
    skeletonGrid.classList.remove("hidden");
    productGrid.classList.add("hidden");
    emptyState.classList.add("hidden");
    hideError();
  }

  try {

    const res = await fetch(PRODUCTS_ENDPOINT, {
      method: "GET",
      credentials: "include",
    });

    const data = await res.json();

    if (res.ok && data.success && Array.isArray(data.products)) {

      hideError();
      allProducts = data.products || [];

      renderProducts();

    } else {

      showError(
        data.message || "Could not load crops."
      );

      allProducts = [];

      renderProducts();
    }

  } catch (err) {

    console.error("Fetch products error:", err);

    showError(
      "Could not connect to the marketplace."
    );

    allProducts = [];

    renderProducts();

  } finally {

    skeletonGrid.classList.add("hidden");
  }
}


// ---- Render products (applies search filter) ----
function renderProducts() {
  if (!errorBanner.classList.contains("hidden")) return;

  const q = searchTerm.trim();
  const filtered = allProducts;


  document.getElementById('cropCount').textContent = filtered.length + (filtered.length === 1 ? ' crop' : ' crops');

  if (filtered.length === 0) {

    productGrid.classList.add("hidden");

    emptyState.classList.remove("hidden");

    if (q) {

      emptyTitle.textContent =
        "No matching crops";

      emptySub.textContent =
        "Try another crop or seller.";

    } else {

      emptyTitle.textContent =
        "No crops listed yet";

      emptySub.textContent =
        "New listings will appear here.";
    }

    return;
  }


  emptyState.classList.add("hidden");

  productGrid.classList.remove("hidden");

  productGrid.innerHTML =
    filtered.map((p) => cardTemplate(p)).join("");


  filtered.forEach((product, index) => attachCardHandlers(product, productGrid.children[index]));
}


// ---- Card markup ----
function cardTemplate(p) {

  const available = p.productQuantity;

  const outOfStock = available <= 0;

  const disabled = outOfStock ? 'disabled' : '';
  return `
    <article class="crop-tile" data-product-id="${escapeHtml(p.productId)}">
      <div class="crop-photo">
        ${p.productImageUri
          ? `<img loading="lazy" decoding="async" src="${escapeHtml(p.productImageUri)}" alt="">`
          : '<span>No photo</span>'}
      </div>
      <div class="crop-info">
        <h2>${escapeHtml(p.productDesc)}</h2>
        <p>${escapeHtml(p.sellerName)}</p>
        <div class="crop-price">
          <strong>${currency(p.productPrice)}<small> / unit</small></strong>
          <span>${outOfStock ? 'Sold out' : escapeHtml(available) + ' available'}</span>
        </div>
      </div>
      <div class="crop-controls">
        <div class="crop-stepper">
          <button type="button" data-action="dec" aria-label="Decrease quantity" ${disabled}>&minus;</button>
          <input aria-label="Quantity" type="number" inputmode="numeric" value="1" min="1"
                 max="${escapeHtml(available)}" data-qty-input ${disabled}>
          <button type="button" data-action="inc" aria-label="Increase quantity" ${disabled}>+</button>
        </div>
        <span data-total aria-live="polite">Total ${currency(p.productPrice)}</span>
        ${outOfStock
          ? '<button type="button" class="crop-view" disabled>Sold out</button>'
          : `<a class="crop-view" href="/viewproduct/${encodeURIComponent(p.productId)}">View crop</a>`}
      </div>
    </article>`;
}


// ---- Card interactivity ----
function attachCardHandlers(product, card) {
  const qtyInput =
    card.querySelector("[data-qty-input]");

  const totalEl =
    card.querySelector("[data-total]");

  const decBtn =
    card.querySelector('[data-action="dec"]');

  const incBtn =
    card.querySelector('[data-action="inc"]');

  const available = product.productQuantity;


  function clamp(v) {

    if (Number.isNaN(v)) {
      return 1;
    }

    return Math.max(
      1,
      Math.min(available, v)
    );
  }


  function updateTotal() {

    const qty =
      clamp(
        parseInt(
          qtyInput.value,
          10
        )
      );

    qtyInput.value = qty;

    totalEl.textContent =
      `Total ${currency(
        qty * product.productPrice
      )}`;
  }


  // ---- Decrease ----
  decBtn?.addEventListener(
    "click",
    () => {

      qtyInput.value =
        clamp(
          parseInt(
            qtyInput.value,
            10
          ) - 1
        );

      updateTotal();
    }
  );


  // ---- Increase ----
  incBtn?.addEventListener(
    "click",
    () => {

      qtyInput.value =
        clamp(
          parseInt(
            qtyInput.value,
            10
          ) + 1
        );

      updateTotal();
    }
  );


  // ---- Manual quantity ----
  qtyInput?.addEventListener(
    "input",
    updateTotal
  );

}

// ---- Search ----
searchForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  searchTerm = searchInput.value.trim();

  if (!searchTerm) {
    fetchProducts();
    return;
  }

  searchButton.disabled = true;
  searchButton.textContent = "Searching...";
  renderSkeletons();
  skeletonGrid.classList.remove("hidden");
  productGrid.classList.add("hidden");
  emptyState.classList.add("hidden");
  hideError();

  try {
    const res = await fetch(`${SEARCH_ENDPOINT}?q=${encodeURIComponent(searchTerm)}`, {
      method: "GET",
      credentials: "include",
    });
    const data = await res.json();

    if (!res.ok || !data.success) {
      throw new Error(data.message || "Could not search crops.");
    }

    allProducts = Array.isArray(data.products)
      ? data.products.map((product) => ({
          ...product,
          productId: product.productId || product._id,
        }))
      : [];
    renderProducts();
  } catch (err) {
    console.error("Search products error:", err);
    showError(err.message || "Could not connect to the marketplace.");
  } finally {
    skeletonGrid.classList.add("hidden");
    searchButton.disabled = false;
    searchButton.textContent = "Search";
  }
});

fetchProducts();

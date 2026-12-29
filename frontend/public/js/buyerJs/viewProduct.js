/* ==========================================================================
   BIHARI KISAN — Product Details Page Logic
   ========================================================================== */

const API_BASE = "/biharikisan/buyer";

const CART_ENDPOINT = (productId) =>
  `${API_BASE}/add-To-Cart/${productId}`;

const PRODUCT_ENDPOINT = (productId) =>
  `${API_BASE}/order-Page/${productId}`;

const ORDER_ENDPOINT = (productId) =>
  `${API_BASE}/place-Order/${productId}`;

const VIEW_CART_ENDPOINT =
  `${API_BASE}/view-Cart`;


// ================= DOM =================

const qtyValueEl = document.getElementById("qtyValue");
const qtySummaryEl = document.getElementById("qtySummary");
const totalValueEl = document.getElementById("totalValue");

const qtyMinusBtn = document.getElementById("qtyMinus");
const qtyPlusBtn = document.getElementById("qtyPlus");

const addToCartBtn = document.getElementById("addToCartBtn");
const buyNowBtn = document.getElementById("buyNowBtn");

const mainImage = document.getElementById("mainImage");

const cartBadge = document.getElementById("cartBadge");
const loadingShell = document.querySelector(".product-loading-shell");
const contentShell = document.querySelector(".product-content-shell");

function revealProductContent() {
  if (loadingShell) {
    loadingShell.style.display = "none";
  }

  if (contentShell) {
    contentShell.style.display = "grid";
  }
}


// ================= PRODUCT =================

let PRODUCT = {
  productId: PRODUCT_ID,
  productName: "",
  sellerId: "",
  sellerName: "",
  sellerLocation: "",
  pricePerUnit: 0,
  unit: "KG",
  availableStock: 0,
  // The cart and order endpoint currently use the product subtotal only.
  deliveryCharge: 0,
  platformFee: 0,
  farmerSupportFee: 0,
  image: ""
};


// ================= STATE =================

let quantity = 1;

const MIN_QTY = 1;


// ================= HELPERS =================

function formatRupees(amount) {
  return "₹" + Number(amount).toLocaleString("en-IN");
}


// ================= CART BADGE =================

function setCartBadge(count) {

  if (!cartBadge) return;

  cartBadge.textContent = Number(count);

}


function increaseCartBadge() {

  if (!cartBadge) return;

  const currentCount =
    Number(cartBadge.textContent || 0);

  cartBadge.textContent =
    currentCount + 1;

}


// ================= LOAD CART COUNT =================

async function loadCartCount() {

  try {

    const response = await fetch(
      VIEW_CART_ENDPOINT,
      {
        method: "GET",
        credentials: "include"
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return;
    }

    if (
      data.success &&
      Array.isArray(data.items)
    ) {

      setCartBadge(data.items.length);

    }

  } catch (error) {

    console.error(
      "Cart count loading error:",
      error
    );

  }

}


// ================= CART BUTTON =================

function setupCartButton() {

  const cartButton =
    document.querySelector(".bk-icon-btn[aria-label='Cart']");

  if (!cartButton) return;

  cartButton.addEventListener(
    "click",
    () => {

      window.location.href = "/cart";

    }
  );

}


// ================= LOAD PRODUCT =================

const productFailure = document.getElementById('productFailure');
const missingPhoto = document.getElementById('missingPhoto');
productFailure.querySelector('button').addEventListener('click', e => BkLoading.run(e.currentTarget, 'Retrying...', () => loadProduct(true)));
mainImage.addEventListener('error', () => {
  mainImage.hidden = true;
  missingPhoto.hidden = false;
});

async function loadProduct(retry = false) {
  if (!retry) {
    productFailure.hidden = true;
    loadingShell.style.display = '';
    loadingShell.setAttribute('aria-busy', 'true');
  }

  try {

    const response = await fetch(
      PRODUCT_ENDPOINT(PRODUCT_ID),
      {
        method: "GET",
        credentials: "include"
      }
    );

    const data = await response.json();

    if (!response.ok || data.price == null || data.availableQuantity == null) {

      throw new Error(
        data.message || "Product load failed"
      );

    }


    // ================= BACKEND DATA =================

    PRODUCT.productId = PRODUCT_ID;

    PRODUCT.productName =
      data.productDesc || "Fresh Crop";

    PRODUCT.sellerName =
      data.sellerName || "Seller unavailable";

    PRODUCT.pricePerUnit =
      Number(data.price || 0);

    PRODUCT.availableStock =
      Number(data.availableQuantity || 0);

    PRODUCT.image =
      data.productImageUri || "";

    PRODUCT.sellerLocation =
      data.sellerAddress || "";


    // ================= UPDATE PRODUCT NAME =================

    document.querySelector('.bk-breadcrumb [aria-current]').textContent = PRODUCT.productName;
    document.querySelector('.bk-product__name').textContent = PRODUCT.productName;
    document.querySelector('.bk-seller__name').textContent = PRODUCT.sellerName;

    // ================= UPDATE PRICE =================

    const priceEl =
      document.querySelector(".bk-price");

    if (priceEl) {

      priceEl.innerHTML =
        `${formatRupees(PRODUCT.pricePerUnit)}
        <span class="bk-price__unit">
          / KG
        </span>`;

    }


    // ================= UPDATE STOCK =================

    const stockEl =
      document.querySelector(".bk-stock");

    if (stockEl) {

      stockEl.innerHTML =
        `<i class="fa-solid fa-warehouse"></i>
        ${PRODUCT.availableStock.toLocaleString("en-IN")}
        KG available`;

    }


    // ================= PRODUCT IMAGE =================

    mainImage.hidden = !PRODUCT.image;
    missingPhoto.hidden = !!PRODUCT.image;
    if (PRODUCT.image) {

      mainImage.src =
        PRODUCT.image;

      mainImage.alt =
        PRODUCT.productName;

    }


    // ================= QUANTITY =================

    quantity = 1;

    renderQuantity();
    productFailure.hidden = true;
    revealProductContent();


  } catch (error) {

    loadingShell.style.display = 'none';
    productFailure.hidden = false;
  } finally {
    loadingShell.setAttribute('aria-busy', 'false');

  }

}


// ================= QUANTITY =================

function renderQuantity() {

  const maxQty =
    PRODUCT.availableStock > 0
      ? PRODUCT.availableStock
      : 1;


  if (quantity > maxQty) {

    quantity = maxQty;

  }


  qtyValueEl.textContent =
    quantity;


  qtySummaryEl.textContent =
    `${quantity} ${PRODUCT.unit}`;


  const total =
    quantity * PRODUCT.pricePerUnit;


  totalValueEl.textContent =
    formatRupees(total);

}


// ================= MINUS =================

qtyMinusBtn.addEventListener(
  "click",
  () => {

    if (quantity > MIN_QTY) {

      quantity -= 1;

      renderQuantity();

    }

  }
);


// ================= PLUS =================

qtyPlusBtn.addEventListener(
  "click",
  () => {

    if (
      quantity < PRODUCT.availableStock
    ) {

      quantity += 1;

      renderQuantity();

    }

  }
);


// ================= ORDER PAYLOAD =================

function buildOrderPayload() {

  const subtotal =
    quantity * PRODUCT.pricePerUnit;


  const total =
    subtotal +
    PRODUCT.deliveryCharge +
    PRODUCT.platformFee +
    PRODUCT.farmerSupportFee;


  return {

    productId:
      PRODUCT.productId,

    productName:
      PRODUCT.productName,

    productImage:
      PRODUCT.image,

    sellerId:
      PRODUCT.sellerId,

    sellerName:
      PRODUCT.sellerName,

    sellerLocation:
      PRODUCT.sellerLocation,

    quantity,

    unit:
      PRODUCT.unit,

    pricePerUnit:
      PRODUCT.pricePerUnit,

    subtotal,

    deliveryCharge:
      PRODUCT.deliveryCharge,

    platformFee:
      PRODUCT.platformFee,

    farmerSupportFee:
      PRODUCT.farmerSupportFee,

    total

  };

}


// ================= SAVE ORDER =================

function saveOrderToStorage() {

  const order =
    buildOrderPayload();


  localStorage.setItem(
    "bkOrder",
    JSON.stringify(order)
  );


  return order;

}


// ================= ADD TO CART =================

addToCartBtn.addEventListener(
  "click",
  async () => {

    addToCartBtn.disabled = true;

    addToCartBtn.innerHTML =
      `<i class="fa-solid fa-spinner fa-spin"></i>
       Adding...`;


    try {

      const response =
        await fetch(
          CART_ENDPOINT(
            PRODUCT.productId
          ),
          {
            method: "POST",

            credentials: "include",

            headers: {
              "Content-Type":
                "application/json"
            },

            body: JSON.stringify({
              quantity: quantity
            })

          }
        );


      const data =
        await response.json();


      // ================= ERROR =================

      if (!response.ok) {

        throw new Error(
          data.message ||
          "Unable to add product to cart"
        );

      }


      // ================= SUCCESS =================

      /*
         Backend successfully added item.
         Increase header cart count immediately.
      */

      increaseCartBadge();


      saveOrderToStorage();


      addToCartBtn.innerHTML =
        `<i class="fa-solid fa-circle-check"></i>
         Added to Cart`;


    } catch (error) {

      console.error(
        "Add to cart error:",
        error
      );


      addToCartBtn.innerHTML =
        `<i class="fa-solid fa-circle-xmark"></i>
         ${error.message || "Failed"}`;


    } finally {

      addToCartBtn.disabled = false;


      setTimeout(
        () => {

          addToCartBtn.innerHTML =
            `<i class="fa-solid fa-basket-shopping"></i>
             Add to Cart`;

        },
        1800
      );

    }

  }
);


// ================= BUY NOW =================

buyNowBtn.addEventListener(
  "click",
  async () => {

    if (buyNowBtn.disabled) return;

    buyNowBtn.disabled = true;

    buyNowBtn.innerHTML =
      `Preparing order
       <i class="fa-solid fa-spinner fa-spin"></i>`;

    try {

      saveOrderToStorage();
      window.location.href = "/orderSummery";

    } catch (error) {

      console.error(
        "Order preparation error:",
        error
      );

      alert(
        error.message ||
        "Order prepare nahi hua"
      );

      buyNowBtn.disabled = false;
      buyNowBtn.innerHTML =
        `Buy Now
         <i class="fa-solid fa-arrow-right"></i>`;

    }

  }
);


// ================= GALLERY =================

document
  .querySelectorAll(".bk-thumb")
  .forEach(
    (thumb) => {

      thumb.addEventListener(
        "click",
        () => {

          document
            .querySelectorAll(".bk-thumb")
            .forEach(
              (t) =>
                t.classList.remove(
                  "is-active"
                )
            );


          thumb.classList.add(
            "is-active"
          );


          mainImage.src =
            thumb.dataset.img;

        }
      );

    }
  );


// ================= START =================

setupCartButton();

loadProduct();

loadCartCount();
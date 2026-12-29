/* ==========================================================================
   BIHARI KISAN — Payment Page Logic
   ========================================================================== */

const API_BASE = "/biharikisan/buyer";

function formatRupees(amount) {
  return "₹" + Number(amount).toLocaleString("en-IN");
}

function loadOrder() {
    try {
        const saved = JSON.parse(localStorage.getItem('bkOrder'));
        if (saved?.productId && saved.quantity > 0 && Number.isFinite(saved.subtotal)) return saved;
    } catch {
        // Storage can be unavailable in private browsing.
    }
    const main = document.querySelector('main');
    main.innerHTML = '<div class="dashboard-state" role="status"><h1>No order to review</h1><a href="/cart">Return to cart</a> or <a href="/allproduct">browse crops</a>.</div>';
    return null;
}

const order = loadOrder();

if (order) initPayment(order);

function initPayment(order) {
  function renderSummary(order) {
    const image = document.getElementById("itemImage");
    image.alt = order.productName;
    if (order.productImage) image.src = order.productImage;
    else image.replaceWith('No photo');
    document.getElementById("itemName").textContent = order.productName;
    document.getElementById("itemQty").textContent = `${order.quantity} ${order.unit}`;
    document.getElementById("sumProduct").textContent = formatRupees(order.subtotal);
    document.getElementById("sumDelivery").textContent = formatRupees(order.deliveryCharge);
    document.getElementById("sumPlatform").textContent = formatRupees(order.platformFee);
    document.getElementById("sumTotal").textContent = formatRupees(
      order.subtotal + order.deliveryCharge + order.platformFee
    );
  }
  renderSummary(order);

  /* ---------- Payment method switching ---------- */
  let selectedMethod = "upi";
  const methodEls = document.querySelectorAll(".bk-method");

  function selectMethod(methodEl) {
    methodEls.forEach((el) => {
      el.tabIndex = -1;
      el.classList.remove("is-active");
      el.setAttribute("aria-checked", "false");
    });
    document.querySelectorAll(".bk-method__panel").forEach((panel) => {
      panel.hidden = true;
    });

    methodEl.tabIndex = 0;
    methodEl.classList.add("is-active");
    methodEl.setAttribute("aria-checked", "true");
    selectedMethod = methodEl.dataset.method;

    const panel = document.querySelector(`.bk-method__panel[data-panel="${selectedMethod}"]`);
    if (panel) panel.hidden = false;
  }

  methodEls.forEach((el, index) => {
    el.addEventListener("click", () => selectMethod(el));
    el.addEventListener("keydown", (e) => {
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
        e.preventDefault();
        const delta = ['ArrowLeft', 'ArrowUp'].includes(e.key) ? -1 : 1;
        const next = methodEls[(index + delta + methodEls.length) % methodEls.length];
        selectMethod(next);
        next.focus();
        return;
      }
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        selectMethod(el);
      }
    });
  });

  selectMethod(methodEls[0]);

  /* ---------- Place order ---------- */
  const placeOrderBtn = document.getElementById("placeOrderBtn");
  const btnLabel = placeOrderBtn.querySelector(".bk-btn__label");

  async function placeOrder() {
    if (placeOrderBtn.disabled) return; // prevent duplicate submission
    placeOrderBtn.disabled = true;
    btnLabel.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Placing your order...`;

    const finalOrder = {
      ...order,
      total: order.subtotal + order.deliveryCharge + order.platformFee,
      paymentMethod: selectedMethod,
      orderDate: new Date().toISOString()
    };

    try {
      const response = await fetch(
        `${API_BASE}/place-Order/${order.productId}`,
        {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            quantity: order.quantity,
            paymentMethod: selectedMethod
          })
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Order place nahi hua");
      }

      if (!data.orderId) {
        window.location.href = '/buyer/myOrder';
        return;
      }
      finalOrder.orderId = data.orderId;
    } catch (err) {
      console.error("Order placement failed:", err);
      alert(err.message || "Order place nahi hua");
      placeOrderBtn.disabled = false;
      btnLabel.textContent = "Place Order";
      return;
    }

    try {
      localStorage.setItem("bkConfirmedOrder", JSON.stringify(finalOrder));
      window.location.href = "/orderConform";
    } catch {
      window.location.href = "/buyer/myOrder";
    }
  }

  placeOrderBtn.addEventListener("click", placeOrder);
}
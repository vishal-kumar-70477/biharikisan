/* ==========================================================================
   BIHARI KISAN — Order Summary Page Logic
   ========================================================================== */

const API_BASE = "/biharikisan/buyer";

const EDIT_ADDRESS_ENDPOINT = `${API_BASE}/edit-Address`;
const ADD_ADDRESS_ENDPOINT = `${API_BASE}/add-Address`;
const VIEW_ADDRESS_ENDPOINT = `${API_BASE}/view-Addresses`;

function formatRupees(amount) {
    return "₹" + Number(amount || 0).toLocaleString("en-IN");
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

function renderOrder(order) {
    const itemImage = document.getElementById("itemImage");
    const itemName = document.getElementById("itemName");
    const itemSeller = document.getElementById("itemSeller");
    const itemLocation = document.getElementById("itemLocation");
    const itemQty = document.getElementById("itemQty");
    const itemPrice = document.getElementById("itemPrice");
    const itemSubtotal = document.getElementById("itemSubtotal");
    const sumProduct = document.getElementById("sumProduct");
    const sumDelivery = document.getElementById("sumDelivery");
    const sumPlatform = document.getElementById("sumPlatform");
    const sumFarmerFee = document.getElementById("sumFarmerFee");
    const sumTotal = document.getElementById("sumTotal");

    if (itemImage) {
        itemImage.alt = order.productName || 'Product';
        if (order.productImage) itemImage.src = order.productImage;
        else itemImage.replaceWith('No photo');
    }
    if (itemName) itemName.textContent = order.productName || "";
    if (itemSeller) itemSeller.textContent = order.sellerName || "";
    if (itemLocation) itemLocation.textContent = order.sellerLocation || "";
    if (itemQty) itemQty.textContent = `${order.quantity || 0} ${order.unit || ""}`;
    if (itemPrice) itemPrice.textContent = `${formatRupees(order.pricePerUnit)} / ${order.unit || ""}`;
    if (itemSubtotal) itemSubtotal.textContent = formatRupees(order.subtotal);
    if (sumProduct) sumProduct.textContent = formatRupees(order.subtotal);
    if (sumDelivery) sumDelivery.textContent = formatRupees(order.deliveryCharge);
    if (sumPlatform) sumPlatform.textContent = formatRupees(order.platformFee);
    if (sumFarmerFee) sumFarmerFee.textContent = formatRupees(order.farmerSupportFee);
    if (sumTotal) sumTotal.textContent = formatRupees(order.total);
}

const addressModal = document.getElementById("addressModal");
const addressModalTitle = document.getElementById("addressModalTitle");
const addressForm = document.getElementById("addressForm");
const closeAddressModal = document.getElementById("closeAddressModal");
const addressVillage = document.getElementById("addressVillage");
const addressDistrict = document.getElementById("addressDistrict");
const addressState = document.getElementById("addressState");
const addressPincode = document.getElementById("addressPincode");
const changeAddressBtn = document.getElementById("changeAddressBtn");
const addAddressBtn = document.getElementById("addAddressBtn");
const continueBtn = document.getElementById("continueBtn");

let addressMode = "edit";
let savedAddresses = { address: null, address2: null };
let selectedAddressKey = "address";
try { selectedAddressKey = localStorage.getItem("bkSelectedAddressKey") || "address"; } catch { /* Handled by loadOrder */ }

function getSelectedAddress() {
    if (!savedAddresses) return null;
    return savedAddresses[selectedAddressKey] || null;
}

function selectAddress(addressKey) {
    if (!savedAddresses[addressKey]) return;
    selectedAddressKey = addressKey;
    localStorage.setItem("bkSelectedAddressKey", selectedAddressKey);
    console.log("SELECTED ADDRESS:", selectedAddressKey, savedAddresses[selectedAddressKey]);
    renderAddresses(savedAddresses);
}

async function loadAddresses() {
    const addressList = document.getElementById("addressList");
    if (!addressList) { console.warn("addressList element not found."); return; }

    if (!addressList.querySelector('input')) BkLoading.skeleton(addressList, 'Loading addresses', 2);

    try {
        const response = await fetch(VIEW_ADDRESS_ENDPOINT, {
            method: "GET",
            credentials: "include",
            headers: { "Accept": "application/json" }
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || "Failed to load address");
        }

        savedAddresses = data.addresses || { address: null, address2: null };

        if (!savedAddresses[selectedAddressKey]) {
            if (savedAddresses.address) {
                selectedAddressKey = "address";
            } else if (savedAddresses.address2) {
                selectedAddressKey = "address2";
            } else {
                selectedAddressKey = null;
            }

            if (selectedAddressKey) {
                localStorage.setItem("bkSelectedAddressKey", selectedAddressKey);
            }
        }

        console.log("SAVED ADDRESSES FROM DATABASE:", savedAddresses);
        console.log("CURRENT SELECTED ADDRESS:", selectedAddressKey);

        renderAddresses(savedAddresses);

    } catch (error) {
        console.error("LOAD ADDRESS ERROR:", error);
        addressList.innerHTML = `
            <div class="address-empty">
                <i class="fa-solid fa-location-dot"></i>
                <strong>No address found</strong>
                <p>Please add your delivery address.</p>
            </div>
        `;
    }
}

function renderAddresses(addresses) {
    const addressList = document.getElementById("addressList");
    if (!addressList) return;

    addressList.innerHTML = "";

    if (!addresses) { showEmptyAddress(addressList); return; }

    const addressArray = [];

    if (addresses.address && typeof addresses.address === "object") {
        addressArray.push({ key: "address", data: addresses.address, label: "HOME" });
    }

    if (addresses.address2 && typeof addresses.address2 === "object") {
        addressArray.push({ key: "address2", data: addresses.address2, label: "OTHER" });
    }

    if (addressArray.length === 0) { showEmptyAddress(addressList); return; }

    addressArray.forEach((item) => {
        const address = item.data;

        const addressCard = document.createElement("div");
        addressCard.className = "address-item" + (selectedAddressKey === item.key ? " selected" : "");

        addressCard.addEventListener("click", () => { selectAddress(item.key); });

        const icon = document.createElement("div");
        icon.className = "address-item__icon";
        icon.innerHTML = `<i class="fa-solid fa-location-dot"></i>`;

        const content = document.createElement("div");
        content.className = "address-item__content";

        const top = document.createElement("div");
        top.className = "address-item__top";

        const title = document.createElement("h3");
        title.className = "address-item__title";
        title.textContent = "Delivery Address";

        const badge = document.createElement("span");
        badge.className = "address-default";
        badge.innerHTML = `<i class="fa-solid fa-house"></i> ${item.label}`;

        top.appendChild(title);
        top.appendChild(badge);

        /*
           SELECTED INDICATOR

           Icon always shows. "Selected" text is wrapped in its own
           span so CSS can hide the text on small (mobile) screens
           while keeping it visible on tablet/desktop.
        */
        if (selectedAddressKey === item.key) {
            const selectedBadge = document.createElement("span");
            selectedBadge.className = "address-selected-badge";
            selectedBadge.innerHTML =
                `<i class="fa-solid fa-check"></i><span class="address-selected-badge__text">Selected</span>`;
            top.appendChild(selectedBadge);
        }

        const addressText = document.createElement("p");
        addressText.className = "address-item__text";

        const village = address.village || "";
        const district = address.district || "";
        const state = address.state || "";
        const pincode = address.pincode || "";

        const fullAddress = [village, district, state].filter(Boolean).join(", ");

        addressText.textContent = pincode ? `${fullAddress} – ${pincode}` : fullAddress;

        content.appendChild(top);
        content.appendChild(addressText);

        addressCard.appendChild(icon);
        addressCard.appendChild(content);

        addressList.appendChild(addressCard);
    });
}

function showEmptyAddress(addressList) {
    addressList.innerHTML = `
        <div class="address-empty">
            <i class="fa-solid fa-location-dot"></i>
            <strong>No address added yet</strong>
            <p>Click "+ Add New Address" to add one.</p>
        </div>
    `;
}

let addressTrigger;
async function openAddressModal(mode) {
    addressTrigger = document.activeElement;
    if (!addressModal || !addressForm) { console.warn("Address modal elements not found."); return; }

    addressMode = mode;
    addressForm.reset();

    if (mode === "edit") {
        if (addressModalTitle) addressModalTitle.textContent = "Edit Delivery Address";

        let address = savedAddresses[selectedAddressKey];

        if (!address) {
            if (savedAddresses.address) {
                selectedAddressKey = "address";
                address = savedAddresses.address;
            } else if (savedAddresses.address2) {
                selectedAddressKey = "address2";
                address = savedAddresses.address2;
            }
        }

        if (!address) {
            alert("No address found. Please add a new address.");
            addressMode = "add";
            if (addressModalTitle) addressModalTitle.textContent = "Add New Address";
        } else {
            console.log("EDITING ADDRESS:", selectedAddressKey, address);
            if (addressVillage) addressVillage.value = address.village || "";
            if (addressDistrict) addressDistrict.value = address.district || "";
            if (addressState) addressState.value = address.state || "";
            if (addressPincode) addressPincode.value = address.pincode || "";
        }
    } else {
        addressMode = "add";
        addressForm.reset();
        if (addressModalTitle) addressModalTitle.textContent = "Add New Address";
    }

    addressModal.style.display = "flex";
    document.body.classList.add("address-modal-open");

    addressVillage?.focus();
}

function closeModal() {
    if (!addressModal) return;
    addressModal.style.display = "none";
    document.body.classList.remove("address-modal-open");
    if (addressForm) addressForm.reset();
    addressTrigger?.focus();
}

if (changeAddressBtn) {
    changeAddressBtn.addEventListener("click", () => {
        if (!selectedAddressKey || !savedAddresses[selectedAddressKey]) {
            alert("Please select an address first.");
            return;
        }
        openAddressModal("edit");
    });
}

if (addAddressBtn) {
    addAddressBtn.addEventListener("click", () => { openAddressModal("add"); });
}

if (closeAddressModal) {
    closeAddressModal.addEventListener("click", closeModal);
}

if (addressModal) {
    addressModal.addEventListener("click", (event) => {
        if (event.target === addressModal) closeModal();
    });
}

document.addEventListener("keydown", (event) => {
    if (event.key === "Tab" && addressModal?.style.display === "flex") {
        const fields = addressModal.querySelectorAll('button:enabled, input:enabled:not([type=hidden])');
        const first = fields[0], last = fields[fields.length - 1];
        if (document.activeElement === (event.shiftKey ? first : last)) {
            event.preventDefault();
            (event.shiftKey ? last : first).focus();
        }
    }
    if (event.key === "Escape" && addressModal && addressModal.style.display === "flex") {
        closeModal();
    }
});

if (addressForm) {
    addressForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        const village = addressVillage ? addressVillage.value.trim() : "";
        const district = addressDistrict ? addressDistrict.value.trim() : "";
        const state = addressState ? addressState.value.trim() : "";
        const pincode = addressPincode ? addressPincode.value.trim() : "";

        if (!village || !district || !state || !pincode) {
            alert("Please fill all address fields.");
            return;
        }

        if (!/^\d{6}$/.test(pincode)) {
            alert("Please enter a valid 6 digit pincode.");
            return;
        }

        const save = addressForm.querySelector('[type=submit]');
        if (save.disabled) return;
        const label = save.innerHTML;
        save.disabled = true;
        save.setAttribute('aria-busy','true');
        save.textContent = 'Saving...';
        addressForm.setAttribute('aria-busy', 'true');
        const addressData = { village, district, state, pincode };

        try {
            let response;

            if (addressMode === "edit") {
                const editData = { ...addressData, addressKey: selectedAddressKey };
                console.log("UPDATING ADDRESS:", editData);

                response = await fetch(EDIT_ADDRESS_ENDPOINT, {
                    method: "POST",
                    headers: { "Content-Type": "application/json", "Accept": "application/json" },
                    credentials: "include",
                    body: JSON.stringify(editData)
                });
            } else {
                response = await fetch(ADD_ADDRESS_ENDPOINT, {
                    method: "POST",
                    headers: { "Content-Type": "application/json", "Accept": "application/json" },
                    credentials: "include",
                    body: JSON.stringify(addressData)
                });
            }

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(data.message || (addressMode === "edit" ? "Failed to update address" : "Failed to add address"));
            }

            alert(addressMode === "edit" ? "Address updated successfully!" : "New address added successfully!");
            closeModal();
            await loadAddresses();

        } catch (error) {
            console.error("ADDRESS ERROR:", error);
            alert(error.message || "Something went wrong while saving address.");
        } finally {
            save.disabled = false;
            save.removeAttribute('aria-busy');
            save.innerHTML = label;
            addressForm.removeAttribute("aria-busy");
        }
    });
}

if (continueBtn) {
    continueBtn.addEventListener("click", () => {
        if (!selectedAddressKey || !savedAddresses[selectedAddressKey]) {
            alert("Please select a delivery address first.");
            return;
        }

        const selectedAddress = savedAddresses[selectedAddressKey];
        console.log("FINAL SELECTED ADDRESS:", selectedAddressKey, selectedAddress);

        const order = loadOrder();
        if (!order) return;
        order.deliveryAddress = selectedAddress;
        order.selectedAddressKey = selectedAddressKey;

        localStorage.setItem("bkOrder", JSON.stringify(order));
        localStorage.setItem("bkSelectedAddress", JSON.stringify(selectedAddress));
        localStorage.setItem("bkSelectedAddressKey", selectedAddressKey);

        console.log("ORDER GOING TO PAYMENT:", order);

        window.location.href = "/payment";
    });
}

const order = loadOrder();
if (order) {
    renderOrder(order);
    loadAddresses();
}
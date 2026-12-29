// Farmer Verification page — talks to the real backend.
//   GET  /biharikisan/seller/application/status  -> current status (see contract below)
//   POST /biharikisan/seller/application         -> submit (multipart/form-data)
//
// Expected status response:
//   { success: true, status: "none" | "pending" | "approved" | "rejected",
//     application: { _id, createdAt, decidedAt, rejectionReason } | null }

(function () {
  const API_BASE = "/biharikisan/seller/application";
  const MAX_MB = 5;
  const FILE_FIELDS = ["aadharCard", "farmDocument", "farmerPhoto", "farmerHousePhoto"];
  let rejectedApplicationId = null;

  const $ = (id) => document.getElementById(id);

  function safeCreateIcons() {
    if (window.lucide && typeof lucide.createIcons === "function") {
      try { lucide.createIcons(); } catch (err) {}
    }
  }
  safeCreateIcons();

  // ---------- shell: hamburger + logout (same as farmerDash.js) ----------
  $("hamburgerBtn")?.addEventListener("click", () => $("sidebar").classList.toggle("open"));

  $("logoutBtn")?.addEventListener("click", async (e) => {
    e.preventDefault();
    const finish = BkLoading.start(e.currentTarget);
    if (!finish) return;
    try {
      const response = await fetch("/biharikisan/auth/logout", { method: "get", credentials: "include" });
      const data = JSON.parse(await response.text());
      if (data.success) window.location.href = "/";
      else toast(data.message || "Logout failed", true);
    } catch (error) {
      toast("Logout failed: " + error.message, true);
    } finally { finish(); }
  });

  // ---------- helpers ----------
  function toast(message, isError) {
    const el = document.createElement("div");
    el.className = "vf-toast" + (isError ? " vf-toast-error" : "");
    el.setAttribute("role", isError ? "alert" : "status");
    el.setAttribute("aria-live", isError ? "assertive" : "polite");
    el.textContent = message;
    $("vfToasts").appendChild(el);
    setTimeout(() => el.remove(), 4500);
  }

  function fmtDate(value) {
    if (!value) return "—";
    const d = new Date(value);
    if (isNaN(d)) return "—";
    return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
  }

  function shortId(id) {
    return id ? "BK-" + String(id).slice(-6).toUpperCase() : "—";
  }

  function fmtSize(bytes) {
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1024 * 1024) return Math.round(bytes / 1024) + " KB";
    return (bytes / (1024 * 1024)).toFixed(1) + " MB";
  }

  function setError(field, message) {
    const el = document.querySelector('[data-error-for="' + field + '"]');
    if (el) el.textContent = message || "";
    const box = document.querySelector('.vf-upload[data-field="' + field + '"]');
    if (box) box.classList.toggle("vf-has-error", !!message);
  }

  // ---------- which block is visible ----------
  const blocks = {
    loading: $("vfLoading"),
    pending: $("vfPending"),
    approved: $("vfApproved"),
    rejected: $("vfRejected"),
    form: $("vfFormSection"),
  };

  function show(name) {
    Object.entries(blocks).forEach(([key, el]) => { if (el) el.hidden = key !== name; });
    safeCreateIcons();
  }

  function applyStatus(result) {
    const status = result && result.status;
    const app = (result && result.application) || {};

    if (status === "pending") {
      $("vfPendingId").textContent = shortId(app._id);
      $("vfPendingDate").textContent = fmtDate(app.createdAt);
      show("pending");
    } else if (status === "approved") {
      $("vfApprovedId").textContent = shortId(app._id);
      $("vfApprovedDate").textContent = fmtDate(app.decidedAt);
      show("approved");
    } else if (status === "rejected") {
       rejectedApplicationId = app._id;
      $("vfRejectedDate").textContent = fmtDate(app.decidedAt);
      $("vfRejectReason").textContent = app.rejectionReason ? '"' + app.rejectionReason + '"' : "No reason was given.";
      show("rejected");
    } else {
      show("form");
    }
  }

  async function loadStatus() {
    if (!submitting) {
      BkLoading.skeleton($('vfLoading'), 'Checking verification status', 2);
      show("loading");
    }
    try {
      const response = await fetch(API_BASE + "/status", {
  method: "GET",
  credentials: "include",
  cache: "no-store"
});
      if (!response.ok) { show("form"); return; } // status route not added yet -> just show the form
      applyStatus(await response.json());
    } catch (error) {
      console.error("Verification status error:", error);
      show("form");
    }
  }

 $("vfResubmitBtn")?.addEventListener("click", () => {
  show("form");
});

  // ---------- file pickers ----------
  const files = {};

  document.querySelectorAll(".vf-upload").forEach((box) => {
    const field = box.dataset.field;
    const allowed = box.dataset.types.split(",");
    const input = box.querySelector('input[type="file"]');
    const drop = box.querySelector(".vf-drop");
    const preview = box.querySelector(".vf-preview");

    input.addEventListener("change", () => {
      const file = input.files[0];
      if (!file) return;

      if (!allowed.includes(file.type)) {
        setError(field, "Only " + (allowed.length > 2 ? "JPG, PNG or PDF" : "JPG or PNG") + " files are allowed");
        input.value = "";
        return;
      }
      if (file.size > MAX_MB * 1024 * 1024) {
        setError(field, "File must be under " + MAX_MB + "MB");
        input.value = "";
        return;
      }

      setError(field, "");
      files[field] = file;
      drop.hidden = true;
      preview.hidden = false;

      const thumb = file.type.startsWith("image/")
        ? '<img alt="">'
        : '<span class="vf-file-icon"><i data-lucide="file-text"></i></span>';
      preview.innerHTML =
        thumb +
        '<div class="vf-file-info"><div class="vf-file-name"></div><div class="vf-file-size"></div></div>' +
        '<button type="button" class="vf-remove" aria-label="Remove file"><i data-lucide="x"></i></button>';

      preview.querySelector(".vf-file-name").textContent = file.name; // textContent: no HTML injection from file names
      preview.querySelector(".vf-file-size").textContent = fmtSize(file.size);
      const img = preview.querySelector("img");
      if (img) img.src = URL.createObjectURL(file);
      safeCreateIcons();

      preview.querySelector(".vf-remove").addEventListener("click", () => {
        delete files[field];
        input.value = "";
        preview.hidden = true;
        preview.innerHTML = "";
        drop.hidden = false;
      });
    });
  });

  // ---------- validation + submit ----------
  function validate() {
    let ok = true;

    if (!$("vfGender").value) { setError("gender", "Please select a gender"); ok = false; } else setError("gender", "");

    if (!/^\d{12}$/.test($("vfAadharNo").value.trim())) {
      setError("aadharNo", "Enter a valid 12-digit Aadhaar number"); ok = false;
    } else setError("aadharNo", "");

    if (!$("vfFarmOwnership").value) { setError("farmOwnership", "Please select farm ownership"); ok = false; } else setError("farmOwnership", "");

    FILE_FIELDS.forEach((f) => {
      if (!files[f]) { setError(f, "This document is required"); ok = false; }
    });

    return ok;
  }

  let submitting = false;
  const submitBtn = $("vfSubmitBtn");

  function setSubmitting(on) {
    submitting = on;
    submitBtn.disabled = on;
    submitBtn.querySelector(".vf-btn-label").hidden = on;
    submitBtn.querySelector(".vf-btn-spinner").hidden = !on;
    safeCreateIcons();
  }

  $("vfForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    if (submitting) return; // blocks double clicks
    if (!validate()) { toast("Please fix the highlighted fields", true); return; }

    // Only what the user chose goes up. Name, email, mobile, address and role
    // are read from the logged-in user on the server, never from this form.
    const fd = new FormData();
    fd.append("gender", $("vfGender").value);
    fd.append("aadharNo", $("vfAadharNo").value.trim());
    fd.append("farmOwnerShip", $("vfFarmOwnership").value);
    FILE_FIELDS.forEach((f) => fd.append(f, files[f]));

    setSubmitting(true);
    try {
      const response = await fetch(API_BASE, { method: "POST", credentials: "include", body: fd });
      const result = await response.json().catch(() => ({}));

      if (response.ok && result.success) {
        toast("Your farmer verification application has been submitted successfully. Please wait for admin approval.");
        await loadStatus();
      } else if (response.status === 409) {
        toast(result.message || "You already have an application under review", true);
        await loadStatus();
      } else {
        toast(result.message || "Could not submit the application. Please try again.", true);
      }
    } catch (error) {
      console.error("Verification submit error:", error);
      toast("Network error. Check your connection and try again.", true);
    } finally {
      setSubmitting(false);
    }
  });

  loadStatus();
})();
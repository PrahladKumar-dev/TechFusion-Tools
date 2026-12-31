
const API = "https://techfusion-tools.onrender.com/api";
const BACKEND_ORIGIN = API.replace(/\/api\/?$/, "");
const TOKEN_KEY = "techfusion_admin_token";

const $ = (selector) => document.querySelector(selector);

let products = [];
let toastTimer;

// Selected new images
let selectedImages = [];
let previewURLs = [];

// Current product images while editing
let currentProductImages = [];


// ===============================
// AUTHENTICATION
// ===============================

function token() {
  return sessionStorage.getItem(TOKEN_KEY) || "";
}


// ===============================
// TOAST MESSAGE
// ===============================

function toast(message, type = "success") {
  const node = $("#toast");

  node.textContent = message;
  node.className = `toast show ${type}`;

  clearTimeout(toastTimer);

  toastTimer = setTimeout(() => {
    node.className = "toast";
  }, 3000);
}


// ===============================
// API REQUEST
// ===============================

async function api(path, options = {}) {
  const headers = new Headers(options.headers || {});

  if (token()) {
    headers.set("Authorization", `Bearer ${token()}`);
  }

  const response = await fetch(`${API}${path}`, {
    ...options,
    headers
  });

  const data = await response.json().catch(() => ({}));

  if (response.status === 401 && path !== "/auth/login") {
    sessionStorage.removeItem(TOKEN_KEY);
    showLogin();
  }

  if (!response.ok) {
    throw new Error(
      data.message || "Request failed. Please try again."
    );
  }

  return data;
}


// ===============================
// LOGIN / DASHBOARD
// ===============================

function showLogin() {
  $("#login").classList.remove("hidden");
  $("#dashboard").classList.add("hidden");
}

function showDashboard() {
  $("#login").classList.add("hidden");
  $("#dashboard").classList.remove("hidden");
}


// ===============================
// HTML SECURITY
// ===============================

function escapeHTML(value) {
  return String(value ?? "").replace(
    /[&<>"']/g,
    char => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    }[char])
  );
}


// ===============================
// PRODUCT IMAGE URL
// FIX: LOAD UPLOADED IMAGES FROM RENDER
// ===============================

function imageURL(image) {
  if (!image || typeof image !== "string") {
    return "/assets/products/p05.jpg";
  }

  const cleanImage = image.trim();

  if (/^(data:image|blob:)/i.test(cleanImage)) {
    return cleanImage;
  }

  // Handle absolute URLs saved by an older website
  if (/^https?:\/\//i.test(cleanImage)) {
    try {
      const parsedURL = new URL(cleanImage);

      if (parsedURL.pathname.startsWith("/uploads/")) {
        return `${BACKEND_ORIGIN}${parsedURL.pathname}${parsedURL.search}`;
      }

      return cleanImage;
    } catch {
      return "/assets/products/p05.jpg";
    }
  }

  // Render backend uploaded images
  if (cleanImage.startsWith("/uploads/")) {
    return `${BACKEND_ORIGIN}${cleanImage}`;
  }

  if (cleanImage.startsWith("uploads/")) {
    return `${BACKEND_ORIGIN}/${cleanImage}`;
  }

  // Keep normal frontend assets on the frontend domain
  return cleanImage.startsWith("/")
    ? cleanImage
    : `/${cleanImage}`;
}


// ===============================
// GET ALL PRODUCT IMAGES
// SUPPORTS OLD SINGLE-IMAGE PRODUCTS
// ===============================

function getProductImages(product) {
  const images = Array.isArray(product.images)
    ? product.images.filter(Boolean)
    : [];

  if (images.length > 0) {
    return [...new Set(images)].slice(0, 4);
  }

  return product.image ? [product.image] : [];
}


// ===============================
// LOAD PRODUCTS
// ===============================

async function loadProducts() {
  const result = await api("/products");

  products = Array.isArray(result.products)
    ? result.products
    : [];

  render();
}


// ===============================
// DISPLAY PRODUCTS
// ===============================

function render() {
  const customCount = products.filter(
    product => product.isCustom
  ).length;

  $("#count").textContent =
    `${products.length} total · ${customCount} custom`;

  $("#listTitle").textContent =
    `All Products (${products.length})`;

  const list = $("#list");

  if (!products.length) {
    list.innerHTML =
      '<div class="empty">No products found in the database.</div>';
    return;
  }

  list.innerHTML = products.map(product => {
    const productImages = getProductImages(product);
    const mainImage = productImages[0] || "";

    return `
      <article class="item">

        <img
          src="${escapeHTML(imageURL(mainImage))}"
          alt="${escapeHTML(product.model)}"
          loading="lazy"
          onerror="this.onerror=null; this.src='/assets/products/p05.jpg';"
        >

        <div class="item-info">

          <b>${escapeHTML(product.model)}</b>

          <small>${escapeHTML(product.title)}</small>

          <span>
            ${escapeHTML(product.category)}
            ·
            ${product.isCustom ? "CUSTOM" : "CATALOGUE"}
          </span>

          <small>
            ${productImages.length} image(s)
          </small>

        </div>

        <div class="item-actions">

          <button
            class="edit"
            type="button"
            data-edit="${escapeHTML(product.id)}"
          >
            EDIT
          </button>

          <button
            class="del"
            type="button"
            data-delete="${escapeHTML(product.id)}"
          >
            DELETE
          </button>

        </div>

      </article>
    `;
  }).join("");
}


// ===============================
// IMAGE PREVIEW MANAGEMENT
// ===============================

function clearPreviewURLs() {
  previewURLs.forEach(url => URL.revokeObjectURL(url));
  previewURLs = [];
}


function getPreviewElement() {
  return $("#imagePreview");
}


function renderImagePreviews() {
  const preview = getPreviewElement();

  if (!preview) return;

  clearPreviewURLs();

  let html = "";

  // Show newly selected images
  if (selectedImages.length > 0) {
    html = selectedImages.map((file, index) => {
      const url = URL.createObjectURL(file);
      previewURLs.push(url);

      return `
        <div class="image-preview-item">

          <img
            src="${url}"
            alt="Selected product image ${index + 1}"
          >

          <button
            type="button"
            class="remove-image"
            data-remove-image="${index}"
            aria-label="Remove image ${index + 1}"
          >
            ×
          </button>

          <small>Image ${index + 1}</small>

        </div>
      `;
    }).join("");
  }

  // Show existing product images
  else if (currentProductImages.length > 0) {
    html = currentProductImages.map((image, index) => `
      <div class="image-preview-item">

        <img
          src="${escapeHTML(imageURL(image))}"
          alt="Current product image ${index + 1}"
          onerror="this.onerror=null; this.src='/assets/products/p05.jpg';"
        >

        <small>Current ${index + 1}</small>

      </div>
    `).join("");
  }

  preview.innerHTML = html;
}


function updateImageHint() {
  const hint = $("#imageHint");

  if (selectedImages.length > 0) {
    hint.textContent =
      `${selectedImages.length} new image(s) selected. These will replace the existing images when you save.`;
  } else if (currentProductImages.length > 0) {
    hint.textContent =
      `${currentProductImages.length} existing image(s) retained. Select new images to replace them.`;
  } else {
    hint.textContent =
      "Select up to 4 images. Each image must be 5 MB or smaller.";
  }
}


function syncImageInput() {
  const input = $("#images");

  const transfer = new DataTransfer();

  selectedImages.forEach(file => {
    transfer.items.add(file);
  });

  input.files = transfer.files;
}


function clearSelectedImages() {
  selectedImages = [];
  syncImageInput();
  renderImagePreviews();
  updateImageHint();
}


// ===============================
// RESET PRODUCT FORM
// ===============================

function resetForm() {
  const form = $("#productForm");

  HTMLFormElement.prototype.reset.call(form);

  clearPreviewURLs();

  selectedImages = [];
  currentProductImages = [];

  $("#editId").value = "";
  $("#imagePreview").innerHTML = "";

  $("#formTitle").textContent = "Add Product";

  $("#imageHint").textContent =
    "Select up to 4 images. Each image must be 5 MB or smaller. At least one image is required for new products.";

  $("#saveButton").textContent = "SAVE PRODUCT";
  $("#saveButton").disabled = false;

  syncImageInput();
}


// ===============================
// ADMIN LOGIN
// ===============================

$("#loginForm").addEventListener("submit", async event => {
  event.preventDefault();

  const button = event.submitter;
  button.disabled = true;

  try {
    const result = await api("/auth/login", {
      method: "POST",

      headers: {
        "Content-Type": "application/json"
      },

      body: JSON.stringify({
        username: $("#user").value.trim(),
        password: $("#pass").value
      })
    });

    sessionStorage.setItem(TOKEN_KEY, result.token);

    $("#pass").value = "";

    showDashboard();

    await loadProducts();

    toast(`Welcome, ${result.admin.username}`);

  } catch (error) {
    toast(error.message, "error");

  } finally {
    button.disabled = false;
  }
});


// ===============================
// LOGOUT
// ===============================

$("#logout").addEventListener("click", () => {
  sessionStorage.removeItem(TOKEN_KEY);

  resetForm();

  showLogin();

  toast("You have been logged out.");
});


// ===============================
// IMAGE SELECTION
// ===============================

$("#images").addEventListener("change", event => {
  const files = Array.from(event.target.files || []);

  if (!files.length) return;

  if (files.length > 4) {
    toast("You can select maximum 4 images.", "error");
    syncImageInput();
    return;
  }

  const allowedTypes = [
    "image/jpeg",
    "image/png",
    "image/webp",
    "image/gif"
  ];

  for (const file of files) {
    if (!allowedTypes.includes(file.type)) {
      toast("Only JPG, PNG, WEBP or GIF images are allowed.", "error");
      syncImageInput();
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast(`${file.name} is larger than 5 MB.`, "error");
      syncImageInput();
      return;
    }
  }

  selectedImages = files.slice(0, 4);

  renderImagePreviews();
  updateImageHint();
});


// ===============================
// REMOVE SELECTED IMAGE
// ===============================

$("#imagePreview").addEventListener("click", event => {
  const button = event.target.closest("[data-remove-image]");

  if (!button) return;

  const index = Number(button.dataset.removeImage);

  if (!Number.isInteger(index)) return;

  selectedImages.splice(index, 1);

  syncImageInput();

  renderImagePreviews();
  updateImageHint();
});


// ===============================
// ADD / UPDATE PRODUCT
// ===============================

$("#productForm").addEventListener("submit", async event => {
  event.preventDefault();

  const id = $("#editId").value;

  if (!id && selectedImages.length === 0) {
    return toast(
      "Please select at least one product image.",
      "error"
    );
  }

  const body = new FormData();

  body.append("model", $("#model").value.trim());
  body.append("title", $("#title").value.trim());
  body.append("category", $("#category").value);

  body.append(
    "description",
    $("#description").value.trim()
  );

  body.append("specs", $("#specs").value);

  // Send all selected images using backend field name "images"
  selectedImages.forEach(file => {
    body.append("images", file);
  });

  const button = $("#saveButton");

  button.disabled = true;
  button.textContent = "SAVING...";

  try {
    const result = await api(
      id
        ? `/products/${encodeURIComponent(id)}`
        : "/products",

      {
        method: id ? "PUT" : "POST",
        body
      }
    );

    resetForm();

    await loadProducts();

    toast(
      result.message || "Product saved successfully."
    );

  } catch (error) {
    toast(error.message, "error");

  } finally {
    button.disabled = false;

    button.textContent = $("#editId").value
      ? "UPDATE PRODUCT"
      : "SAVE PRODUCT";
  }
});


// ===============================
// CLEAR FORM
// ===============================

$("#clearFormButton").addEventListener("click", () => {
  resetForm();

  toast("Form cleared successfully.");
});


// ===============================
// EDIT / DELETE PRODUCTS
// ===============================

$("#list").addEventListener("click", async event => {
  const editButton = event.target.closest("[data-edit]");
  const deleteButton = event.target.closest("[data-delete]");

  // EDIT PRODUCT

  if (editButton) {
    const product = products.find(
      item => item.id === editButton.dataset.edit
    );

    if (!product) return;

    resetForm();

    $("#editId").value = product.id;

    $("#model").value = product.model || "";
    $("#title").value = product.title || "";

    $("#category").value =
      product.category || "Soldering Solutions";

    $("#description").value =
      product.description || "";

    $("#specs").value =
      (product.specs || []).join("\n");

    currentProductImages = getProductImages(product);

    $("#formTitle").textContent =
      `Edit ${product.model}`;

    $("#saveButton").textContent =
      "UPDATE PRODUCT";

    renderImagePreviews();
    updateImageHint();

    window.scrollTo({
      top: 0,
      behavior: "smooth"
    });
  }


  // DELETE PRODUCT

  if (deleteButton) {
    const id = deleteButton.dataset.delete;

    const product = products.find(
      item => item.id === id
    );

    if (
      !product ||
      !window.confirm(
        `Delete ${product.model}? This cannot be undone.`
      )
    ) {
      return;
    }

    deleteButton.disabled = true;

    try {
      const result = await api(
        `/products/${encodeURIComponent(id)}`,
        {
          method: "DELETE"
        }
      );

      if ($("#editId").value === id) {
        resetForm();
      }

      await loadProducts();

      toast(result.message || "Product deleted.");

    } catch (error) {
      toast(error.message, "error");

      deleteButton.disabled = false;
    }
  }
});


// ===============================
// INITIALIZE ADMIN PANEL
// ===============================

async function init() {
  if (!token()) {
    return showLogin();
  }

  try {
    await api("/auth/me");

    showDashboard();

    await loadProducts();

  } catch (error) {
    sessionStorage.removeItem(TOKEN_KEY);
    showLogin();
  }
}


// START APPLICATION

init();

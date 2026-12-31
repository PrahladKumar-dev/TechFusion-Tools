
const API = "https://techfusion-tools.onrender.com/api";
const BACKEND_ORIGIN = API.replace(/\/api\/?$/, "");
const TOKEN_KEY = "techfusion_admin_token";

const $ = (selector) => document.querySelector(selector);

let products = [];
let categories = [];
let toastTimer;

let selectedImages = [];
let previewURLs = [];
let currentProductImages = [];


// ===============================
// AUTHENTICATION
// ===============================

function token() {
  return sessionStorage.getItem(TOKEN_KEY) || "";
}


// ===============================
// TOAST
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
    throw new Error(data.message || "Request failed.");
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
// IMAGE URL
// ===============================

function imageURL(image) {
  if (!image || typeof image !== "string") {
    return "/assets/products/p05.jpg";
  }

  const cleanImage = image.trim();

  if (/^(data:image|blob:)/i.test(cleanImage)) {
    return cleanImage;
  }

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

  if (cleanImage.startsWith("/uploads/")) {
    return `${BACKEND_ORIGIN}${cleanImage}`;
  }

  if (cleanImage.startsWith("uploads/")) {
    return `${BACKEND_ORIGIN}/${cleanImage}`;
  }

  return cleanImage.startsWith("/")
    ? cleanImage
    : `/${cleanImage}`;
}


function getProductImages(product) {
  const images = Array.isArray(product.images)
    ? product.images.filter(Boolean)
    : [];

  if (images.length) {
    return [...new Set(images)].slice(0, 4);
  }

  return product.image ? [product.image] : [];
}


// ===============================
// DYNAMIC CATEGORY MANAGEMENT
// ===============================

async function loadCategories() {
  const result = await api("/categories");

  categories = Array.isArray(result.categories)
    ? result.categories
    : [];

  renderCategories();
  populateCategorySelect();
}


function populateCategorySelect(selectedValue = $("#category").value) {
  const select = $("#category");

  if (!select) return;

  const names = categories.map(category => category.name);

  if (selectedValue && !names.includes(selectedValue)) {
    names.unshift(selectedValue);
  }

  select.innerHTML = names.length
    ? names.map(name => `
        <option value="${escapeHTML(name)}">
          ${escapeHTML(name)}
        </option>
      `).join("")
    : '<option value="">Add a category first</option>';

  if (selectedValue && names.includes(selectedValue)) {
    select.value = selectedValue;
  }
}


function renderCategories() {
  const list = $("#categoryList");

  if (!list) return;

  if (!categories.length) {
    list.innerHTML = `
      <div class="empty">
        No categories yet. Add your first category.
      </div>
    `;
    return;
  }

  list.innerHTML = categories.map(category => `
    <div class="category-row">

      <span>${escapeHTML(category.name)}</span>

      <div class="category-actions">

        <button
          type="button"
          class="edit"
          data-category-edit="${escapeHTML(category._id)}"
        >
          EDIT
        </button>

        <button
          type="button"
          class="del"
          data-category-delete="${escapeHTML(category._id)}"
        >
          DELETE
        </button>

      </div>
    </div>
  `).join("");
}


// ADD / UPDATE CATEGORY

$("#categoryForm").addEventListener("submit", async event => {
  event.preventDefault();

  const input = $("#newCategoryName");
  const editId = $("#categoryEditId").value;
  const name = input.value.trim();

  if (!name) {
    return toast("Enter a category name.", "error");
  }

  const button = $("#categorySaveButton");
  button.disabled = true;

  try {
    const result = await api(
      editId
        ? `/categories/${encodeURIComponent(editId)}`
        : "/categories",
      {
        method: editId ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ name })
      }
    );

    $("#categoryEditId").value = "";
    input.value = "";
    button.textContent = "ADD CATEGORY";

    await loadCategories();
    await loadProducts();

    toast(result.message || "Category saved.");

  } catch (error) {
    toast(error.message, "error");

  } finally {
    button.disabled = false;
  }
});


// CATEGORY EDIT / DELETE

$("#categoryList").addEventListener("click", async event => {
  const editButton = event.target.closest("[data-category-edit]");
  const deleteButton = event.target.closest("[data-category-delete]");

  if (editButton) {
    const category = categories.find(
      item => item._id === editButton.dataset.categoryEdit
    );

    if (!category) return;

    $("#categoryEditId").value = category._id;
    $("#newCategoryName").value = category.name;
    $("#categorySaveButton").textContent = "UPDATE CATEGORY";

    $("#newCategoryName").focus();
    return;
  }

  if (deleteButton) {
    const category = categories.find(
      item => item._id === deleteButton.dataset.categoryDelete
    );

    if (!category) return;

    if (!window.confirm(
      `Delete category "${category.name}"?`
    )) {
      return;
    }

    deleteButton.disabled = true;

    try {
      const result = await api(
        `/categories/${encodeURIComponent(category._id)}`,
        { method: "DELETE" }
      );

      await loadCategories();

      toast(result.message || "Category deleted.");

    } catch (error) {
      toast(error.message, "error");
      deleteButton.disabled = false;
    }
  }
});


// CLEAR CATEGORY FORM

$("#categoryCancelButton").addEventListener("click", () => {
  $("#categoryEditId").value = "";
  $("#newCategoryName").value = "";
  $("#categorySaveButton").textContent = "ADD CATEGORY";
});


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
    list.innerHTML = `
      <div class="empty">
        No products found in the database.
      </div>
    `;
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
// IMAGE PREVIEW
// ===============================

function clearPreviewURLs() {
  previewURLs.forEach(url => URL.revokeObjectURL(url));
  previewURLs = [];
}


function renderImagePreviews() {
  const preview = $("#imagePreview");

  if (!preview) return;

  clearPreviewURLs();

  let html = "";

  if (selectedImages.length > 0) {
    html = selectedImages.map((file, index) => {
      const url = URL.createObjectURL(file);
      previewURLs.push(url);

      return `
        <div class="image-preview-item">

          <img src="${url}" alt="Selected image ${index + 1}">

          <button
            type="button"
            class="remove-image"
            data-remove-image="${index}"
          >
            ×
          </button>

          <small>Image ${index + 1}</small>

        </div>
      `;
    }).join("");

  } else if (currentProductImages.length > 0) {
    html = currentProductImages.map((image, index) => `
      <div class="image-preview-item">

        <img
          src="${escapeHTML(imageURL(image))}"
          alt="Current image ${index + 1}"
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
      `${selectedImages.length} new image(s) selected. These will replace existing images when saved.`;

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


// ===============================
// RESET PRODUCT FORM
// ===============================

function resetForm() {
  HTMLFormElement.prototype.reset.call($("#productForm"));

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

  populateCategorySelect();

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

    await loadCategories();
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


// REMOVE SELECTED IMAGE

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
    return toast("Please select at least one product image.", "error");
  }

  if (!$("#category").value) {
    return toast("Please add/select a category first.", "error");
  }

  const body = new FormData();

  body.append("model", $("#model").value.trim());
  body.append("title", $("#title").value.trim());
  body.append("category", $("#category").value);

  body.append("description", $("#description").value.trim());
  body.append("specs", $("#specs").value);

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

    toast(result.message || "Product saved successfully.");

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
// CLEAR PRODUCT FORM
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

  // EDIT

  if (editButton) {
    const product = products.find(
      item => item.id === editButton.dataset.edit
    );

    if (!product) return;

    resetForm();

    $("#editId").value = product.id;
    $("#model").value = product.model || "";
    $("#title").value = product.title || "";

    populateCategorySelect(product.category || "");
    $("#category").value = product.category || "";

    $("#description").value = product.description || "";
    $("#specs").value = (product.specs || []).join("\n");

    currentProductImages = getProductImages(product);

    $("#formTitle").textContent = `Edit ${product.model}`;
    $("#saveButton").textContent = "UPDATE PRODUCT";

    renderImagePreviews();
    updateImageHint();

    window.scrollTo({
      top: 0,
      behavior: "smooth"
    });

    return;
  }

  // DELETE

  if (deleteButton) {
    const id = deleteButton.dataset.delete;

    const product = products.find(item => item.id === id);

    if (!product || !window.confirm(
      `Delete ${product.model}? This cannot be undone.`
    )) {
      return;
    }

    deleteButton.disabled = true;

    try {
      const result = await api(
        `/products/${encodeURIComponent(id)}`,
        { method: "DELETE" }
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
    showLogin();
    return;
  }

  try {
    await api("/auth/me");

    showDashboard();

    await loadCategories();
    await loadProducts();

  } catch (error) {
    sessionStorage.removeItem(TOKEN_KEY);
    showLogin();
  }
}

init();

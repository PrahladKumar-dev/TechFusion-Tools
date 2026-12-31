
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { apiFetch } from "../api";
import "./Products.css";

const BACKEND_URL = (
  import.meta.env.VITE_API_URL ||
  "https://techfusion-tools.onrender.com"
).replace(/\/$/, "");

const FALLBACK_IMAGE = "/assets/products/p05.jpg";

const labelFor = (value) =>
  value === "All"
    ? "ALL"
    : value
        .replace(" Solutions", "")
        .replace(" Tools & Equipment", "")
        .replace(" Stations", "");

const resolveImage = (image) => {
  if (!image || typeof image !== "string") {
    return FALLBACK_IMAGE;
  }

  const cleanImage = image.trim();

  if (/^(https?:|data:image|blob:)/i.test(cleanImage)) {
    return cleanImage;
  }

  if (cleanImage.startsWith("/uploads/")) {
    return `${BACKEND_URL}${cleanImage}`;
  }

  if (cleanImage.startsWith("uploads/")) {
    return `${BACKEND_URL}/${cleanImage}`;
  }

  if (cleanImage.startsWith("/")) {
    return cleanImage;
  }

  return `/${cleanImage}`;
};

const getProductImage = (product) => {
  const candidates = [
    product?.image,
    ...(Array.isArray(product?.images) ? product.images : []),
  ];

  const validImage = candidates.find(
    (image) =>
      typeof image === "string" && image.trim().length > 0
  );

  return validImage
    ? resolveImage(validImage)
    : FALLBACK_IMAGE;
};

async function getProducts() {
  const response = await apiFetch("/api/products");

  if (!response.ok) {
    throw new Error(`Product API failed: ${response.status}`);
  }

  const data = await response.json();

  if (Array.isArray(data)) return data;
  if (Array.isArray(data.products)) return data.products;

  return [];
}

async function getCategories() {
  const response = await apiFetch("/api/categories");

  if (!response.ok) {
    throw new Error(`Category API failed: ${response.status}`);
  }

  const data = await response.json();

  return Array.isArray(data.categories)
    ? data.categories
        .map((category) => category.name)
        .filter(Boolean)
    : [];
}

async function getStaticProducts() {
  const response = await fetch("/products.json");

  if (!response.ok) {
    throw new Error("Static catalogue unavailable");
  }

  const data = await response.json();

  return Array.isArray(data)
    ? data
    : Array.isArray(data.products)
      ? data.products
      : [];
}

export default function Products({
  selectedCategory,
  onCategoryConsumed,
}) {
  const navigate = useNavigate();

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("All");
  const [loading, setLoading] = useState(true);
  const [apiNotice, setApiNotice] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const [productData, categoryData] = await Promise.all([
          getProducts(),
          getCategories(),
        ]);

        if (!cancelled) {
          setProducts(productData);
          setCategories(categoryData);
          setApiNotice(false);
        }
      } catch (error) {
        console.error("Database loading error:", error);

        try {
          const staticData = await getStaticProducts();

          if (!cancelled) {
            setProducts(staticData);

            // Keep categories visible even if category API fails.
            const productCategories = staticData
              .map((product) => product.category)
              .filter(Boolean);

            setCategories([...new Set(productCategories)]);
            setApiNotice(true);
          }
        } catch (fallbackError) {
          console.error("Static catalogue loading error:", fallbackError);

          if (!cancelled) {
            setProducts([]);
            setCategories([]);
            setApiNotice(true);
          }
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    load();

    const onVisible = () => {
      if (document.visibilityState === "visible") {
        load();
      }
    };

    window.addEventListener("focus", onVisible);
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      cancelled = true;
      window.removeEventListener("focus", onVisible);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  useEffect(() => {
    if (!selectedCategory) return;

    setFilter(
      categories.includes(selectedCategory)
        ? selectedCategory
        : "All"
    );

    onCategoryConsumed?.();
  }, [selectedCategory, categories, onCategoryConsumed]);

  const filters = useMemo(
    () => ["All", ...categories],
    [categories]
  );

  const visible = useMemo(() => {
    const term = query.trim().toLowerCase();

    return products.filter((product) => {
      const categoryMatches =
        filter === "All" || product.category === filter;

      const text = [
        product.id,
        product.model,
        product.title,
        product.category,
        product.description || "",
        ...(Array.isArray(product.specs) ? product.specs : []),
      ]
        .join(" ")
        .toLowerCase();

      return categoryMatches && text.includes(term);
    });
  }, [products, filter, query]);

  const quote = (product) => {
    const message = product
      ? `Hi TechFusion Tools, please share your best price for ${product.model} (${product.title}).`
      : "Hi TechFusion Tools, I would like to request the best price for your products.";

    window.open(
      `https://wa.me/919667095547?text=${encodeURIComponent(message)}`,
      "_blank",
      "noopener,noreferrer"
    );
  };

  const openDetails = (product) => {
    if (!product?.id) return;

    navigate(`/product/${encodeURIComponent(product.id)}`, {
      state: { product },
    });
  };

  if (loading) {
    return (
      <section
        className="products-section section-wrap"
        id="products"
      >
        <p className="product-count">Loading products...</p>
      </section>
    );
  }

  return (
    <section
      className="products-section section-wrap"
      id="products"
    >
      <div className="products-top">
        <div className="section-title">
          <span className="section-eyebrow">
            OUR PRODUCT COLLECTION
          </span>

          <h2>
            EXPLORE OUR <em>PRODUCTS</em>
          </h2>

          <p className="products-subtitle">
            Quality tools and equipment for professional electronics work.
          </p>
        </div>

        <label className="product-search">
          <span>⌕</span>

          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search product, model or specification..."
            aria-label="Search products"
          />
        </label>

        <div className="filter-pills">
          {filters.map((item) => (
            <button
              key={item}
              type="button"
              className={
                filter === item
                  ? "filter-pill active"
                  : "filter-pill"
              }
              onClick={() => setFilter(item)}
            >
              {labelFor(item)}
            </button>
          ))}
        </div>
      </div>

      {apiNotice && (
        <p className="product-count" role="status">
          Showing the static catalogue. Live database products
          could not be loaded.
        </p>
      )}

      <div className="product-count">
        Showing {visible.length} product
        {visible.length === 1 ? "" : "s"}
      </div>

      {visible.length > 0 && (
        <div className="product-grid">
          {visible.map((product) => {
            const image = getProductImage(product);

            return (
              <article
                className="product-card"
                key={product._id || product.id}
              >
                <div className="product-media">
                  <img
                    key={`${product.id}-${image}`}
                    src={image}
                    alt={product.model || product.title || "Product"}
                    loading="lazy"
                    onError={(event) => {
                      event.currentTarget.onerror = null;
                      event.currentTarget.src = FALLBACK_IMAGE;
                    }}
                  />
                </div>

                <div className="product-body">
                  <span className="product-category">
                    <i />
                    {product.category}
                  </span>

                  <h3>{product.model}</h3>
                  <p>{product.title}</p>

                  <div className="spec-chips">
                    {(Array.isArray(product.specs)
                      ? product.specs
                      : []
                    )
                      .slice(0, 2)
                      .map((spec, index) => (
                        <span key={`${spec}-${index}`}>
                          {spec}
                        </span>
                      ))}
                  </div>

                  <button
                    type="button"
                    className="quote-button"
                    onClick={() => quote(product)}
                  >
                    🛒 &nbsp; GET BEST PRICE
                  </button>

                  <button
                    type="button"
                    className="details-button"
                    onClick={() => openDetails(product)}
                  >
                    VIEW DETAILS <b>↗</b>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {visible.length === 0 && (
        <div className="empty-products">
          <h3>No products found</h3>
          <p>Try another search term or category.</p>

          <button
            type="button"
            onClick={() => {
              setFilter("All");
              setQuery("");
            }}
          >
            Clear filters
          </button>
        </div>
      )}
    </section>
  );
}

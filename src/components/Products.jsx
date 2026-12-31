
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { apiFetch } from "../api";
import "./Products.css";

const BACKEND_URL = "https://techfusion-tools.onrender.com";

const filters = [
  "All",
  "Soldering Solutions",
  "SMD Rework Solutions",
  "2-in-1 Stations",
  "Electronics Repair Tools",
  "Industrial Tools & Equipment",
];

const labelFor = (value) =>
  value === "All"
    ? "ALL"
    : value
        .replace(" Solutions", "")
        .replace(" Tools & Equipment", "")
        .replace(" Stations", "");

const resolveImage = (image) => {
  if (!image || typeof image !== "string") {
    return "/assets/products/p05.jpg";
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

// Get the product's own image, not another product's image.
const getProductImage = (product) => {
  const candidates = [
    product?.image,
    ...(Array.isArray(product?.images) ? product.images : []),
  ];

  const validImages = candidates
    .filter((image) => typeof image === "string" && image.trim())
    .map((image) => image.trim());

  return validImages.length > 0
    ? resolveImage(validImages[0])
    : "/assets/products/p05.jpg";
};

async function getProducts() {
  const response = await apiFetch("/api/products");

  if (!response.ok) {
    throw new Error("Product API unavailable");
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
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("All");
  const [loading, setLoading] = useState(true);
  const [apiNotice, setApiNotice] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const data = await getProducts();

        if (!cancelled) {
          setProducts(data);
          setApiNotice(false);
        }
      } catch (error) {
        console.error("Database product loading error:", error);

        try {
          const response = await fetch("/products.json");

          if (!response.ok) {
            throw new Error("Static catalogue unavailable");
          }

          const data = await response.json();

          if (!cancelled) {
            setProducts(
              Array.isArray(data.products) ? data.products : []
            );
            setApiNotice(true);
          }
        } catch (fallbackError) {
          console.error(
            "Static catalogue loading error:",
            fallbackError
          );

          if (!cancelled) {
            setProducts([]);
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
      filters.includes(selectedCategory)
        ? selectedCategory
        : "All"
    );

    onCategoryConsumed?.();
  }, [selectedCategory, onCategoryConsumed]);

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
    navigate(`/product/${encodeURIComponent(product.id)}`);
  };

  if (loading) {
    return (
      <section className="products-section section-wrap" id="products">
        <p className="product-count">Loading products...</p>
      </section>
    );
  }

  return (
    <section className="products-section section-wrap" id="products">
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
          Showing the static catalogue. Live database products could not
          be loaded.
        </p>
      )}

      <div className="product-count">
        Showing {visible.length} product
        {visible.length === 1 ? "" : "s"}
      </div>

      {visible.length > 0 && (
        <div className="product-grid">
          {visible.map((product) => (
            <article className="product-card" key={product.id}>
              <div className="product-media">
                <img
                  key={`${product.id}-${getProductImage(product)}`}
                  src={getProductImage(product)}
                  alt={product.model || product.title || "Product"}
                  loading="lazy"
                  onError={(event) => {
                    event.currentTarget.onerror = null;
                    event.currentTarget.src =
                      "/assets/products/p05.jpg";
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
                  {(Array.isArray(product.specs) ? product.specs : [])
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
          ))}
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

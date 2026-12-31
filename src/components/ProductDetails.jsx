
import { useEffect, useLayoutEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import "./ProductDetails.css";

const API_BASE = "https://techfusion-tools.onrender.com/api";
const BACKEND_URL = "https://techfusion-tools.onrender.com";

export default function ProductDetails() {
  const { productId } = useParams();
  const location = useLocation();

  const initialProduct =
    location.state?.product &&
    String(location.state.product.id) === String(productId)
      ? location.state.product
      : null;

  const [product, setProduct] = useState(initialProduct);
  const [loading, setLoading] = useState(!initialProduct);
  const [loadError, setLoadError] = useState("");
  const [activeImage, setActiveImage] = useState(0);

  const [reviewName, setReviewName] = useState("");
  const [reviewRating, setReviewRating] = useState("5");
  const [reviewText, setReviewText] = useState("");
  const [reviews, setReviews] = useState([]);

  // Always open the product details page from the top.
  useLayoutEffect(() => {
    window.scrollTo(0, 0);
  }, [productId, location.key]);

  // Load product details.
  useEffect(() => {
    let active = true;

    if (initialProduct) {
      setProduct(initialProduct);
      setLoading(false);
      setLoadError("");

      return () => {
        active = false;
      };
    }

    const controller = new AbortController();

    const loadProduct = async () => {
      setLoading(true);
      setLoadError("");

      try {
        const response = await fetch(
          `${API_BASE}/products/${encodeURIComponent(productId)}`,
          { signal: controller.signal }
        );

        if (!response.ok) {
          throw new Error("Product not found");
        }

        const data = await response.json();
        const result = data.product || data;

        if (active) {
          setProduct(result);
        }
      } catch (error) {
        if (active && error.name !== "AbortError") {
          console.error("Product loading error:", error);
          setLoadError("Unable to load this product. Please try again.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    loadProduct();

    return () => {
      active = false;
      controller.abort();
    };
  }, [productId, initialProduct]);

  // Reset gallery and reviews when product changes.
  useEffect(() => {
    setActiveImage(0);
    setReviews([]);
    setReviewName("");
    setReviewRating("5");
    setReviewText("");
  }, [productId]);

  // Convert backend image paths into usable URLs.
  const imagePath = (path) => {
    if (!path || typeof path !== "string") return "";

    const cleanPath = path.trim();

    if (/^(https?:|data:image|blob:)/i.test(cleanPath)) {
      return cleanPath;
    }

    if (
      cleanPath.startsWith("/uploads/") ||
      cleanPath.startsWith("uploads/")
    ) {
      return `${BACKEND_URL}/${cleanPath.replace(/^\/+/, "")}`;
    }

    return cleanPath.startsWith("/") ? cleanPath : `/${cleanPath}`;
  };

  // Support multiple product images.
  const images = product
    ? [
        ...(Array.isArray(product.images) ? product.images : []),
        product.image,
      ]
        .filter((image) => typeof image === "string" && image.trim())
        .filter((image, index, array) => array.indexOf(image) === index)
        .slice(0, 5)
    : [];

  // Submit customer review.
  const submitReview = (event) => {
    event.preventDefault();

    if (!reviewName.trim() || !reviewText.trim()) return;

    setReviews((current) => [
      {
        id: Date.now(),
        name: reviewName.trim(),
        rating: Number(reviewRating),
        text: reviewText.trim(),
      },
      ...current,
    ]);

    setReviewName("");
    setReviewRating("5");
    setReviewText("");
  };

  // WhatsApp enquiry.
  const quote = () => {
    if (!product) return;

    const message = `Hi TechFusion Tools, please share your best price for ${product.model} (${product.title}).`;

    window.open(
      `https://wa.me/919667095547?text=${encodeURIComponent(message)}`,
      "_blank",
      "noopener,noreferrer"
    );
  };

  if (loading) {
    return (
      <main className="product-detail-status">
        <p>Loading product details...</p>
      </main>
    );
  }

  if (loadError || !product) {
    return (
      <section className="product-detail-status">
        <h2>{loadError ? "Unable to load product" : "Product not found"}</h2>

        <p>
          {loadError ||
            "This product may have been removed or its link may be incorrect."}
        </p>

        <Link to="/#products">Back to products</Link>
      </section>
    );
  }

  return (
    <main className="product-detail-page">
      <div className="product-detail-container">

        {/* Breadcrumb */}
        <nav className="product-breadcrumb">
          <Link to="/">Home</Link>
          <span>/</span>
          <Link to="/#products">Products</Link>
          <span>/</span>
          <span>{product.model}</span>
        </nav>

        {/* Product information */}
        <section className="product-detail-layout">

          {/* Product gallery */}
          <div className="product-gallery">
            <div className="product-gallery-main">
              {images.length > 0 ? (
                <img
                  key={images[activeImage]}
                  src={imagePath(images[activeImage])}
                  alt={product.model}
                  onError={(event) => {
                    event.currentTarget.style.visibility = "hidden";
                  }}
                />
              ) : (
                <p>Product image not available</p>
              )}
            </div>

            {images.length > 1 && (
              <div className="product-gallery-thumbnails">
                {images.map((image, index) => (
                  <button
                    key={`${image}-${index}`}
                    type="button"
                    className={
                      activeImage === index
                        ? "product-gallery-thumb active"
                        : "product-gallery-thumb"
                    }
                    onClick={() => setActiveImage(index)}
                    aria-label={`View product image ${index + 1}`}
                  >
                    <img src={imagePath(image)} alt="" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Product details */}
          <div className="product-detail-info">
            <span className="product-detail-category">
              {product.category}
            </span>

            <h1>{product.model}</h1>

            <p className="product-detail-subtitle">
              {product.title}
            </p>

            <div className="product-detail-rating">
              <span>★★★★★</span>
              <small>Customer reviews</small>
            </div>

            <p className="product-detail-description">
              {product.description ||
                `${product.model} — ${product.title}. Contact our team for product specifications, compatibility, availability and purchasing assistance.`}
            </p>

            <h3>Specifications</h3>

            <ul className="product-detail-specs">
              {(Array.isArray(product.specs) ? product.specs : []).map(
                (spec, index) => (
                  <li key={`${spec}-${index}`}>{spec}</li>
                )
              )}
            </ul>

            <button
              type="button"
              className="product-detail-quote"
              onClick={quote}
            >
              Request Best Price ↗
            </button>

            <p className="product-detail-help">
              Need more information? Contact our team for assistance.
            </p>
          </div>
        </section>

        {/* Customer reviews */}
        <section className="product-reviews">
          <div>
            <span className="section-eyebrow">
              CUSTOMER FEEDBACK
            </span>

            <h2>Reviews & Comments</h2>

            <p className="product-reviews-note">
              Share your experience with this product.
              Reviews submitted here are currently visible only in this session.
            </p>
          </div>

          <form
            className="product-review-form"
            onSubmit={submitReview}
          >
            <label>
              Your name

              <input
                value={reviewName}
                onChange={(event) => setReviewName(event.target.value)}
                placeholder="Enter your name"
                required
              />
            </label>

            <label>
              Rating

              <select
                value={reviewRating}
                onChange={(event) => setReviewRating(event.target.value)}
              >
                <option value="5">★★★★★ - Excellent</option>
                <option value="4">★★★★ - Good</option>
                <option value="3">★★★ - Average</option>
                <option value="2">★★ - Below average</option>
                <option value="1">★ - Poor</option>
              </select>
            </label>

            <label>
              Your review

              <textarea
                value={reviewText}
                onChange={(event) => setReviewText(event.target.value)}
                placeholder="Write your product feedback..."
                rows={4}
                required
              />
            </label>

            <button
              className="product-detail-quote"
              type="submit"
            >
              Submit Review
            </button>
          </form>

          <div className="product-review-list">
            {reviews.length === 0 ? (
              <p>No reviews submitted in this session yet.</p>
            ) : (
              reviews.map((review) => (
                <article
                  key={review.id}
                  className="product-review-item"
                >
                  <div className="product-review-heading">
                    <strong>{review.name}</strong>
                    <span>{"★".repeat(review.rating)}</span>
                  </div>

                  <p>{review.text}</p>
                </article>
              ))
            )}
          </div>
        </section>

        <Link className="product-back-link" to="/#products">
          ← Back to all products
        </Link>

      </div>
    </main>
  );
}

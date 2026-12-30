
import { useEffect, useState, useCallback } from "react";
import "./HeroSlider.css";

const heroSlides = [
  {
    image: "/assets/hero/hero-soldering-stations.webp",
    alt: "Professional digital soldering stations and electronics repair tools",
    eyebrow: "PRECISION FOR EVERY REPAIR",
    titleStart: "BETTER TOOLS.",
    titleAccent: "BETTER RESULTS.",
    description:
      "Explore professional soldering stations, temperature-controlled tools, and dependable equipment built for accurate electronics repair.",
  },
  {
    image: "/assets/hero/hero-precision-irons.webp",
    alt: "Precision soldering irons",
    eyebrow: "CONTROL IN EVERY DETAIL",
    titleStart: "PRECISION",
    titleAccent: "THAT PERFORMS.",
    description:
      "Find precision soldering irons for detailed circuit work, component replacement, maintenance, and everyday workshop tasks.",
  },
  {
    image: "/assets/hero/hero-hot-air-rework.webp",
    alt: "Digital hot-air rework equipment",
    eyebrow: "BUILT FOR TECHNICIANS",
    titleStart: "REPAIR SMARTER.",
    titleAccent: "WORK FASTER.",
    description:
      "Discover hot-air rework systems and versatile repair equipment designed to support efficient electronics servicing.",
  },
  {
    image: "/assets/hero/pic 4.png",
    alt: "Digital inspection microscopes",
    eyebrow: "SEE EVERY DETAIL",
    titleStart: "SEE EVERY DETAIL.",
    titleAccent: "BETTER WORK.",
    description:
      "Inspect circuit boards and tiny components with digital microscopes and visual inspection tools made for precision work.",
  },
];

export default function HeroSlider() {
  const [active, setActive] = useState(0);
  const [animationId, setAnimationId] = useState(0);

  const showSlide = useCallback((index) => {
    setActive((current) => {
      const next = (index + heroSlides.length) % heroSlides.length;
      return next;
    });
    setAnimationId((id) => id + 1);
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setActive((current) => (current + 1) % heroSlides.length);
      setAnimationId((id) => id + 1);
    }, 6500);

    return () => window.clearInterval(timer);
  }, []);

  const slide = heroSlides[active];

  return (
    <section
      className="hero-section"
      id="home"
      aria-label="Featured tools"
    >
      {/* Background image */}
      <div
        className="hero-background"
        key={`background-${animationId}`}
      >
        <img
          src={slide.image}
          alt={slide.alt}
          fetchPriority={active === 0 ? "high" : "auto"}
        />
      </div>

      {/* Original theme overlay */}
      <div className="hero-overlay" />

      {/* Hero content */}
      <div className="hero-content">
        <div
          className="hero-copy"
          key={`copy-${animationId}`}
        >
          <span className="eyebrow">
            <span className="eyebrow-line" />
            {slide.eyebrow}
          </span>

          <h1>
            {slide.titleStart}
            <br />
            <em>{slide.titleAccent}</em>
          </h1>

          <p>{slide.description}</p>

          <div className="hero-actions">
            <a
              className="hero-btn hero-btn-primary"
              href="#products"
            >
              EXPLORE PRODUCTS
              <span aria-hidden="true">→</span>
            </a>

            <a
              className="hero-btn hero-btn-outline"
              href="#contact"
            >
              REQUEST A QUOTE
            </a>
          </div>

          <div className="hero-trust">
            <span>◇ PROFESSIONAL GRADE TOOLS</span>
            <span>◇ RELIABLE PERFORMANCE</span>
            <span>◇ WIDE PRODUCT RANGE</span>
          </div>
        </div>
      </div>

      {/* Previous slide */}
      <button
        className="hero-arrow hero-prev"
        type="button"
        onClick={() => showSlide(active - 1)}
        aria-label="Previous slide"
      >
        ‹
      </button>

      {/* Next slide */}
      <button
        className="hero-arrow hero-next"
        type="button"
        onClick={() => showSlide(active + 1)}
        aria-label="Next slide"
      >
        ›
      </button>

      {/* Slider pagination */}
      <div
        className="hero-dots"
        aria-label="Slider pagination"
      >
        {heroSlides.map((item, index) => (
          <button
            key={item.image}
            type="button"
            className={index === active ? "dot active" : "dot"}
            onClick={() => showSlide(index)}
            aria-label={`Go to slide ${index + 1}`}
            aria-current={index === active ? "true" : undefined}
          />
        ))}
      </div>
    </section>
  );
}

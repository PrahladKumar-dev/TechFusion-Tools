
import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import "./Header.css";

const navLinks = [
  ["Home", "home"],
  ["About", "about"],
  ["Categories", "categories"],
  ["Why Us", "why-us"],
  ["Contact", "contact"],
];

export default function Header() {
  const [menuOpen, setMenuOpen] = useState(false);

  const location = useLocation();
  const navigate = useNavigate();

  const closeMobileMenu = () => {
    setMenuOpen(false);
  };

  const handleNavigation = (section) => {
    closeMobileMenu();

    // Navigate to home if currently on another page.
    if (location.pathname !== "/") {
      navigate("/", {
        state: { scrollToSection: section },
      });
      return;
    }

    // Home section: scroll to top.
    if (section === "home") {
      window.scrollTo({
        top: 0,
        behavior: "smooth",
      });
      return;
    }

    // Scroll to the requested section.
    const element = document.getElementById(section);

    if (element) {
      element.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    } else {
      window.location.hash = section;
    }
  };

  // Logo always takes the visitor to the homepage.
  const handleLogoClick = (event) => {
    event.preventDefault();
    closeMobileMenu();

    if (location.pathname !== "/") {
      navigate("/", {
        state: { scrollToSection: "home" },
      });
    } else {
      window.scrollTo({
        top: 0,
        behavior: "smooth",
      });
    }
  };

  return (
    <header className="site-header">
      <div className="nav-wrap">

        {/* Brand Logo */}
        <Link
          className="brand-animated"
          to="/"
          aria-label="TechFusion Tools home"
          onClick={handleLogoClick}
        >
          <span className="brand-emblem">
            <img
              src="/assets/logo-emblem.svg"
              alt=""
              draggable="false"
            />
          </span>

          <span className="brand-wordmark">
            <img
              src="/assets/logo-wordmark-continuous.svg"
              alt=""
              draggable="false"
            />
          </span>

          <span className="brand-tools">
            <img
              src="/assets/logo-tools-fixed.svg"
              alt=""
              draggable="false"
            />
          </span>

          <span className="sr-only">
            TechFusion Tools
          </span>
        </Link>

        {/* Desktop Navigation */}
        <nav
          className={`desktop-nav ${menuOpen ? "nav-open" : ""}`}
          aria-label="Main navigation"
        >
          {navLinks.map(([label, section]) => (
            <button
              key={label}
              type="button"
              className="nav-section-link"
              onClick={() => handleNavigation(section)}
            >
              {label}
            </button>
          ))}
        </nav>

        {/* Mobile Menu Button */}
        <button
          className="mobile-menu"
          type="button"
          aria-label={
            menuOpen ? "Close navigation" : "Open navigation"
          }
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((open) => !open)}
        >
          {menuOpen ? "✕" : "☰"}
        </button>

      </div>
    </header>
  );
}

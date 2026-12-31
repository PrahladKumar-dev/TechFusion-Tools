
import "./Footer.css";
import { Link, useLocation, useNavigate } from "react-router-dom";

export default function Footer() {
  const location = useLocation();
  const navigate = useNavigate();

  const goHome = () => {
    if (location.pathname !== "/") {
      navigate("/", { state: { scrollToSection: "home" } });
    } else {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  return (
    <footer className="site-footer">
      <div className="footer-main">
        <Link
          className="footer-brand"
          to="/"
          aria-label="TechFusion Tools Home"
          onClick={goHome}
        >
          <img src="/assets/logo-emblem.svg" alt="" className="footer-logo-emblem" />
          <img src="/assets/logo-wordmark-continuous.svg" alt="TechFusion" className="footer-logo-wordmark" />
          <img src="/assets/logo-tools-fixed.svg" alt="Tools" className="footer-logo-tools" />
        </Link>

        <p>
          Professional electronics tools for soldering, rework,
          inspection and repair.
        </p>

        <div className="footer-social">
          <a href="https://www.instagram.com/techfusiontools?mdxt=OGlnNzhsOHlmdTBu" target="_blank" rel="noopener noreferrer" aria-label="Instagram">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <rect x="3" y="3" width="18" height="18" rx="5" />
              <circle cx="12" cy="12" r="4" />
              <circle className="social-dot" cx="17.5" cy="6.8" r="1" />
            </svg>
            <span>Instagram</span>
          </a>

          <a href="https://www.facebook.com/share/1DztwoaH87/" target="_blank" rel="noopener noreferrer" aria-label="Facebook">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M14 21v-8h2.7l.4-3H14V8.1c0-.9.3-1.5 1.6-1.5h1.7V3.9c-.3 0-1.4-.1-2.6-.1-2.6 0-4.3 1.6-4.3 4.5V10H8v3h2.4v8H14Z" />
            </svg>
            <span>Facebook</span>
          </a>

          <a href="https://share.google/dViZtXDCpfFBzqkbI" target="_blank" rel="noopener noreferrer" aria-label="Google">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path className="google-blue" d="M21.6 12.2c0-.7-.1-1.4-.2-2H12v3.8h5.4a4.6 4.6 0 0 1-2 3v2.5h3.3c1.9-1.8 2.9-4.3 2.9-7.3Z" />
              <path className="google-green" d="M12 22c2.7 0 4.9-.9 6.6-2.5l-3.3-2.5c-.9.6-2 .9-3.3.9-2.5 0-4.6-1.7-5.4-4H3.2v2.6A10 10 0 0 0 12 22Z" />
              <path className="google-yellow" d="M6.6 13.9a6 6 0 0 1 0-3.8V7.5H3.2a10 10 0 0 0 0 9l3.4-2.6Z" />
              <path className="google-red" d="M12 6.1c1.5 0 2.8.5 3.8 1.5l2.9-2.9A9.8 9.8 0 0 0 12 2a10 10 0 0 0-8.8 5.5l3.4 2.6c.8-2.3 2.9-4 5.4-4Z" />
            </svg>
            <span>Google</span>
          </a>
        </div>
      </div>

      <div className="footer-bottom">
        <span>© 2027 TechFusion Tools. All rights reserved.</span>

        <div>
          {/* <button type="button" onClick={goHome}>Back to top ↑</button> */}
          <a href="/admin.html">Admin Dashboard</a>
        </div>
      </div>
    </footer>
  );
}

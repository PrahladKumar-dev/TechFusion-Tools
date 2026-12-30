
import "./Preloader.css";

export default function Preloader() {
  return (
    <div className="site-preloader" role="status" aria-label="Loading TechFusion Tools">
      <div className="preloader-ring preloader-ring-one" />
      <div className="preloader-ring preloader-ring-two" />
      <div className="preloader-ring preloader-ring-three" />

      <div className="preloader-logo">
        <img
          src="/assets/logo-emblem.svg"
          alt=""
          className="preloader-emblem"
        />
        <div className="preloader-wordmark">
          <img
            src="/assets/logo-wordmark-continuous.svg"
            alt="TechFusion"
          />
          <img
            src="/assets/logo-tools-fixed.svg"
            alt="Tools"
          />
        </div>
      </div>

      <div className="preloader-loader">
        <span />
      </div>
      <p className="preloader-caption">PRECISION. PERFORMANCE. TRUST.</p>
    </div>
  );
}

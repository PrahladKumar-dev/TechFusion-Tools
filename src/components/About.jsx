
import "./About.css";

export default function About() {
  return (
    <section className="about-section section-wrap" id="about">
      <div className="about-image">
        <img
          src="/assets/hero/hero-3.png"
          alt="Professional electronics tools and equipment"
        />
        <span className="about-stamp">
          BUILT FOR
          <br />
          <b>PRECISION.</b>
        </span>
      </div>

      <div className="about-copy">
        <span className="section-eyebrow">ABOUT TECHFUSION TOOLS</span>

        <h2>
          EQUIPPING PROFESSIONALS.
          <br />
          <em>POWERING PRECISION.</em>
        </h2>

        <p>
          TechFusion Tools brings together reliable electronics tools and
          professional repair equipment for technicians, service centres,
          laboratories and industrial workspaces. From soldering and SMD
          rework to inspection and repair, discover equipment designed
          to support precise, efficient work.
        </p>

        <div className="about-points">
          <span>✓ Carefully selected professional tools</span>
          <span>✓ Guidance to help find the right equipment</span>
          <span>✓ Solutions for modern workbenches</span>
        </div>

        <a href="#categories" className="about-link">
          EXPLORE OUR COLLECTION <b>→</b>
        </a>
      </div>
    </section>
  );
}

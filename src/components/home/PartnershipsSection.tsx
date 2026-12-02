import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import './PartnershipsSection.css';

export default function PartnershipsSection() {
  return (
    <section className="px2-partnerships" aria-label="Infrastructure and Creative Partners">
      <div className="px2-partnerships__frame">
        <div className="px2-partnerships__glow" aria-hidden="true" />
        <div className="px2-partnerships__inner">

          {/* Label column */}
          <div className="px2-partnerships__label">
            <span className="px2-partnerships__eyebrow">
              <span className="px2-partnerships__dot" aria-hidden="true" />
              Ecosystem
            </span>
            <h2 className="px2-partnerships__heading">
              Built With &amp; <em>Operated By</em>
            </h2>
          </div>

          {/* PTR-01: Flowtaris */}
          <div className="px2-partner-cell px2-partner-cell--infra">
            <div>
              <div className="px2-partner-cell__meta">
                <span className="px2-partner-cell__code">PTR-01</span>
                <span className="px2-partner-cell__role">Infrastructure &amp; Hosting Partner</span>
              </div>
              <h3 className="px2-partner-cell__name">Flowtaris</h3>
            </div>
            <p className="px2-partner-cell__desc">
              Infrastructure, edge hosting, and operational delivery partner for Pixenox platforms,
              keeping our production workloads fast and reliable.
            </p>
            <div className="px2-partner-cell__links">
              {(['flowtaris.com', 'flowtaris.co', 'flowtaris.ai'] as const).map((domain) => (
                <a
                  key={domain}
                  href={`https://${domain}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px2-domain-pill"
                >
                  <ArrowUpRight size={11} aria-hidden="true" />
                  {domain}
                </a>
              ))}
            </div>
          </div>

          {/* PTR-02: Deynold Danny */}
          <div className="px2-partner-cell px2-partner-cell--brand">
            <div>
              <div className="px2-partner-cell__meta">
                <span className="px2-partner-cell__code px2-partner-cell__code--gold">PTR-02</span>
                <span className="px2-partner-cell__role">Creative &amp; Brand Strategist</span>
              </div>
              <h3 className="px2-partner-cell__name">Deynold Danny</h3>
            </div>
            <p className="px2-partner-cell__desc">
              Creative direction, brand strategy, and visual identity across Pixenox products
              and client launches, shaping how each platform looks and communicates.
            </p>
            <div className="px2-partner-cell__links">
              {(['Brand Strategy', 'Creative Direction', 'Visual Identity'] as const).map(
                (tag) => (
                  <span key={tag} className="px2-scope-tag">
                    {tag}
                  </span>
                ),
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

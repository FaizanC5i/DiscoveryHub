import type { Ref } from "react";
import { LandingArrow } from "./LandingArrow";

interface LandingHeroProps {
  onEnter: () => void;
  enterButtonRef?: Ref<HTMLButtonElement>;
}

/** Left side of the landing page: headline, description and "Get Started". The brand sits in the page header. */
export function LandingHero({ onEnter, enterButtonRef }: LandingHeroProps) {
  return (
    <section className="dhl-hero" aria-label="Discovery & Build Hub introduction">
      <div className="dhl-hero__copy">
        <p className="dhl-hero__eyebrow">One intelligent workspace</p>
        <h1>
          From discovery to
          <br />
          delivery, <strong>powered by AI.</strong>
        </h1>
        <p>
          Bring project knowledge, structured requirements, and agentic application delivery together in one
          connected experience.
        </p>
        <button ref={enterButtonRef} className="dhl-primary-cta" type="button" onClick={onEnter}>
          <span>Get Started</span>
          <span className="dhl-primary-cta__arrow">
            <LandingArrow />
          </span>
        </button>
      </div>

      <p className="dhl-hero__footnote">Human-guided. Enterprise-ready. AI-accelerated.</p>
    </section>
  );
}

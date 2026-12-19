import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { FiArrowUpRight, FiStar } from "react-icons/fi";
import heroVideo from "../assets/hero.mp4";
import type { CatalogCategory, CatalogItem } from "../services/coreCommerceApi";

type StoreProduct = { category: CatalogCategory; item: CatalogItem };

interface HomeHeroProps {
  // Retained for compatibility with the existing <HomeHero roots={roots} featured={featured} />
  // in HomePage.tsx. The hero intentionally displays a single video, not category slides.
  roots?: CatalogCategory[];
  featured?: StoreProduct[];
  videoSrc?: string;
}

/**
 * All the hero CSS and the benefit-strip CSS live inside HomeHero.tsx.
 * No separate home-hero-video.css import is needed.
 */
const HOME_HERO_STYLES = String.raw`
/* SINGLE FULL-WIDTH VIDEO HERO */
.royal-home .royal-hero.royal-hero-with-video {
  --home-hero-gutter: clamp(20px, 2.4vw, 48px);
  position: relative;
  isolation: isolate;
  display: flex;
  align-items: center;
  width: 100%;
  max-width: none !important;
  height: auto !important;
  aspect-ratio: 16 / 9;
  min-height: 620px;
  max-height: none !important;
  margin: 0 !important;
  padding: 0 !important;
  overflow: hidden;
  box-sizing: border-box;
  background: #150c11;
}

/* Neutralize old hero effects from royal-home.css. */
.royal-home .royal-hero-with-video::before,
.royal-home .royal-hero-with-video::after {
  content: none !important;
  display: none !important;
}
.royal-home .royal-hero-with-video .royal-hero-photo,
.royal-home .royal-hero-with-video .royal-hero-wash,
.royal-home .royal-hero-with-video .royal-hero-arrow,
.royal-home .royal-hero-with-video .royal-hero-dots,
.royal-home .royal-hero-with-video .royal-hero-art {
  display: none !important;
}

.royal-home .royal-hero-with-video .royal-hero-video {
  position: absolute;
  inset: 0;
  z-index: 0;
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover !important;
  object-position: center center;
  pointer-events: none;
  opacity: 1 !important;
  background: #150c11;
  filter: none !important;
  -webkit-filter: none !important;
  backdrop-filter: none !important;
  -webkit-backdrop-filter: none !important;
  transform: none !important;
  mix-blend-mode: normal !important;
}

/* Full-width content, aligned with the updated site header. */
.royal-home .royal-hero-with-video .royal-hero-content {
  position: relative;
  z-index: 2;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: flex-start;
  width: 100% !important;
  max-width: none !important;
  min-width: 0;
  height: 100%;
  margin: 0 !important;
  padding: 42px var(--home-hero-gutter) !important;
  box-sizing: border-box;
  text-align: left;
  color: #fff;
  background: transparent !important;
  backdrop-filter: none !important;
  filter: none !important;
  text-shadow: 0 2px 10px rgba(0, 0, 0, .8);
}
.royal-home .royal-hero-with-video .royal-hero-eyebrow {
  display: inline-flex;
  align-items: center;
  gap: 9px;
  margin: 0 0 18px;
  color: #ffe1a8;
}
.royal-home .royal-hero-with-video .royal-hero-eyebrow svg {
  width: 14px;
  height: 14px;
  flex-shrink: 0;
}
.royal-home .royal-hero-with-video .royal-hero-content h1 {
  max-width: min(700px, 55vw);
  margin: 0;
  color: #fff;
  font-size: clamp(43px, 4.3vw, 76px);
  line-height: 1.09;
  letter-spacing: -.025em;
}
.royal-home .royal-hero-with-video .royal-hero-lede {
  max-width: 550px;
  margin: 22px 0 0;
  color: #fff;
  font-size: clamp(15px, 1.1vw, 18px);
  line-height: 1.65;
}
.royal-home .royal-hero-with-video .royal-hero-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
  margin-top: 28px;
}
.royal-home .royal-hero-with-video .royal-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 48px;
  white-space: nowrap;
  text-shadow: none;
}
.royal-home .royal-hero-with-video .royal-btn svg { width: 16px; height: 16px; }
.royal-home .royal-hero-with-video .royal-btn-secondary {
  color: #fff;
  background: rgba(25, 12, 19, .48);
  border-color: rgba(255, 255, 255, .8);
  backdrop-filter: none !important;
}
.royal-home .royal-hero-with-video .royal-btn-secondary:hover {
  background: rgba(25, 12, 19, .72);
}

/* Subtle decorative icons, without obscuring the original video. */
.royal-home .royal-hero-with-video .royal-hero-decoration,
.royal-home .royal-hero-with-video .royal-hero-mark {
  z-index: 2;
  pointer-events: none;
}
.royal-home .royal-hero-with-video .royal-hero-decoration svg {
  width: 17px;
  height: 17px;
  color: #d6ad60;
  opacity: .8;
}
.royal-home .royal-hero-with-video .royal-hero-mark {
  bottom: 24px;
  right: var(--home-hero-gutter);
}
.royal-home .royal-hero-with-video .royal-hero-mark strong {
  display: flex;
  align-items: center;
  justify-content: center;
}
.royal-home .royal-hero-with-video .royal-hero-mark strong svg { width: 25px; height: 25px; }

/* Homepage four-benefit strip (kept here so no external hero CSS is needed). */
.royal-home .royal-promise-strip .royal-promises {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 0;
  width: 100%;
  max-width: none !important;
  margin: 0 !important;
  padding: 18px clamp(16px, 2.4vw, 48px) !important;
  box-sizing: border-box;
}
.royal-home .royal-promise-strip .royal-promise {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
  padding: 6px clamp(12px, 1.5vw, 26px);
  box-sizing: border-box;
}
.royal-home .royal-promise-strip .royal-promise:first-child { padding-left: 0; }
.royal-home .royal-promise-strip .royal-promise:last-child { padding-right: 0; }
.royal-home .royal-promise-strip .royal-promise > .royal-promise-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  min-width: 44px;
  border-radius: 10px;
  background: rgba(255, 190, 112, .12);
  color: #ffd28c;
  flex: 0 0 auto;
}
.royal-home .royal-promise-strip .royal-promise-icon svg { width: 21px; height: 21px; }
.royal-home .royal-promise-strip .royal-promise p { min-width: 0; margin: 0; }
.royal-home .royal-promise-strip .royal-promise strong,
.royal-home .royal-promise-strip .royal-promise small { display: block; }
.royal-home .royal-collection-visual svg,
.royal-home .royal-featured-photo > svg { width: 34px; height: 34px; }

/* Preserve the original tablet layout and two-column benefits strip. */
@media (max-width: 1100px) {
  .royal-home .royal-hero.royal-hero-with-video { min-height: 610px; }
  .royal-home .royal-hero-with-video .royal-hero-content h1 { max-width: 580px; }
  .royal-home .royal-promise-strip .royal-promises {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 10px 12px;
  }
  .royal-home .royal-promise-strip .royal-promise:nth-child(3) { padding-left: 0; }
}

/* Mobile: a properly sized hero, no sideways scroll, readable copy over video. */
@media (max-width: 768px) {
  .royal-home .royal-hero.royal-hero-with-video {
    width: 100% !important;
    aspect-ratio: auto !important;
    height: clamp(490px, 65svh, 585px) !important;
    min-height: 490px !important;
    max-height: 585px !important;
    overflow: hidden !important;
  }
  .royal-home .royal-hero-with-video .royal-hero-video {
    width: 100% !important;
    height: 100% !important;
    object-fit: cover !important;
    object-position: center center !important;
  }
  .royal-home .royal-hero-with-video .royal-hero-content {
    height: 100% !important;
    min-height: 0 !important;
    justify-content: flex-end !important;
    align-items: flex-start !important;
    padding: 35px 24px 36px !important;
    background: linear-gradient(180deg,
      rgba(18, 8, 15, .06) 0%,
      rgba(18, 8, 15, .20) 28%,
      rgba(18, 8, 15, .68) 67%,
      rgba(18, 8, 15, .86) 100%) !important;
    box-sizing: border-box !important;
    text-align: left !important;
  }
  .royal-home .royal-hero-with-video .royal-hero-content h1 {
    width: 100%;
    max-width: 520px !important;
    font-size: clamp(35px, 6.8vw, 49px) !important;
    line-height: 1.1 !important;
    text-wrap: balance;
    overflow-wrap: break-word;
  }
  .royal-home .royal-hero-with-video .royal-hero-lede {
    max-width: 510px;
    margin-top: 14px;
    font-size: 14px;
    line-height: 1.5;
  }
  .royal-home .royal-hero-with-video .royal-hero-eyebrow {
    margin-bottom: 11px;
    font-size: 11px;
    line-height: 1.4;
  }
  .royal-home .royal-hero-with-video .royal-hero-actions {
    width: 100%;
    max-width: 430px;
    gap: 10px;
    margin-top: 20px;
  }
  .royal-home .royal-hero-with-video .royal-hero-actions .royal-btn {
    min-width: 0;
    min-height: 44px;
    padding: 10px 14px;
    font-size: 13px;
    text-align: center;
  }
  .royal-home .royal-hero-with-video .royal-hero-mark,
  .royal-home .royal-hero-with-video .royal-hero-decoration {
    display: none !important;
  }
  .royal-home .royal-promise-strip .royal-promises {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    padding: 14px 18px !important;
    gap: 12px 10px;
  }
  .royal-home .royal-promise-strip .royal-promise,
  .royal-home .royal-promise-strip .royal-promise:first-child,
  .royal-home .royal-promise-strip .royal-promise:nth-child(3),
  .royal-home .royal-promise-strip .royal-promise:last-child {
    gap: 8px;
    padding: 6px 0;
    align-items: flex-start;
  }
  .royal-home .royal-promise-strip .royal-promise > .royal-promise-icon {
    width: 36px;
    height: 36px;
    min-width: 36px;
    border-radius: 9px;
  }
  .royal-home .royal-promise-strip .royal-promise-icon svg { width: 17px; height: 17px; }
  .royal-home .royal-promise-strip .royal-promise strong {
    font-size: 12px;
    line-height: 1.3;
  }
  .royal-home .royal-promise-strip .royal-promise small {
    font-size: 10px;
    line-height: 1.35;
    margin-top: 3px;
  }
}

/* Small phones: buttons stay in two columns without squeezing the heading. */
@media (max-width: 560px) {
  .royal-home .royal-hero.royal-hero-with-video {
    height: clamp(480px, 70svh, 555px) !important;
    min-height: 480px !important;
    max-height: 555px !important;
  }
  .royal-home .royal-hero-with-video .royal-hero-content {
    padding: 24px 18px 27px !important;
  }
  .royal-home .royal-hero-with-video .royal-hero-content h1 {
    max-width: 100% !important;
    font-size: clamp(31px, 8vw, 40px) !important;
    line-height: 1.12 !important;
  }
  .royal-home .royal-hero-with-video .royal-hero-lede {
    font-size: 13px;
    line-height: 1.5;
    margin-top: 12px;
  }
  .royal-home .royal-hero-with-video .royal-hero-eyebrow {
    margin-bottom: 9px;
    font-size: 10px;
  }
  .royal-home .royal-hero-with-video .royal-hero-actions {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 9px;
    margin-top: 18px;
    max-width: none;
  }
  .royal-home .royal-hero-with-video .royal-hero-actions .royal-btn {
    width: 100%;
    min-width: 0;
    min-height: 42px;
    padding: 10px 6px;
    font-size: 12px;
    white-space: normal;
  }
  .royal-home .royal-promise-strip .royal-promises {
    padding: 13px 14px !important;
    gap: 9px 8px;
  }
  .royal-home .royal-promise-strip .royal-promise > .royal-promise-icon {
    width: 31px;
    height: 31px;
    min-width: 31px;
    border-radius: 7px;
  }
  .royal-home .royal-promise-strip .royal-promise-icon svg { width: 15px; height: 15px; }
  .royal-home .royal-promise-strip .royal-promise strong { font-size: 11px; }
  .royal-home .royal-promise-strip .royal-promise small { font-size: 9.5px; }
}

/* Extra-narrow devices and accessibility: no horizontal overflow. */
@media (max-width: 350px) {
  .royal-home .royal-hero.royal-hero-with-video {
    height: 530px !important;
    max-height: none !important;
  }
  .royal-home .royal-hero-with-video .royal-hero-content { padding-inline: 14px !important; }
  .royal-home .royal-hero-with-video .royal-hero-content h1 { font-size: 29px !important; }
  .royal-home .royal-hero-with-video .royal-hero-actions .royal-btn { font-size: 11px; }
  .royal-home .royal-promise-strip .royal-promises { padding-inline: 10px !important; }
}

@media (prefers-reduced-motion: reduce) {
  .royal-home .royal-hero-with-video .royal-btn { transition: none !important; }
}

`;

/** Single video hero: no carousel, no arrows, no dots, no changing category slides. */
export function HomeHero({ videoSrc = heroVideo }: HomeHeroProps) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    const updatePlayback = () => {
      if (document.hidden || reducedMotion?.matches) {
        video.pause();
      } else {
        void video.play().catch(() => {
          // Browser policies may prevent autoplay; the first frame remains visible.
        });
      }
    };

    updatePlayback();
    document.addEventListener("visibilitychange", updatePlayback);
    reducedMotion?.addEventListener?.("change", updatePlayback);
    return () => {
      document.removeEventListener("visibilitychange", updatePlayback);
      reducedMotion?.removeEventListener?.("change", updatePlayback);
    };
  }, [videoSrc]);

  return (
    <>
      <style>{HOME_HERO_STYLES}</style>
      <section className="royal-hero royal-hero-with-video" aria-label="Rudraamshika welcome video">
        <video
          ref={videoRef}
          className="royal-hero-video"
          src={videoSrc}
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          aria-hidden="true"
          tabIndex={-1}
        />

        <div className="royal-hero-decoration" aria-hidden="true">
          <FiStar /><FiStar /><FiStar />
        </div>

        <div className="royal-hero-content">
          <p className="royal-hero-eyebrow"><FiStar aria-hidden="true" /> WELCOME TO RUDRAAMSHIKA</p>
          <h1>Discover Something Extraordinary</h1>
          <p className="royal-hero-lede">
            A thoughtfully curated shopping experience. Discover beautiful collections and find something truly special.
          </p>
          <div className="royal-hero-actions">
            <Link className="royal-btn royal-btn-maroon" to="/store">
              Shop Now <FiArrowUpRight aria-hidden="true" />
            </Link>
            <Link className="royal-btn royal-btn-secondary" to="/categories">
              View Categories
            </Link>
          </div>
        </div>

        <div className="royal-hero-mark" aria-hidden="true">
          <strong><FiStar /></strong><small>RUDRAAMSHIKA</small>
        </div>
      </section>
    </>
  );
}

export default HomeHero;

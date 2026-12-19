import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { HomeHero } from "../components/HomeHero";
import {
  FiActivity,
  FiArrowRight,
  FiBookOpen,
  FiCheckCircle,
  FiChevronLeft,
  FiChevronRight,
  FiCoffee,
  FiDroplet,
  FiGift,
  FiGrid,
  FiHeadphones,
  FiHeart,
  FiHome,
  FiMonitor,
  FiPackage,
  FiShoppingBag,
  FiSmartphone,
  FiStar,
  FiSun,
  FiTruck,
  FiWatch,
} from "react-icons/fi";
import { Link } from "react-router-dom";
import { fetchCatalog } from "../lib/guestCart";
import { productDetailHref } from "../lib/productLinks";
import type { CatalogCategory, CatalogItem } from "../services/coreCommerceApi";
import "../styles/royal-home.css";

type StoreProduct = { category: CatalogCategory; item: CatalogItem };

type CatalogLoadState = {
  categories: CatalogCategory[];
  loading: boolean;
  message: string;
};

type CatalogIndex = {
  roots: CatalogCategory[];
  featured: StoreProduct[];
  filterRoots: CatalogCategory[];
  allVisible: StoreProduct[];
  visibleByRoot: Map<string, StoreProduct[]>;
};

// A short-lived, shared memory cache avoids another full-catalog request when
// customers navigate back to the homepage. In-flight requests are also shared,
// including React StrictMode's development-only effect remounts.
const HOME_CATALOG_TTL_MS = 45_000;
const HOME_PRODUCT_LIMIT = 8;
const NO_PRODUCTS: StoreProduct[] = [];
let cachedHomeCatalog: { categories: CatalogCategory[]; at: number } | null = null;
let pendingHomeCatalog: Promise<CatalogCategory[]> | null = null;

function getFreshHomeCatalog(): CatalogCategory[] | null {
  if (!cachedHomeCatalog || Date.now() - cachedHomeCatalog.at >= HOME_CATALOG_TTL_MS) {
    return null;
  }
  return cachedHomeCatalog.categories;
}

function loadHomeCatalog(): Promise<CatalogCategory[]> {
  const cached = getFreshHomeCatalog();
  if (cached) return Promise.resolve(cached);

  if (!pendingHomeCatalog) {
    pendingHomeCatalog = fetchCatalog()
      .then(data => {
        const activeCategories = data.filter(category => category.is_active !== false);
        cachedHomeCatalog = { categories: activeCategories, at: Date.now() };
        return activeCategories;
      })
      .finally(() => {
        pendingHomeCatalog = null;
      });
  }
  return pendingHomeCatalog;
}

// Index the catalogue ONCE per response. Filter clicks use a precomputed list
// of up to eight products instead of repeatedly scanning the full catalogue.
// The original category, item, and "featured first" order is preserved.
function indexHomeCatalog(categories: CatalogCategory[]): CatalogIndex {
  const byId = new Map(categories.map(category => [category.id, category]));
  const roots = categories.filter(category => !category.parent_id || !byId.has(category.parent_id));
  const rootIdByCategoryId = new Map<string, string>();

  for (const category of categories) {
    let node = category;
    const seen = new Set<string>();
    while (node.parent_id && byId.has(node.parent_id) && !seen.has(node.id)) {
      seen.add(node.id);
      node = byId.get(node.parent_id)!;
    }
    rootIdByCategoryId.set(category.id, node.id);
  }

  const featured: StoreProduct[] = [];
  const allPinned: StoreProduct[] = [];
  const allOther: StoreProduct[] = [];
  const pinnedByRoot = new Map<string, StoreProduct[]>();
  const otherByRoot = new Map<string, StoreProduct[]>();
  const rootsWithProducts = new Set<string>();

  for (const category of categories) {
    const rootId = rootIdByCategoryId.get(category.id) ?? category.id;
    for (const item of category.items || []) {
      if (item.is_active === false) continue;

      const product = { category, item };
      featured.push(product);
      rootsWithProducts.add(rootId);

      const allBucket = item.is_featured ? allPinned : allOther;
      if (allBucket.length < HOME_PRODUCT_LIMIT) allBucket.push(product);

      const group = item.is_featured ? pinnedByRoot : otherByRoot;
      let rootBucket = group.get(rootId);
      if (!rootBucket) {
        rootBucket = [];
        group.set(rootId, rootBucket);
      }
      if (rootBucket.length < HOME_PRODUCT_LIMIT) rootBucket.push(product);
    }
  }

  const visibleByRoot = new Map<string, StoreProduct[]>();
  const filterRoots = roots.filter(root => rootsWithProducts.has(root.id));
  for (const root of filterRoots) {
    visibleByRoot.set(root.id, [
      ...(pinnedByRoot.get(root.id) ?? NO_PRODUCTS),
      ...(otherByRoot.get(root.id) ?? NO_PRODUCTS),
    ].slice(0, HOME_PRODUCT_LIMIT));
  }

  return {
    roots,
    featured,
    filterRoots,
    allVisible: [...allPinned, ...allOther].slice(0, HOME_PRODUCT_LIMIT),
    visibleByRoot,
  };
}

// Prevent product filter interactions from rerendering the potentially expensive
// video/slider hero when its inputs have not changed.
const StableHomeHero = memo(HomeHero);

// Professional SVG icons for categories that do not have an uploaded image.
// No emoji / character placeholders are used in the cards or filters.
const collectionIcon = (name: string) => {
  const value = name.toLowerCase();
  if (/cloth|shirt|fashion|dress|apparel|wear/.test(value)) return <FiShoppingBag />;
  if (/mobile|smartphone|cell phone/.test(value)) return <FiSmartphone />;
  if (/elect|computer|laptop|camera|television|tv/.test(value)) return <FiMonitor />;
  if (/jewel|ornament|necklace|ring|accessor/.test(value)) return <FiHeart />;
  if (/watch|clock/.test(value)) return <FiWatch />;
  if (/kitchen|home|decor|furniture|interior/.test(value)) return <FiHome />;
  if (/beauty|skin|hair|care|cosmetic|makeup/.test(value)) return <FiDroplet />;
  if (/sport|fitness|gym|exercise|outdoor/.test(value)) return <FiActivity />;
  if (/book|stationery|education|school/.test(value)) return <FiBookOpen />;
  if (/toy|game|gift|kids|children/.test(value)) return <FiGift />;
  if (/pooja|puja|ritual|diya|devotion|spiritual|rudraksha/.test(value)) return <FiSun />;
  if (/music|audio|headphone|speaker/.test(value)) return <FiHeadphones />;
  if (/food|grocery|beverage|coffee|tea/.test(value)) return <FiCoffee />;
  return <FiPackage />;
};

const categoryHref = (slug: string) => `/categories/${encodeURIComponent(slug)}`;
const productHref = (_category: CatalogCategory, item: CatalogItem) => productDetailHref(item.id);

/** Use the real image if it exists. Only show an icon if it is missing or fails. */
const CategoryMedia = memo(function CategoryMedia({
  imageUrl,
  name,
  alt = "",
}: {
  imageUrl?: string | null;
  name: string;
  alt?: string;
}) {
  // Track the failed URL rather than scheduling an effect/render for every image.
  // When the URL changes, the replacement image can render immediately.
  const [failedUrl, setFailedUrl] = useState<string | null>(null);

  if (imageUrl && imageUrl !== failedUrl) {
    return (
      <img
        src={imageUrl}
        alt={alt}
        loading="lazy"
        decoding="async"
        onError={() => setFailedUrl(imageUrl)}
      />
    );
  }
  return (
    <span className="royal-media-fallback" aria-hidden="true">
      {collectionIcon(name)}
    </span>
  );
});

/**
 * All additional layout/card/filter CSS is kept in HomePage.tsx.
 * The video and hero CSS are still owned by HomeHero.tsx.
 */
const HOME_PAGE_LAYOUT_CSS = `
  .royal-home.royal-home-wide {
    --home-page-gutter: clamp(18px, 2.4vw, 48px);
    width: 100%;
    max-width: 100%;
    box-sizing: border-box;
  }

  .royal-home.royal-home-wide .royal-section {
    width: 100% !important;
    max-width: none !important;
    margin-left: 0 !important;
    margin-right: 0 !important;
    padding-left: var(--home-page-gutter) !important;
    padding-right: var(--home-page-gutter) !important;
    box-sizing: border-box;
  }

  .royal-home.royal-home-wide .royal-section-header,
  .royal-home.royal-home-wide .royal-collection-grid,
  .royal-home.royal-home-wide .royal-featured-grid {
    width: 100% !important;
    max-width: none !important;
    margin-left: 0 !important;
    margin-right: 0 !important;
    box-sizing: border-box;
  }

  .royal-home.royal-home-wide .royal-collection-grid > *,
  .royal-home.royal-home-wide .royal-featured-grid > * {
    min-width: 0;
  }

  .royal-home.royal-home-wide .royal-bottom-cta {
    width: 100% !important;
    max-width: none !important;
    margin-left: 0 !important;
    margin-right: 0 !important;
    padding-left: var(--home-page-gutter) !important;
    padding-right: var(--home-page-gutter) !important;
    box-sizing: border-box;
  }

  /* Cream CTA: warm and subtle, with clear maroon copy and action. */
  .royal-home.royal-home-wide .royal-bottom-cta {
    position: relative !important;
    display: flex !important;
    align-items: center !important;
    justify-content: space-between !important;
    gap: clamp(18px, 3vw, 45px) !important;
    min-height: 215px;
    padding-top: 45px !important;
    padding-bottom: 45px !important;
    overflow: hidden;
    background: #fbf2e5 !important;
    background-image: none !important;
    color: #631b28 !important;
    border-top: 1px solid #ead7ba !important;
    border-bottom: 1px solid #ead7ba !important;
    box-shadow: none !important;
  }

  .royal-home.royal-home-wide .royal-bottom-cta::before,
  .royal-home.royal-home-wide .royal-bottom-cta::after {
    content: none !important;
    display: none !important;
  }

  .royal-home-wide .royal-bottom-cta > div {
    position: relative;
    z-index: 1;
    min-width: 0;
    max-width: 950px;
  }

  .royal-home-wide .royal-bottom-cta > div > span {
    display: block;
    margin-bottom: 11px;
    color: #a06b27 !important;
    font-size: 11px;
    font-weight: 800;
    letter-spacing: .12em;
  }

  .royal-home-wide .royal-bottom-cta > div > h2 {
    margin: 0 0 12px !important;
    color: #631b28 !important;
    font-size: clamp(26px, 2.6vw, 43px);
    line-height: 1.15;
  }

  .royal-home-wide .royal-bottom-cta > div > p {
    margin: 0 !important;
    color: #725454 !important;
    line-height: 1.55;
  }

  .royal-home-wide .royal-bottom-cta > .royal-btn.royal-btn-gold {
    position: relative;
    z-index: 1;
    display: inline-flex !important;
    flex: 0 0 auto;
    align-items: center;
    justify-content: center;
    gap: 10px;
    min-height: 48px;
    padding: 13px 23px !important;
    border: 1px solid #651c2a !important;
    border-radius: 8px !important;
    background: #651c2a !important;
    background-image: none !important;
    color: #fff8ee !important;
    box-shadow: none !important;
    font-size: 13px;
    font-weight: 750;
    white-space: nowrap;
    text-decoration: none;
    transition: background-color .2s ease, border-color .2s ease, transform .2s ease;
  }

  .royal-home-wide .royal-bottom-cta > .royal-btn.royal-btn-gold:hover {
    background: #822d3c !important;
    border-color: #822d3c !important;
    color: #fff8ee !important;
    transform: translateY(-2px);
  }

  .royal-home-wide .royal-bottom-cta > .royal-btn.royal-btn-gold:focus-visible {
    outline: 2px solid #a06b27;
    outline-offset: 3px;
  }

  .royal-home-wide .royal-bottom-cta > .royal-btn.royal-btn-gold svg {
    width: 15px;
    height: 15px;
    color: currentColor !important;
  }

  @media (max-width: 720px) {
    .royal-home.royal-home-wide .royal-bottom-cta {
      flex-direction: column !important;
      align-items: flex-start !important;
      min-height: auto;
      padding-top: 34px !important;
      padding-bottom: 34px !important;
    }
  }

  /* Category photos preserve their original category-card layout. */
  .royal-home-wide .royal-collection-visual {
    position: relative;
    overflow: hidden;
  }

  .royal-home-wide .royal-collection-visual > img {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  .royal-home-wide .royal-collection-visual > .royal-media-fallback {
    display: flex !important;
    position: relative !important;
    inset: auto !important;
    transform: none !important;
    width: 100%;
    height: 100%;
    min-height: 110px;
    border: 0 !important;
    border-radius: 0 !important;
    margin: 0 !important;
    padding: 0 !important;
    align-items: center;
    justify-content: center;
    background: #f8f1e9;
    color: #74212c;
    box-shadow: none !important;
    font-size: initial !important;
  }

  .royal-home-wide .royal-collection-visual > .royal-media-fallback svg {
    display: block;
    width: clamp(34px, 3.2vw, 54px);
    height: clamp(34px, 3.2vw, 54px);
    stroke-width: 1.5;
    color: #74212c;
  }

  /* Featured product cards: equal-size media panels, no cropped/outside images. */
  .royal-home-wide .royal-featured-grid {
    display: grid !important;
    grid-template-columns: repeat(4, minmax(0, 1fr)) !important;
    gap: 20px !important;
    align-items: stretch;
  }

  .royal-home-wide .royal-featured-grid > .royal-featured-card {
    display: flex !important;
    flex-direction: column !important;
    min-width: 0 !important;
    width: 100% !important;
    height: 100% !important;
    min-height: 0 !important;
    margin: 0 !important;
    padding: 0 !important;
    overflow: hidden !important;
    border: 1px solid #e8d6b8 !important;
    border-radius: 14px !important;
    background: #fff !important;
    box-sizing: border-box !important;
    isolation: isolate;
    text-decoration: none;
    transition: box-shadow .2s ease, border-color .2s ease, transform .2s ease;
  }

  .royal-home-wide .royal-featured-grid > .royal-featured-card:hover {
    border-color: #d9b88b !important;
    box-shadow: 0 10px 24px rgba(74, 30, 31, .08);
    transform: translateY(-2px);
  }

  .royal-home-wide .royal-featured-card .royal-featured-photo {
    position: relative !important;
    display: flex !important;
    align-items: center !important;
    justify-content: center !important;
    flex: 0 0 auto !important;
    width: 100% !important;
    height: clamp(185px, 14vw, 240px) !important;
    min-height: 0 !important;
    max-height: none !important;
    aspect-ratio: auto !important;
    margin: 0 !important;
    padding: 20px 20px 10px !important;
    overflow: hidden !important;
    border: 0 !important;
    border-radius: 0 !important;
    background: #fff !important;
    box-sizing: border-box !important;
  }

  /* This extra wrapper isolates the photo from older global img rules. */
  .royal-home-wide .royal-featured-card .royal-featured-image-frame {
    position: relative !important;
    display: flex !important;
    align-items: center !important;
    justify-content: center !important;
    flex: 1 1 auto;
    min-width: 0;
    min-height: 0;
    width: 100%;
    height: 100%;
    max-width: 100%;
    max-height: 100%;
    overflow: hidden;
  }

  .royal-home-wide .royal-featured-card .royal-featured-image-frame > img {
    display: block !important;
    position: static !important;
    inset: auto !important;
    width: 100% !important;
    height: 100% !important;
    max-width: 100% !important;
    max-height: 100% !important;
    min-width: 0 !important;
    min-height: 0 !important;
    margin: 0 !important;
    padding: 0 !important;
    border: none !important;
    border-radius: 0 !important;
    object-fit: contain !important;
    object-position: center center !important;
    transform: none !important;
    scale: 1 !important;
    opacity: 1 !important;
    filter: none !important;
    box-sizing: border-box !important;
  }

  .royal-home-wide .royal-featured-card:hover .royal-featured-image-frame > img {
    transform: none !important;
    scale: 1 !important;
  }

  .royal-home-wide .royal-featured-card .royal-featured-image-frame > .royal-media-fallback {
    position: static !important;
    inset: auto !important;
    transform: none !important;
    display: flex !important;
    justify-content: center !important;
    align-items: center !important;
    width: 100% !important;
    height: 100% !important;
    min-height: 0 !important;
    margin: 0 !important;
    padding: 0 !important;
    border: 0 !important;
    border-radius: 10px !important;
    background: #faf5ed !important;
    color: #74212c !important;
    box-shadow: none !important;
  }

  .royal-home-wide .royal-featured-card .royal-featured-image-frame > .royal-media-fallback svg {
    width: 44px;
    height: 44px;
    stroke-width: 1.5;
  }

  .royal-home-wide .royal-featured-card .royal-featured-photo > b {
    position: absolute !important;
    top: 11px !important;
    left: 11px !important;
    right: auto !important;
    bottom: auto !important;
    z-index: 2;
    display: inline-flex !important;
    align-items: center;
    justify-content: center;
    width: auto !important;
    min-height: 27px;
    padding: 5px 10px !important;
    border-radius: 5px !important;
    background: #991c2b !important;
    color: #fff !important;
    font-size: 11px !important;
    font-weight: 750;
    line-height: 1 !important;
    white-space: nowrap;
    box-sizing: border-box;
  }

  .royal-home-wide .royal-featured-card .royal-featured-info {
    display: flex !important;
    flex: 1 1 auto !important;
    flex-direction: column !important;
    align-items: flex-start;
    width: 100% !important;
    min-width: 0;
    min-height: 152px;
    margin: 0 !important;
    padding: 13px 16px 17px !important;
    background: #fff !important;
    box-sizing: border-box !important;
  }

  .royal-home-wide .royal-featured-card .royal-featured-info > small {
    display: block;
    margin: 0 0 7px !important;
    color: #7e2030;
    font-size: 11px;
    font-weight: 750;
    line-height: 1.3;
    letter-spacing: .04em;
    text-transform: uppercase;
  }

  .royal-home-wide .royal-featured-card .royal-featured-info > h3 {
    display: -webkit-box !important;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
    overflow: hidden;
    min-width: 0;
    min-height: 2.7em;
    max-width: 100%;
    margin: 0 0 12px !important;
    color: #2f2424;
    font-size: 14px;
    font-weight: 700;
    line-height: 1.35;
    overflow-wrap: anywhere;
  }

  .royal-home-wide .royal-featured-card .royal-featured-info > p {
    display: flex !important;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 9px;
    width: 100%;
    margin: auto 0 12px !important;
    padding: 0 !important;
    line-height: 1.3;
  }

  .royal-home-wide .royal-featured-card .royal-featured-info > p strong {
    color: #84212d;
    font-size: 18px;
    font-weight: 800;
  }

  .royal-home-wide .royal-featured-card .royal-featured-info > p s {
    color: #999093;
    font-size: 12px;
  }

  .royal-home-wide .royal-featured-card .royal-featured-info > span {
    display: inline-flex !important;
    align-items: center;
    gap: 5px;
    margin: 0 !important;
    color: #8c2230;
    font-size: 12px;
    font-weight: 700;
    line-height: 1.35;
  }

  .royal-home-wide .royal-featured-card .royal-featured-info > span svg {
    width: 13px;
    height: 13px;
  }

  /* Functional product filters: all products, or a root collection. */
  .royal-home-wide .royal-product-filters {
    display: flex;
    align-items: center;
    flex-wrap: nowrap;
    gap: 10px;
    width: 100%;
    max-width: 100%;
    margin: 4px 0 25px;
    padding: 3px 0 8px;
    overflow-x: auto;
    overscroll-behavior-x: contain;
    scrollbar-width: thin;
    scrollbar-color: #e3c9a2 transparent;
    box-sizing: border-box;
  }

  .royal-home-wide .royal-product-filter {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    flex: 0 0 auto;
    min-height: 39px;
    padding: 8px 15px;
    border: 1px solid #e5d4c4;
    border-radius: 999px;
    background: #fff;
    color: #5a2730;
    font: inherit;
    font-size: 13px;
    font-weight: 650;
    line-height: 1.15;
    white-space: nowrap;
    cursor: pointer;
    transition: background .2s ease, color .2s ease, border-color .2s ease;
  }

  .royal-home-wide .royal-product-filter svg {
    display: inline-block;
    width: 16px;
    height: 16px;
    flex: 0 0 16px;
    stroke-width: 1.8;
  }

  .royal-home-wide .royal-product-filter:hover {
    border-color: #bd915b;
    background: #fff6ec;
  }

  .royal-home-wide .royal-product-filter[aria-pressed="true"] {
    border-color: #6b1623;
    background: #6b1623;
    color: #fff;
  }

  .royal-home-wide .royal-product-filter:focus-visible {
    outline: 2px solid #d3a451;
    outline-offset: 3px;
  }

  .royal-home-wide .royal-no-filter-results {
    padding: 24px 0;
    color: #633f42;
  }

  @media (max-width: 1150px) {
    .royal-home-wide .royal-featured-grid {
      grid-template-columns: repeat(3, minmax(0, 1fr)) !important;
    }
  }

  @media (max-width: 800px) {
    .royal-home-wide .royal-featured-grid {
      grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
      gap: 14px !important;
    }

    .royal-home-wide .royal-featured-card .royal-featured-photo {
      height: 200px !important;
    }
  }

  /* Mobile: one full-width card per row for categories and featured products. */
  @media (max-width: 768px) {
    .royal-home.royal-home-wide { --home-page-gutter: 20px; }

    .royal-home.royal-home-wide .royal-section-header {
      gap: 12px;
      flex-wrap: wrap;
    }

    .royal-home.royal-home-wide .royal-collection-grid,
    .royal-home.royal-home-wide .royal-featured-grid {
      display: grid !important;
      grid-template-columns: minmax(0, 1fr) !important;
      gap: 18px !important;
    }

    .royal-home.royal-home-wide .royal-collection-grid > .royal-collection,
    .royal-home.royal-home-wide .royal-featured-grid > .royal-featured-card {
      grid-column: auto !important;
      width: 100% !important;
      max-width: 100% !important;
      min-width: 0 !important;
    }

    .royal-home.royal-home-wide .royal-featured-card .royal-featured-photo {
      height: clamp(235px, 63vw, 325px) !important;
      padding: 20px 20px 12px !important;
    }

    .royal-home.royal-home-wide .royal-featured-card .royal-featured-info {
      min-height: 0;
      padding: 15px 18px 19px !important;
    }

    .royal-home.royal-home-wide .royal-featured-card .royal-featured-info > h3 {
      font-size: 15px;
    }

    .royal-home.royal-home-wide .royal-featured-card .royal-featured-info > p strong {
      font-size: 19px;
    }
  }

  @media (max-width: 480px) {
    .royal-home.royal-home-wide { --home-page-gutter: 16px; }

    .royal-home.royal-home-wide .royal-collection-grid,
    .royal-home.royal-home-wide .royal-featured-grid {
      gap: 14px !important;
    }

    .royal-home.royal-home-wide .royal-featured-card .royal-featured-photo {
      height: clamp(230px, 70vw, 290px) !important;
      padding: 22px 16px 10px !important;
    }

    .royal-home.royal-home-wide .royal-featured-card .royal-featured-info {
      padding: 14px 15px 18px !important;
    }

    .royal-home.royal-home-wide .royal-featured-card .royal-featured-photo > b {
      top: 10px !important;
      left: 10px !important;
      padding: 5px 8px !important;
      font-size: 10px !important;
    }

    .royal-home-wide .royal-product-filter {
      min-height: 37px;
      font-size: 12px;
      padding: 7px 12px;
    }
  }


  /* Homepage collection list uses the same compact circular-carousel style
     as the Categories page, instead of large outlined category cards. */
  .royal-home.royal-home-wide .royal-category-carousel {
    display: grid !important;
    grid-template-columns: 34px minmax(0, 1fr) 34px !important;
    align-items: center !important;
    column-gap: clamp(4px, .8vw, 12px) !important;
    width: 100% !important;
    min-width: 0 !important;
    margin: 0 !important;
  }

  .royal-home.royal-home-wide .royal-category-carousel-arrow {
    display: inline-flex !important;
    align-items: center !important;
    justify-content: center !important;
    width: 34px !important;
    height: 40px !important;
    min-width: 0 !important;
    margin: 0 !important;
    padding: 0 !important;
    border: 0 !important;
    border-radius: 8px !important;
    background: transparent !important;
    color: #56202a !important;
    box-shadow: none !important;
    cursor: pointer;
    transition: background-color .2s ease;
  }
  .royal-home.royal-home-wide .royal-category-carousel-arrow:hover {
    background: #f6e9df !important;
  }
  .royal-home.royal-home-wide .royal-category-carousel-arrow svg {
    width: 21px !important;
    height: 21px !important;
  }

  .royal-home.royal-home-wide .royal-category-carousel > .royal-collection-grid {
    display: flex !important;
    flex-direction: row !important;
    flex-wrap: nowrap !important;
    grid-template-columns: none !important;
    align-items: flex-start !important;
    gap: clamp(8px, 1.2vw, 16px) !important;
    width: 100% !important;
    min-width: 0 !important;
    max-width: none !important;
    overflow-x: auto !important;
    overflow-y: hidden !important;
    overscroll-behavior-x: contain;
    scroll-behavior: smooth;
    scroll-snap-type: x proximity;
    -webkit-overflow-scrolling: touch;
    scrollbar-width: none;
    margin: 0 !important;
    padding: 8px 0 15px !important;
  }
  .royal-home.royal-home-wide .royal-category-carousel > .royal-collection-grid::-webkit-scrollbar {
    display: none;
  }

  .royal-home.royal-home-wide .royal-category-carousel .royal-collection-carousel-item {
    position: relative !important;
    display: flex !important;
    flex: 0 0 136px !important;
    flex-direction: column !important;
    justify-content: flex-start !important;
    align-items: center !important;
    gap: 10px !important;
    width: 136px !important;
    min-width: 136px !important;
    max-width: 136px !important;
    min-height: 0 !important;
    height: auto !important;
    margin: 0 !important;
    padding: 4px !important;
    border: 0 !important;
    border-radius: 0 !important;
    background: transparent !important;
    background-image: none !important;
    box-shadow: none !important;
    text-decoration: none !important;
    transform: none !important;
    scroll-snap-align: start;
  }
  .royal-home.royal-home-wide .royal-category-carousel .royal-collection-carousel-item::before,
  .royal-home.royal-home-wide .royal-category-carousel .royal-collection-carousel-item::after {
    display: none !important;
    content: none !important;
  }
  .royal-home.royal-home-wide .royal-category-carousel .royal-collection-carousel-item:hover {
    box-shadow: none !important;
    transform: none !important;
  }
  .royal-home.royal-home-wide .royal-category-carousel .royal-collection-carousel-item:focus-visible {
    outline: 2px solid #8b2431 !important;
    outline-offset: 2px;
    border-radius: 8px !important;
  }

  .royal-home.royal-home-wide .royal-category-carousel .royal-collection-carousel-item > .royal-collection-visual {
    position: relative !important;
    display: flex !important;
    flex: 0 0 102px !important;
    align-items: center !important;
    justify-content: center !important;
    width: 102px !important;
    height: 102px !important;
    min-width: 102px !important;
    min-height: 102px !important;
    max-width: 102px !important;
    max-height: 102px !important;
    margin: 0 !important;
    padding: 0 !important;
    border: 1px solid #d5a24a !important;
    border-radius: 50% !important;
    background: #fbf3e9 !important;
    box-shadow: none !important;
    overflow: hidden !important;
    aspect-ratio: 1 / 1 !important;
  }
  .royal-home.royal-home-wide .royal-category-carousel .royal-collection-visual > img {
    position: static !important;
    display: block !important;
    width: 100% !important;
    height: 100% !important;
    min-width: 0 !important;
    min-height: 0 !important;
    max-width: none !important;
    max-height: none !important;
    object-fit: cover !important;
    object-position: center !important;
    border: 0 !important;
    border-radius: 50% !important;
    transform: none !important;
  }
  .royal-home.royal-home-wide .royal-category-carousel .royal-collection-visual > .royal-media-fallback {
    position: static !important;
    display: flex !important;
    align-items: center !important;
    justify-content: center !important;
    width: 100% !important;
    height: 100% !important;
    min-width: 0 !important;
    min-height: 0 !important;
    margin: 0 !important;
    padding: 0 !important;
    border: 0 !important;
    border-radius: 50% !important;
    background: #fbf3e9 !important;
    color: #7f2632 !important;
    box-shadow: none !important;
    transform: none !important;
  }
  .royal-home.royal-home-wide .royal-category-carousel .royal-collection-visual > .royal-media-fallback svg {
    width: 42px !important;
    height: 42px !important;
    color: #7f2632 !important;
    stroke-width: 1.6 !important;
  }
  .royal-home.royal-home-wide .royal-category-carousel .royal-collection-carousel-item > h3 {
    display: block !important;
    width: 100% !important;
    min-height: 0 !important;
    max-width: none !important;
    margin: 0 !important;
    padding: 0 !important;
    color: #29191b !important;
    font-size: 13px !important;
    font-weight: 750 !important;
    line-height: 1.35 !important;
    text-align: center !important;
    white-space: normal !important;
    overflow-wrap: anywhere !important;
  }
  .royal-home.royal-home-wide .royal-category-carousel .royal-collection-carousel-item:hover > h3 {
    color: #8a2231 !important;
  }

  @media (max-width: 768px) {
    .royal-home.royal-home-wide .royal-category-carousel {
      grid-template-columns: 22px minmax(0, 1fr) 22px !important;
      column-gap: 2px !important;
    }
    .royal-home.royal-home-wide .royal-category-carousel-arrow {
      width: 22px !important;
      height: 35px !important;
    }
    .royal-home.royal-home-wide .royal-category-carousel-arrow svg {
      width: 17px !important;
      height: 17px !important;
    }
    .royal-home.royal-home-wide .royal-category-carousel > .royal-collection-grid {
      display: flex !important;
      grid-template-columns: none !important;
      gap: 10px !important;
      padding: 7px 0 12px !important;
    }
    .royal-home.royal-home-wide .royal-category-carousel .royal-collection-carousel-item {
      flex: 0 0 94px !important;
      width: 94px !important;
      min-width: 94px !important;
      max-width: 94px !important;
      padding: 2px !important;
      gap: 8px !important;
    }
    .royal-home.royal-home-wide .royal-category-carousel .royal-collection-carousel-item > .royal-collection-visual {
      flex-basis: 72px !important;
      width: 72px !important;
      height: 72px !important;
      min-width: 72px !important;
      min-height: 72px !important;
      max-width: 72px !important;
      max-height: 72px !important;
    }
    .royal-home.royal-home-wide .royal-category-carousel .royal-collection-visual > .royal-media-fallback svg {
      width: 30px !important;
      height: 30px !important;
    }
    .royal-home.royal-home-wide .royal-category-carousel .royal-collection-carousel-item > h3 {
      font-size: 11px !important;
      line-height: 1.25 !important;
    }
  }

  /* ================================================================
     Slightly larger desktop featured cards: same image/name/price treatment
     as the approved small product reference, on web and mobile.
     Keep these rules last so legacy royal-home.css cannot expand cards.
     ================================================================ */
  .royal-home.royal-home-wide .royal-featured-grid {
    display: grid !important;
    grid-template-columns: repeat(auto-fill, minmax(176px, 192px)) !important;
    justify-content: start !important;
    align-items: start !important;
    align-content: start !important;
    gap: 16px !important;
    min-width: 0 !important;
    overflow: visible !important;
  }

  .royal-home.royal-home-wide .royal-featured-grid > .royal-compact-featured-card {
    display: flex !important;
    flex-direction: column !important;
    align-self: start !important;
    justify-content: flex-start !important;
    width: 100% !important;
    max-width: 192px !important;
    min-width: 0 !important;
    height: auto !important;
    min-height: 0 !important;
    margin: 0 !important;
    padding: 9px !important;
    gap: 0 !important;
    border: 1px solid #e8c493 !important;
    border-radius: 11px !important;
    background: #ffffff !important;
    box-shadow: none !important;
    overflow: hidden !important;
    box-sizing: border-box !important;
    text-decoration: none !important;
    transform: none !important;
  }

  .royal-home.royal-home-wide .royal-featured-grid > .royal-compact-featured-card:hover {
    border-color: #a83d4d !important;
    box-shadow: 0 5px 15px rgba(89, 20, 34, .08) !important;
    transform: none !important;
  }

  .royal-home.royal-home-wide .royal-compact-featured-card .royal-compact-featured-image {
    display: flex !important;
    align-items: center !important;
    justify-content: center !important;
    flex: 0 0 auto !important;
    width: 100% !important;
    min-width: 0 !important;
    aspect-ratio: 1.08 / 1 !important;
    margin: 0 !important;
    padding: 10px !important;
    border: 0 !important;
    border-radius: 7px !important;
    background: #f7f7f7 !important;
    box-sizing: border-box !important;
    overflow: hidden !important;
  }

  .royal-home.royal-home-wide .royal-compact-featured-image > img {
    position: static !important;
    display: block !important;
    flex: 0 0 auto !important;
    width: 100% !important;
    height: 100% !important;
    min-width: 0 !important;
    min-height: 0 !important;
    max-width: 100% !important;
    max-height: 100% !important;
    object-fit: contain !important;
    object-position: center center !important;
    border: 0 !important;
    border-radius: 0 !important;
    margin: 0 !important;
    padding: 0 !important;
    transform: none !important;
  }

  .royal-home.royal-home-wide .royal-compact-featured-image > .royal-media-fallback {
    position: static !important;
    inset: auto !important;
    display: flex !important;
    align-items: center !important;
    justify-content: center !important;
    width: 100% !important;
    height: 100% !important;
    border: 0 !important;
    border-radius: 7px !important;
    margin: 0 !important;
    padding: 0 !important;
    background: transparent !important;
    color: #7b2631 !important;
    transform: none !important;
  }
  .royal-home.royal-home-wide .royal-compact-featured-image > .royal-media-fallback svg {
    width: 34px !important;
    height: 34px !important;
    stroke-width: 1.5 !important;
  }

  .royal-home.royal-home-wide .royal-compact-featured-card .royal-compact-featured-details {
    display: flex !important;
    flex: 0 0 auto !important;
    flex-direction: column !important;
    align-items: flex-start !important;
    width: 100% !important;
    min-height: 0 !important;
    gap: 4px !important;
    margin: 0 !important;
    padding: 9px 1px 4px !important;
    background: #fff !important;
    box-sizing: border-box !important;
  }

  .royal-home.royal-home-wide .royal-compact-featured-details > h3 {
    display: -webkit-box !important;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden !important;
    margin: 0 !important;
    padding: 0 !important;
    min-height: 0 !important;
    max-height: 2.65em !important;
    width: 100% !important;
    font-size: 12.5px !important;
    font-weight: 700 !important;
    line-height: 1.32 !important;
    color: #711a2a !important;
    text-align: left !important;
    overflow-wrap: anywhere;
  }

  .royal-home.royal-home-wide .royal-compact-featured-details .royal-compact-featured-price {
    display: flex !important;
    align-items: baseline !important;
    justify-content: flex-start !important;
    flex-wrap: wrap !important;
    gap: 4px !important;
    width: 100% !important;
    margin: 0 !important;
    padding: 0 !important;
    line-height: 1.25 !important;
    white-space: nowrap;
  }
  .royal-home.royal-home-wide .royal-compact-featured-discount {
    font-size: 11px !important;
    font-weight: 600 !important;
    line-height: 1.2 !important;
    color: #aa1f37 !important;
  }
  .royal-home.royal-home-wide .royal-compact-featured-price > strong {
    font-size: 18px !important;
    font-weight: 800 !important;
    line-height: 1.15 !important;
    letter-spacing: -.025em;
    color: #4d1420 !important;
  }

  @media (max-width: 767px) {
    /* One full-width featured-product card per row on mobile. */
    .royal-home.royal-home-wide .royal-featured-grid {
      display: grid !important;
      grid-template-columns: minmax(0, 1fr) !important;
      gap: 12px !important;
    }
    .royal-home.royal-home-wide .royal-featured-grid > .royal-compact-featured-card {
      grid-column: auto !important;
      width: 100% !important;
      max-width: 100% !important;
      min-width: 0 !important;
      padding: 9px !important;
    }
    .royal-home.royal-home-wide .royal-compact-featured-card .royal-compact-featured-image {
      width: 100% !important;
      height: clamp(190px, 58vw, 250px) !important;
      aspect-ratio: auto !important;
      padding: 10px !important;
    }
    .royal-home.royal-home-wide .royal-compact-featured-card .royal-compact-featured-details {
      gap: 5px !important;
      padding: 9px 4px 5px !important;
    }
    .royal-home.royal-home-wide .royal-compact-featured-details > h3 {
      font-size: 13px !important;
    }
  }
  @media (max-width: 345px) {
    .royal-home.royal-home-wide .royal-featured-grid { gap: 10px !important; }
    .royal-home.royal-home-wide .royal-featured-grid > .royal-compact-featured-card { padding: 8px !important; }
    .royal-home.royal-home-wide .royal-compact-featured-details > h3 { font-size: 12px !important; }
  }

  /* MOBILE SPACING FIX: Keep Featured Products close to the circular
     category carousel. Explicitly override the large section spacing and
     minimum heights inherited from royal-home.css. Desktop is unchanged. */
  @media (max-width: 768px) {
    .royal-home.royal-home-wide > .royal-section.royal-collections {
      height: auto !important;
      min-height: 0 !important;
      max-height: none !important;
      margin-top: 0 !important;
      margin-bottom: 0 !important;
      padding-bottom: 0 !important;
    }
    .royal-home.royal-home-wide > .royal-section.royal-featured {
      height: auto !important;
      min-height: 0 !important;
      margin-top: 0 !important;
      padding-top: 12px !important;
    }
    .royal-home.royal-home-wide .royal-collections > .royal-category-carousel {
      height: auto !important;
      min-height: 0 !important;
      margin-bottom: 0 !important;
      padding-bottom: 0 !important;
      align-content: start !important;
    }
    .royal-home.royal-home-wide .royal-category-carousel > .royal-collection-grid {
      height: auto !important;
      min-height: 0 !important;
      margin-bottom: 0 !important;
      padding-bottom: 4px !important;
      align-content: start !important;
    }
    .royal-home.royal-home-wide .royal-featured > .royal-section-header {
      margin-top: 0 !important;
    }
  }


  /* FINAL SECTION-SPACING OVERRIDE — desktop, tablet and mobile.
     The base royal-home.css applies tall section padding/min-height to the
     original large category tiles; that padding persists after switching to
     small circular carousel tiles, creating a large blank band. */
  .royal-home.royal-home-wide > section.royal-section.royal-collections {
    display: block !important;
    height: auto !important;
    min-height: 0 !important;
    max-height: none !important;
    margin: 0 !important;
    padding-top: clamp(20px, 2.2vw, 36px) !important;
    padding-bottom: 8px !important;
    align-content: normal !important;
  }
  .royal-home.royal-home-wide > section.royal-section.royal-featured {
    display: block !important;
    height: auto !important;
    min-height: 0 !important;
    max-height: none !important;
    margin: 0 !important;
    padding-top: 14px !important;
    align-content: normal !important;
  }
  .royal-home.royal-home-wide .royal-collections > .royal-category-carousel {
    height: auto !important;
    min-height: 0 !important;
    max-height: none !important;
    margin: 0 !important;
    padding: 0 !important;
    align-content: start !important;
    align-items: center !important;
  }
  .royal-home.royal-home-wide .royal-category-carousel > .royal-collection-grid {
    height: auto !important;
    min-height: 0 !important;
    max-height: none !important;
    margin-top: 0 !important;
    margin-bottom: 0 !important;
    padding-top: 4px !important;
    padding-bottom: 8px !important;
    align-content: start !important;
  }
  .royal-home.royal-home-wide > section.royal-featured > .royal-section-header {
    margin-top: 0 !important;
    padding-top: 0 !important;
  }
  @media (max-width: 768px) {
    .royal-home.royal-home-wide > section.royal-section.royal-collections {
      padding-top: 18px !important;
      padding-bottom: 2px !important;
    }
    .royal-home.royal-home-wide > section.royal-section.royal-featured {
      padding-top: 10px !important;
    }
    .royal-home.royal-home-wide .royal-category-carousel > .royal-collection-grid {
      padding-top: 3px !important;
      padding-bottom: 2px !important;
    }
  }

`;

export function HomePage() {
  const categoryCarouselRef = useRef<HTMLDivElement>(null);

  const scrollCategories = useCallback((direction: -1 | 1) => {
    const container = categoryCarouselRef.current;
    if (!container) return;
    const card = container.querySelector<HTMLElement>(".royal-collection-carousel-item");
    const gap = Number.parseFloat(window.getComputedStyle(container).columnGap) || 14;
    const distance = (card?.offsetWidth || 128) + gap;
    container.scrollBy({ left: direction * distance * 3, behavior: "smooth" });
  }, []);

  // A cached visit renders products immediately, with no loading flash.
  // A cold visit still shows exactly the same loading/error UI as before.
  const [catalogState, setCatalogState] = useState<CatalogLoadState>(() => {
    const cached = getFreshHomeCatalog();
    return cached
      ? { categories: cached, loading: false, message: "" }
      : { categories: [], loading: true, message: "" };
  });
  const [activeCategoryId, setActiveCategoryId] = useState("all");

  useEffect(() => {
    let active = true;
    loadHomeCatalog()
      .then(categories => {
        if (active) {
          setCatalogState(current =>
            current.categories === categories && !current.loading && !current.message
              ? current
              : { categories, loading: false, message: "" }
          );
        }
      })
      .catch(() => {
        if (active) {
          setCatalogState({
            categories: [],
            loading: false,
            message: "Collections are temporarily unavailable. Visit the shop to retry.",
          });
        }
      });
    return () => { active = false; };
  }, []);

  const { categories, loading, message } = catalogState;
  const { roots, featured, filterRoots, allVisible, visibleByRoot } = useMemo(
    () => indexHomeCatalog(categories),
    [categories]
  );
  const visibleProducts = activeCategoryId === "all"
    ? allVisible
    : visibleByRoot.get(activeCategoryId) ?? NO_PRODUCTS;

  return (
    <div className="royal-home royal-home-wide">
      <style>{HOME_PAGE_LAYOUT_CSS}</style>
      <StableHomeHero roots={roots} featured={featured} />

      <section className="royal-promise-strip" aria-label="How shopping works">
        <div className="royal-promises">
          <div className="royal-promise"><span className="royal-promise-icon" aria-hidden="true"><FiStar /></span><p><strong>Curated Collections</strong><small>Explore products across categories</small></p></div>
          <div className="royal-promise"><span className="royal-promise-icon" aria-hidden="true"><FiTruck /></span><p><strong>Delivery Updates</strong><small>View your estimated delivery date</small></p></div>
          <div className="royal-promise"><span className="royal-promise-icon" aria-hidden="true"><FiShoppingBag /></span><p><strong>Shop Before Sign In</strong><small>Save items in your guest cart</small></p></div>
          <div className="royal-promise"><span className="royal-promise-icon" aria-hidden="true"><FiCheckCircle /></span><p><strong>Order Tracking</strong><small>See status updates in My Orders</small></p></div>
        </div>
      </section>

      <section className="royal-section royal-collections" id="categories">
        <div className="royal-section-header">
          <div><span className="royal-section-tag">EXPLORE THE STORE</span><h2>Shop by <em>Category</em></h2><p>Find the collection that fits what you’re looking for.</p></div>
          <Link to="/categories" className="royal-text-link">All categories <FiArrowRight aria-hidden="true" /></Link>
        </div>
        {loading ? <p className="royal-loading">Loading categories…</p>
          : message ? <p className="royal-loading" role="status">{message}</p>
          : roots.length === 0 ? <p className="royal-loading">New collections will appear here when products are added.</p>
          : (
            <div className="royal-category-carousel" aria-label="Shop by category">
              <button
                type="button"
                className="royal-category-carousel-arrow"
                aria-label="Scroll categories left"
                onClick={() => scrollCategories(-1)}
              >
                <FiChevronLeft aria-hidden="true" />
              </button>
              <div className="royal-collection-grid" ref={categoryCarouselRef}>
                {roots.slice(0, 12).map(category => (
                  <Link
                    className="royal-collection royal-collection-carousel-item"
                    key={category.id}
                    to={categoryHref(category.slug)}
                    title={category.name}
                  >
                    <span className="royal-collection-visual">
                      <CategoryMedia imageUrl={category.image_url} name={category.name} />
                    </span>
                    <h3>{category.name}</h3>
                  </Link>
                ))}
              </div>
              <button
                type="button"
                className="royal-category-carousel-arrow"
                aria-label="Scroll categories right"
                onClick={() => scrollCategories(1)}
              >
                <FiChevronRight aria-hidden="true" />
              </button>
            </div>
          )}
      </section>

      <section className="royal-section royal-featured" id="featured-products">
        <div className="royal-section-header">
          <div><span className="royal-section-tag">HANDPICKED FOR YOU</span><h2>Featured <em>Products</em></h2><p>Browse items currently available in our store.</p></div>
          <Link to="/store" className="royal-text-link">Shop all products <FiArrowRight aria-hidden="true" /></Link>
        </div>

        {!loading && filterRoots.length > 0 && (
          <div className="royal-product-filters" role="group" aria-label="Filter featured products by category">
            <button type="button" className="royal-product-filter" aria-pressed={activeCategoryId === "all"} onClick={() => setActiveCategoryId("all")}>
              <FiGrid aria-hidden="true" /> All products
            </button>
            {filterRoots.map(root => (
              <button
                type="button"
                key={root.id}
                className="royal-product-filter"
                aria-pressed={activeCategoryId === root.id}
                onClick={() => setActiveCategoryId(root.id)}
              >
                <span aria-hidden="true">{collectionIcon(root.name)}</span>
                {root.name}
              </button>
            ))}
          </div>
        )}

        <div className="royal-featured-grid">
          {visibleProducts.map(({ item, category }) => {
            const price = Number(item.price || 0);
            const regular = Math.max(price, Number(item.compare_price || 0), Number(item.regular_price || 0));
            const discount = regular > price && price > 0 ? Math.round((regular - price) * 100 / regular) : 0;
            return (
              <Link
                to={productHref(category, item)}
                className="royal-featured-card royal-compact-featured-card"
                key={item.id}
                aria-label={`${item.name}, ₹${price.toLocaleString("en-IN")}${discount > 0 ? `, ${discount}% off` : ""}`}
              >
                <div className="royal-compact-featured-image">
                  <CategoryMedia imageUrl={item.image_url} name={category.name} alt={item.name} />
                </div>
                <div className="royal-compact-featured-details">
                  <h3>{item.name}</h3>
                  <div className="royal-compact-featured-price">
                    {discount > 0 && <span className="royal-compact-featured-discount">-{discount}%</span>}
                    <strong>₹{price.toLocaleString("en-IN")}</strong>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
        {!loading && featured.length === 0 && <p className="royal-loading">Featured products will appear after you add products in the admin catalogue.</p>}
        {!loading && featured.length > 0 && visibleProducts.length === 0 && (
          <p className="royal-no-filter-results">No products currently available in this collection.</p>
        )}
      </section>

      <section className="royal-bottom-cta">
        <div><span>THE RUDRAAMSHIKA EXPERIENCE</span><h2>Thoughtful Finds. Timeless Style.</h2><p>From everyday essentials to something special, your next find starts here.</p></div>
        <Link to="/store" className="royal-btn royal-btn-gold">Explore the Store <FiArrowRight aria-hidden="true" /></Link>
      </section>
    </div>
  );
}

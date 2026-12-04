/**
 * MATRIXX GLOBAL — storefront configuration.
 * Single source of truth for the API base, brand registry and navigation.
 */

/**
 * API hosts, tried in order.
 * "same-origin" resolves to the Cloudflare Pages Function proxy at /api,
 * which forwards to the central Matrixx backend without a cross-origin
 * request. It is preferred because it works on any hostname. The direct
 * worker hosts are the fallback when no proxy is deployed.
 */
export const API_CANDIDATES = [
  "same-origin",
  "https://matrixx-marketplace-api-staging.matrixxglobalstaging.workers.dev",
  "https://matrixx-marketplace-api.matrixxglobalstaging.workers.dev",
];

export const API_BASE_KEY = "matrixx.apiBase";

export const BRANDS = [
  { slug: "vintology", name: "Vintology", filter: { mart: "Vintology" },
    image: "/assets/img/atelier-tailor.jpg", position: "left" },
  { slug: "matrixx-mart", name: "Matrixx Mart", filter: { mart: "Matrixx Mart" },
    image: "/assets/img/studio-desk.jpg", position: "center" },
  { slug: "hush-mart", name: "Hush Mart", filter: { mart: "Hush Mart" },
    image: "/assets/img/grain-harvest.jpg", position: "right" },
  { slug: "winning-products", name: "Winning Products", filter: { winning: "1" },
    image: "/assets/img/studio-flatlay-light.jpg", position: "left" },
  { slug: "black-rois", name: "Black Rois", filter: null,
    image: "/assets/img/editorial-suit.jpg", position: "right" },
];

export const BRAND_BY_SLUG = Object.fromEntries(BRANDS.map((b) => [b.slug, b]));

export const NAV = [
  { href: "/marketplace", label: "Marketplace" },
  { href: "/brands", label: "Brands" },
  { href: "/merchants", label: "Merchants" },
  { href: "/sell", label: "Sell on MATRIXX" },
  { href: "/track", label: "Track order" },
];

export const MOBILE_NAV = [
  { href: "/", label: "Home", icon: "home" },
  { href: "/marketplace", label: "Shop", icon: "grid" },
  { href: "/merchants", label: "Stores", icon: "store" },
  { href: "/messages", label: "Messages", icon: "mail" },
  { href: "/cart", label: "Bag", icon: "bag" },
];

export const STOREFRONT_NOTE =
  "Two sales channels run on MATRIXX: the MATRIXX Store catalogue and listings " +
  "sold directly by approved sellers through MATRIXX checkout.";

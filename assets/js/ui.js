/**
 * MATRIXX GLOBAL — shared UI primitives.
 * DOM helpers, formatting, product cards, toasts, sheets and page states.
 */

export const $ = function (sel, root) {
  return (root || document).querySelector(sel);
};

export function el(tag, attrs, children) {
  const node = document.createElement(tag);
  const a = attrs || {};
  for (const key of Object.keys(a)) {
    const value = a[key];
    if (value === null || value === undefined || value === false) continue;
    if (key === "class") node.className = value;
    else if (key === "html") node.innerHTML = value;
    else if (key === "text") node.textContent = value;
    else if (key.slice(0, 2) === "on" && typeof value === "function") {
      node.addEventListener(key.slice(2).toLowerCase(), value);
    } else node.setAttribute(key, value === true ? "" : value);
  }
  const list = children === undefined ? [] : [].concat(children);
  for (const child of list) {
    if (child === null || child === undefined || child === false) continue;
    node.append(child && child.nodeType ? child : document.createTextNode(String(child)));
  }
  return node;
}

export function esc(value) {
  return String(value === null || value === undefined ? "" : value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function money(cents, currency) {
  const value = Number(cents || 0) / 100;
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currency || "USD",
      minimumFractionDigits: 2,
    }).format(value);
  } catch (e) {
    return "$" + value.toFixed(2);
  }
}

export function fmtWhen(iso) {
  if (!iso) return "";
  const raw = String(iso);
  const d = new Date(raw.indexOf("T") === -1 ? raw.replace(" ", "T") + "Z" : raw);
  if (Number.isNaN(d.getTime())) return raw;
  return d.toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function titleCase(value) {
  return String(value || "")
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, function (c) {
      return c.toUpperCase();
    });
}

export function slugify(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/* ---------------- icons ---------------- */

const ICONS = {
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  bag: '<path d="M6 8h12l-1 12H7L6 8Z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
  user: '<circle cx="12" cy="8" r="3.5"/><path d="M5 20a7 7 0 0 1 14 0"/>',
  arrow: '<path d="M5 12h13"/><path d="m12 5 7 7-7 7"/>',
  chevron: '<path d="m9 6 6 6-6 6"/>',
  close: '<path d="M6 6 18 18M18 6 6 18"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  home: '<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1Z"/>',
  grid: '<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/>',
  store: '<path d="M4 9h16l-1 11H5L4 9Z"/><path d="M9 9V6a3 3 0 0 1 6 0v3"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
  truck: '<path d="M3 7h11v9H3z"/><path d="M14 10h4l3 3v3h-7z"/><circle cx="7" cy="18" r="1.6"/><circle cx="17" cy="18" r="1.6"/>',
  shield: '<path d="M12 3 5 6v6c0 4.4 3 7.6 7 9 4-1.4 7-4.6 7-9V6Z"/>',
  check: '<path d="m5 12 5 5L19 7"/>',
  moon: '<path d="M20 14A8 8 0 0 1 10 4a8 8 0 1 0 10 10Z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4 12H2M22 12h-2M5 5l1.5 1.5M17.5 17.5 19 19M19 5l-1.5 1.5M6.5 17.5 5 19"/>',
  refresh: '<path d="M20 11a8 8 0 1 0-2 6"/><path d="M20 5v6h-6"/>',
};

export function icon(name, size) {
  const path = ICONS[name] || ICONS.grid;
  const s = size || 20;
  return (
    '<svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" ' +
    'stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" ' +
    'aria-hidden="true" focusable="false">' + path + "</svg>"
  );
}

/* ---------------- toast ---------------- */

let toastHost = null;

export function toast(message, tone) {
  if (!toastHost) {
    toastHost = el("div", { class: "toast-host", role: "status", "aria-live": "polite" });
    document.body.append(toastHost);
  }
  const node = el("div", { class: "toast toast--" + (tone || "info") }, [
    el("span", { class: "toast__dot" }),
    el("span", { html: message }),
  ]);
  toastHost.append(node);
  requestAnimationFrame(function () {
    node.classList.add("is-in");
  });
  setTimeout(function () {
    node.classList.remove("is-in");
    setTimeout(function () {
      node.remove();
    }, 260);
  }, 3600);
}

/* ---------------- sheet ---------------- */

let sheetNode = null;
let lastFocus = null;

export function closeSheet() {
  if (!sheetNode) return;
  const node = sheetNode;
  sheetNode = null;
  node.classList.remove("is-open");
  document.body.classList.remove("no-scroll");
  setTimeout(function () {
    node.remove();
  }, 240);
  if (lastFocus && lastFocus.focus) lastFocus.focus();
}

export function openSheet(title, contentNode) {
  closeSheet();
  lastFocus = document.activeElement;
  const heading = el("h2", { class: "sheet__title", id: "sheet-title", text: title });
  sheetNode = el(
    "div",
    { class: "sheet", role: "dialog", "aria-modal": "true", "aria-labelledby": "sheet-title" },
    [
      el("div", { class: "sheet__panel" }, [
        el("div", { class: "sheet__head" }, [
          heading,
          el(
            "button",
            { class: "icon-btn", type: "button", "aria-label": "Close", onClick: closeSheet },
            [el("span", { html: icon("close") })],
          ),
        ]),
        el("div", { class: "sheet__body" }, [contentNode]),
      ]),
    ],
  );
  document.body.append(sheetNode);
  document.body.classList.add("no-scroll");
  requestAnimationFrame(function () {
    if (sheetNode) sheetNode.classList.add("is-open");
  });
  const focusable = sheetNode.querySelector(
    "button, [href], input, select, textarea, [tabindex]:not([tabindex='-1'])",
  );
  if (focusable) focusable.focus();
  return sheetNode;
}

document.addEventListener("keydown", function (event) {
  if (event.key === "Escape" && sheetNode) closeSheet();
});

/* ---------------- states ---------------- */

export function loadingState(label) {
  return el("div", { class: "state state--loading" }, [
    el("span", { class: "spinner", "aria-hidden": "true" }),
    el("p", { text: label || "Loading" }),
  ]);
}

export function emptyState(title, body, actionNode) {
  return el("div", { class: "state state--empty" }, [
    el("h3", { text: title }),
    body ? el("p", { html: body }) : null,
    actionNode || null,
  ]);
}

export function errorState(message, retry) {
  const node = el("div", { class: "state state--error" }, [
    el("h3", { text: "Something went wrong" }),
    el("p", { text: message }),
  ]);
  if (retry) {
    node.append(
      el("button", { class: "btn btn--ghost", type: "button", onClick: retry }, ["Try again"]),
    );
  }
  return node;
}

/* ---------------- product card ---------------- */

export function productCard(product, options) {
  const opt = options || {};
  const isNative = opt.channel === "marketplace";
  const href = isNative ? "/product/" + product.id : "/product/" + encodeURIComponent(product.handle);

  const media = el("div", { class: "card__media" });
  if (product.image_url) {
    media.append(
      el("img", {
        src: product.image_url,
        alt: product.title,
        loading: "lazy",
        decoding: "async",
        onError: function (e) {
          e.target.closest(".card__media").classList.add("is-empty");
        },
      }),
    );
  } else {
    media.append(el("span", { class: "card__mediaEmpty", text: "MATRIXX" }));
  }

  const card = el("article", { class: "card" }, [
    el("a", { class: "card__link", href: href }, [
      media,
      el("span", { class: "card__badge", text: isNative ? "MATRIXX listing" : "MATRIXX Store" }),
      el("div", { class: "card__body" }, [
        el("h3", { class: "card__title", text: product.title }),
        el("p", { class: "card__meta", text: product.vendor || product.store_name || "" }),
        el("div", { class: "card__price" }, [
          el("span", { class: "price", text: money(product.price_cents, product.currency) }),
          product.compare_at_cents && product.compare_at_cents > product.price_cents
            ? el("span", {
                class: "price price--was",
                text: money(product.compare_at_cents, product.currency),
              })
            : null,
        ]),
      ]),
    ]),
    el("div", { class: "card__actions" }, [
      isNative
        ? el(
            "button",
            {
              class: "btn btn--gold btn--sm",
              type: "button",
              onClick: function () {
                if (opt.onAdd) opt.onAdd(product);
              },
            },
            ["Add to bag"],
          )
        : el(
            "a",
            {
              class: "btn btn--ghost btn--sm",
              href: product.shopify_url,
              target: "_blank",
              rel: "noopener noreferrer",
            },
            ["View at store"],
          ),
    ]),
  ]);
  return card;
}

export function productGrid(products, options) {
  const grid = el("div", { class: "grid grid--products" });
  for (const product of products) grid.append(productCard(product, options));
  return grid;
}

/* ---------------- header ---------------- */

export function buildHeader(cfg) {
  const user = cfg.state.user;
  return el("header", { class: "site-header" }, [
    el("div", { class: "site-header__bar" }, [
      el("span", { text: "Complimentary shipping on orders over $150" }),
      el("span", { class: "site-header__barRight", text: "Worldwide delivery · Verified sellers" }),
    ]),
    el("div", { class: "site-header__main" }, [
      el(
        "button",
        {
          class: "icon-btn site-header__burger",
          type: "button",
          "aria-label": "Open menu",
          onClick: cfg.onMenu,
        },
        [el("span", { html: icon("menu") })],
      ),
      el("a", { class: "logo", href: "/", "aria-label": "MATRIXX Global home" }, [
        el("span", { class: "logo__mark", text: "MATRIXX" }),
        el("span", { class: "logo__sub", text: "GLOBAL" }),
      ]),
      el(
        "nav",
        { class: "site-nav", "aria-label": "Primary" },
        cfg.nav.map(function (item) {
          return el("a", { href: item.href, text: item.label });
        }),
      ),
      el("div", { class: "site-header__actions" }, [
        el(
          "button",
          { class: "icon-btn", type: "button", "aria-label": "Search", onClick: cfg.onSearch },
          [el("span", { html: icon("search") })],
        ),
        el(
          "button",
          {
            class: "icon-btn",
            type: "button",
            "aria-label": cfg.state.theme === "night" ? "Switch to day shade" : "Switch to night shade",
            onClick: cfg.onTheme,
          },
          [el("span", { html: icon(cfg.state.theme === "night" ? "sun" : "moon") })],
        ),
        el(
          "button",
          { class: "icon-btn", type: "button", "aria-label": "Account", onClick: cfg.onAccount },
          [
            el("span", { html: icon("user") }),
            user
              ? el("span", {
                  class: "icon-btn__dot",
                  text: user.name ? user.name[0].toUpperCase() : "•",
                })
              : null,
          ],
        ),
        el(
          "button",
          {
            class: "icon-btn icon-btn--bag",
            type: "button",
            "aria-label": "Open bag",
            onClick: cfg.onBag,
          },
          [
            el("span", { html: icon("bag") }),
            el("span", { class: "bag-count", text: String(cfg.bagCount) }),
          ],
        ),
      ]),
    ]),
  ]);
}

export function buildFooter() {
  return el("footer", { class: "site-footer" }, [
    el("div", { class: "wrap site-footer__grid" }, [
      el("div", { class: "site-footer__col" }, [
        el("p", { class: "site-footer__logo", text: "MATRIXX GLOBAL" }),
        el("p", {
          class: "site-footer__note",
          text:
            "One connected commerce platform: a multi-brand store, verified sellers and a " +
            "central backend that keeps orders, messages and accounts in step.",
        }),
      ]),
      el("div", { class: "site-footer__col" }, [
        el("h3", { text: "Shop" }),
        el("a", { href: "/marketplace", text: "Marketplace" }),
        el("a", { href: "/brands", text: "Brands" }),
        el("a", { href: "/merchants", text: "Merchants" }),
        el("a", { href: "/cart", text: "Your bag" }),
      ]),
      el("div", { class: "site-footer__col" }, [
        el("h3", { text: "Account" }),
        el("a", { href: "/profile", text: "My MATRIXX" }),
        el("a", { href: "/orders", text: "Orders" }),
        el("a", { href: "/messages", text: "Messages" }),
        el("a", { href: "/track", text: "Track an order" }),
      ]),
      el("div", { class: "site-footer__col" }, [
        el("h3", { text: "Partners" }),
        el("a", { href: "/sell", text: "Sell on MATRIXX" }),
        el("a", { href: "/seller", text: "Seller centre" }),
        el("a", { href: "/subscription", text: "Subscriptions" }),
        el("a", { href: "/complaints", text: "Complaints" }),
      ]),
    ]),
    el("div", { class: "wrap site-footer__legal" }, [
      el("p", { text: "© 2026 MATRIXX Global. All rights reserved." }),
      el("p", {
        text:
          "Virtual credit, where offered, is a platform allowance with no cash value. " +
          "Prices shown are in USD and come from the live catalogue.",
      }),
    ]),
  ]);
}

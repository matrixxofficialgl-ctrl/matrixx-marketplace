/**
 * MATRIXX GLOBAL — catalogue pages.
 * Home, marketplace listing, product detail, brands and merchants.
 * Every figure on these pages comes from the live API.
 */

import * as api from "../api.js";
import { BRANDS, BRAND_BY_SLUG } from "../config.js";
import {
  el, esc, money, fmtWhen, titleCase, slugify,
  loadingState, emptyState, errorState, productGrid, toast, icon,
} from "../ui.js";

const PAGE_SIZE = 24;

function sectionHead(eyebrow, title, action) {
  return el("div", { class: "section__head" }, [
    el("div", {}, [
      el("p", { class: "eyebrow", text: eyebrow }),
      el("h2", { class: "section__title", text: title }),
    ]),
    action || null,
  ]);
}

function filterFromParams(params) {
  return {
    q: params.get("q") || "",
    mart: params.get("mart") || "",
    type: params.get("type") || "",
    min: params.get("min") || "",
    max: params.get("max") || "",
    availability: params.get("availability") || "",
    sort: params.get("sort") || "featured",
  };
}

/* ============================ HOME ============================ */

export async function renderHome(ctx) {
  const page = el("div", { class: "page page--home" });

  page.append(
    el("section", { class: "hero" }, [
      el("div", { class: "hero__media" }, [
        el("img", {
          src: "/assets/img/matrixx-tower.jpg",
          alt: "The MATRIXX Global tower at dusk, lit in champagne gold",
          fetchpriority: "high",
          decoding: "async",
        }),
      ]),
      el("div", { class: "hero__inner wrap" }, [
        el("p", { class: "eyebrow eyebrow--gold", text: "MATRIXX GLOBAL" }),
        el("h1", { class: "hero__title", text: "One platform. Every collection." }),
        el("p", {
          class: "hero__lede",
          text:
            "Five houses, one checkout. Browse the MATRIXX Store catalogue and buy directly " +
            "from approved sellers, with orders, messages and tracking in a single account.",
        }),
        el("div", { class: "hero__cta" }, [
          el("a", { class: "btn btn--gold", href: "/marketplace" }, [
            el("span", { text: "Explore the marketplace" }),
            el("span", { html: icon("arrow", 16) }),
          ]),
          el("a", { class: "btn btn--outline", href: "/brands" }, ["Meet the houses"]),
        ]),
        el("ul", { class: "hero__stats" }, [
          el("li", {}, [el("strong", { text: "5" }), el("span", { text: "branded collections" })]),
          el("li", {}, [el("strong", { text: "2" }), el("span", { text: "sales channels" })]),
          el("li", {}, [el("strong", { text: "Live" }), el("span", { text: "order status" })]),
        ]),
      ]),
    ]),
  );

  const brandRail = el("section", { class: "section wrap" }, [
    sectionHead("The houses", "Shop by collection", el("a", { class: "link-arrow", href: "/brands" }, ["All collections"])),
    el("div", { class: "brand-rail" }, BRANDS.map(function (brand) {
      return el("a", { class: "brand-card brand-card--" + brand.position, href: "/brand/" + brand.slug }, [
        el("div", { class: "brand-card__media" }, [
          el("img", { src: brand.image, alt: brand.name, loading: "lazy", decoding: "async" }),
        ]),
        el("div", { class: "brand-card__body" }, [
          el("h3", { text: brand.name }),
          el("span", { class: "brand-card__cta", text: "Explore" }),
        ]),
      ]);
    })),
  ]);
  page.append(brandRail);

  const featured = el("section", { class: "section wrap" }, [
    sectionHead("MATRIXX Store", "Selected pieces", el("a", { class: "link-arrow", href: "/marketplace" }, ["View all"])),
    loadingState("Loading the catalogue"),
  ]);
  page.append(featured);

  api
    .listStoreProducts({ limit: 8, availability: "in" })
    .then(function (res) {
      const products = (res && res.products) || [];
      const loader = featured.querySelector(".state");
      if (!products.length) {
        featured.replaceChild(
          emptyState("The catalogue is quiet", "No in-stock products are available right now."),
          loader,
        );
        return;
      }
      const holder = el("div", { class: "grid grid--products" });
      for (const product of products) {
        holder.append(apiCard(product, "store"));
      }
      featured.replaceChild(holder, loader);
    })
    .catch(function (err) {
      featured.lastChild.replaceWith(errorState(err.message, function () {
        ctx.navigate("/");
      }));
    });

  const listings = el("section", { class: "section section--alt" }, [
    el("div", { class: "wrap" }, [
      sectionHead("Marketplace listings", "Sold directly by approved sellers"),
      el("div", { class: "channel-note" }, [
        el("p", {
          html:
            "These listings are published by sellers the platform has approved. They are sold " +
            "and fulfilled through MATRIXX, so the order, receipt and tracking live in your account.",
        }),
      ]),
      loadingState("Loading listings"),
    ]),
  ]);
  page.append(listings);

  api
    .listMarketplaceProducts({ limit: 12 })
    .then(function (res) {
      const products = (res && res.products) || [];
      const target = listings.querySelector(".wrap");
      const loader = target.querySelector(".state");
      if (!products.length) {
        target.replaceChild(
          emptyState(
            "No seller listings yet",
            "Approved sellers publish here. <a href=\"/sell\" class=\"link-arrow\">Apply to sell on MATRIXX</a>.",
          ),
          loader,
        );
        return;
      }
      const holder = el("div", { class: "grid grid--products" });
      for (const product of products) holder.append(apiCard(product, "marketplace"));
      target.replaceChild(holder, loader);
    })
    .catch(function (err) {
      const target = listings.querySelector(".wrap");
      const loader = target.querySelector(".state");
      target.replaceChild(errorState(err.message), loader);
    });

  page.append(
    el("section", { class: "section wrap" }, [
      el("div", { class: "editorial" }, [
        el("div", { class: "editorial__media" }, [
          el("img", {
            src: "/assets/img/fulfilment-boxes.jpg",
            alt: "Black and gold MATRIXX packaging prepared for fulfilment",
            loading: "lazy",
            decoding: "async",
          }),
        ]),
        el("div", { class: "editorial__body" }, [
          el("p", { class: "eyebrow", text: "Fulfilment" }),
          el("h2", { class: "section__title", text: "Packed in black and gold" }),
          el("p", {
            text:
              "Every MATRIXX order is packed to the same standard, whichever house it comes from. " +
              "You get a tracking code the moment the order is placed, and a status you can check " +
              "at any time.",
          }),
          el("a", { class: "btn btn--outline", href: "/track" }, ["Track an order"]),
        ]),
      ]),
    ]),
  );

  page.append(
    el("section", { class: "section section--alt wrap" }, [
      sectionHead("Why MATRIXX"),
      el("div", { class: "value-grid" }, [
        valueCard("shield", "Verified sellers", "A store is approved by the platform before it can publish a single listing."),
        valueCard("truck", "Order tracking", "Every order carries a tracking reference and a live status."),
        valueCard("mail", "Direct messages", "Ask a seller a question and keep the answer with the order."),
        valueCard("grid", "One account", "Your bag, orders and conversations share a single login."),
      ]),
    ]),
  );

  return page;
}

function apiCard(product, channel) {
  const isNative = channel === "marketplace";
  const href = isNative ? "/product/" + product.id : "/product/" + encodeURIComponent(product.handle);
  const media = el("div", { class: "card__media" });
  if (product.image_url) {
    media.append(el("img", { src: product.image_url, alt: product.title, loading: "lazy", decoding: "async" }));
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
            ? el("span", { class: "price price--was", text: money(product.compare_at_cents, product.currency) })
            : null,
        ]),
      ]),
    ]),
  ]);
  if (isNative) {
    card.append(
      el("div", { class: "card__actions" }, [
        el("button", {
          class: "btn btn--gold btn--sm",
          type: "button",
          onClick: function (event) {
            event.preventDefault();
            window.dispatchEvent(new CustomEvent("matrixx:add", { detail: product }));
          },
        }, ["Add to bag"]),
      ]),
    );
  }
  return card;
}

function valueCard(iconName, title, body) {
  return el("div", { class: "value-card" }, [
    el("span", { class: "value-card__icon", html: icon(iconName, 22) }),
    el("h3", { text: title }),
    el("p", { text: body }),
  ]);
}

/* ========================= MARKETPLACE ========================= */

export async function renderMarketplace(ctx, params) {
  const filter = filterFromParams(params);
  const page = el("div", { class: "page page--listing" });

  page.append(
    el("div", { class: "wrap" }, [
      el("nav", { class: "crumbs", "aria-label": "Breadcrumb" }, [
        el("a", { href: "/", text: "Home" }),
        el("span", { text: "/" }),
        el("span", { text: "Marketplace" }),
      ]),
      el("p", { class: "eyebrow", text: "MATRIXX GLOBAL" }),
      el("h1", { class: "page__title", text: "Marketplace" }),
      el("p", {
        class: "page__lede",
        text: "The MATRIXX Store catalogue plus listings sold directly by approved sellers.",
      }),
      el("div", { class: "search-bar" }, [
        el("input", {
          type: "search",
          class: "input search-bar__input",
          placeholder: "Search products, brands and sellers",
          "aria-label": "Search products",
          value: filter.q,
          id: "listing-search",
        }),
        el("button", { class: "btn btn--gold", type: "button", id: "listing-search-go" }, ["Search"]),
      ]),
    ]),
  );

  const layout = el("div", { class: "wrap listing-layout" });
  const aside = el("aside", { class: "filters", "aria-label": "Filters" });
  const results = el("div", { class: "results" });
  layout.append(aside, results);
  page.append(layout);

  const state = {
    filter: filter,
    types: [],
    total: 0,
  };

  function syncUrl() {
    const next = new URLSearchParams();
    const f = state.filter;
    if (f.q) next.set("q", f.q);
    if (f.mart) next.set("mart", f.mart);
    if (f.type) next.set("type", f.type);
    if (f.min) next.set("min", f.min);
    if (f.max) next.set("max", f.max);
    if (f.availability) next.set("availability", f.availability);
    if (f.sort && f.sort !== "featured") next.set("sort", f.sort);
    const query = next.toString();
    ctx.replaceUrl("/marketplace" + (query ? "?" + query : ""));
  }

  function queryParams() {
    const f = state.filter;
    const out = {};
    if (f.q) out.q = f.q;
    if (f.mart) out.mart = f.mart;
    if (f.type) out.type = f.type;
    if (f.min) out.min_price = Math.round(Number(f.min) * 100);
    if (f.max) out.max_price = Math.round(Number(f.max) * 100);
    if (f.availability) out.availability = f.availability;
    if (f.sort === "price_asc") out.sort = "price_asc";
    else if (f.sort === "price_desc") out.sort = "price_desc";
    else if (f.sort === "newest") out.sort = "newest";
    return out;
  }

  function renderFilters() {
    const f = state.filter;
    aside.replaceChildren(
      el("div", { class: "filters__head" }, [
        el("h2", { text: "Filters" }),
        el("button", {
          class: "link-button",
          type: "button",
          onClick: function () {
            state.filter = { q: "", mart: "", type: "", min: "", max: "", availability: "", sort: "featured" };
            renderFilters();
            load();
          },
        }, ["Clear all"]),
      ]),
      el("div", { class: "field" }, [
        el("label", { class: "field__label", for: "f-mart", text: "Collection" }),
        el(
          "select",
          {
            class: "input",
            id: "f-mart",
            onChange: function (e) {
              state.filter.mart = e.target.value;
              load();
            },
          },
          [el("option", { value: "", text: "All collections" })].concat(
            BRANDS.filter(function (b) {
              return b.filter && b.filter.mart;
            }).map(function (b) {
              return el("option", { value: b.filter.mart, text: b.name, selected: f.mart === b.filter.mart });
            }),
          ),
        ),
      ]),
      el("div", { class: "field" }, [
        el("label", { class: "field__label", for: "f-type", text: "Category" }),
        el(
          "select",
          {
            class: "input",
            id: "f-type",
            onChange: function (e) {
              state.filter.type = e.target.value;
              load();
            },
          },
          [el("option", { value: "", text: "All categories" })].concat(
            state.types.map(function (t) {
              return el("option", { value: t, text: t, selected: f.type === t });
            }),
          ),
        ),
      ]),
      el("div", { class: "field" }, [
        el("label", { class: "field__label", for: "f-min", text: "Price" }),
        el("div", { class: "field__row" }, [
          el("input", {
            class: "input",
            id: "f-min",
            type: "number",
            min: "0",
            placeholder: "Min",
            value: f.min,
            onChange: function (e) {
              state.filter.min = e.target.value;
              load();
            },
          }),
          el("span", { class: "field__sep", text: "—" }),
          el("input", {
            class: "input",
            id: "f-max",
            type: "number",
            min: "0",
            placeholder: "Max",
            value: f.max,
            onChange: function (e) {
              state.filter.max = e.target.value;
              load();
            },
          }),
        ]),
      ]),
      el("div", { class: "field" }, [
        el("label", { class: "switch" }, [
          el("input", {
            type: "checkbox",
            checked: f.availability === "in",
            onChange: function (e) {
              state.filter.availability = e.target.checked ? "in" : "";
              load();
            },
          }),
          el("span", { text: "In stock only" }),
        ]),
      ]),
    );
  }

  async function loadTypes() {
    try {
      const res = await api.listStoreProducts({ limit: 500 });
      const products = (res && res.products) || [];
      const seen = {};
      for (const p of products) if (p.product_type) seen[p.product_type] = true;
      state.types = Object.keys(seen).sort();
    } catch (e) {
      state.types = [];
    }
  }

  async function load() {
    results.replaceChildren(loadingState("Loading products"));
    syncUrl();
    try {
      const res = await api.listStoreProducts(
        Object.assign(queryParams(), { limit: PAGE_SIZE }),
      );
      const products = (res && res.products) || [];
      state.total = (res && res.total) || products.length;
      if (!products.length) {
        results.replaceChildren(
          emptyState(
            "No products match",
            "Try a broader search or clear the filters.",
            el("button", {
              class: "btn btn--ghost",
              type: "button",
              onClick: function () {
                state.filter = { q: "", mart: "", type: "", min: "", max: "", availability: "", sort: "featured" };
                renderFilters();
                load();
              },
            }, ["Clear filters"]),
          ),
        );
        return;
      }
      const head = el("div", { class: "results__head" }, [
        el("p", { class: "results__count", text: state.total + " product" + (state.total === 1 ? "" : "s") }),
        el("div", { class: "results__sort" }, [
          el("label", { class: "field__label", for: "f-sort", text: "Sort" }),
          el(
            "select",
            {
              class: "input",
              id: "f-sort",
              onChange: function (e) {
                state.filter.sort = e.target.value;
                load();
              },
            },
            [
              el("option", { value: "featured", text: "Featured", selected: state.filter.sort === "featured" }),
              el("option", { value: "newest", text: "Newest", selected: state.filter.sort === "newest" }),
              el("option", { value: "price_asc", text: "Price: low to high", selected: state.filter.sort === "price_asc" }),
              el("option", { value: "price_desc", text: "Price: high to low", selected: state.filter.sort === "price_desc" }),
            ],
          ),
        ]),
      ]);
      const grid = el("div", { class: "grid grid--products" });
      for (const product of products) grid.append(apiCard(product, "store"));
      results.replaceChildren(head, grid);
    } catch (err) {
      results.replaceChildren(errorState(err.message, load));
    }
  }

  await loadTypes();
  renderFilters();
  load();

  const searchInput = page.querySelector("#listing-search");
  const searchGo = page.querySelector("#listing-search-go");
  if (searchGo) {
    searchGo.addEventListener("click", function () {
      state.filter.q = searchInput.value.trim();
      load();
    });
  }
  if (searchInput) {
    searchInput.addEventListener("keydown", function (e) {
      if (e.key === "Enter") {
        state.filter.q = searchInput.value.trim();
        load();
      }
    });
  }

  return page;
}

/* ========================== PRODUCT =========================== */

export async function renderProduct(ctx, identifier) {
  const page = el("div", { class: "page page--product" });
  page.append(el("div", { class: "wrap" }, [loadingState("Loading product")]));

  const isNumeric = /^d+$/.test(identifier);
  let product = null;
  let channel = isNumeric ? "marketplace" : "store";

  try {
    if (isNumeric) {
      const res = await api.getMarketplaceProduct(identifier);
      product = res && res.product;
    } else {
      const res = await api.getStoreProduct(identifier);
      product = res && res.product;
    }
  } catch (err) {
    page.replaceChildren(
      el("div", { class: "wrap" }, [
        emptyState(
          "Product unavailable",
          "This product is not published. " + esc(err.message),
          el("a", { class: "btn btn--gold", href: "/marketplace" }, ["Back to the marketplace"]),
        ),
      ]),
    );
    return page;
  }

  if (!product) {
    page.replaceChildren(
      el("div", { class: "wrap" }, [
        emptyState("Product unavailable", "This product is not published."),
      ]),
    );
    return page;
  }

  const media = el("div", { class: "product__media" });
  if (product.image_url) {
    media.append(
      el("img", { src: product.image_url, alt: product.title, decoding: "async" }),
    );
  } else {
    media.append(el("span", { class: "card__mediaEmpty", text: "MATRIXX" }));
  }

  const facts = [];
  facts.push(el("dt", { text: "Collection" }), el("dd", { text: product.mart || "MATRIXX Store" }));
  if (product.vendor) facts.push(el("dt", { text: "Sold by" }), el("dd", { text: product.vendor }));
  if (product.store_name) facts.push(el("dt", { text: "Seller" }), el("dd", { text: product.store_name }));
  if (product.product_type) facts.push(el("dt", { text: "Category" }), el("dd", { text: product.product_type }));
  if (product.variant_count) facts.push(el("dt", { text: "Variants" }), el("dd", { text: String(product.variant_count) }));
  if (product.sku) facts.push(el("dt", { text: "SKU" }), el("dd", { text: product.sku }));
  if (product.stock !== undefined) facts.push(el("dt", { text: "Availability" }), el("dd", { text: product.stock > 0 ? product.stock + " in stock" : "Out of stock" }));

  const actions = el("div", { class: "product__actions" });
  if (channel === "marketplace") {
    actions.append(
      el("button", {
        class: "btn btn--gold",
        type: "button",
        disabled: !product.stock,
        onClick: function () {
          window.dispatchEvent(new CustomEvent("matrixx:add", { detail: product }));
        },
      }, [product.stock ? "Add to bag" : "Out of stock"]),
      el("a", { class: "btn btn--outline", href: "/cart" }, ["View bag"]),
    );
  } else {
    actions.append(
      el("a", {
        class: "btn btn--gold",
        href: product.shopify_url,
        target: "_blank",
        rel: "noopener noreferrer",
      }, ["Complete purchase at the store"]),
    );
    actions.append(
      el("p", {
        class: "product__note",
        text:
          "This piece is sold and shipped by the MATRIXX Store. The MATRIXX backend keeps the " +
          "catalogue, stock and the store in sync.",
      }),
    );
  }

  page.replaceChildren(
    el("div", { class: "wrap" }, [
      el("nav", { class: "crumbs", "aria-label": "Breadcrumb" }, [
        el("a", { href: "/", text: "Home" }),
        el("span", { text: "/" }),
        el("a", { href: "/marketplace", text: "Marketplace" }),
        el("span", { text: "/" }),
        el("span", { text: product.title.slice(0, 48) }),
      ]),
      el("div", { class: "product" }, [
        media,
        el("div", { class: "product__info" }, [
          el("p", { class: "eyebrow", text: channel === "marketplace" ? "MATRIXX listing" : "MATRIXX Store" }),
          el("h1", { class: "product__title", text: product.title }),
          product.description ? el("p", { class: "product__desc", text: product.description }) : null,
          el("div", { class: "product__price" }, [
            el("span", { class: "price price--lg", text: money(product.price_cents, product.currency) }),
            product.compare_at_cents && product.compare_at_cents > product.price_cents
              ? el("span", { class: "price price--was", text: money(product.compare_at_cents, product.currency) })
              : null,
          ]),
          actions,
          el("dl", { class: "product__facts" }, facts),
        ]),
      ]),
    ]),
  );

  const related = el("section", { class: "section wrap" }, [
    sectionHead("You may also like", "From the same catalogue"),
    loadingState("Loading"),
  ]);
  page.append(related);

  api
    .listStoreProducts({ limit: 5, mart: product.mart || undefined })
    .then(function (res) {
      const products = ((res && res.products) || []).filter(function (p) {
        return p.handle !== product.handle;
      }).slice(0, 4);
      const loader = related.querySelector(".state");
      if (!products.length) {
        related.replaceChild(emptyState("Nothing else to show yet", "This collection has a single item right now."), loader);
        return;
      }
      const holder = el("div", { class: "grid grid--products" });
      for (const p of products) holder.append(apiCard(p, "store"));
      related.replaceChild(holder, loader);
    })
    .catch(function () {
      const loader = related.querySelector(".state");
      related.replaceChild(emptyState("Nothing else to show yet", ""), loader);
    });

  return page;
}

/* =========================== BRANDS =========================== */

export async function renderBrands(ctx) {
  const page = el("div", { class: "page page--brands" });
  page.append(
    el("div", { class: "wrap" }, [
      el("p", { class: "eyebrow", text: "The houses" }),
      el("h1", { class: "page__title", text: "Collections" }),
      el("p", {
        class: "page__lede",
        text: "Five MATRIXX collections. Each one is backed by the live catalogue, so what you see is what is in stock.",
      }),
    ]),
  );

  const grid = el("div", { class: "wrap brand-grid" });
  for (const brand of BRANDS) {
    grid.append(
      el("a", { class: "brand-tile", href: "/brand/" + brand.slug }, [
        el("div", { class: "brand-tile__media" }, [
          el("img", { src: brand.image, alt: brand.name, loading: "lazy", decoding: "async" }),
        ]),
        el("div", { class: "brand-tile__body" }, [
          el("h2", { text: brand.name }),
          el("p", { class: "brand-tile__cta", text: "Open collection" }),
        ]),
      ]),
    );
  }
  page.append(grid);
  return page;
}

export async function renderBrand(ctx, slug) {
  const brand = BRAND_BY_SLUG[slug];
  const page = el("div", { class: "page page--brand" });
  if (!brand) {
    page.append(
      el("div", { class: "wrap" }, [emptyState("Collection not found", "That collection does not exist.")]),
    );
    return page;
  }

  page.append(
    el("section", { class: "brand-hero" }, [
      el("div", { class: "brand-hero__media" }, [
        el("img", { src: brand.image, alt: brand.name, fetchpriority: "high" }),
      ]),
      el("div", { class: "wrap brand-hero__inner" }, [
        el("nav", { class: "crumbs", "aria-label": "Breadcrumb" }, [
          el("a", { href: "/", text: "Home" }),
          el("span", { text: "/" }),
          el("a", { href: "/brands", text: "Collections" }),
          el("span", { text: "/" }),
          el("span", { text: brand.name }),
        ]),
        el("p", { class: "eyebrow eyebrow--gold", text: "MATRIXX collection" }),
        el("h1", { class: "brand-hero__title", text: brand.name }),
      ]),
    ]),
  );

  const body = el("section", { class: "section wrap" }, [loadingState("Loading collection")]);
  page.append(body);

  if (!brand.filter) {
    body.replaceChildren(
      emptyState(
        "Collection in preparation",
        "This collection has no published products in the catalogue yet. It will appear here " +
          "as soon as the MATRIXX Store publishes to it.",
      ),
    );
    return page;
  }

  api
    .listStoreProducts(Object.assign({}, brand.filter, { limit: 24 }))
    .then(function (res) {
      const products = (res && res.products) || [];
      const loader = body.querySelector(".state");
      if (!products.length) {
        body.replaceChild(
          emptyState("No products yet", "This collection has no published products right now."),
          loader,
        );
        return;
      }
      const stats = el("div", { class: "brand-stats" }, [
        el("p", { text: products.length + " product" + (products.length === 1 ? "" : "s") }),
      ]);
      const holder = el("div", { class: "grid grid--products" });
      for (const p of products) holder.append(apiCard(p, "store"));
      body.replaceChildren(stats, holder);
    })
    .catch(function (err) {
      const loader = body.querySelector(".state");
      body.replaceChild(errorState(err.message), loader);
    });

  return page;
}

/* ========================= MERCHANTS ========================== */

export async function renderMerchants(ctx) {
  const page = el("div", { class: "page page--merchants" });
  page.append(
    el("div", { class: "wrap" }, [
      el("p", { class: "eyebrow", text: "Verified sellers" }),
      el("h1", { class: "page__title", text: "Merchants" }),
      el("p", {
        class: "page__lede",
        text: "Stores approved to sell on MATRIXX. Approval is a platform decision and is recorded in the audit log.",
      }),
      loadingState("Loading merchants"),
    ]),
  );

  try {
    const [vendorsRes, storeRes] = await Promise.all([
      api.listVendors(),
      api.listStoreProducts({ limit: 500 }),
    ]);
    const vendors = (vendorsRes && vendorsRes.vendors) || [];
    const storeProducts = (storeRes && storeRes.products) || [];

    const counts = {};
    for (const p of storeProducts) {
      if (!p.vendor) continue;
      counts[p.vendor] = (counts[p.vendor] || 0) + 1;
    }
    const loader = page.querySelector(".state");

    const sections = [];
    sections.push(
      el("div", { class: "merchant-grid" }, vendors.map(function (v) {
        return el("article", { class: "merchant-card" }, [
          el("span", { class: "merchant-card__mark", text: (v.store_name || "MX").slice(0, 2).toUpperCase() }),
          el("div", { class: "merchant-card__body" }, [
            el("h2", { text: v.store_name }),
            el("p", {
              class: "merchant-card__meta",
              text: [v.city, v.country].filter(Boolean).join(", ") || "Location not published",
            }),
          ]),
        ]);
      })),
    );

    const vendorNames = Object.keys(counts).sort(function (a, b) {
      return counts[b] - counts[a];
    });
    sections.push(
      el("div", { class: "section__head" }, [
        el("div", {}, [
          el("p", { class: "eyebrow", text: "MATRIXX Store" }),
          el("h2", { class: "section__title", text: "Brands in the catalogue" }),
        ]),
      ]),
      el("div", { class: "merchant-grid" }, vendorNames.map(function (name) {
        return el("article", { class: "merchant-card" }, [
          el("span", { class: "merchant-card__mark", text: name.slice(0, 2).toUpperCase() }),
          el("div", { class: "merchant-card__body" }, [
            el("h2", { text: name }),
            el("p", { class: "merchant-card__meta", text: counts[name] + " product" + (counts[name] === 1 ? "" : "s") }),
          ]),
        ]);
      })),
    );

    page.replaceChild(el("div", { class: "wrap" }, sections), loader);
  } catch (err) {
    const loader = page.querySelector(".state");
    page.replaceChild(errorState(err.message, function () {
      ctx.navigate("/merchants");
    }), loader);
  }

  return page;
}

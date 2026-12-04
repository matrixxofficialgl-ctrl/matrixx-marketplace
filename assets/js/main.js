/**
 * MATRIXX GLOBAL — router and application shell.
 */

import * as api from "./api.js";
import * as store from "./state.js";
import { NAV, MOBILE_NAV } from "./config.js";
import {
  el, esc, money, buildHeader, buildFooter, toast, icon,
  openSheet, closeSheet, loadingState, emptyState, errorState,
} from "./ui.js";

import {
  renderHome, renderMarketplace, renderProduct, renderBrands, renderBrand, renderMerchants,
} from "./pages/catalogue.js";
import {
  renderCart, renderCheckout, renderOrderConfirmation, renderTrack, renderOrders,
} from "./pages/commerce.js";
import {
  renderSignIn, renderSignUp, renderSell, renderProfile, renderSettings,
  renderSubscription, renderComplaints, renderMessages,
} from "./pages/account.js";
import { renderSeller, renderCreateProduct } from "./pages/seller.js";
import { renderAdmin } from "./pages/admin.js";

const app = document.getElementById("app");
const headerHost = document.getElementById("header");
const footerHost = document.getElementById("footer");
const navHost = document.getElementById("mobile-nav");

window.__MATRIX_NAV__ = MOBILE_NAV;

/* ------------------------------ routing ------------------------------ */

const ROUTES = [
  { pattern: /^\/$/, render: function (ctx) { return renderHome(ctx); } },
  { pattern: /^\/(marketplace|feed|shop)$/, render: function (ctx) { return renderMarketplace(ctx, ctx.params); } },
  { pattern: /^\/product\/([^/]+)$/, render: function (ctx, m) { return renderProduct(ctx, m[1]); } },
  { pattern: /^\/brands$/, render: function (ctx) { return renderBrands(ctx); } },
  { pattern: /^\/brand\/([^/]+)$/, render: function (ctx, m) { return renderBrand(ctx, m[1]); } },
  { pattern: /^\/(merchants|stores)$/, render: function (ctx) { return renderMerchants(ctx); } },
  { pattern: /^\/cart$/, render: function (ctx) { return renderCart(ctx); } },
  { pattern: /^\/checkout$/, render: function (ctx) { return renderCheckout(ctx); } },
  { pattern: /^\/order\/([^/]+)$/, render: function (ctx, m) { return renderOrderConfirmation(ctx, m[1]); } },
  { pattern: /^\/track$/, render: function (ctx) { return renderTrack(ctx, ctx.params); } },
  { pattern: /^\/orders$/, render: function (ctx) { return renderOrders(ctx); } },
  { pattern: /^\/messages$/, render: function (ctx) { return renderMessages(ctx); } },
  { pattern: /^\/profile$/, render: function (ctx) { return renderProfile(ctx); } },
  { pattern: /^\/settings$/, render: function (ctx) { return renderSettings(ctx); } },
  { pattern: /^\/subscription$/, render: function (ctx) { return renderSubscription(ctx); } },
  { pattern: /^\/complaints$/, render: function (ctx) { return renderComplaints(ctx); } },
  { pattern: /^\/sign-in$/, render: function (ctx) { return renderSignIn(ctx); } },
  { pattern: /^\/sign-up$/, render: function (ctx) { return renderSignUp(ctx); } },
  { pattern: /^\/sell$/, render: function (ctx) { return renderSell(ctx); } },
  { pattern: /^\/seller$/, render: function (ctx) { return renderSeller(ctx); } },
  { pattern: /^\/marketplace\/create$/, render: function (ctx) { return renderCreateProduct(ctx); } },
  { pattern: /^\/admin$/, render: function (ctx) { return renderAdmin(ctx); } },
];

export function navigate(path) {
  window.history.pushState({}, "", path);
  render();
}

export function replaceUrl(path) {
  window.history.replaceState({}, "", path);
}

const ctx = {
  state: store.state,
  navigate: navigate,
  replaceUrl: replaceUrl,
  params: new URLSearchParams(),
};

async function render() {
  const path = window.location.pathname;
  const params = new URLSearchParams(window.location.search);
  ctx.params = params;

  const previous = app.querySelector("[data-page]");
  if (previous) previous.dispatchEvent(new CustomEvent("page:teardown"));

  const match = ROUTES.map(function (route) {
    const m = route.pattern.exec(path);
    return m ? { route: route, m: m } : null;
  }).filter(Boolean)[0];

  const host = el("div", { class: "page-host", "data-page": "1" });

  if (!match) {
    host.append(
      el("div", { class: "wrap" }, [
        el("div", { class: "state state--empty" }, [
          el("h1", { class: "page__title", text: "Page not found" }),
          el("p", { text: "The page you asked for does not exist on MATRIXX." }),
          el("a", { class: "btn btn--gold", href: "/" }, ["Back to the homepage"]),
        ]),
      ]),
    );
  } else {
    try {
      const page = await match.route.render(ctx, match.m);
      host.append(page);
    } catch (err) {
      host.append(
        el("div", { class: "wrap" }, [
          errorState(err.message, function () {
            render();
          }),
        ]),
      );
    }
  }

  app.replaceChildren(host);
  paintChrome();
  window.scrollTo({ top: 0, behavior: "instant" in window ? "instant" : "auto" });
}

/* ------------------------------ chrome ------------------------------- */

function paintChrome() {
  const cfg = {
    state: store.state,
    nav: NAV,
    bagCount: store.bagCount(),
    onSearch: openSearch,
    onBag: openBag,
    onAccount: openAccount,
    onMenu: openMenu,
    onTheme: function () {
      store.toggleTheme();
    },
  };
  headerHost.replaceChildren(buildHeader(cfg));
  footerHost.replaceChildren(buildFooter());

  const path = window.location.pathname;
  navHost.replaceChildren(
    el(
      "nav",
      { class: "mobile-nav", "aria-label": "Mobile" },
      MOBILE_NAV.map(function (item) {
        const active = path === item.href;
        return el(
          "a",
          { class: "mobile-nav__item" + (active ? " is-active" : ""), href: item.href },
          [el("span", { html: icon(item.icon, 20) }), el("span", { text: item.label })],
        );
      }),
    ),
  );
}

/* ------------------------------ sheets ------------------------------- */

function openMenu() {
  const body = el("div", { class: "menu-sheet" }, [
    el("nav", { class: "menu-sheet__nav" }, NAV.map(function (item) {
      return el("a", { href: item.href, text: item.label, onClick: closeSheet });
    }).concat([
      el("a", { href: "/orders", text: "My orders", onClick: closeSheet }),
      el("a", { href: "/messages", text: "Messages", onClick: closeSheet }),
      el("a", { href: "/profile", text: "My MATRIXX", onClick: closeSheet }),
      el("a", { href: "/sell", text: "Sell on MATRIXX", onClick: closeSheet }),
      el("a", { href: "/admin", text: "Admin portal", onClick: closeSheet }),
    ])),
  ]);
  openSheet("Menu", body);
}

function openAccount() {
  const user = store.state.user;
  const body = el("div", { class: "menu-sheet" }, [
    user
      ? el("div", {}, [
          el("p", { class: "menu-sheet__who", text: user.name || user.email }),
          el("p", { class: "muted", text: "Signed in as " + user.email }),
          el("nav", { class: "menu-sheet__nav" }, [
            el("a", { href: "/profile", text: "My MATRIXX", onClick: closeSheet }),
            el("a", { href: "/orders", text: "Orders", onClick: closeSheet }),
            el("a", { href: "/messages", text: "Messages", onClick: closeSheet }),
            el("a", { href: "/settings", text: "Settings", onClick: closeSheet }),
            user.role === "seller" ? el("a", { href: "/seller", text: "Seller centre", onClick: closeSheet }) : null,
            user.role === "admin" ? el("a", { href: "/admin", text: "Admin portal", onClick: closeSheet }) : null,
          ]),
          el("button", {
            class: "btn btn--quiet btn--block",
            type: "button",
            onClick: async function () {
              await api.logout();
              store.clearSession();
              closeSheet();
              toast("Signed out");
              navigate("/");
            },
          }, ["Sign out"]),
        ])
      : el("div", {}, [
          el("p", { class: "muted", text: "Sign in to track orders, keep conversations and manage your store." }),
          el("nav", { class: "menu-sheet__nav" }, [
            el("a", { href: "/sign-in", text: "Sign in", onClick: closeSheet }),
            el("a", { href: "/sign-up", text: "Create an account", onClick: closeSheet }),
            el("a", { href: "/track", text: "Track an order", onClick: closeSheet }),
          ]),
        ]),
  ]);
  openSheet("Account", body);
}

function openBag() {
  const body = el("div", { class: "bag-sheet" });
  function paint() {
    const items = store.state.bag;
    if (!items.length) {
      body.replaceChildren(
        emptyState(
          "Your bag is empty",
          "Add a listing from the marketplace to begin.",
          el("a", { class: "btn btn--gold", href: "/marketplace", onClick: closeSheet }, ["Browse the marketplace"]),
        ),
      );
      return;
    }
    const list = el("div", { class: "bag-sheet__list" }, items.map(function (item) {
      return el("div", { class: "bag-sheet__row" }, [
        el("div", {}, [
          el("p", { class: "bag-sheet__title", text: item.title }),
          el("p", { class: "muted", text: "× " + item.quantity }),
        ]),
        el("span", { text: money(item.price_cents * item.quantity) }),
        el("button", {
          class: "link-button",
          type: "button",
          onClick: function () {
            store.removeFromBag(item.id);
            paint();
          },
        }, ["Remove"]),
      ]);
    }));
    body.replaceChildren(
      list,
      el("div", { class: "bag-sheet__foot" }, [
        el("div", { class: "summary__row summary__row--total" }, [
          el("span", { text: "Subtotal" }),
          el("span", { text: money(store.bagSubtotal()) }),
        ]),
        el("a", { class: "btn btn--gold btn--block", href: "/checkout", onClick: closeSheet }, ["Checkout"]),
        el("a", { class: "btn btn--quiet btn--block", href: "/cart", onClick: closeSheet }, ["View bag"]),
      ]),
    );
  }
  paint();
  const unsub = store.subscribe(paint);
  body.addEventListener("sheet:close", unsub);
  openSheet("Your bag", body);
}

function openSearch() {
  const input = el("input", {
    class: "input",
    type: "search",
    placeholder: "Search products, brands and sellers",
    "aria-label": "Search",
  });
  const results = el("div", { class: "search-results" });
  const body = el("div", {}, [input, results]);

  let timer = null;
  input.addEventListener("input", function () {
    clearTimeout(timer);
    const term = input.value.trim();
    if (term.length < 2) {
      results.replaceChildren();
      return;
    }
    timer = setTimeout(async function () {
      results.replaceChildren(loadingState("Searching"));
      try {
        const res = await api.listStoreProducts({ q: term, limit: 8 });
        const products = (res && res.products) || [];
        if (!products.length) {
          results.replaceChildren(emptyState("No matches", "Nothing in the catalogue matches that search."));
          return;
        }
        const list = el(
          "ul",
          { class: "search-list" },
          products.map(function (p) {
            return el("li", {}, [
              el("a", {
                href: "/product/" + encodeURIComponent(p.handle),
                onClick: closeSheet,
              }, [
                p.image_url ? el("img", { src: p.image_url, alt: "", loading: "lazy" }) : null,
                el("span", { class: "search-list__title", text: p.title }),
                el("span", { class: "search-list__price", text: money(p.price_cents, p.currency) }),
              ]),
            ]);
          }),
        );
        results.replaceChildren(list);
      } catch (err) {
        results.replaceChildren(errorState(err.message));
      }
    }, 220);
  });

  openSheet("Search", body);
  setTimeout(function () {
    input.focus();
  }, 120);
}

/* ------------------------------- boot -------------------------------- */

window.addEventListener("popstate", render);

document.addEventListener("click", function (event) {
  const link = event.target.closest && event.target.closest("a[href^='/']");
  if (!link) return;
  if (link.target === "_blank") return;
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
  event.preventDefault();
  navigate(link.getAttribute("href"));
});

window.addEventListener("matrixx:add", function (event) {
  const product = event.detail;
  store.addToBag({
    id: product.id,
    title: product.title,
    price_cents: product.price_cents,
    image_url: product.image_url || null,
    store_name: product.store_name || null,
    quantity: 1,
  });
  toast("Added to your bag", "ok");
  openBag();
});

store.subscribe(paintChrome);

(async function boot() {
  store.applyStoredTheme();
  try {
    await api.resolveApiBase();
  } catch (err) {
    app.append(
      el("div", { class: "wrap" }, [
        el("div", { class: "channel-note channel-note--error" }, [
          el("p", {
            text:
              "The MATRIXX backend could not be reached. The storefront is online but cannot load " +
              "live catalogue data until the API is reachable.",
          }),
        ]),
      ]),
    );
  }
  store.setSession(null);
  await store.refreshSession();
  await render();
})();

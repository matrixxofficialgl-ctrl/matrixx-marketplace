/**
 * MATRIXX GLOBAL — seller centre.
 * Store status, listings, order fulfilment and product creation.
 */

import * as api from "../api.js";
import * as store from "../state.js";
import {
  el, esc, money, fmtWhen, loadingState, emptyState, errorState, toast, titleCase,
} from "../ui.js";

function requireSeller(ctx) {
  const user = store.state.user;
  if (!user) {
    return emptyState(
      "Sign in to open the seller centre",
      "Your seller account carries your listings, orders and messages.",
      el("a", { class: "btn btn--gold", href: "/sign-in" }, ["Sign in"]),
    );
  }
  if (user.role !== "seller") {
    return emptyState(
      "This area is for sellers",
      "Your account is registered as " + titleCase(user.role) + ". Apply to sell on MATRIXX to open a store.",
      el("a", { class: "btn btn--gold", href: "/sell" }, ["Apply to sell"]),
    );
  }
  return null;
}

export async function renderSeller(ctx) {
  const page = el("div", { class: "page page--seller" });
  const blocked = requireSeller(ctx);
  if (blocked) {
    page.append(el("div", { class: "wrap" }, [blocked]));
    return page;
  }

  const user = store.state.user;
  page.append(
    el("div", { class: "wrap" }, [
      el("p", { class: "eyebrow", text: "Seller centre" }),
      el("h1", { class: "page__title", text: user.store_name || "Your store" }),
      el("p", {
        class: "page__lede",
        text: "Listings, fulfilment and conversations for your MATRIXX store.",
      }),
      el("div", { class: "seller-actions" }, [
        el("a", { class: "btn btn--gold", href: "/marketplace/create" }, ["Create a listing"]),
        el("a", { class: "btn btn--outline", href: "/messages" }, ["Messages"]),
      ]),
      loadingState("Loading your store"),
    ]),
  );

  const holder = el("div", { class: "wrap" });
  page.append(holder);

  try {
    const [summaryRes, productsRes, ordersRes] = await Promise.all([
      api.sellerSummary().catch(function () {
        return null;
      }),
      api.myProducts(),
      api.sellerOrders().catch(function () {
        return null;
      }),
    ]);

    const summary = (summaryRes && summaryRes.summary) || summaryRes || {};
    const products = (productsRes && productsRes.products) || [];
    const orders = (ordersRes && ordersRes.orders) || [];

    const counts = {};
    for (const p of products) counts[p.status] = (counts[p.status] || 0) + 1;

    const panels = el("div", { class: "panel-grid" }, [
      panel("Listings", String(products.length), [
        el("div", { class: "status-chips" }, Object.keys(counts).length
          ? Object.keys(counts).map(function (status) {
              return el("span", { class: "status-pill status--" + slug(status), text: status + " · " + counts[status] });
            })
          : [el("span", { class: "status-pill", text: "No listings yet" })]),
        el("a", { class: "link-arrow", href: "/marketplace/create", text: "Create a listing" }),
      ]),
      panel("Orders", String(orders.length), [
        orders.length
          ? el("ul", { class: "mini-list" }, orders.slice(0, 6).map(function (order) {
              return el("li", {}, [
                el("span", { text: order.code }),
                el("span", { class: "status-pill status--" + slug(order.status), text: order.status }),
              ]);
            }))
          : el("p", { class: "muted", text: "No orders to fulfil yet." }),
      ]),
      panel("Store status", user.vendor_status || "—", [
        el("p", {
          class: "muted",
          text:
            user.vendor_status === "Approved"
              ? "Your store is approved and can publish listings."
              : "An administrator reviews every store before it can publish. You can follow the status here.",
        }),
      ]),
    ]);

    const productsBlock = el("section", { class: "section wrap" }, [
      el("div", { class: "section__head" }, [
        el("div", {}, [
          el("p", { class: "eyebrow", text: "Catalogue" }),
          el("h2", { class: "section__title", text: "Your listings" }),
        ]),
      ]),
    ]);
    if (products.length) {
      productsBlock.append(
        el("div", { class: "table-wrap" }, [
          el("table", { class: "table" }, [
            el("thead", {}, [
              el("tr", {}, [
                el("th", { text: "Listing" }),
                el("th", { text: "SKU" }),
                el("th", { text: "Price" }),
                el("th", { text: "Stock" }),
                el("th", { text: "Status" }),
              ]),
            ]),
            el("tbody", {}, products.map(function (p) {
              return el("tr", {}, [
                el("td", {}, [
                  el("p", { class: "cell-title", text: p.title }),
                  p.review_note ? el("p", { class: "muted", text: "Note: " + p.review_note }) : null,
                ]),
                el("td", { class: "mono", text: p.sku || "—" }),
                el("td", { text: money(p.price_cents) }),
                el("td", { text: String(p.stock) }),
                el("td", {}, [el("span", { class: "status-pill status--" + slug(p.status), text: p.status })]),
              ]);
            })),
          ]),
        ]),
      );
    } else {
      productsBlock.append(
        emptyState(
          "No listings yet",
          "Create your first listing and an administrator will review it before it appears in the marketplace.",
          el("a", { class: "btn btn--gold", href: "/marketplace/create" }, ["Create a listing"]),
        ),
      );
    }

    holder.replaceChildren(panels, productsBlock);
  } catch (err) {
    const loader = holder.parentElement.querySelector(".state");
    if (loader) loader.replaceWith(errorState(err.message, function () {
      ctx.navigate("/seller");
    }));
  }

  return page;
}

function panel(title, value, children) {
  return el("div", { class: "panel" }, [
    el("p", { class: "panel__label", text: title }),
    el("p", { class: "panel__value", text: value }),
  ].concat(children || []));
}

function slug(status) {
  return String(status || "").toLowerCase().replace(/[^a-z0-9]+/g, "-");
}

/* ======================= CREATE A LISTING ====================== */

export async function renderCreateProduct(ctx) {
  const page = el("div", { class: "page page--create" });
  const blocked = requireSeller(ctx);
  if (blocked) {
    page.append(el("div", { class: "wrap" }, [blocked]));
    return page;
  }

  const errorBox = el("p", { class: "form__error", role: "alert" });
  const categorySelect = el("select", { class: "input", id: "cp-category", required: true }, [
    el("option", { value: "", text: "Select a category" }),
  ]);

  api
    .listCategories()
    .then(function (res) {
      const categories = (res && res.categories) || [];
      for (const c of categories) {
        categorySelect.append(el("option", { value: c.name, text: c.name + (c.hub ? " · " + c.hub : "") }));
      }
    })
    .catch(function () {
      categorySelect.append(el("option", { value: "", text: "Categories unavailable" }));
    });

  const title = el("input", { class: "input", id: "cp-title", required: true, maxlength: "120" });
  const description = el("textarea", { class: "input", id: "cp-desc", rows: "5", maxlength: "4000" });
  const price = el("input", { class: "input", id: "cp-price", type: "number", min: "0", step: "0.01", required: true });
  const stock = el("input", { class: "input", id: "cp-stock", type: "number", min: "0", step: "1", value: "0", required: true });
  const sku = el("input", { class: "input", id: "cp-sku", required: true, maxlength: "64" });
  const image = el("input", { class: "input", id: "cp-image", type: "url", placeholder: "https://…" });

  const form = el("form", { class: "form" }, [
    el("div", { class: "field" }, [
      el("label", { class: "field__label", for: "cp-title", text: "Title" }),
      title,
    ]),
    el("div", { class: "field" }, [
      el("label", { class: "field__label", for: "cp-desc", text: "Description" }),
      description,
    ]),
    el("div", { class: "field" }, [
      el("label", { class: "field__label", for: "cp-category", text: "Category" }),
      categorySelect,
    ]),
    el("div", { class: "form__row" }, [
      el("div", { class: "field" }, [
        el("label", { class: "field__label", for: "cp-price", text: "Price (USD)" }),
        price,
      ]),
      el("div", { class: "field" }, [
        el("label", { class: "field__label", for: "cp-stock", text: "Stock" }),
        stock,
      ]),
    ]),
    el("div", { class: "form__row" }, [
      el("div", { class: "field" }, [
        el("label", { class: "field__label", for: "cp-sku", text: "SKU" }),
        sku,
      ]),
      el("div", { class: "field" }, [
        el("label", { class: "field__label", for: "cp-image", text: "Image URL" }),
        image,
        el("p", { class: "field__hint", text: "Public https image address. File uploads are not enabled on this deployment." }),
      ]),
    ]),
    errorBox,
    el("button", { class: "btn btn--gold", type: "submit" }, ["Submit for review"]),
    el("p", { class: "form__note", text: "New listings wait for an administrator to confirm them before they appear in the marketplace." }),
  ]);

  form.addEventListener("submit", async function (event) {
    event.preventDefault();
    errorBox.textContent = "";
    const button = form.querySelector("button");
    button.disabled = true;
    button.textContent = "Submitting…";
    try {
      const res = await api.createProduct({
        title: title.value.trim(),
        description: description.value.trim() || undefined,
        category: categorySelect.value,
        price_cents: Math.round(Number(price.value) * 100),
        stock: parseInt(stock.value, 10) || 0,
        sku: sku.value.trim(),
        image_url: image.value.trim() || undefined,
      });
      toast("Listing submitted — it is now Pending Confirmation", "ok");
      ctx.navigate("/seller");
    } catch (err) {
      errorBox.textContent = err.message;
      button.disabled = false;
      button.textContent = "Submit for review";
    }
  });

  page.append(
    el("div", { class: "wrap narrow" }, [
      el("p", { class: "eyebrow", text: "Seller centre" }),
      el("h1", { class: "page__title", text: "Create a listing" }),
      el("p", {
        class: "page__lede",
        text: "Listings are reviewed before publication. Prices and stock are read from this form and stored on the server.",
      }),
      form,
    ]),
  );
  return page;
}

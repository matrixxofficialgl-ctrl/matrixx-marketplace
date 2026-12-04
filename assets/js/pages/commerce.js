/**
 * MATRIXX GLOBAL — commerce pages.
 * Bag, checkout, order confirmation, tracking and order history.
 */

import * as api from "../api.js";
import * as store from "../state.js";
import {
  el, esc, money, fmtWhen, loadingState, emptyState, errorState, toast,
} from "../ui.js";

function bagLines() {
  return store.state.bag.map(function (item) {
    return {
      product_id: item.id,
      quantity: item.quantity,
    };
  });
}

function newIdempotencyKey() {
  if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
  return "mx-" + Date.now() + "-" + Math.random().toString(16).slice(2);
}

/* ============================ BAG ============================= */

export async function renderCart(ctx) {
  const page = el("div", { class: "page page--cart" });
  page.append(
    el("div", { class: "wrap" }, [
      el("p", { class: "eyebrow", text: "Your bag" }),
      el("h1", { class: "page__title", text: "Shopping bag" }),
    ]),
  );

  const holder = el("div", { class: "wrap" });
  page.append(holder);

  function paint() {
    const items = store.state.bag;
    if (!items.length) {
      holder.replaceChildren(
        emptyState(
          "Your bag is empty",
          "Items you add from the marketplace will appear here.",
          el("a", { class: "btn btn--gold", href: "/marketplace" }, ["Browse the marketplace"]),
        ),
      );
      return;
    }

    const list = el("div", { class: "bag" });
    for (const item of items) {
      const row = el("div", { class: "bag__row" }, [
        el("a", { class: "bag__media", href: "/product/" + item.id }, [
          item.image_url
            ? el("img", { src: item.image_url, alt: item.title, loading: "lazy" })
            : el("span", { class: "card__mediaEmpty", text: "MATRIXX" }),
        ]),
        el("div", { class: "bag__info" }, [
          el("a", { class: "bag__title", href: "/product/" + item.id, text: item.title }),
          el("p", { class: "bag__meta", text: item.store_name || "MATRIXX listing" }),
          el("p", { class: "bag__price", text: money(item.price_cents) }),
        ]),
        el("div", { class: "bag__qty" }, [
          el("label", { class: "sr-only", for: "qty-" + item.id, text: "Quantity" }),
          el("input", {
            class: "input input--qty",
            id: "qty-" + item.id,
            type: "number",
            min: "1",
            max: "99",
            value: String(item.quantity),
            onChange: function (e) {
              store.setBagQuantity(item.id, parseInt(e.target.value, 10) || 1);
              paint();
            },
          }),
          el("button", {
            class: "link-button",
            type: "button",
            onClick: function () {
              store.removeFromBag(item.id);
              paint();
            },
          }, ["Remove"]),
        ]),
        el("p", { class: "bag__line", text: money(item.price_cents * item.quantity) }),
      ]);
      list.append(row);
    }

    const summary = el("aside", { class: "summary" }, [
      el("h2", { class: "summary__title", text: "Summary" }),
      el("div", { class: "summary__row" }, [
        el("span", { text: "Subtotal" }),
        el("span", { text: money(store.bagSubtotal()) }),
      ]),
      el("div", { class: "summary__row" }, [
        el("span", { text: "Delivery" }),
        el("span", { text: "Calculated at fulfilment" }),
      ]),
      el("p", { class: "summary__note", text: "Taxes and delivery are confirmed when your order ships." }),
      el("a", { class: "btn btn--gold btn--block", href: "/checkout" }, ["Checkout"]),
      el("a", { class: "btn btn--quiet btn--block", href: "/marketplace" }, ["Continue shopping"]),
    ]);

    holder.replaceChildren(el("div", { class: "cart-layout" }, [list, summary]));
  }

  paint();
  const unsub = store.subscribe(paint);
  page.addEventListener("page:teardown", unsub);
  return page;
}

/* ========================== CHECKOUT ========================== */

export async function renderCheckout(ctx) {
  const page = el("div", { class: "page page--checkout" });
  page.append(
    el("div", { class: "wrap" }, [
      el("p", { class: "eyebrow", text: "Checkout" }),
      el("h1", { class: "page__title", text: "Complete your order" }),
    ]),
  );

  const holder = el("div", { class: "wrap" });
  page.append(holder);

  if (!store.state.bag.length) {
    holder.replaceChildren(
      emptyState(
        "Nothing to check out",
        "Your bag is empty.",
        el("a", { class: "btn btn--gold", href: "/marketplace" }, ["Browse the marketplace"]),
      ),
    );
    return page;
  }

  const user = store.state.user;
  const form = el("form", { class: "form form--checkout", novalidate: true });
  const nameInput = el("input", {
    class: "input",
    id: "co-name",
    name: "customer_name",
    required: true,
    autocomplete: "name",
    value: user ? user.name || "" : "",
  });
  const emailInput = el("input", {
    class: "input",
    id: "co-email",
    name: "customer_email",
    type: "email",
    required: true,
    autocomplete: "email",
    value: user ? user.email || "" : "",
  });
  const errorBox = el("p", { class: "form__error", role: "alert" });

  form.append(
    el("div", { class: "form__row" }, [
      el("div", { class: "field" }, [
        el("label", { class: "field__label", for: "co-name", text: "Full name" }),
        nameInput,
      ]),
      el("div", { class: "field" }, [
        el("label", { class: "field__label", for: "co-email", text: "Email" }),
        emailInput,
      ]),
    ]),
    errorBox,
    el("button", { class: "btn btn--gold btn--block", type: "submit" }, ["Place order"]),
  );

  const config = el("div", { class: "channel-note" }, [loadingState("Checking payment method")]);

  api
    .getCheckoutConfig()
    .then(function (res) {
      const payment = (res && res.payment) || {};
      const configured = payment.status === "configured";
      config.replaceChildren(
        el("p", {
          html: configured
            ? "Payment method: <strong>" + esc(payment.method) + "</strong>. Your order is recorded against this method."
            : "No payment method is configured on this deployment yet. Orders can still be placed and " +
              "tracked, but no charge is taken until the platform owner names a provider.",
        }),
      );
    })
    .catch(function () {
      config.replaceChildren(
        el("p", { text: "Payment configuration is unavailable right now. You can still place and track your order." }),
      );
    });

  const summary = el("aside", { class: "summary" }, [
    el("h2", { class: "summary__title", text: "Your order" }),
  ]);
  for (const item of store.state.bag) {
    summary.append(
      el("div", { class: "summary__row" }, [
        el("span", { text: item.title + " × " + item.quantity }),
        el("span", { text: money(item.price_cents * item.quantity) }),
      ]),
    );
  }
  summary.append(
    el("div", { class: "summary__row summary__row--total" }, [
      el("span", { text: "Total" }),
      el("span", { text: money(store.bagSubtotal()) }),
    ]),
    user
      ? el("p", { class: "summary__note", text: "Ordering as " + user.email })
      : el("p", { class: "summary__note", text: "Guest checkout. Sign in to keep every order in one account." }),
  );

  form.addEventListener("submit", async function (event) {
    event.preventDefault();
    const name = nameInput.value.trim();
    const email = emailInput.value.trim();
    if (!name || !email) {
      errorBox.textContent = "Please provide your name and email address.";
      return;
    }
    errorBox.textContent = "";
    const button = form.querySelector("button[type=submit]");
    button.disabled = true;
    button.textContent = "Placing order…";
    try {
      const body = { items: bagLines() };
      if (!store.state.user) {
        body.customer_name = name;
        body.customer_email = email;
      }
      const res = await api.createOrder(body, newIdempotencyKey());
      const order = (res && res.order) || {};
      store.clearBag();
      ctx.navigate("/order/" + encodeURIComponent(order.code || ""));
    } catch (err) {
      errorBox.textContent = err.message;
      button.disabled = false;
      button.textContent = "Place order";
    }
  });

  holder.replaceChildren(el("div", { class: "cart-layout" }, [el("div", { class: "checkout" }, [config, form]), summary]));
  return page;
}

/* ==================== ORDER CONFIRMATION ====================== */

export async function renderOrderConfirmation(ctx, code) {
  const page = el("div", { class: "page page--confirmation" });
  page.append(el("div", { class: "wrap" }, [loadingState("Loading your order")]));

  let order = null;
  try {
    const res = await api.trackOrder(code);
    order = (res && res.order) || null;
  } catch (err) {
    page.replaceChildren(
      el("div", { class: "wrap" }, [
        emptyState(
          "Order not found",
          esc(err.message) + " Check the reference and try again.",
          el("a", { class: "btn btn--ghost", href: "/track" }, ["Track an order"]),
        ),
      ]),
    );
    return page;
  }

  const items = (await Promise.resolve(order.items)) || [];
  page.replaceChildren(
    el("div", { class: "wrap narrow" }, [
      el("div", { class: "confirm" }, [
        el("span", { class: "confirm__mark", html: "&#10003;" }),
        el("p", { class: "eyebrow", text: "Order placed" }),
        el("h1", { class: "page__title", text: "Thank you — order " + order.code }),
        el("p", {
          class: "page__lede",
          text:
            "Your order is recorded and can be tracked with the reference " + order.code +
            ". A confirmation is sent to the email on the order.",
        }),
        el("dl", { class: "product__facts" }, [
          el("dt", { text: "Reference" }),
          el("dd", { text: order.code }),
          el("dt", { text: "Status" }),
          el("dd", { text: order.status }),
          el("dt", { text: "Total" }),
          el("dd", { text: money(order.total_cents) }),
          el("dt", { text: "Placed" }),
          el("dd", { text: fmtWhen(order.created_at) }),
        ]),
        items.length
          ? el("ul", { class: "confirm__items" }, items.map(function (item) {
              return el("li", {}, [
                el("span", { text: item.title || "Item" }),
                el("span", { text: "× " + item.quantity }),
                el("span", { text: money(item.price_cents * item.quantity) }),
              ]);
            }))
          : null,
        el("div", { class: "confirm__actions" }, [
          el("a", { class: "btn btn--gold", href: "/track?code=" + encodeURIComponent(order.code) }, ["Track this order"]),
          el("a", { class: "btn btn--outline", href: "/marketplace" }, ["Continue shopping"]),
        ]),
      ]),
    ]),
  );
  return page;
}

/* ========================== TRACKING ========================== */

export async function renderTrack(ctx, params) {
  const page = el("div", { class: "page page--track" });
  const input = el("input", {
    class: "input",
    id: "track-code",
    placeholder: "MX-XXXXXXXX",
    value: params.get("code") || "",
    autocomplete: "off",
    "aria-label": "Order reference",
  });
  const result = el("div", { class: "track__result" });

  const form = el("form", { class: "search-bar search-bar--track" }, [
    input,
    el("button", { class: "btn btn--gold", type: "submit" }, ["Track order"]),
  ]);

  form.addEventListener("submit", async function (event) {
    event.preventDefault();
    const code = input.value.trim().toUpperCase();
    if (!code) return;
    result.replaceChildren(loadingState("Looking up " + code));
    try {
      const res = await api.trackOrder(code);
      const order = (res && res.order) || {};
      const items = (res && res.items) || [];
      result.replaceChildren(
        el("div", { class: "track-card" }, [
          el("p", { class: "eyebrow", text: "Order " + order.code }),
          el("h2", { class: "section__title", text: order.status }),
          el("dl", { class: "product__facts" }, [
            el("dt", { text: "Placed" }),
            el("dd", { text: fmtWhen(order.created_at) }),
            el("dt", { text: "Total" }),
            el("dd", { text: money(order.total_cents) }),
            el("dt", { text: "Items" }),
            el("dd", { text: items.length ? items.length + " line" + (items.length === 1 ? "" : "s") : "—" }),
          ]),
          el("ol", { class: "track-steps" }, [
            trackStep("Placed", true),
            trackStep("Confirmed", ["Confirmed", "Processing", "Packed", "Shipped", "Out for Delivery", "Delivered"].indexOf(order.status) >= 0),
            trackStep("Shipped", ["Shipped", "Out for Delivery", "Delivered"].indexOf(order.status) >= 0),
            trackStep("Delivered", order.status === "Delivered"),
          ]),
        ]),
      );
    } catch (err) {
      result.replaceChildren(
        emptyState("Order not found", esc(err.message) + " Check the reference and try again."),
      );
    }
  });

  page.append(
    el("div", { class: "wrap narrow" }, [
      el("p", { class: "eyebrow", text: "Order tracking" }),
      el("h1", { class: "page__title", text: "Track your order" }),
      el("p", {
        class: "page__lede",
        text: "Enter the reference from your confirmation — it starts with MX-.",
      }),
      form,
      result,
    ]),
  );

  if (params.get("code")) form.dispatchEvent(new Event("submit"));
  return page;
}

function trackStep(label, done) {
  return el("li", { class: "track-step" + (done ? " is-done" : "") }, [
    el("span", { class: "track-step__dot" }),
    el("span", { text: label }),
  ]);
}

/* ========================== ORDERS ============================ */

export async function renderOrders(ctx) {
  const page = el("div", { class: "page page--orders" });
  page.append(
    el("div", { class: "wrap" }, [
      el("p", { class: "eyebrow", text: "My MATRIXX" }),
      el("h1", { class: "page__title", text: "Orders" }),
      loadingState("Loading your orders"),
    ]),
  );

  if (!store.state.user) {
    const loader = page.querySelector(".state");
    page.replaceChild(
      el("div", { class: "wrap" }, [
        emptyState(
          "Sign in to see your orders",
          "Your order history lives with your MATRIXX account.",
          el("a", { class: "btn btn--gold", href: "/sign-in" }, ["Sign in"]),
        ),
      ]),
      loader,
    );
    return page;
  }

  try {
    const res = await api.myOrders();
    const orders = (res && res.orders) || [];
    const loader = page.querySelector(".state");
    if (!orders.length) {
      page.replaceChild(
        emptyState(
          "No orders yet",
          "When you place an order it appears here with its live status.",
          el("a", { class: "btn btn--gold", href: "/marketplace" }, ["Browse the marketplace"]),
        ),
        loader,
      );
      return page;
    }
    const list = el("div", { class: "order-list" }, orders.map(function (order) {
      return el("a", { class: "order-row", href: "/track?code=" + encodeURIComponent(order.code) }, [
        el("div", {}, [
          el("p", { class: "order-row__code", text: order.code }),
          el("p", { class: "order-row__meta", text: fmtWhen(order.created_at) }),
        ]),
        el("span", { class: "status-pill status--" + slugStatus(order.status), text: order.status }),
        el("span", { class: "order-row__total", text: money(order.total_cents) }),
      ]);
    }));
    page.replaceChild(el("div", { class: "wrap" }, [list]), loader);
  } catch (err) {
    const loader = page.querySelector(".state");
    page.replaceChild(errorState(err.message, function () {
      ctx.navigate("/orders");
    }), loader);
  }

  return page;
}

function slugStatus(status) {
  return String(status || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-");
}

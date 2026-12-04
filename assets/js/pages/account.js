/**
 * MATRIXX GLOBAL — account pages.
 * Sign in, sign up, seller application, profile, settings, subscription,
 * complaints and messages. Where the backend has no capability, the page
 * says so plainly instead of inventing one.
 */

import * as api from "../api.js";
import * as store from "../state.js";
import {
  el, esc, money, fmtWhen, loadingState, emptyState, errorState, toast, icon, titleCase,
} from "../ui.js";

/* ========================== SIGN IN =========================== */

export async function renderSignIn(ctx) {
  const page = el("div", { class: "page page--auth" });
  const errorBox = el("p", { class: "form__error", role: "alert" });

  const email = el("input", { class: "input", id: "si-email", type: "email", required: true, autocomplete: "email" });
  const password = el("input", { class: "input", id: "si-password", type: "password", required: true, autocomplete: "current-password" });

  const form = el("form", { class: "form" }, [
    el("div", { class: "field" }, [
      el("label", { class: "field__label", for: "si-email", text: "Email" }),
      email,
    ]),
    el("div", { class: "field" }, [
      el("label", { class: "field__label", for: "si-password", text: "Password" }),
      password,
    ]),
    errorBox,
    el("button", { class: "btn btn--gold btn--block", type: "submit" }, ["Sign in"]),
  ]);

  form.addEventListener("submit", async function (event) {
    event.preventDefault();
    errorBox.textContent = "";
    const button = form.querySelector("button");
    button.disabled = true;
    button.textContent = "Signing in…";
    try {
      const res = await api.login(email.value.trim(), password.value);
      store.setSession(res);
      toast("Welcome back, " + (res.user.name || res.user.email), "ok");
      ctx.navigate("/profile");
    } catch (err) {
      errorBox.textContent = err.message;
      button.disabled = false;
      button.textContent = "Sign in";
    }
  });

  page.append(
    el("div", { class: "wrap narrow" }, [
      el("p", { class: "eyebrow", text: "My MATRIXX" }),
      el("h1", { class: "page__title", text: "Sign in" }),
      el("p", { class: "page__lede", text: "One account for orders, messages, tracking and seller tools." }),
      form,
      el("p", { class: "auth__alt" }, [
        "New to MATRIXX? ",
        el("a", { class: "link-arrow", href: "/sign-up", text: "Create an account" }),
      ]),
    ]),
  );
  return page;
}

/* ========================== SIGN UP =========================== */

export async function renderSignUp(ctx) {
  const page = el("div", { class: "page page--auth" });
  const errorBox = el("p", { class: "form__error", role: "alert" });

  const name = el("input", { class: "input", id: "su-name", required: true, autocomplete: "name" });
  const email = el("input", { class: "input", id: "su-email", type: "email", required: true, autocomplete: "email" });
  const phone = el("input", { class: "input", id: "su-phone", type: "tel", autocomplete: "tel" });
  const password = el("input", { class: "input", id: "su-password", type: "password", required: true, minlength: "8", autocomplete: "new-password" });

  const form = el("form", { class: "form" }, [
    el("div", { class: "field" }, [
      el("label", { class: "field__label", for: "su-name", text: "Full name" }),
      name,
    ]),
    el("div", { class: "field" }, [
      el("label", { class: "field__label", for: "su-email", text: "Email" }),
      email,
    ]),
    el("div", { class: "field" }, [
      el("label", { class: "field__label", for: "su-phone", text: "Phone (optional)" }),
      phone,
    ]),
    el("div", { class: "field" }, [
      el("label", { class: "field__label", for: "su-password", text: "Password" }),
      password,
      el("p", { class: "field__hint", text: "At least 8 characters." }),
    ]),
    errorBox,
    el("button", { class: "btn btn--gold btn--block", type: "submit" }, ["Create account"]),
  ]);

  form.addEventListener("submit", async function (event) {
    event.preventDefault();
    errorBox.textContent = "";
    const button = form.querySelector("button");
    button.disabled = true;
    button.textContent = "Creating your account…";
    try {
      const res = await api.registerCustomer({
        name: name.value.trim(),
        email: email.value.trim(),
        phone: phone.value.trim() || undefined,
        password: password.value,
      });
      store.setSession(res);
      toast("Your MATRIXX account is ready", "ok");
      ctx.navigate("/profile");
    } catch (err) {
      errorBox.textContent = err.message;
      button.disabled = false;
      button.textContent = "Create account";
    }
  });

  page.append(
    el("div", { class: "wrap narrow" }, [
      el("p", { class: "eyebrow", text: "My MATRIXX" }),
      el("h1", { class: "page__title", text: "Create an account" }),
      el("p", { class: "page__lede", text: "Track orders, keep conversations and save your bag across visits." }),
      form,
      el("p", { class: "auth__alt" }, [
        "Already have an account? ",
        el("a", { class: "link-arrow", href: "/sign-in", text: "Sign in" }),
      ]),
    ]),
  );
  return page;
}

/* ============================ SELL ============================ */

export async function renderSell(ctx) {
  const page = el("div", { class: "page page--sell" });
  const errorBox = el("p", { class: "form__error", role: "alert" });

  const business = el("input", { class: "input", id: "sl-business", required: true });
  const store = el("input", { class: "input", id: "sl-store", required: true });
  const email = el("input", { class: "input", id: "sl-email", type: "email", required: true });
  const phone = el("input", { class: "input", id: "sl-phone", type: "tel" });
  const country = el("input", { class: "input", id: "sl-country" });
  const city = el("input", { class: "input", id: "sl-city" });
  const password = el("input", { class: "input", id: "sl-password", type: "password", required: true, minlength: "8" });

  const form = el("form", { class: "form" }, [
    el("div", { class: "form__row" }, [
      el("div", { class: "field" }, [
        el("label", { class: "field__label", for: "sl-business", text: "Business name" }),
        business,
      ]),
      el("div", { class: "field" }, [
        el("label", { class: "field__label", for: "sl-store", text: "Store name" }),
        store,
      ]),
    ]),
    el("div", { class: "form__row" }, [
      el("div", { class: "field" }, [
        el("label", { class: "field__label", for: "sl-email", text: "Email" }),
        email,
      ]),
      el("div", { class: "field" }, [
        el("label", { class: "field__label", for: "sl-phone", text: "Phone" }),
        phone,
      ]),
    ]),
    el("div", { class: "form__row" }, [
      el("div", { class: "field" }, [
        el("label", { class: "field__label", for: "sl-country", text: "Country" }),
        country,
      ]),
      el("div", { class: "field" }, [
        el("label", { class: "field__label", for: "sl-city", text: "City" }),
        city,
      ]),
    ]),
    el("div", { class: "field" }, [
      el("label", { class: "field__label", for: "sl-password", text: "Password" }),
      password,
      el("p", { class: "field__hint", text: "At least 8 characters. You will use this to sign in to the seller centre." }),
    ]),
    errorBox,
    el("button", { class: "btn btn--gold btn--block", type: "submit" }, ["Submit application"]),
  ]);

  form.addEventListener("submit", async function (event) {
    event.preventDefault();
    errorBox.textContent = "";
    const button = form.querySelector("button");
    button.disabled = true;
    button.textContent = "Submitting…";
    try {
      const res = await api.registerSeller({
        business_name: business.value.trim(),
        store_name: store.value.trim(),
        email: email.value.trim(),
        phone: phone.value.trim() || undefined,
        country: country.value.trim() || undefined,
        city: city.value.trim() || undefined,
        password: password.value,
      });
      store.setSession(res);
      toast("Application received — an administrator reviews every seller", "ok");
      ctx.navigate("/seller");
    } catch (err) {
      errorBox.textContent = err.message;
      button.disabled = false;
      button.textContent = "Submit application";
    }
  });

  page.append(
    el("div", { class: "wrap narrow" }, [
      el("p", { class: "eyebrow", text: "Sell on MATRIXX" }),
      el("h1", { class: "page__title", text: "Open your store" }),
      el("p", {
        class: "page__lede",
        text:
          "Every store is reviewed before it can publish. Your application is recorded in the " +
          "platform audit log, and you can follow its status from the seller centre.",
      }),
      el("ol", { class: "steps" }, [
        el("li", { text: "Submit your business and store details" }),
        el("li", { text: "Complete verification" }),
        el("li", { text: "An administrator reviews the application" }),
        el("li", { text: "Approval unlocks listing and fulfilment tools" }),
      ]),
      form,
    ]),
  );
  return page;
}

/* =========================== PROFILE ========================== */

export async function renderProfile(ctx) {
  const page = el("div", { class: "page page--profile" });
  const user = store.state.user;

  if (!user) {
    page.append(
      el("div", { class: "wrap" }, [
        emptyState(
          "Sign in to continue",
          "Your MATRIXX account holds your orders, messages and saved details.",
          el("a", { class: "btn btn--gold", href: "/sign-in" }, ["Sign in"]),
        ),
      ]),
    );
    return page;
  }

  const cards = el("div", { class: "profile-grid" }, [
    profileCard("Orders", "Track and review every order you have placed.", "/orders"),
    profileCard("Messages", "Conversations with sellers about your orders and listings.", "/messages"),
    profileCard("Your bag", "Items reserved for your next checkout.", "/cart"),
    profileCard("Settings", "Security and account details.", "/settings"),
  ]);

  page.append(
    el("div", { class: "wrap" }, [
      el("p", { class: "eyebrow", text: "My MATRIXX" }),
      el("h1", { class: "page__title", text: "Hello, " + (user.name || user.email) }),
      el("p", { class: "page__lede", text: "Signed in as " + user.email + " · role: " + titleCase(user.role) }),
      user.vendor_status
        ? el("div", { class: "channel-note" }, [
            el("p", {
              html:
                "Your store <strong>" + esc(user.store_name || "") + "</strong> is currently <strong>" +
                esc(user.vendor_status) + "</strong>. " +
                (user.vendor_status === "Approved"
                  ? "You can publish listings and fulfil orders."
                  : "You can publish once an administrator approves it."),
            }),
          ])
        : null,
      cards,
      el("div", { class: "profile__actions" }, [
        el("button", {
          class: "btn btn--quiet",
          type: "button",
          onClick: async function () {
            await api.logout();
            store.clearSession();
            toast("Signed out");
            ctx.navigate("/");
          },
        }, ["Sign out"]),
      ]),
    ]),
  );
  return page;
}

function profileCard(title, body, href) {
  return el("a", { class: "profile-card", href: href }, [
    el("h3", { text: title }),
    el("p", { text: body }),
    el("span", { class: "profile-card__cta", text: "Open" }),
  ]);
}

/* ========================== SETTINGS ========================== */

export async function renderSettings(ctx) {
  const page = el("div", { class: "page page--settings" });
  const user = store.state.user;

  if (!user) {
    page.append(
      el("div", { class: "wrap" }, [
        emptyState("Sign in to manage your account", "", el("a", { class: "btn btn--gold", href: "/sign-in" }, ["Sign in"])),
      ]),
    );
    return page;
  }

  page.append(
    el("div", { class: "wrap narrow" }, [
      el("p", { class: "eyebrow", text: "Account" }),
      el("h1", { class: "page__title", text: "Settings" }),
      el("div", { class: "settings-block" }, [
        el("h2", { text: "Profile" }),
        el("dl", { class: "product__facts" }, [
          el("dt", { text: "Name" }),
          el("dd", { text: user.name || "—" }),
          el("dt", { text: "Email" }),
          el("dd", { text: user.email }),
          el("dt", { text: "Role" }),
          el("dd", { text: titleCase(user.role) }),
        ]),
      ]),
      el("div", { class: "settings-block" }, [
        el("h2", { text: "Appearance" }),
        el("p", { text: "MATRIXX ships in a night shade with an optional day shade." }),
        el("button", {
          class: "btn btn--outline",
          type: "button",
          onClick: function () {
            store.toggleTheme();
          },
        }, [store.state.theme === "night" ? "Switch to day shade" : "Switch to night shade"]),
      ]),
      el("div", { class: "settings-block" }, [
        el("h2", { text: "Security" }),
        el("p", {
          text:
            "Sessions are held on the server and can be ended at any time by signing out. " +
            "Multi-factor authentication and passkeys are not enabled on this deployment yet.",
        }),
        el("button", {
          class: "btn btn--quiet",
          type: "button",
          onClick: async function () {
            await api.logout();
            store.clearSession();
            toast("Signed out");
            ctx.navigate("/");
          },
        }, ["Sign out of this device"]),
      ]),
    ]),
  );
  return page;
}

/* ======================== SUBSCRIPTION ======================== */

export async function renderSubscription(ctx) {
  const page = el("div", { class: "page page--subscription" });
  page.append(
    el("div", { class: "wrap narrow" }, [
      el("p", { class: "eyebrow", text: "Plans" }),
      el("h1", { class: "page__title", text: "Subscriptions" }),
      emptyState(
        "No packages are published on this deployment",
        "Package names, limits and pricing have not been configured by the platform owner, so " +
          "nothing is advertised here. When packages are published they will be listed on this " +
          "page and enforced by the entitlement service.",
      ),
      el("div", { class: "channel-note" }, [
        el("p", {
          html:
            "Plan naming is still being reconciled across the platform. We do not publish a plan " +
            "that the backend cannot enforce, and we do not invent prices.",
        }),
      ]),
    ]),
  );
  return page;
}

/* ========================= COMPLAINTS ========================= */

export async function renderComplaints(ctx) {
  const page = el("div", { class: "page page--complaints" });
  page.append(
    el("div", { class: "wrap narrow" }, [
      el("p", { class: "eyebrow", text: "Support" }),
      el("h1", { class: "page__title", text: "Complaints" }),
      emptyState(
        "Complaints are not yet available as a self-service form",
        "Until the complaints workflow is released, raise any issue with a seller through " +
          "Messages and the platform team will handle it there.",
        el("a", { class: "btn btn--gold", href: "/messages" }, ["Open messages"]),
      ),
    ]),
  );
  return page;
}

/* ========================== MESSAGES ========================== */

export async function renderMessages(ctx) {
  const page = el("div", { class: "page page--messages" });
  const user = store.state.user;

  if (!user) {
    page.append(
      el("div", { class: "wrap" }, [
        emptyState(
          "Sign in to read your messages",
          "Conversations are kept with your MATRIXX account.",
          el("a", { class: "btn btn--gold", href: "/sign-in" }, ["Sign in"]),
        ),
      ]),
    );
    return page;
  }

  const holder = el("div", { class: "wrap" }, [loadingState("Loading messages")]);
  page.append(holder);

  try {
    const res = await api.myThreads();
    const threads = (res && res.threads) || [];
    const loader = holder.querySelector(".state");
    if (!threads.length) {
      holder.replaceChild(
        emptyState(
          "No conversations yet",
          "Open a product or order and ask a seller a question to start a thread.",
        ),
        loader,
      );
      return page;
    }

    const list = el("div", { class: "thread-list" }, threads.map(function (thread) {
      return el("button", {
        class: "thread-row",
        type: "button",
        onClick: function () {
          openThread(ctx, thread.id);
        },
      }, [
        el("div", {}, [
          el("p", { class: "thread-row__title", text: thread.context_label || thread.context || "Conversation" }),
          el("p", { class: "thread-row__meta", text: fmtWhen(thread.last_message_at) }),
        ]),
        el("span", { class: "thread-row__count", text: String(thread.message_count || 0) }),
      ]);
    }));
    holder.replaceChild(list, loader);
  } catch (err) {
    const loader = holder.querySelector(".state");
    holder.replaceChild(errorState(err.message), loader);
  }

  return page;
}

async function openThread(ctx, id) {
  const { openSheet, closeSheet } = await import("../ui.js");
  const body = el("div", { class: "thread-sheet" }, [loadingState("Loading conversation")]);
  openSheet("Conversation", body);
  try {
    const res = await api.getThread(id);
    const thread = (res && res.thread) || {};
    const messages = (res && res.messages) || [];
    const list = el(
      "ol",
      { class: "messages" },
      messages.map(function (m) {
        return el("li", { class: "message message--" + m.sender_role }, [
          el("span", { class: "message__role", text: m.sender_role === "seller" ? "Seller" : "You" }),
          el("p", { class: "message__body", text: m.body }),
          el("span", { class: "message__time", text: fmtWhen(m.created_at) }),
        ]);
      }),
    );
    const replyInput = el("textarea", { class: "input", rows: "3", maxlength: "2000", "aria-label": "Reply" });
    const replyForm = el("form", { class: "reply-form" }, [
      replyInput,
      el("button", { class: "btn btn--gold btn--sm", type: "submit" }, ["Send reply"]),
    ]);
    replyForm.addEventListener("submit", async function (event) {
      event.preventDefault();
      const text = replyInput.value.trim();
      if (!text) return;
      try {
        await api.replyToThread(id, { body: text });
        replyInput.value = "";
        closeSheet();
        ctx.navigate("/messages");
      } catch (err) {
        toast(esc(err.message), "error");
      }
    });
    body.replaceChildren(list, replyForm);
  } catch (err) {
    body.replaceChildren(errorState(err.message));
  }
}

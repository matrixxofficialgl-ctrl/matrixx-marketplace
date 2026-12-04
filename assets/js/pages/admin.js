/**
 * MATRIXX GLOBAL — admin portal.
 * The server enforces every admin action; the gate below is presentation
 * only and never grants access on its own.
 */

import * as api from "../api.js";
import * as store from "../state.js";
import {
  el, esc, money, fmtWhen, loadingState, emptyState, errorState, toast, titleCase,
} from "../ui.js";

const VENDOR_STATUSES = [
  "Submitted",
  "Under Review",
  "Additional Information Required",
  "Resubmitted",
  "Approved",
  "Rejected",
  "Suspended",
  "Closed",
];

const ORDER_STATUSES = [
  "Placed",
  "Confirmed",
  "Processing",
  "Packed",
  "Shipped",
  "Out for Delivery",
  "Delivered",
  "Cancelled",
];

function slug(value) {
  return String(value || "").toLowerCase().replace(/[^a-z0-9]+/g, "-");
}

export async function renderAdmin(ctx) {
  const page = el("div", { class: "page page--admin" });
  const user = store.state.user;

  if (!user || user.role !== "admin") {
    page.append(
      el("div", { class: "wrap" }, [
        emptyState(
          "Administrator access required",
          "Sign in with an administrator account to open the control centre. Access is enforced by the server.",
          el("a", { class: "btn btn--gold", href: "/sign-in" }, ["Sign in"]),
        ),
      ]),
    );
    return page;
  }

  page.append(
    el("div", { class: "wrap" }, [
      el("p", { class: "eyebrow", text: "Control centre" }),
      el("h1", { class: "page__title", text: "Platform administration" }),
      el("div", { class: "admin-toolbar" }, [
        el("button", { class: "btn btn--outline", type: "button", id: "admin-refresh" }, ["Refresh"]),
        el("button", { class: "btn btn--gold", type: "button", id: "admin-sync" }, ["Sync store catalogue"]),
        el("span", { class: "muted", id: "admin-sync-status", text: "" }),
      ]),
      loadingState("Loading platform data"),
    ]),
  );

  const holder = el("div", { class: "wrap" });
  page.append(holder);

  const refresh = async function () {
    try {
      const [overviewRes, vendorsRes, productsRes, settingsRes, payoutsRes] = await Promise.all([
        api.adminOverview(),
        api.adminVendors(),
        api.adminProducts(),
        api.adminSettings().catch(function () {
          return null;
        }),
        api.adminPayouts().catch(function () {
          return null;
        }),
      ]);

      const overview = (overviewRes && overviewRes.counts) || {};
      const vendors = (vendorsRes && vendorsRes.vendors) || [];
      const products = (productsRes && productsRes.products) || [];
      const settings = (settingsRes && (settingsRes.settings || settingsRes)) || {};
      const payouts = payoutsRes || {};

      const stats = el("div", { class: "stat-grid" }, [
        stat("Vendors", overview.vendors_total, overview.vendors_by_status),
        stat("Products", overview.products_total, overview.products_by_status),
        stat("Orders", overview.orders_total, overview.orders_by_status),
        stat("Customers", overview.customers_total, overview.customers_by_status),
      ]);

      const vendorRows = vendors.map(function (v) {
        const select = el(
          "select",
          {
            class: "input input--sm",
            "aria-label": "Status for " + v.store_name,
            onChange: async function (e) {
              const status = e.target.value;
              if (status === v.status) return;
              try {
                await api.setVendorStatus(v.id, status);
                toast("Store " + v.store_name + " is now " + status, "ok");
                refresh();
              } catch (err) {
                toast(esc(err.message), "error");
                e.target.value = v.status;
              }
            },
          },
          VENDOR_STATUSES.map(function (status) {
            return el("option", { value: status, text: status, selected: status === v.status });
          }),
        );
        return el("tr", {}, [
          el("td", {}, [
            el("p", { class: "cell-title", text: v.store_name }),
            el("p", { class: "muted", text: v.business_name || "" }),
          ]),
          el("td", { text: v.email || "—" }),
          el("td", { text: [v.city, v.country].filter(Boolean).join(", ") || "—" }),
          el("td", {}, [el("span", { class: "status-pill status--" + slug(v.status), text: v.status })]),
          el("td", {}, [select]),
        ]);
      });

      const pending = products.filter(function (p) {
        return p.status === "Pending Confirmation";
      });

      const productRows = products.map(function (p) {
        const actions = el("div", { class: "row-actions" });
        if (p.status === "Pending Confirmation") {
          actions.append(
            el("button", {
              class: "btn btn--gold btn--sm",
              type: "button",
              onClick: async function () {
                try {
                  await api.moderateProduct(p.id, { action: "confirm" });
                  toast("Listing confirmed and published", "ok");
                  refresh();
                } catch (err) {
                  toast(esc(err.message), "error");
                }
              },
            }, ["Confirm"]),
            el("button", {
              class: "btn btn--quiet btn--sm",
              type: "button",
              onClick: async function () {
                const note = window.prompt("Send back with a note for the seller:");
                if (!note) return;
                try {
                  await api.moderateProduct(p.id, { action: "request_changes", review_note: note });
                  toast("Sent back to the seller", "ok");
                  refresh();
                } catch (err) {
                  toast(esc(err.message), "error");
                }
              },
            }, ["Send back"]),
          );
        } else {
          actions.append(el("span", { class: "muted", text: "—" }));
        }
        return el("tr", {}, [
          el("td", {}, [
            el("p", { class: "cell-title", text: p.title }),
            el("p", { class: "muted", text: p.sku || "" }),
          ]),
          el("td", { text: p.category || "—" }),
          el("td", { text: money(p.price_cents) }),
          el("td", {}, [el("span", { class: "status-pill status--" + slug(p.status), text: p.status })]),
          el("td", {}, [actions]),
        ]);
      });

      const settingsForm = el("form", { class: "form form--inline" }, [
        el("div", { class: "field" }, [
          el("label", { class: "field__label", for: "ad-commission", text: "Commission %" }),
          el("input", {
            class: "input",
            id: "ad-commission",
            type: "number",
            step: "0.01",
            min: "0",
            name: "commission_percent",
            value: settings.commission_percent === null || settings.commission_percent === undefined ? "" : settings.commission_percent,
          }),
        ]),
        el("div", { class: "field" }, [
          el("label", { class: "field__label", for: "ad-payout", text: "Payout cycle" }),
          el("input", {
            class: "input",
            id: "ad-payout",
            name: "payout_cycle",
            value: settings.payout_cycle || "",
          }),
        ]),
        el("div", { class: "field" }, [
          el("label", { class: "field__label", for: "ad-payment", text: "Payment method" }),
          el("input", {
            class: "input",
            id: "ad-payment",
            name: "payment_method",
            value: settings.payment_method || "",
            placeholder: "Not configured",
          }),
        ]),
        el("button", { class: "btn btn--gold", type: "submit" }, ["Save settings"]),
      ]);
      settingsForm.addEventListener("submit", async function (event) {
        event.preventDefault();
        const data = new FormData(settingsForm);
        const body = {
          commission_percent: data.get("commission_percent") === "" ? null : Number(data.get("commission_percent")),
          payout_cycle: data.get("payout_cycle") || null,
          payment_method: data.get("payment_method") || null,
        };
        try {
          await api.setAdminSettings(body);
          toast("Settings saved", "ok");
          refresh();
        } catch (err) {
          toast(esc(err.message), "error");
        }
      });

      const panels = el("div", { class: "admin-panels" }, [
        el("section", { class: "admin-panel" }, [
          el("h2", { text: "Stores" }),
          el("div", { class: "table-wrap" }, [
            el("table", { class: "table" }, [
              el("thead", {}, [el("tr", {}, [
                el("th", { text: "Store" }),
                el("th", { text: "Email" }),
                el("th", { text: "Location" }),
                el("th", { text: "Status" }),
                el("th", { text: "Change" }),
              ])]),
              el("tbody", {}, vendorRows),
            ]),
          ]),
        ]),
        el("section", { class: "admin-panel" }, [
          el("h2", { text: "Listings" }),
          pending.length
            ? el("p", { class: "channel-note channel-note--inline" }, [
                el("p", { text: pending.length + " listing" + (pending.length === 1 ? "" : "s") + " waiting for review." }),
              ])
            : null,
          el("div", { class: "table-wrap" }, [
            el("table", { class: "table" }, [
              el("thead", {}, [el("tr", {}, [
                el("th", { text: "Listing" }),
                el("th", { text: "Category" }),
                el("th", { text: "Price" }),
                el("th", { text: "Status" }),
                el("th", { text: "Review" }),
              ])]),
              el("tbody", {}, productRows),
            ]),
          ]),
        ]),
        el("section", { class: "admin-panel" }, [
          el("h2", { text: "Commercial settings" }),
          el("p", { class: "muted", text: "Nothing here is hard-coded. Until these are set, checkout records orders without taking a charge." }),
          settingsForm,
        ]),
        el("section", { class: "admin-panel" }, [
          el("h2", { text: "Payouts" }),
          payouts && payouts.payouts && payouts.payouts.length
            ? el("div", { class: "table-wrap" }, [
                el("table", { class: "table" }, [
                  el("thead", {}, [el("tr", {}, [
                    el("th", { text: "Reference" }),
                    el("th", { text: "Amount" }),
                    el("th", { text: "Status" }),
                  ])]),
                  el("tbody", {}, payouts.payouts.map(function (p) {
                    return el("tr", {}, [
                      el("td", { class: "mono", text: p.reference || p.id || "—" }),
                      el("td", { text: money(p.amount_cents) }),
                      el("td", { text: p.status || "—" }),
                    ]);
                  })),
                ]),
              ])
            : el("p", { class: "muted", text: "No payouts have been generated. Payout records appear once a payout cycle is configured and orders are delivered." }),
        ]),
      ]);

      const loader = holder.parentElement.querySelector(".state");
      const target = loader ? loader.parentElement : holder;
      const block = el("div", {}, [stats, panels]);
      if (loader) target.replaceChild(block, loader);
      else holder.replaceChildren(block);

      const refreshBtn = page.querySelector("#admin-refresh");
      if (refreshBtn) refreshBtn.addEventListener("click", refresh);
      const syncBtn = page.querySelector("#admin-sync");
      const syncStatus = page.querySelector("#admin-sync-status");
      if (syncBtn) {
        syncBtn.addEventListener("click", async function () {
          syncBtn.disabled = true;
          if (syncStatus) syncStatus.textContent = "Syncing…";
          try {
            const res = await api.syncStorefront();
            const sync = (res && res.sync) || {};
            if (syncStatus) {
              syncStatus.textContent =
                "Synced " + (sync.products_upserted || 0) + " products (" + (sync.status || "done") + ").";
            }
            toast("Catalogue sync finished", "ok");
          } catch (err) {
            if (syncStatus) syncStatus.textContent = "";
            toast(esc(err.message), "error");
          }
          syncBtn.disabled = false;
        });
      }
    } catch (err) {
      const loader = holder.parentElement.querySelector(".state");
      const target = loader ? loader.parentElement : holder;
      const block = errorState(err.message, refresh);
      if (loader) target.replaceChild(block, loader);
      else holder.replaceChildren(block);
    }
  };

  await refresh();
  return page;
}

function stat(label, value, breakdown) {
  const node = el("div", { class: "stat" }, [
    el("p", { class: "stat__label", text: label }),
    el("p", { class: "stat__value", text: String(value === undefined || value === null ? "—" : value) }),
  ]);
  if (breakdown && Object.keys(breakdown).length) {
    node.append(
      el("div", { class: "status-chips" }, Object.keys(breakdown).map(function (key) {
        return el("span", { class: "status-pill status--" + slug(key), text: key + " · " + breakdown[key] });
      })),
    );
  }
  return node;
}

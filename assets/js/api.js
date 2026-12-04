/**
 * MATRIXX GLOBAL — API client.
 * Base URL resolution, bearer auth, idempotency and error shaping live here.
 */

import { API_CANDIDATES, API_BASE_KEY } from "./config.js";

let apiBase = localStorage.getItem(API_BASE_KEY) || "";
let resolving = null;

export class ApiError extends Error {
  constructor(message, opts = {}) {
    super(message);
    this.name = "ApiError";
    this.status = opts.status || 0;
    this.code = opts.code || "error";
    this.payload = opts.payload || null;
  }
}

export function getApiBase() {
  return apiBase;
}

function urlFor(base, path) {
  return base === "same-origin" ? path : base + path;
}

/**
 * Probe candidate hosts once and keep the first that answers /health with a
 * JSON body. A same-origin probe that returns the SPA shell is rejected, so
 * a static host without the proxy falls through to a direct worker host.
 */
export async function resolveApiBase() {
  if (apiBase) return apiBase;
  if (resolving) return resolving;
  resolving = (async () => {
    for (const candidate of API_CANDIDATES) {
      try {
        const res = await fetch(urlFor(candidate, "/health"), {
          headers: { accept: "application/json" },
          signal: AbortSignal.timeout(6000),
        });
        if (!res.ok) continue;
        const type = res.headers.get("content-type") || "";
        if (!type.includes("application/json")) continue;
        const data = await res.json();
        if (!data || !data.service) continue;
        apiBase = candidate;
        localStorage.setItem(API_BASE_KEY, candidate);
        return candidate;
      } catch (e) {
        /* try the next candidate */
      }
    }
    resolving = null;
    throw new ApiError("The MATRIXX API could not be reached.", { code: "api_unreachable" });
  })();
  return resolving;
}

function authHeaders() {
  const token = localStorage.getItem("matrixx.token");
  return token ? { authorization: "Bearer " + token } : {};
}

export async function api(path, options = {}) {
  const opt = options || {};
  const method = opt.method || "GET";
  const body = opt.body;
  const headers = opt.headers || {};
  const idempotencyKey = opt.idempotencyKey;
  const timeout = opt.timeout || 15000;
  const auth = opt.auth !== false;

  const base = await resolveApiBase();
  const init = {
    method: method,
    headers: {
      accept: "application/json",
      ...(body !== undefined ? { "content-type": "application/json" } : {}),
      ...(auth ? authHeaders() : {}),
      ...headers,
    },
    signal: AbortSignal.timeout(timeout),
  };
  if (body !== undefined) init.body = JSON.stringify(body);
  if (idempotencyKey) init.headers["idempotency-key"] = idempotencyKey;

  let res;
  try {
    res = await fetch(urlFor(base, path), init);
  } catch (e) {
    throw new ApiError("Network request failed. Check your connection.", { code: "network" });
  }

  const text = await res.text();
  let payload = null;
  if (text) {
    try {
      payload = JSON.parse(text);
    } catch (e) {
      payload = { raw: text };
    }
  }

  if (!res.ok) {
    const message = (payload && (payload.message || payload.error)) || "Request failed (" + res.status + ").";
    throw new ApiError(message, {
      status: res.status,
      code: (payload && payload.error) || "http_error",
      payload: payload,
    });
  }
  return payload;
}

/* ---------------- catalogue ---------------- */

export function qs(params) {
  const usable = Object.entries(params || {}).filter(function (entry) {
    const v = entry[1];
    return v !== undefined && v !== null && v !== "" && v !== false;
  });
  if (!usable.length) return "";
  return (
    "?" +
    usable
      .map(function (e) {
        return encodeURIComponent(e[0]) + "=" + encodeURIComponent(e[1]);
      })
      .join("&")
  );
}

/** MATRIXX Store catalogue. Backend supports mart, winning, q, sort,
 *  min_price, max_price, availability, limit and offset. */
export function listStoreProducts(params) {
  return api("/api/shopify-products" + qs(params));
}

export function getStoreProduct(handle) {
  return api("/api/shopify-products/" + encodeURIComponent(handle));
}

/** MATRIXX-native marketplace listings — the only items the order API transacts. */
export function listMarketplaceProducts(params) {
  return api("/api/products" + qs(params));
}

export function getMarketplaceProduct(id) {
  return api("/api/products/" + encodeURIComponent(id));
}

export function listCategories() {
  return api("/api/categories");
}

export function listVendors() {
  return api("/api/vendors");
}

export function getCheckoutConfig() {
  return api("/api/checkout/config");
}

/* ---------------- identity ---------------- */

export function registerCustomer(body) {
  return api("/api/auth/register", { method: "POST", body: body, auth: false });
}

export function registerSeller(body) {
  return api("/api/auth/register-seller", { method: "POST", body: body, auth: false });
}

export function applyForStore(body) {
  return api("/api/vendors", { method: "POST", body: body, auth: false });
}

export function login(email, password) {
  return api("/api/auth/login", { method: "POST", body: { email: email, password: password }, auth: false });
}

export function logout() {
  return api("/api/auth/logout", { method: "POST" }).catch(function () {
    return null;
  });
}

export function me() {
  return api("/api/auth/me");
}

/* ---------------- commerce ---------------- */

export function createOrder(body, idempotencyKey) {
  return api("/api/orders", { method: "POST", body: body, idempotencyKey: idempotencyKey });
}

export function myOrders() {
  return api("/api/orders/mine");
}

export function sellerOrders() {
  return api("/api/orders/seller");
}

export function trackOrder(code) {
  return api("/api/orders/" + encodeURIComponent(code));
}

export function shipOrder(code) {
  return api("/api/orders/" + encodeURIComponent(code) + "/ship", { method: "POST" });
}

/* ---------------- seller centre ---------------- */

export function myProducts() {
  return api("/api/products/mine");
}

export function createProduct(body) {
  return api("/api/products", { method: "POST", body: body });
}

export function updateProduct(id, body) {
  return api("/api/products/" + encodeURIComponent(id), { method: "PATCH", body: body });
}

export function sellerSummary() {
  return api("/api/seller");
}

/* ---------------- messages ---------------- */

export function myThreads() {
  return api("/api/messages/mine");
}

export function createThread(body) {
  return api("/api/messages/threads", { method: "POST", body: body });
}

export function getThread(id) {
  return api("/api/messages/threads/" + encodeURIComponent(id));
}

export function replyToThread(id, body) {
  return api("/api/messages/threads/" + encodeURIComponent(id) + "/reply", { method: "POST", body: body });
}

/* ---------------- admin ---------------- */

export function adminOverview() {
  return api("/api/admin/overview");
}

export function adminVendors() {
  return api("/api/admin/vendors");
}

export function setVendorStatus(id, status) {
  return api("/api/vendors/" + encodeURIComponent(id), { method: "PATCH", body: { status: status } });
}

export function adminProducts() {
  return api("/api/admin/products");
}

export function moderateProduct(id, body) {
  return api("/api/admin/products/" + encodeURIComponent(id), { method: "PATCH", body: body });
}

export function adminSettings() {
  return api("/api/admin/settings");
}

export function setAdminSettings(body) {
  return api("/api/admin/settings", { method: "PATCH", body: body });
}

export function adminPayouts() {
  return api("/api/admin/payouts");
}

export function syncStorefront() {
  return api("/api/admin/sync-shopify", { method: "POST" });
}

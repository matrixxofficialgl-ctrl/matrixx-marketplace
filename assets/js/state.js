/**
 * MATRIXX GLOBAL — application state.
 * Session, bag and theme, persisted to localStorage.
 */

import * as api from "./api.js";

const TOKEN_KEY = "matrixx.token";
const USER_KEY = "matrixx.user";
const BAG_KEY = "matrixx.bag";
const THEME_KEY = "matrixx.theme";

const listeners = new Set();

export const state = {
  user: null,
  bag: readBag(),
  theme: localStorage.getItem(THEME_KEY) || "night",
  ready: false,
};

function emit() {
  for (const fn of listeners) fn(state);
}

export function subscribe(fn) {
  listeners.add(fn);
  fn(state);
  return function () {
    listeners.delete(fn);
  };
}

/* ---------------- session ---------------- */

export function setSession(payload) {
  if (payload && payload.token) localStorage.setItem(TOKEN_KEY, payload.token);
  if (payload && payload.user) localStorage.setItem(USER_KEY, JSON.stringify(payload.user));
  state.user = payload && payload.user ? payload.user : null;
  emit();
}

export function clearSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  state.user = null;
  emit();
}

export function hasToken() {
  return !!localStorage.getItem(TOKEN_KEY);
}

/** Re-read the server-side session; a stored token alone is not the truth. */
export async function refreshSession() {
  if (!hasToken()) {
    state.user = null;
    emit();
    return null;
  }
  try {
    const res = await api.me();
    const user = (res && res.user) || null;
    if (user) localStorage.setItem(USER_KEY, JSON.stringify(user));
    state.user = user;
    emit();
    return user;
  } catch (err) {
    if (err && err.status === 401) clearSession();
    return state.user;
  }
}

/* ---------------- bag ---------------- */

/**
 * The bag holds MATRIXX-native marketplace listings — the only items the
 * MATRIXX order API can transact. Store-catalogue items are completed at the
 * store itself and never enter the MATRIXX checkout.
 */
function readBag() {
  try {
    const raw = JSON.parse(localStorage.getItem(BAG_KEY) || "[]");
    return Array.isArray(raw) ? raw : [];
  } catch (e) {
    return [];
  }
}

function writeBag(items) {
  localStorage.setItem(BAG_KEY, JSON.stringify(items));
  state.bag = items;
  emit();
}

export function bagCount() {
  return state.bag.reduce(function (n, item) {
    return n + item.quantity;
  }, 0);
}

export function bagSubtotal() {
  return state.bag.reduce(function (n, item) {
    return n + item.price_cents * item.quantity;
  }, 0);
}

export function addToBag(item) {
  const items = readBag();
  const existing = items.find(function (i) {
    return i.id === item.id;
  });
  if (existing) {
    existing.quantity = Math.min(99, existing.quantity + (item.quantity || 1));
  } else {
    items.push(Object.assign({}, item, { quantity: Math.max(1, item.quantity || 1) }));
  }
  writeBag(items);
}

export function setBagQuantity(id, quantity) {
  const items = readBag()
    .map(function (i) {
      return i.id === id ? Object.assign({}, i, { quantity: Math.max(0, Math.min(99, quantity)) }) : i;
    })
    .filter(function (i) {
      return i.quantity > 0;
    });
  writeBag(items);
}

export function removeFromBag(id) {
  writeBag(
    readBag().filter(function (i) {
      return i.id !== id;
    }),
  );
}

export function clearBag() {
  writeBag([]);
}

/* ---------------- theme ---------------- */

export function setTheme(theme) {
  state.theme = theme;
  localStorage.setItem(THEME_KEY, theme);
  document.documentElement.setAttribute("data-theme", theme);
  emit();
}

export function toggleTheme() {
  setTheme(state.theme === "night" ? "day" : "night");
}

export function applyStoredTheme() {
  document.documentElement.setAttribute("data-theme", state.theme);
}

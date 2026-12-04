const UPSTREAM = "https://matrixx-marketplace-api-staging.matrixxglobalstaging.workers.dev";

/**
 * Same-origin proxy to the central MATRIXX API.
 *
 * The storefront calls /api/* on its own origin, so the browser never
 * makes a cross-origin request and the API CORS allow-list never becomes
 * a hard constraint on where the storefront can be hosted. The proxy
 * forwards method, headers and body untouched and returns the upstream
 * status and payload as-is.
 */
export async function onRequest(context) {
  const { request } = context;
  const url = new URL(request.url);
  const headers = new Headers();
  for (const key of ["authorization", "content-type", "accept", "idempotency-key", "x-admin-token"]) {
    const value = request.headers.get(key);
    if (value) headers.set(key, value);
  }
  const init = { method: request.method, headers: headers };
  if (request.method !== "GET" && request.method !== "HEAD") {
    init.body = await request.arrayBuffer();
  }
  const upstream = await fetch(UPSTREAM + url.pathname + url.search, init);
  const out = new Headers();
  const type = upstream.headers.get("content-type");
  if (type) out.set("content-type", type);
  out.set("cache-control", "no-store");
  return new Response(upstream.body, { status: upstream.status, headers: out });
}

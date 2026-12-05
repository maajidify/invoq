function unavailable(message) {
  return Response.json({ error: { code: "backend_unavailable", message } }, {
    status: 503,
    headers: { "Cache-Control": "no-store" },
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const { pathname } = url;
    if (pathname === "/sign-in") return env.ASSETS.fetch(new Request(new URL("/", url), request));
    if (!(pathname.startsWith("/api/") || pathname.startsWith("/portal/") ||
          pathname === "/healthz" || pathname === "/openapi.json")) {
      return env.ASSETS.fetch(request);
    }
    if (!env.API_ORIGIN) return unavailable("The Invoq billing API is awaiting deployment.");

    const target = new URL(env.API_ORIGIN);
    target.pathname = pathname;
    target.search = url.search;
    const headers = new Headers();
    for (const name of ["accept", "content-type"]) {
      if (request.headers.has(name)) headers.set(name, request.headers.get(name));
    }
    if (pathname === "/api/webhooks/stripe" && request.headers.has("stripe-signature")) {
      headers.set("stripe-signature", request.headers.get("stripe-signature"));
    }
    const cookies = (request.headers.get("cookie") || "").split(/;\s*/).filter(cookie =>
      cookie.startsWith("__Host-invoq_session=") || cookie.startsWith("__Host-invoq_oauth="));
    if (cookies.length) headers.set("cookie", cookies.join("; "));
    if (request.headers.get("X-Invoq-Request") === "1") headers.set("X-Invoq-Request", "1");
    try {
      const response = await fetch(target, {
        method: request.method, body: request.body, headers, redirect: "manual",
        cache: "no-store",
      });
      const result = new Response(response.body, response);
      result.headers.set("Cache-Control", "no-store");
      if (result.headers.has("location")) {
        const next = new URL(result.headers.get("location"), target);
        if (next.origin === target.origin) result.headers.set("location", url.origin + next.pathname + next.search);
      }
      return result;
    } catch {
      return unavailable("The billing API could not be reached. Please try again shortly.");
    }
  },
};

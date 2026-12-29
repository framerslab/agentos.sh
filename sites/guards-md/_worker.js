// Cloudflare Pages Advanced Mode Worker for guards.md and www.guards.md:
// - GET/HEAD /*?go-get=1: serves Go module vanity import metadata (<meta name="go-import">) for `go get guards.md`
//   and subpackages such as `go install guards.md/cmd/guards-md@latest`.
// - POST /api/event: proxies first-party cookieless Plausible aggregate counts to https://analytics.manic.agency/api/event
//   (zero cookies, zero third-party trackers, 4 KB body cap, bounded scalar props, honors Sec-GPC: 1 and DNT: 1).
// - All other routes: served directly from Cloudflare Pages static assets (env.ASSETS) with strict 'self' _headers.

const MAX_EVENT_BODY_BYTES = 4096;

const GO_VANITY_HTML = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>guards.md Go module</title>
  <meta name="go-import" content="guards.md git https://github.com/framerslab/guards.md" />
  <meta name="go-source" content="guards.md https://github.com/framerslab/guards.md https://github.com/framerslab/guards.md/tree/main{/dir} https://github.com/framerslab/guards.md/blob/main{/dir}/{file}#L{line}" />
</head>
<body>
  <p>Go module <code>guards.md</code>: <a href="https://pkg.go.dev/guards.md">pkg.go.dev/guards.md</a> · <a href="https://github.com/framerslab/guards.md">github.com/framerslab/guards.md</a></p>
</body>
</html>
`;

function hasPrivacyHeader(request) {
  return request.headers.get('Sec-GPC') === '1' || request.headers.get('DNT') === '1';
}

function sanitizeEventProps(rawProps) {
  if (!rawProps || typeof rawProps !== 'object' || Array.isArray(rawProps)) {
    return undefined;
  }
  const clean = {};
  let count = 0;
  for (const [k, v] of Object.entries(rawProps)) {
    if (count >= 8) break;
    if (!/^[a-zA-Z0-9_.-]{1,40}$/.test(k)) continue;
    if (typeof v === 'string') {
      clean[k] = v.slice(0, 120);
      count += 1;
    } else if (typeof v === 'number' && Number.isFinite(v)) {
      clean[k] = v;
      count += 1;
    } else if (typeof v === 'boolean') {
      clean[k] = v;
      count += 1;
    }
  }
  return count > 0 ? clean : undefined;
}

async function handlePlausibleEvent(request, env) {
  if (hasPrivacyHeader(request)) {
    return new Response(null, { status: 204 });
  }

  const declaredLen = Number(request.headers.get('Content-Length') || '0');
  if (declaredLen > MAX_EVENT_BODY_BYTES) {
    return new Response(null, { status: 413 });
  }

  let rawText = '';
  try {
    rawText = await request.text();
  } catch {
    return new Response(null, { status: 400 });
  }
  if (!rawText || rawText.length > MAX_EVENT_BODY_BYTES) {
    return new Response(null, { status: rawText.length > MAX_EVENT_BODY_BYTES ? 413 : 400 });
  }

  let payload;
  try {
    payload = JSON.parse(rawText);
  } catch {
    return new Response(null, { status: 400 });
  }

  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return new Response(null, { status: 400 });
  }

  const domain =
    (env && env.GUARDS_PLAUSIBLE_DOMAIN ? String(env.GUARDS_PLAUSIBLE_DOMAIN).trim() : '') ||
    'guards.md';
  let cleanUrl = 'https://www.guards.md/';
  try {
    const parsed = new URL(String(payload.u || 'https://www.guards.md/'));
    const kept = new URLSearchParams();
    for (const key of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'ref']) {
      const val = parsed.searchParams.get(key);
      if (val) kept.set(key, val.slice(0, 120));
    }
    const qs = kept.toString();
    cleanUrl = `https://www.guards.md${parsed.pathname.slice(0, 200)}${qs ? `?${qs}` : ''}`;
  } catch {
    cleanUrl = 'https://www.guards.md/';
  }

  const eventName = String(payload.n || 'pageview').replace(/[^a-zA-Z0-9_.: -]/g, '').slice(0, 80) || 'pageview';
  const body = JSON.stringify({
    n: eventName,
    u: cleanUrl,
    d: domain,
    r: payload.r ? String(payload.r).slice(0, 300) : null,
    p: sanitizeEventProps(payload.p),
  });

  const headers = {
    'Content-Type': 'application/json',
    'User-Agent': (request.headers.get('User-Agent') || 'Mozilla/5.0').slice(0, 300),
  };
  const clientIp = request.headers.get('CF-Connecting-IP');
  if (clientIp) {
    headers['X-Forwarded-For'] = clientIp;
  }

  try {
    const upstream = await fetch('https://analytics.manic.agency/api/event', {
      method: 'POST',
      headers,
      body,
    });
    return new Response(null, { status: upstream.ok ? 202 : 204 });
  } catch {
    return new Response(null, { status: 204 });
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.searchParams.get('go-get') === '1') {
      if (request.method !== 'GET' && request.method !== 'HEAD') {
        return new Response(null, { status: 405 });
      }
      return new Response(request.method === 'HEAD' ? null : GO_VANITY_HTML, {
        status: 200,
        headers: {
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': 'public, max-age=300',
          'X-Content-Type-Options': 'nosniff',
        },
      });
    }
    if (url.pathname === '/api/event') {
      if (request.method === 'POST') {
        return handlePlausibleEvent(request, env);
      }
      return new Response(null, { status: 405 });
    }
    return env.ASSETS.fetch(request);
  },
};

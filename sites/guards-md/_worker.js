// Cloudflare Pages Advanced Mode Worker for www.guards.md:
// - GET /api/analytics-config: returns runtime analytics configuration from Pages env vars (never committed to Git).
// - POST /api/event: proxies first-party cookieless Plausible events to https://analytics.manic.agency/api/event (honoring Sec-GPC / DNT).
// - All other routes: served directly from Cloudflare Pages static assets (env.ASSETS) with _headers applied.

function hasPrivacyHeader(request) {
  return request.headers.get('Sec-GPC') === '1' || request.headers.get('DNT') === '1';
}

function handleAnalyticsConfig(request, env) {
  const gpcHeader = hasPrivacyHeader(request);
  const ga4Raw = env && env.GUARDS_GA4_ID ? String(env.GUARDS_GA4_ID).trim() : '';
  const phRaw = env && env.GUARDS_POSTHOG_KEY ? String(env.GUARDS_POSTHOG_KEY).trim() : '';
  const clRaw = env && env.GUARDS_CLARITY_ID ? String(env.GUARDS_CLARITY_ID).trim() : '';

  const payload = {
    gpcHeader,
    plausibleDomain:
      (env && env.GUARDS_PLAUSIBLE_DOMAIN ? String(env.GUARDS_PLAUSIBLE_DOMAIN).trim() : '') ||
      'guards.md',
    ga4Id: /^G-[A-Z0-9]{6,16}$/.test(ga4Raw) ? ga4Raw : '',
    posthogKey: /^phc_[A-Za-z0-9]{20,64}$/.test(phRaw) ? phRaw : '',
    posthogHost:
      (env && env.GUARDS_POSTHOG_HOST ? String(env.GUARDS_POSTHOG_HOST).trim() : '') ||
      'https://us.i.posthog.com',
    clarityId: /^[a-z0-9]{8,16}$/i.test(clRaw) ? clRaw : '',
  };

  return new Response(JSON.stringify(payload), {
    status: 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'private, no-store',
    },
  });
}

async function handlePlausibleEvent(request, env) {
  if (hasPrivacyHeader(request)) {
    return new Response(null, { status: 204 });
  }

  let payload;
  try {
    payload = await request.json();
  } catch {
    return new Response(null, { status: 400 });
  }

  if (!payload || typeof payload !== 'object') {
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
    cleanUrl = `https://www.guards.md${parsed.pathname}${qs ? `?${qs}` : ''}`;
  } catch {
    cleanUrl = 'https://www.guards.md/';
  }

  const body = JSON.stringify({
    n: String(payload.n || 'pageview').slice(0, 80),
    u: cleanUrl,
    d: domain,
    r: payload.r ? String(payload.r).slice(0, 300) : null,
    p: payload.p && typeof payload.p === 'object' ? payload.p : undefined,
  });

  const headers = {
    'Content-Type': 'application/json',
    'User-Agent': request.headers.get('User-Agent') || 'Mozilla/5.0',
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
    if (url.pathname === '/api/analytics-config') {
      if (request.method === 'GET') {
        return handleAnalyticsConfig(request, env);
      }
      return new Response(null, { status: 405 });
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

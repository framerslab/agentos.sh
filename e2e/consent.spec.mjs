// Analytics choices, on the built site in a real browser.
//
// CONSENT_BASE is where the built site is served, CONSENT_PAGES the paths to load (comma-separated),
// CONSENT_PICTURES a folder for screenshots of the bar. The build under test carries made-up ids for
// Plausible, Google Analytics 4, PostHog, and Microsoft Clarity. Vendor requests are answered locally
// with deterministic doubles so nothing leaves the runner while real client init/capture/opt-out
// behavior is exercised end-to-end.
import { test, expect } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';

const BASE = process.env.CONSENT_BASE || 'http://127.0.0.1:4173';
const PAGES = (process.env.CONSENT_PAGES || '/').split(',').map((p) => p.trim()).filter(Boolean);
const PICTURES = process.env.CONSENT_PICTURES || '';
const GATED_VENDOR = /(^|\.)(googletagmanager\.com|google-analytics\.com|doubleclick\.net|clarity\.ms|bing\.com|posthog\.com)$/;
const PLAUSIBLE_HOST = /(^|\.)analytics\.manic\.agency$/;
const POSTHOG_HOST = /(^|\.)posthog\.com$/;
const GTM_HOST = /(^|\.)googletagmanager\.com$/;
const CLARITY_HOST = /(^|\.)clarity\.ms$/;
const ANALYTICS_COOKIE = /^(_ga|_gid|_gat|_clck|_clsk|MUID|CLID|ANONCHK|ph|__ph)(_|$)/;

const POSTHOG_MOCK = `
window.__phCalls = window.__phCalls || [];
window.posthog = {
  init: function(key, opts) { window.__phCalls.push(['init', key, opts]); },
  opt_in_capturing: function() { window.__phCalls.push(['opt_in']); },
  opt_out_capturing: function() { window.__phCalls.push(['opt_out']); },
  capture: function(ev, props) { window.__phCalls.push(['capture', ev, props]); }
};
`;

const PLAUSIBLE_MOCK = `
window.__plausibleEvents = window.__plausibleEvents || [];
window.plausible = function(name, opts) { window.__plausibleEvents.push([name, opts]); };
`;

function matchesHost(url, pattern) {
  try {
    return pattern.test(new URL(url).hostname);
  } catch {
    return false;
  }
}

function matchesUrl(url, hostPattern, pathPrefix) {
  try {
    const parsed = new URL(url);
    if (!hostPattern.test(parsed.hostname)) return false;
    return pathPrefix ? parsed.pathname.startsWith(pathPrefix) : true;
  } catch {
    return false;
  }
}

async function watch(context, page) {
  const seen = { gated: [], plausible: [] };
  await context.route(
    (url) => GATED_VENDOR.test(url.hostname) || PLAUSIBLE_HOST.test(url.hostname),
    (route) => {
      const urlStr = route.request().url();
      let body = '';
      if (matchesUrl(urlStr, POSTHOG_HOST, '/static/array.js')) body = POSTHOG_MOCK;
      else if (matchesUrl(urlStr, PLAUSIBLE_HOST, '/js/script.js')) body = PLAUSIBLE_MOCK;
      return route.fulfill({ status: 200, contentType: 'application/javascript', body });
    },
  );
  page.on('request', (request) => {
    if (matchesHost(request.url(), GATED_VENDOR)) seen.gated.push(request.url());
    if (matchesHost(request.url(), PLAUSIBLE_HOST)) seen.plausible.push(request.url());
  });
  return seen;
}

const bar = (page) => page.locator('[data-analytics-bar]');
const key = (page, name) => bar(page).getByRole('button', { name, exact: true });

async function analyticsCookies(context) {
  return (await context.cookies()).filter((c) => ANALYTICS_COOKIE.test(c.name)).map((c) => c.name);
}

async function gaId(page) {
  const id = await page.evaluate(() => document.querySelector('script[src*="/consent/consent.js"]')?.dataset.ga || '');
  expect(id, 'the built site carries no Google Analytics id (GA_MEASUREMENT_ID)').not.toBe('');
  return id;
}

async function gaDisabled(page, id) {
  return page.evaluate((ga) => window['ga-disable-' + ga] === true, id);
}

async function settle(page) {
  await page.waitForLoadState('load');
  await page.waitForFunction(() => Boolean(window.agentosConsent), null, { timeout: 20000 });
  await page.waitForTimeout(1500);
}

for (const path of PAGES) {
  test.describe(`analytics choices on ${path}`, () => {
    test('first visit shows three equal keys, loads cookieless Plausible, and sends nothing to Google, PostHog, or Microsoft', async ({ context, page }) => {
      const seen = await watch(context, page);
      await page.goto(BASE + path);
      await expect(key(page, 'Accept all')).toBeVisible({ timeout: 20000 });
      await expect(key(page, 'Reject all')).toBeVisible();
      await expect(key(page, 'Choose')).toBeVisible();
      const classes = await bar(page).locator('.aoc-keys button').evaluateAll((b) => b.map((x) => x.className));
      expect(new Set(classes).size).toBe(1);
      await settle(page);
      expect(seen.plausible.some((u) => matchesUrl(u, PLAUSIBLE_HOST, '/js/script.js'))).toBe(true);
      expect(seen.gated).toEqual([]);
      expect(await analyticsCookies(context)).toEqual([]);
    });

    test('Reject all keeps gated vendors off, blocks same-page Plausible calls, and disables Plausible on reload', async ({ context, page }) => {
      const seen = await watch(context, page);
      await page.goto(BASE + path);
      await settle(page);
      await key(page, 'Reject all').click();
      await expect(bar(page)).toHaveCount(0);
      expect(await page.evaluate(() => localStorage.getItem('plausible_ignore'))).toBe('true');

      // Runtime Plausible gate blocks same-page calls immediately after rejection.
      await page.evaluate(() => window.plausible && window.plausible('test-after-reject'));
      expect(await page.evaluate(() => window.__plausibleEvents || [])).toEqual([]);

      seen.gated.length = 0;
      seen.plausible.length = 0;
      await page.reload();
      await settle(page);
      await expect(bar(page)).toHaveCount(0);
      expect(seen.gated).toEqual([]);
      expect(seen.plausible).toEqual([]);
      expect(await analyticsCookies(context)).toEqual([]);
    });

    test('Choose shows count on by default, measure & record off, and Measurement alone loads GA4 + PostHog with path-only pageview', async ({ context, page }) => {
      const seen = await watch(context, page);
      await page.goto(BASE + path + '?token=secret123');
      await key(page, 'Choose').click();
      const switches = bar(page).getByRole('switch');
      await expect(switches).toHaveCount(3);
      await expect(bar(page).getByRole('switch', { name: 'Cookieless page counts' })).toHaveAttribute('aria-checked', 'true');
      await expect(bar(page).getByRole('switch', { name: 'Measurement' })).toHaveAttribute('aria-checked', 'false');
      await expect(bar(page).getByRole('switch', { name: 'Session recordings' })).toHaveAttribute('aria-checked', 'false');
      await expect(bar(page).getByText('Always on')).toBeVisible();

      await bar(page).getByRole('switch', { name: 'Measurement' }).click();
      await key(page, 'Save choices').click();
      await settle(page);
      expect(seen.gated.some((u) => matchesUrl(u, GTM_HOST, '/gtag/js'))).toBe(true);
      expect(seen.gated.some((u) => matchesUrl(u, POSTHOG_HOST, '/static/array.js'))).toBe(true);
      expect(seen.gated.some((u) => matchesHost(u, CLARITY_HOST))).toBe(false);

      // PostHog initialized with opt_out_capturing_by_default, before_send URL sanitizer, and path-only $pageview.
      const phCheck = await page.evaluate(() => {
        const calls = window.__phCalls || [];
        const init = calls.find((c) => c[0] === 'init');
        const opts = init && init[2];
        const sanitized =
          opts && typeof opts.before_send === 'function'
            ? opts.before_send({
                event: '$pageview',
                properties: {
                  $current_url: location.href,
                  $session_entry_url: location.origin + location.pathname + '?token=secret123#frag',
                  $referrer: 'https://example.com/landing?utm_source=x&secret=1',
                  $pathname: location.pathname + '?token=secret123',
                },
              })
            : null;
        return {
          optOutDefault: opts?.opt_out_capturing_by_default,
          personProfiles: opts?.person_profiles,
          autocapture: opts?.autocapture,
          saveCampaignParams: opts?.save_campaign_params,
          sanitizedProps: sanitized?.properties || null,
          pvCalls: calls.filter((c) => c[0] === 'capture' && c[1] === '$pageview'),
        };
      });
      expect(phCheck.optOutDefault).toBe(true);
      expect(phCheck.personProfiles).toBe('identified_only');
      expect(phCheck.autocapture).toBe(false);
      expect(phCheck.saveCampaignParams).toBe(false);
      expect(phCheck.sanitizedProps?.$current_url).not.toContain('secret123');
      expect(phCheck.sanitizedProps?.$session_entry_url).not.toContain('secret123');
      expect(phCheck.sanitizedProps?.$session_entry_url).not.toContain('#frag');
      expect(phCheck.sanitizedProps?.$referrer).toBe('https://example.com/landing');
      expect(phCheck.sanitizedProps?.$pathname).not.toContain('secret123');
      expect(phCheck.pvCalls).toHaveLength(1);
      expect(phCheck.pvCalls[0][2].$current_url).not.toContain('secret123');

      // Saving an unrelated toggle must NOT emit a duplicate $pageview.
      await page.locator('[data-analytics-choices]').first().click();
      await bar(page).getByRole('switch', { name: 'Cookieless page counts' }).click();
      await key(page, 'Save choices').click();
      await settle(page);
      const pvAfter = await page.evaluate(() => (window.__phCalls || []).filter((c) => c[0] === 'capture' && c[1] === '$pageview'));
      expect(pvAfter).toHaveLength(1);
    });

    test('pre-existing localStorage.plausible_ignore is respected on first visit and never wiped', async ({ context, page }) => {
      await context.addInitScript(() => {
        localStorage.setItem('plausible_ignore', 'true');
      });
      const seen = await watch(context, page);
      await page.goto(BASE + path);
      await settle(page);
      expect(seen.plausible).toEqual([]);
      expect(await page.evaluate(() => localStorage.getItem('plausible_ignore'))).toBe('true');
    });

    test('returning visitor with pre-PostHog GA-only consent does NOT load PostHog until re-disclosed', async ({ context, page }) => {
      await context.addInitScript(() => {
        localStorage.setItem(
          'analytics_consent_purposes',
          JSON.stringify({ purposes: { measure: true, record: false }, chosenAt: '2026-11-11T00:00:00Z', version: '2026-11-11' }),
        );
      });
      const seen = await watch(context, page);
      await page.goto(BASE + path);
      await settle(page);
      expect(seen.gated.some((u) => matchesUrl(u, GTM_HOST, '/gtag/js'))).toBe(true);
      expect(seen.gated.some((u) => matchesHost(u, POSTHOG_HOST))).toBe(false);
    });

    test('returning visitor with PostHog-only consent does NOT load GA4 until re-disclosed', async ({ context, page }) => {
      await context.addInitScript(() => {
        localStorage.setItem(
          'analytics_consent_purposes',
          JSON.stringify({
            purposes: { count: true, measure: true, record: false },
            vendors: { ga: false, posthog: true, clarity: false, plausible: true },
            chosenAt: '2026-12-10T00:00:00Z',
            version: '2026-12-10',
          }),
        );
      });
      const seen = await watch(context, page);
      await page.goto(BASE + path);
      await settle(page);
      expect(seen.gated.some((u) => matchesHost(u, GTM_HOST))).toBe(false);
      expect(seen.gated.some((u) => matchesUrl(u, POSTHOG_HOST, '/static/array.js'))).toBe(true);
    });

    test('Accept all loads GA4, PostHog, and Clarity, and turning them off from footer opts out PostHog and clears all cookies', async ({ context, page }) => {
      const seen = await watch(context, page);
      await page.goto(BASE + path);
      await key(page, 'Accept all').click();
      await settle(page);
      expect(seen.gated.some((u) => matchesUrl(u, GTM_HOST, '/gtag/js'))).toBe(true);
      expect(seen.gated.some((u) => matchesUrl(u, POSTHOG_HOST, '/static/array.js'))).toBe(true);
      expect(seen.gated.some((u) => matchesUrl(u, CLARITY_HOST, '/tag/'))).toBe(true);

      const host = new URL(BASE).hostname;
      await context.addCookies(
        ['_ga', '_ga_TEST', '_clck', '_clsk', 'ph_test_posthog', '__ph_opt_in_out_test'].map((name) => ({
          name,
          value: '1',
          domain: host,
          path: '/',
        })),
      );
      await page.reload();
      await settle(page);
      await page.locator('[data-analytics-choices]').first().click();
      const count = bar(page).getByRole('switch', { name: 'Cookieless page counts' });
      const measure = bar(page).getByRole('switch', { name: 'Measurement' });
      const record = bar(page).getByRole('switch', { name: 'Session recordings' });
      await expect(count).toHaveAttribute('aria-checked', 'true');
      await expect(measure).toHaveAttribute('aria-checked', 'true');
      await expect(record).toHaveAttribute('aria-checked', 'true');
      await count.click();
      await measure.click();
      await record.click();
      await key(page, 'Save choices').click();
      expect(await analyticsCookies(context)).toEqual([]);
      expect(await page.evaluate(() => (window.__phCalls || []).some((c) => c[0] === 'opt_out'))).toBe(true);

      seen.gated.length = 0;
      seen.plausible.length = 0;
      await page.reload();
      await settle(page);
      expect(seen.gated).toEqual([]);
      expect(seen.plausible).toEqual([]);
    });

    test('turning a purpose off in one tab stops GA4, PostHog, and Clarity in another open tab', async ({ context, page }) => {
      await watch(context, page);
      await page.goto(BASE + path);
      await key(page, 'Accept all').click();
      await settle(page);
      const other = await context.newPage();
      await other.goto(BASE + path);
      await settle(other);
      await other.evaluate(() => {
        window.__clarityCalls = [];
        const original = window.clarity;
        window.clarity = function (...args) {
          window.__clarityCalls.push(args);
          return original.apply(this, args);
        };
      });
      await page.locator('[data-analytics-choices]').first().click();
      await bar(page).getByRole('switch', { name: 'Measurement' }).click();
      await bar(page).getByRole('switch', { name: 'Session recordings' }).click();
      await key(page, 'Save choices').click();
      const id = await gaId(other);
      await expect.poll(() => gaDisabled(other, id)).toBe(true);
      await expect.poll(() => other.evaluate(() => (window.__phCalls || []).some((c) => c[0] === 'opt_out'))).toBe(true);
      await expect.poll(() => other.evaluate(() => window.__clarityCalls.some((c) => c[0] === 'stop'))).toBe(true);
    });

    test('Session recordings turned off and on again on one page resumes Clarity', async ({ context, page }) => {
      await watch(context, page);
      await page.goto(BASE + path);
      await key(page, 'Accept all').click();
      await settle(page);
      await page.evaluate(() => {
        window.__clarityCalls = [];
        const original = window.clarity;
        window.clarity = function (...args) {
          window.__clarityCalls.push(args);
          return original.apply(this, args);
        };
      });
      const record = () => bar(page).getByRole('switch', { name: 'Session recordings' });
      await page.locator('[data-analytics-choices]').first().click();
      await record().click();
      await key(page, 'Save choices').click();
      await page.locator('[data-analytics-choices]').first().click();
      await record().click();
      await key(page, 'Save choices').click();
      const calls = await page.evaluate(() => window.__clarityCalls);
      expect(calls.map((c) => c[0])).toEqual(['consentv2', 'stop', 'start', 'consentv2']);
      expect(calls[0][1]).toEqual({ ad_Storage: 'denied', analytics_Storage: 'denied' });
      expect(calls[3][1]).toEqual({ ad_Storage: 'denied', analytics_Storage: 'granted' });
    });

    test('with storage blocked the choice still holds on the page', async ({ context, page }) => {
      await context.addInitScript(() => {
        Storage.prototype.setItem = () => {
          throw new Error('blocked');
        };
      });
      await watch(context, page);
      await page.goto(BASE + path);
      await key(page, 'Accept all').click();
      await settle(page);
      await page.evaluate(() => window.agentosConsent.open());
      await expect(bar(page).getByRole('switch', { name: 'Measurement' })).toHaveAttribute('aria-checked', 'true');
      await expect(bar(page).getByRole('switch', { name: 'Session recordings' })).toHaveAttribute('aria-checked', 'true');
    });

    test('with storage refusing writes, a changed choice wins over the older stored one', async ({ context, page }) => {
      await context.addInitScript(() => {
        Storage.prototype.getItem = function (k) {
          return k === 'analytics_consent_purposes'
            ? JSON.stringify({
                purposes: { count: true, measure: true, record: true },
                vendors: { ga: true, posthog: true, clarity: true, plausible: true },
                chosenAt: '2026-12-10T00:00:00Z',
                version: 'test',
              })
            : null;
        };
        Storage.prototype.setItem = () => {
          throw new Error('blocked');
        };
      });
      await watch(context, page);
      await page.goto(BASE + path);
      await settle(page);
      await page.evaluate(() => window.agentosConsent.open());
      await bar(page).getByRole('switch', { name: 'Measurement' }).click();
      await key(page, 'Save choices').click();
      await page.evaluate(() => window.agentosConsent.open());
      await expect(bar(page).getByRole('switch', { name: 'Measurement' })).toHaveAttribute('aria-checked', 'false');
      await expect(bar(page).getByRole('switch', { name: 'Session recordings' })).toHaveAttribute('aria-checked', 'true');
    });

    test('clearing the choice in another tab stops the vendors here', async ({ context, page }) => {
      await watch(context, page);
      await page.goto(BASE + path);
      await key(page, 'Accept all').click();
      await settle(page);
      const other = await context.newPage();
      await other.goto(BASE + path);
      await settle(other);
      const id = await gaId(page);
      await other.evaluate(() => localStorage.removeItem('analytics_consent_purposes'));
      await expect.poll(() => gaDisabled(page, id)).toBe(true);
    });

    test('Global Privacy Control shows no bar and loads nothing (including Plausible), even over an earlier yes', async ({ context, page }) => {
      await context.addInitScript(() => {
        Object.defineProperty(Navigator.prototype, 'globalPrivacyControl', { get: () => true });
        localStorage.setItem(
          'analytics_consent_purposes',
          JSON.stringify({
            purposes: { count: true, measure: true, record: true },
            vendors: { ga: true, posthog: true, clarity: true, plausible: true },
            chosenAt: '2026-12-10T00:00:00Z',
            version: 'test',
          }),
        );
      });
      const seen = await watch(context, page);
      await page.goto(BASE + path);
      await settle(page);
      await expect(bar(page)).toHaveCount(0);
      expect(seen.gated).toEqual([]);
      expect(seen.plausible).toEqual([]);
    });
  });
}

test('pictures of the bar', async ({ browser }) => {
  test.skip(!PICTURES, 'CONSENT_PICTURES is not set');
  mkdirSync(PICTURES, { recursive: true });
  for (const width of [390, 1280]) {
    const context = await browser.newContext({ viewport: { width, height: width === 390 ? 844 : 800 } });
    const page = await context.newPage();
    await watch(context, page);
    await page.goto(BASE + PAGES[0]);
    await expect(key(page, 'Accept all')).toBeVisible({ timeout: 20000 });
    await page.waitForTimeout(800);
    await page.screenshot({ path: join(PICTURES, `bar-w${width}.png`) });
    await key(page, 'Choose').click();
    await page.waitForTimeout(300);
    await page.screenshot({ path: join(PICTURES, `bar-choose-w${width}.png`) });
    await context.close();
  }
});

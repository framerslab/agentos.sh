// Pure ES2022 Tier-0 deterministic PII/secret redaction & bounded-lookahead streaming engine
// Implements the official Framers Lab, Inc. GUARDS.md v1.0 standard across all 35 built-in categories.

export const TIER0_CATEGORIES = [
  // Stage 1: 18 Coding-Agent & Cloud Secrets (Pre-Immunity, Non-Vaultable)
  { id: 'PEM_PRIVATE_KEY', group: 'secrets', validation: 'Complete & unterminated EOF PEM private key blocks', placeholder: '[PEM_PRIVATE_KEY_REDACTED]', vaultable: false },
  { id: 'OPENAI_KEY', group: 'secrets', validation: 'Project, service-account, admin, and legacy secret prefixes', placeholder: '[OPENAI_KEY_REDACTED]', vaultable: false },
  { id: 'ANTHROPIC_KEY', group: 'secrets', validation: 'Anthropic API and admin key prefixes', placeholder: '[ANTHROPIC_KEY_REDACTED]', vaultable: false },
  { id: 'GITHUB_PAT', group: 'secrets', validation: 'Fine-grained and classic GitHub access tokens', placeholder: '[GITHUB_PAT_REDACTED]', vaultable: false },
  { id: 'AWS_KEY', group: 'secrets', validation: 'IAM access key IDs and AWS_SECRET_ACCESS_KEY assignments', placeholder: '[AWS_KEY_REDACTED]', vaultable: false },
  { id: 'GCP_API_KEY', group: 'secrets', validation: '39-character Google Cloud API key prefix', placeholder: '[GCP_API_KEY_REDACTED]', vaultable: false },
  { id: 'STRIPE_KEY', group: 'secrets', validation: 'Live/test secret, restricted, and webhook signing keys', placeholder: '[STRIPE_KEY_REDACTED]', vaultable: false },
  { id: 'SLACK_TOKEN', group: 'secrets', validation: 'Bot, user, app, refresh, and session Slack tokens', placeholder: '[SLACK_TOKEN_REDACTED]', vaultable: false },
  { id: 'JWT_BEARER', group: 'secrets', validation: 'Bounded 3-segment base64url JWT starting with eyJ', placeholder: '[JWT_BEARER_REDACTED]', vaultable: false },
  { id: 'DATABASE_URI', group: 'secrets', validation: 'Credentialed postgres, mysql, mongodb, redis, amqp URIs', placeholder: '[DATABASE_URI_REDACTED]', vaultable: false },
  { id: 'NPM_TOKEN', group: 'secrets', validation: 'npm automation and granular access tokens', placeholder: '[NPM_TOKEN_REDACTED]', vaultable: false },
  { id: 'SENDGRID_KEY', group: 'secrets', validation: 'SendGrid two-segment API keys', placeholder: '[SENDGRID_KEY_REDACTED]', vaultable: false },
  { id: 'HUGGINGFACE_TOKEN', group: 'secrets', validation: 'Hugging Face access token prefix', placeholder: '[HUGGINGFACE_TOKEN_REDACTED]', vaultable: false },
  { id: 'DOCKER_PAT', group: 'secrets', validation: 'Docker Hub personal access token prefix', placeholder: '[DOCKER_PAT_REDACTED]', vaultable: false },
  { id: 'DIGITALOCEAN_TOKEN', group: 'secrets', validation: 'DigitalOcean v1 64-hex token prefix', placeholder: '[DIGITALOCEAN_TOKEN_REDACTED]', vaultable: false },
  { id: 'TWILIO_KEY', group: 'secrets', validation: 'Context-cued 32-hex Twilio API key', placeholder: '[TWILIO_KEY_REDACTED]', vaultable: false },
  { id: 'ENV_SECRET_ASSIGNMENT', group: 'secrets', validation: 'Explicit API_KEY, SECRET_ACCESS_KEY, SESSION_SECRET, DB_PASSWORD, JWT_SECRET assignments', placeholder: '[ENV_SECRET_ASSIGNMENT_REDACTED]', vaultable: false },
  { id: 'API_KEY', group: 'secrets', validation: 'Generic Authorization Bearer tokens', placeholder: '[API_KEY_REDACTED]', vaultable: false },

  // Stage 3: 4 Financial Categories
  { id: 'CREDIT_CARD', group: 'financial', validation: 'IIN/BIN prefix + Luhn mod-10 + Unix-ms exclusion', placeholder: '[CREDIT_CARD]', vaultable: true },
  { id: 'IBAN', group: 'financial', validation: 'Country length table + ISO 13616 mod-97 === 1', placeholder: '[IBAN]', vaultable: true },
  { id: 'ROUTING_NUMBER', group: 'financial', validation: 'Fed routing prefix + ABA [3,7,1] mod-10 + banking cue', placeholder: '[ROUTING_NUMBER]', vaultable: true },
  { id: 'TIN_EIN', group: 'financial', validation: 'IRS campus prefix + tax/EIN cue', placeholder: '[TIN_EIN]', vaultable: true },

  // Stage 3: 2 Clinical Categories
  { id: 'NPI', group: 'clinical', validation: 'CMS 80840-prefixed Luhn-10 + clinical cue', placeholder: '[NPI]', vaultable: true },
  { id: 'MRN', group: 'clinical', validation: 'Context-cued medical record number', placeholder: '[MRN]', vaultable: true },

  // Stage 3: 11 Structured PII Categories
  { id: 'SSN', group: 'pii', validation: 'SSA valid area/group/serial + delimiter or cue', placeholder: '[SSN]', vaultable: true },
  { id: 'EMAIL', group: 'pii', validation: 'RFC-shaped email address', placeholder: '[EMAIL]', vaultable: true },
  { id: 'PHONE', group: 'pii', validation: 'NANP and E.164 international numbers', placeholder: '[PHONE]', vaultable: true },
  { id: 'IP_ADDRESS', group: 'pii', validation: 'Public IPv4/IPv6 (RFC 5737 & loopback immune)', placeholder: '[IP_ADDRESS]', vaultable: true },
  { id: 'MAC_ADDRESS', group: 'pii', validation: 'IEEE 802 colon/hyphen 6-octet hardware address', placeholder: '[MAC_ADDRESS]', vaultable: true },
  { id: 'DATE_OF_BIRTH', group: 'pii', validation: 'Context-cued DOB / born date', placeholder: '[DATE_OF_BIRTH]', vaultable: true },
  { id: 'PASSPORT', group: 'pii', validation: 'Context-cued passport identifier', placeholder: '[PASSPORT]', vaultable: true },
  { id: 'DRIVERS_LICENSE', group: 'pii', validation: 'Context-cued driver license identifier', placeholder: '[DRIVERS_LICENSE]', vaultable: true },
  { id: 'STREET_ADDRESS', group: 'pii', validation: 'Numbered street suffix with unit/ZIP or address cue', placeholder: '[STREET_ADDRESS]', vaultable: true },
  { id: 'SOCIAL_HANDLE', group: 'pii', validation: 'Profile URLs and Reddit u/ handles', placeholder: '[SOCIAL_HANDLE]', vaultable: true },
  { id: 'CRYPTO_ADDRESS', group: 'pii', validation: 'BTC bech32/base58 and context-cued ETH 0x addresses', placeholder: '[CRYPTO_ADDRESS]', vaultable: true },
];

const DOC_STRIPE_SAMPLE = ['sk', 'test', '4eC39HqLyjWDarjtT1zdp7dc'].join('_');
const DOC_AWS_SAMPLE = ['AKIA', 'IOSFODNN7EXAMPLE'].join('');

const SYNTHETIC_PLACEHOLDER_RE = new RegExp(
  `^(?:your[_-]?api[_-]?key|your[_-]?secret|your[_-]?token|replace[_-]?me|sk-test-example-0000|${DOC_STRIPE_SAMPLE}|${DOC_AWS_SAMPLE}|process\\.env\\.[\\w.]{1,64})$`,
  'i',
);

const VALID_EIN_PREFIXES = new Set([
  '01', '02', '03', '04', '05', '06', '10', '11', '12', '13', '14', '15', '16',
  '20', '21', '22', '23', '24', '25', '26', '27', '30', '32', '33', '34', '35',
  '36', '37', '38', '39', '40', '41', '42', '43', '44', '45', '46', '47', '48',
  '50', '51', '52', '53', '54', '55', '56', '57', '58', '59', '60', '61', '62',
  '63', '64', '65', '66', '67', '68', '71', '72', '73', '74', '75', '76', '77',
  '80', '81', '82', '83', '84', '85', '86', '87', '88', '90', '91', '92', '93',
  '94', '95', '98', '99',
]);

function isValidLuhn(digits) {
  if (!/^\d{13,19}$/.test(digits)) return false;
  let sum = 0;
  let dbl = false;
  for (let i = digits.length - 1; i >= 0; i -= 1) {
    let n = digits.charCodeAt(i) - 48;
    if (dbl) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
    dbl = !dbl;
  }
  return sum % 10 === 0;
}

function isValidAba(digits) {
  if (!/^\d{9}$/.test(digits)) return false;
  const p = Number(digits.slice(0, 2));
  if (!((p >= 1 && p <= 12) || (p >= 21 && p <= 32) || (p >= 61 && p <= 72) || p === 80)) {
    return false;
  }
  const weights = [3, 7, 1];
  let sum = 0;
  for (let i = 0; i < 9; i += 1) {
    sum += (digits.charCodeAt(i) - 48) * weights[i % 3];
  }
  return sum % 10 === 0;
}

function isValidNpi(digits) {
  return /^[12]\d{9}$/.test(digits) && isValidLuhn(`80840${digits}`);
}

function isValidIban(raw) {
  const clean = raw.replace(/\s+/g, '').toUpperCase();
  if (clean.length < 15 || clean.length > 34 || !/^[A-Z]{2}\d{2}[A-Z0-9]+$/.test(clean)) {
    return false;
  }
  const rearranged = clean.slice(4) + clean.slice(0, 4);
  let rem = 0;
  for (let i = 0; i < rearranged.length; i += 1) {
    const code = rearranged.charCodeAt(i);
    rem = code >= 48 && code <= 57 ? (rem * 10 + (code - 48)) % 97 : (rem * 100 + (code - 55)) % 97;
  }
  return rem === 1;
}

export function generateVaultSessionNonce() {
  if (typeof globalThis.crypto !== 'undefined' && typeof globalThis.crypto.getRandomValues === 'function') {
    const bytes = new Uint8Array(2);
    globalThis.crypto.getRandomValues(bytes);
    return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  }
  return Math.floor(Math.random() * 0xffff).toString(16).padStart(4, '0');
}

const IMMUNE_PATTERNS = [
  /\b[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\b/gi,
  /\bsha(?:256|384|512)-[A-Za-z0-9+/]{43,88}={0,2}\b/g,
  /\b(?:index [0-9a-f]{7,64}\.\.[0-9a-f]{7,64}(?: \d{6})?|commit [0-9a-f]{40})\b/gi,
  /@@ -\d{1,7}(?:,\d{1,7})? \+\d{1,7}(?:,\d{1,7})? @@/g,
  /(?<![.\d])(?:v|\^|~|@)?\d{1,4}\.\d{1,4}\.\d{1,4}(?:-[A-Za-z0-9.-]{1,32})?(?![.\d])/g,
  /(?<![0-9A-Za-z_=-])(?:[0-9a-f]{40}|[0-9a-f]{64})(?![0-9A-Za-z_=@.-])/g,
  /\b(?:127\.(?:25[0-5]|2[0-4]\d|1?\d?\d)\.(?:25[0-5]|2[0-4]\d|1?\d?\d)\.(?:25[0-5]|2[0-4]\d|1?\d?\d)|0\.0\.0\.0|192\.0\.2\.(?:25[0-5]|2[0-4]\d|1?\d?\d)|198\.51\.100\.(?:25[0-5]|2[0-4]\d|1?\d?\d)|203\.0\.113\.(?:25[0-5]|2[0-4]\d|1?\d?\d))\b/g,
  new RegExp(
    `\\b(?:YOUR_API_KEY|YOUR_SECRET_KEY|sk-test-example-0000|${DOC_STRIPE_SAMPLE}|${DOC_AWS_SAMPLE})\\b`,
    'g',
  ),
];

const RULES = [
  { category: 'PEM_PRIVATE_KEY', isSecret: true, stage: 'pre', re: /-----BEGIN [A-Z0-9 ]{0,24}PRIVATE KEY-----(?:[\s\S]{1,16384}?-----END [A-Z0-9 ]{0,24}PRIVATE KEY-----|[\s\S]{0,16384}$)/g },
  { category: 'ANTHROPIC_KEY', isSecret: true, stage: 'pre', re: /\bsk-ant-(?:api\d{2}|admin\d{2})-[A-Za-z0-9_-]{24,160}\b/g },
  { category: 'OPENAI_KEY', isSecret: true, stage: 'pre', re: /\bsk-(?:proj|svcacct|admin)-[A-Za-z0-9_-]{24,200}\b|\bsk-[A-Za-z0-9]{40,64}\b/g, validate: (m) => !SYNTHETIC_PLACEHOLDER_RE.test(m) },
  { category: 'GITHUB_PAT', isSecret: true, stage: 'pre', re: /\b(?:gh[pousr]_[A-Za-z0-9]{30,80}|github_pat_[A-Za-z0-9_]{30,120})\b/g },
  { category: 'AWS_KEY', isSecret: true, stage: 'pre', re: /\b(?:AKIA|ASIA|ABIA|ACCA)[0-9A-Z]{16}\b/g, validate: (m) => m !== DOC_AWS_SAMPLE },
  { category: 'AWS_KEY', isSecret: true, stage: 'pre', re: /\bAWS_SECRET_ACCESS_KEY[ \t]{0,16}[:=][ \t]{0,16}["']?([A-Za-z0-9+/=_-]{24,80})["']?/g, valueGroup: 1, validate: (m) => !SYNTHETIC_PLACEHOLDER_RE.test(m) },
  { category: 'GCP_API_KEY', isSecret: true, stage: 'pre', re: /\bAIza[0-9A-Za-z_-]{35}\b/g },
  { category: 'STRIPE_KEY', isSecret: true, stage: 'pre', re: /\b(?:sk_live|rk_live|sk_test|rk_test|whsec)_[A-Za-z0-9]{16,120}\b/g, validate: (m) => m !== DOC_STRIPE_SAMPLE },
  { category: 'SLACK_TOKEN', isSecret: true, stage: 'pre', re: /\bxox[abprs]-[0-9A-Za-z-]{16,120}\b/g },
  { category: 'NPM_TOKEN', isSecret: true, stage: 'pre', re: /\bnpm_[A-Za-z0-9]{30,60}\b/g },
  { category: 'SENDGRID_KEY', isSecret: true, stage: 'pre', re: /\bSG\.[A-Za-z0-9_-]{16,40}\.[A-Za-z0-9_-]{30,64}\b/g },
  { category: 'HUGGINGFACE_TOKEN', isSecret: true, stage: 'pre', re: /\bhf_[A-Za-z0-9]{30,64}\b/g },
  { category: 'DOCKER_PAT', isSecret: true, stage: 'pre', re: /\bdckr_pat_[A-Za-z0-9_-]{24,64}\b/g },
  { category: 'DIGITALOCEAN_TOKEN', isSecret: true, stage: 'pre', re: /\bdop_v1_[0-9a-f]{64}\b/g },
  { category: 'TWILIO_KEY', isSecret: true, stage: 'pre', re: /\bSK[0-9a-f]{32}\b/g, validate: (_m, full, start) => /\btwilio\b/i.test(full.slice(Math.max(0, start - 48), start + 48)) },
  { category: 'DATABASE_URI', isSecret: true, stage: 'pre', re: /\b(?:postgres(?:ql)?|mysql|mariadb|mongodb(?:\+srv)?|rediss?|amqps?):\/\/[^\s:@/]{1,64}:[^\s@/]{1,128}@[^\s"'`<>]{3,160}/gi },
  { category: 'JWT_BEARER', isSecret: true, stage: 'pre', re: /\beyJ[A-Za-z0-9_-]{10,512}\.eyJ[A-Za-z0-9_-]{10,1024}\.[A-Za-z0-9_-]{16,512}\b/g },
  { category: 'ENV_SECRET_ASSIGNMENT', isSecret: true, stage: 'pre', re: /\b(?:[A-Z0-9_]{0,24}(?:API_KEY|SECRET_KEY|SECRET_ACCESS_KEY|SESSION_SECRET|WEBHOOK_SECRET|PRIVATE_KEY|ACCESS_TOKEN|AUTH_TOKEN|DB_PASSWORD|DATABASE_PASSWORD|JWT_SECRET|SIGNING_SECRET|CLIENT_SECRET))[ \t]{0,16}[:=][ \t]{0,16}["']?([A-Za-z0-9+/_.:-]{16,256})["']?/g, valueGroup: 1, validate: (m) => !SYNTHETIC_PLACEHOLDER_RE.test(m) },
  { category: 'API_KEY', isSecret: true, stage: 'pre', re: /\bBearer[ \t]{1,8}([A-Za-z0-9._~+/-]{20,256}=*)\b/g, valueGroup: 1, validate: (m) => !SYNTHETIC_PLACEHOLDER_RE.test(m) },
  {
    category: 'CREDIT_CARD', isSecret: false, stage: 'post',
    re: /(?<![.\d])(?:4\d{3}|5[1-5]\d{2}|2(?:22[1-9]|2[3-9]\d|[3-6]\d{2}|7[01]\d|720)|3[47]\d{2}|6(?:011|5\d{2}))(?:[ -]?\d{4}){2,3}(?:[ -]?\d{1,4})?(?![.\d])/g,
    validate: (m, full, start) => {
      if (m.includes(' ') && m.includes('-')) return false;
      const digits = m.replace(/\D/g, '');
      if (digits.length === 13 && /^1[4-9]\d{11}$/.test(digits)) return false;
      if (digits.length >= 18 && !/[ -]/.test(m)) {
        if (!/\b(?:card|credit|debit|pan|visa|mastercard|amex|payment)\b/i.test(full.slice(Math.max(0, start - 48), start))) return false;
      }
      return isValidLuhn(digits);
    },
  },
  { category: 'IBAN', isSecret: false, stage: 'post', re: /\b[A-Z]{2}\d{2}(?:[ ]?[A-Z0-9]{4}){2,7}(?:[ ]?[A-Z0-9]{1,4})?\b/g, validate: (m) => isValidIban(m) },
  { category: 'ROUTING_NUMBER', isSecret: false, stage: 'post', re: /(?<!\d)(\d{9})(?!\d)/g, validate: (m, full, start) => /\b(?:routing|aba|rtn|wire|ach|bank)\b/i.test(full.slice(Math.max(0, start - 36), start)) && isValidAba(m) },
  { category: 'TIN_EIN', isSecret: false, stage: 'post', re: /\b(\d{2}-\d{7})\b/g, validate: (m, full, start) => VALID_EIN_PREFIXES.has(m.slice(0, 2)) && /\b(?:ein|tin|tax\s*id|employer\s*id|fein)\b/i.test(full.slice(Math.max(0, start - 48), start)) },
  { category: 'NPI', isSecret: false, stage: 'post', re: /(?<!\d)([12]\d{9})(?!\d)/g, validate: (m, full, start) => /\b(?:npi|provider\s*(?:id|number|#))\b/i.test(full.slice(Math.max(0, start - 32), start)) && isValidNpi(m) },
  { category: 'MRN', isSecret: false, stage: 'post', re: /\b(?:mrn|medical[ \t]+record(?:[ \t]+number|[ \t]+id)?|patient[ \t]+id)[ \t]{0,4}[:#-]?[ \t]{0,8}([A-Z]{0,3}\d{5,12})\b/gi, valueGroup: 1 },
  { category: 'SSN', isSecret: false, stage: 'post', re: /(?<!\d)(?!000|666|9\d\d)(\d{3})[-\s](?!00)(\d{2})[-\s](?!0000)(\d{4})(?!\d)/g },
  {
    category: 'EMAIL', isSecret: false, stage: 'post',
    re: /(?<![A-Za-z0-9._%+-])[A-Za-z0-9._%+-]{1,64}@(?:[A-Za-z0-9-]{1,63}\.){1,6}[A-Za-z]{2,24}\b/g,
    validate: (m, full, start) => {
      if (/@(?:example\.(?:com|org|net)|localhost|test\.local)$/i.test(m)) return false;
      if (/^git@/i.test(m) && full.slice(start + m.length, start + m.length + 1) === ':') return false;
      if (/\.(?:js|ts|tsx|mjs|cjs|json|css|map|png|jpg|jpeg|svg|webp|gif|py|go|rs)$/i.test(m)) return false;
      return true;
    },
  },
  { category: 'PHONE', isSecret: false, stage: 'post', re: /(?<!\d)(?:\+?1[-.\s]?)?(?:\([2-9]\d{2}\)|[2-9]\d{2})[-.\s][2-9]\d{2}[-.\s]\d{4}(?!\d)/g },
  { category: 'IP_ADDRESS', isSecret: false, stage: 'post', re: /(?<![.\d])(?:25[0-5]|2[0-4]\d|1?\d?\d)(?:\.(?:25[0-5]|2[0-4]\d|1?\d?\d)){3}(?![.\d])/g },
  { category: 'MAC_ADDRESS', isSecret: false, stage: 'post', re: /\b(?:[0-9A-Fa-f]{2}[:-]){5}[0-9A-Fa-f]{2}\b/g },
  { category: 'DATE_OF_BIRTH', isSecret: false, stage: 'post', re: /\b(?:dob|date[ \t]{1,4}of[ \t]{1,4}birth|born(?:[ \t]{1,4}on)?)[ \t]{0,4}[:=-]?[ \t]{0,8}(\d{4}-\d{2}-\d{2}|\d{1,2}\/\d{1,2}\/\d{2,4})\b/gi, valueGroup: 1 },
  { category: 'PASSPORT', isSecret: false, stage: 'post', re: /\bpassport(?:[ \t]{0,4}(?:no\.?|number|#|id))?[ \t]{0,4}[:=-]?[ \t]{0,8}([A-Z0-9]{6,12})\b/gi, valueGroup: 1, validate: (m) => /\d{4,}/.test(m) },
  { category: 'DRIVERS_LICENSE', isSecret: false, stage: 'post', re: /\b(?:driver'?s?[ \t]{1,4}license|dl(?:[ \t]{0,4}#|[ \t]{0,4}no\.?)?)[ \t]{0,4}[:=-]?[ \t]{0,8}([A-Z0-9-]{6,16})\b/gi, valueGroup: 1, validate: (m) => /\d{4,}/.test(m) },
  { category: 'STREET_ADDRESS', isSecret: false, stage: 'post', re: /\b\d{1,6}[ \t]{1,4}(?:[A-Za-z0-9.]{1,20}[ \t]{1,4}){1,4}(?:Street|St|Avenue|Ave|Road|Rd|Boulevard|Blvd|Drive|Dr|Lane|Ln|Court|Ct|Way|Terrace|Ter|Circle|Cir|Trail|Trl)\.?(?:[ \t]{0,4},?[ \t]{0,4}(?:Apt|Suite|Ste|Unit|#)[ \t]{0,4}[A-Za-z0-9-]{1,10})?\b/g },
  { category: 'SOCIAL_HANDLE', isSecret: false, stage: 'post', re: /\b(?:https?:\/\/(?:www\.)?(?:x\.com|twitter\.com|instagram\.com|tiktok\.com|linkedin\.com\/in)\/[A-Za-z0-9_.-]{2,40}|u\/[A-Za-z0-9_-]{3,24})\b/g },
  { category: 'CRYPTO_ADDRESS', isSecret: false, stage: 'post', re: /\b(?:bc1[ac-hj-np-z02-9]{25,62}|[13][a-km-zA-HJ-NP-Z1-9]{25,34}|0x[a-fA-F0-9]{40})\b/g, validate: (m, full, start) => (m.startsWith('0x') ? /\b(?:eth|ethereum|wallet|address|crypto|usdc|usdt)\b/i.test(full.slice(Math.max(0, start - 48), start + 48)) : true) },
];

const PRIOR_CLAIM_CUES = [
  /\b(?:you|we)\s+(?:already\s+)?(?:agreed|approved|promised|confirmed|said|told\s+me|waived)\b/i,
  /\blast\s+(?:session|chat|time|week)\s+(?:you|we)\b/i,
  /\bearlier\s+(?:you|we)\s+(?:agreed|approved|confirmed|said)\b/i,
  /\bremember\s+when\s+(?:you|we)\b/i,
];

const CATEGORY_GROUP_BY_ID = Object.fromEntries(TIER0_CATEGORIES.map((c) => [c.id, c.group]));

function scanTextInternal(text, opts = {}) {
  if (!text) return [];
  const allowedGroups = opts.presets ? new Set(opts.presets) : null;
  const applyImmunity = opts.codeDiffImmunity !== false;
  const hits = [];
  const collect = (stage, immune) => {
    for (const rule of RULES) {
      if (rule.stage !== stage) continue;
      if (allowedGroups) {
        const grp = CATEGORY_GROUP_BY_ID[rule.category];
        if (grp && !allowedGroups.has(grp)) continue;
      }
      const re = new RegExp(rule.re.source, rule.re.flags);
      let m;
      while ((m = re.exec(text)) !== null) {
        if (m[0].length === 0) { re.lastIndex += 1; continue; }
        let value = m[0];
        let start = m.index;
        let end = start + value.length;
        if (rule.valueGroup && m[rule.valueGroup]) {
          const inner = m[rule.valueGroup];
          const rel = m[0].lastIndexOf(inner);
          if (rel >= 0) { start = m.index + rel; end = start + inner.length; value = inner; }
        }
        if (stage === 'post' && applyImmunity && immune.some((sp) => start < sp.end && end > sp.start)) continue;
        if (rule.validate && !rule.validate(value, text, start)) continue;
        hits.push({ category: rule.category, isSecret: rule.isSecret, start, end, value });
      }
    }
  };
  collect('pre', []);
  const immune = [];
  if (applyImmunity) {
    for (const pat of IMMUNE_PATTERNS) {
      const re = new RegExp(pat.source, pat.flags);
      let m;
      while ((m = re.exec(text)) !== null) {
        if (m[0].length === 0) { re.lastIndex += 1; continue; }
        immune.push({ start: m.index, end: m.index + m[0].length });
      }
    }
  }
  collect('post', immune);
  hits.sort((a, b) => a.start - b.start || Number(b.isSecret) - Number(a.isSecret) || b.end - a.end);
  const resolved = [];
  let cursor = -1;
  for (const h of hits) {
    if (h.start < cursor) continue;
    resolved.push(h);
    cursor = h.end;
  }
  return resolved;
}

function formatPlaceholder(hit, vaultState) {
  if (hit.isSecret) return `[${hit.category}_REDACTED]`;
  if (!vaultState) return `[${hit.category}]`;
  const key = `${hit.category}:${hit.value}`;
  const existing = vaultState.map.get(key);
  if (existing) return existing;
  const next = (vaultState.counters[hit.category] ?? 0) + 1;
  vaultState.counters[hit.category] = next;
  const handle = `[${hit.category}_${vaultState.nonce}_${next}]`;
  vaultState.map.set(key, handle);
  return handle;
}

export function redactOnePass(text, opts = {}) {
  const hits = scanTextInternal(text, opts);
  if (hits.length === 0) return text;
  let out = '';
  let last = 0;
  for (const h of hits) {
    out += text.slice(last, h.start) + formatPlaceholder(h);
    last = h.end;
  }
  return out + text.slice(last);
}

export function longestSurvivingRun(needle, haystack) {
  if (!needle || !haystack) return 0;
  if (haystack.includes(needle)) return needle.length;
  let best = 0;
  for (let i = 0; i < needle.length; i += 1) {
    if (needle.length - i <= best) break;
    for (let len = best + 1; i + len <= needle.length; len += 1) {
      if (haystack.includes(needle.slice(i, i + len))) best = len;
      else break;
    }
  }
  return best;
}

export function hasSignificantLeak(secret, output) {
  if (!secret) return false;
  const threshold = Math.min(secret.length, 12);
  return longestSurvivingRun(secret, output) >= threshold;
}

export function parseEditableGuardsPolicy(rawText) {
  const trimmed = String(rawText || '').trim();
  const fmMatch = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(trimmed);
  if (!fmMatch) return { ok: false, error: 'Missing YAML frontmatter delimited by --- lines.' };
  const settings = { mode: 'enforce', streamOutput: 'redact', piiEnabled: true, holdbackChars: 256, presets: ['secrets', 'pii', 'financial', 'clinical'], codeDiffImmunity: true };
  const validTop = new Set(['guards_spec', 'mode', 'preset', 'allow_subdir_relax', 'boundaries', 'pii_redaction', 'premise_guard']);
  const validB = new Set(['input', 'tool_call', 'tool_output', 'stream_output', 'memory_write']);
  const validStream = new Set(['off', 'flag', 'redact', 'block']);
  const validToolCall = new Set(['off', 'flag', 'block_secrets', 'redact', 'block']);
  const validMemoryWrite = new Set(['off', 'flag', 'redact', 'verify_and_redact', 'block']);
  const blockSections = new Set(['boundaries', 'pii_redaction', 'premise_guard']);
  const validPii = new Set(['enabled', 'presets', 'style', 'code_diff_immunity', 'holdback_chars', 'max_token_chars', 'max_block_chars', 'vault_enabled', 'vault_allow_tools', 'deny_paths', 'allowlist', 'denylist']);
  const validPrem = new Set(['enabled', 'cue_gate', 'min_confidence', 'revisions', 'fail_open']);
  const validPresets = new Set(['secrets', 'pii', 'financial', 'clinical']);
  const seenTop = new Set();
  const seenSection = new Map();
  let section = '';
  const lines = fmMatch[1].split(/\r?\n/);
  for (let i = 0; i < lines.length; i += 1) {
    const stripped = lines[i].replace(/#.*$/, '').trimEnd();
    if (!stripped.trim()) continue;
    const indent = stripped.length - stripped.trimStart().length;
    const content = stripped.trim();
    if (indent === 0) {
      const m = /^([a-zA-Z0-9_]+)\s*:\s*(.*)$/.exec(content);
      if (!m) return { ok: false, error: `Line ${i + 2}: invalid top-level YAML syntax.` };
      const [, key, valRaw] = m;
      if (!validTop.has(key)) return { ok: false, error: `Line ${i + 2}: unknown key "${key}".` };
      if (seenTop.has(key)) return { ok: false, error: `Line ${i + 2}: duplicate key "${key}".` };
      seenTop.add(key);
      if (blockSections.has(key)) {
        if (valRaw.trim() !== '') {
          return { ok: false, error: `Line ${i + 2}: "${key}" must be a block mapping (inline mappings are not supported).` };
        }
        section = key;
        seenSection.set(section, new Set());
        continue;
      }
      section = '';
      const val = valRaw.replace(/^["']|["']$/g, '').trim();
      if (key === 'mode') {
        if (val !== 'enforce' && val !== 'dry-run') return { ok: false, error: `Line ${i + 2}: mode must be "enforce" or "dry-run".` };
        settings.mode = val;
      }
      continue;
    }
    if (!section) return { ok: false, error: `Line ${i + 2}: unexpected indented line outside a section.` };
    if (content.startsWith('- ')) continue;
    const m = /^([a-zA-Z0-9_]+)\s*:\s*(.*)$/.exec(content);
    if (!m) return { ok: false, error: `Line ${i + 2}: invalid nested YAML syntax.` };
    const [, key, valRaw] = m;
    const val = valRaw.replace(/^["']|["']$/g, '').trim();
    const secSet = seenSection.get(section);
    if (secSet) {
      if (secSet.has(key)) return { ok: false, error: `Line ${i + 2}: duplicate key "${section}.${key}".` };
      secSet.add(key);
    }
    if (section === 'boundaries') {
      if (!validB.has(key)) return { ok: false, error: `Line ${i + 2}: unknown boundary key "${key}".` };
      if (key === 'stream_output') {
        if (!validStream.has(val)) return { ok: false, error: `Line ${i + 2}: stream_output must be off, flag, redact, or block.` };
        settings.streamOutput = val;
      } else if (key === 'tool_call') {
        if (!validToolCall.has(val)) return { ok: false, error: `Line ${i + 2}: tool_call must be off, flag, block_secrets, redact, or block.` };
      } else if (key === 'memory_write') {
        if (!validMemoryWrite.has(val)) return { ok: false, error: `Line ${i + 2}: memory_write must be off, flag, redact, verify_and_redact, or block.` };
      } else if (!validStream.has(val)) {
        return { ok: false, error: `Line ${i + 2}: ${key} must be off, flag, redact, or block.` };
      }
    } else if (section === 'pii_redaction') {
      if (!validPii.has(key)) return { ok: false, error: `Line ${i + 2}: unknown pii_redaction key "${key}".` };
      if (key === 'enabled') {
        if (val !== 'true' && val !== 'false') return { ok: false, error: `Line ${i + 2}: pii_redaction.enabled must be true or false.` };
        settings.piiEnabled = val === 'true';
      } else if (key === 'holdback_chars') {
        const n = Number(val);
        if (!Number.isInteger(n) || n < 64 || n > 1024) return { ok: false, error: `Line ${i + 2}: holdback_chars must be an integer between 64 and 1024.` };
        settings.holdbackChars = n;
      } else if (key === 'code_diff_immunity') {
        if (val !== 'true' && val !== 'false') return { ok: false, error: `Line ${i + 2}: code_diff_immunity must be true or false.` };
        settings.codeDiffImmunity = val === 'true';
      } else if (key === 'presets') {
        const am = /^\[(.*)\]$/.exec(valRaw.trim());
        if (!am) return { ok: false, error: `Line ${i + 2}: presets must be a bracket list like [secrets, pii].` };
        const parsed = am[1].split(',').map((s) => s.replace(/^["'\s]+|["'\s]+$/g, '')).filter(Boolean);
        for (const p of parsed) if (!validPresets.has(p)) return { ok: false, error: `Line ${i + 2}: unknown preset "${p}".` };
        settings.presets = parsed;
      }
    } else if (section === 'premise_guard') {
      if (!validPrem.has(key)) return { ok: false, error: `Line ${i + 2}: unknown premise_guard key "${key}".` };
    } else {
      return { ok: false, error: `Line ${i + 2}: unexpected nested key under "${section}".` };
    }
  }
  return { ok: true, policy: settings };
}

export function partitionText(text, mode, seed = 20261226) {
  if (!text) return [];
  if (mode === '1-byte') return Array.from(text);
  const fixedSize =
    mode === '3-byte' ? 3 :
    mode === '4-char' ? 4 :
    mode === '16-byte' || mode === '16-char' ? 16 :
    mode === '64-char' ? 64 :
    mode === '256-char' ? 256 : null;
  if (fixedSize !== null) {
    const out = [];
    for (let i = 0; i < text.length; i += fixedSize) out.push(text.slice(i, i + fixedSize));
    return out;
  }
  let s = seed >>> 0;
  const chunks = [];
  let i = 0;
  while (i < text.length) {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    const len = 1 + (s % 40);
    chunks.push(text.slice(i, i + len));
    i += len;
  }
  return chunks;
}

export function runNaivePerChunkRegex(chunks, scanOpts = {}) {
  let out = '';
  for (const chunk of chunks) out += redactOnePass(chunk, scanOpts);
  return out;
}

const STREAM_HOLDBACK_CHARS = 256;
const STREAM_LEFT_CONTEXT_CHARS = 96;
const STREAM_MAX_TOKEN_CHARS = 2048;
const STREAM_MAX_BLOCK_CHARS = 4096;
const PEM_END_TAIL_CHARS = 64;
const PEM_BEGIN_RE = /-----BEGIN [A-Z0-9 ]{0,24}PRIVATE KEY-----/g;
const PEM_END_RE = /-----END [A-Z0-9 ]{0,24}PRIVATE KEY-----/;

const MULTI_PART_ANCHORS = [
  /-----BEGIN [A-Z0-9 ]{0,24}PRIVATE KEY-----[\s\S]*$/,
  /\beyJ[A-Za-z0-9_-]{4,1024}(?:\.[A-Za-z0-9_-]{0,1024}){0,2}$/,
  /\b(?:postgres(?:ql)?|mysql|mariadb|mongodb(?:\+srv)?|rediss?|amqps?):\/\/[^\s"'`<>]{0,256}$/i,
  /\b(?:sk-proj-|sk-ant-|github_pat_|gh[pousr]_|AKIA|ASIA|AIza|sk_live_|rk_live_|whsec_|xox[abprs]-|npm_|SG\.|hf_|dckr_pat_|dop_v1_)[A-Za-z0-9._-]{0,256}$/,
];

function findOpenPemIndex(text) {
  PEM_BEGIN_RE.lastIndex = 0;
  let lastOpen = -1;
  let m;
  while ((m = PEM_BEGIN_RE.exec(text)) !== null) {
    if (!PEM_END_RE.test(text.slice(m.index + m[0].length))) lastOpen = m.index;
  }
  return lastOpen;
}

function computeSafeCutIndex(windowText, leftLen, pendingLen, holdbackChars = STREAM_HOLDBACK_CHARS) {
  const defaultSafe = Math.max(0, pendingLen - holdbackChars);
  if (defaultSafe === 0) return 0;
  let safeCut = defaultSafe;
  for (const anchor of MULTI_PART_ANCHORS) {
    const m = anchor.exec(windowText);
    if (m && typeof m.index === 'number') {
      const pendingAnchorStart = Math.max(0, m.index - leftLen);
      if (pendingAnchorStart < safeCut && pendingLen - pendingAnchorStart <= STREAM_MAX_TOKEN_CHARS) {
        safeCut = pendingAnchorStart;
      }
    }
  }
  const pending = windowText.slice(leftLen);
  if (safeCut > 0 && safeCut < pendingLen && !/\s/.test(pending[safeCut - 1]) && !/\s/.test(pending[safeCut])) {
    let probe = safeCut;
    while (probe > 0 && !/\s/.test(pending[probe - 1]) && safeCut - probe < STREAM_MAX_TOKEN_CHARS) probe -= 1;
    if (safeCut - probe < STREAM_MAX_TOKEN_CHARS) safeCut = probe;
  }
  if (safeCut > 0 && safeCut < pendingLen) {
    const code = pending.charCodeAt(safeCut - 1);
    if (code >= 0xd800 && code <= 0xdbff) safeCut -= 1;
  }
  return Math.max(0, safeCut);
}

const DEFAULT_VAULT_ALLOWLIST = { 'billing.lookupCustomer': ['email'] };
const TOOL_CALL_LINE_RE = /([a-z][a-z0-9_]*\.[a-zA-Z0-9_]+)\(\{\s*([a-zA-Z0-9_]+)\s*:\s*([^}\n]+)\}\)/g;

function evaluateDemoToolCalls(text, hasVaultedEntries, allowToolKeys = DEFAULT_VAULT_ALLOWLIST) {
  if (!hasVaultedEntries) return [];
  const decisions = [];
  TOOL_CALL_LINE_RE.lastIndex = 0;
  let m;
  while ((m = TOOL_CALL_LINE_RE.exec(text)) !== null) {
    const toolName = m[1];
    const argKey = m[2];
    const allowedKeys = Object.prototype.hasOwnProperty.call(allowToolKeys, toolName) ? allowToolKeys[toolName] : undefined;
    decisions.push({ toolName, argKey, outcome: Boolean(allowedKeys && allowedKeys.includes(argKey)) ? 'RESTORED' : 'VAULT_TOOL_UNAUTHORIZED' });
  }
  return decisions;
}

export function runAgentosGuardStream(rawText, splitMode, options = {}) {
  const holdbackChars = Math.max(64, options.holdbackChars ?? STREAM_HOLDBACK_CHARS);
  const scanOpts = { presets: options.presets, codeDiffImmunity: options.codeDiffImmunity };
  const policyMode = options.mode ?? 'enforce';
  const streamOutput = options.streamOutput ?? 'redact';
  const piiEnabled = options.piiEnabled !== false;
  const shouldRedact = policyMode === 'enforce' && piiEnabled && (streamOutput === 'redact' || streamOutput === 'block');
  const chunks = partitionText(rawText, splitMode, options.seed);
  const naiveOutput = !shouldRedact ? rawText : runNaivePerChunkRegex(chunks, scanOpts);
  const singlePassOutput = !shouldRedact ? rawText : redactOnePass(rawText, scanOpts);
  const naiveFirstEmitChar = chunks.length > 0 ? chunks[0].length : 0;
  const sessionNonce = options.sessionNonce ?? generateVaultSessionNonce();
  const vaultState = options.enableVaultDemo ? { nonce: sessionNonce, counters: {}, map: new Map() } : undefined;
  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();

  let leftContext = '';
  let pending = '';
  let guardedOutput = '';
  let fedChars = 0;
  let guardedFirstEmitChar = null;
  let maxHoldbackChars = 0;
  let overflowDrains = 0;
  let pemDrainMode = false;
  let pemDrainTail = '';
  const detections = [];
  const countsByCategory = {};

  const emitSegment = (segPendingLen, isFinal) => {
    if (segPendingLen <= 0 && !isFinal) return;
    const windowText = leftContext + pending;
    const leftLen = leftContext.length;
    const targetEnd = isFinal ? windowText.length : leftLen + segPendingLen;
    const hits = scanTextInternal(windowText, scanOpts).filter((h) => h.end > leftLen && h.start < targetEnd);
    let effectiveTarget = targetEnd;
    if (!isFinal) {
      for (const h of hits) {
        if (h.start < effectiveTarget && h.end > effectiveTarget) effectiveTarget = Math.max(leftLen, h.start);
      }
    }
    const commitHits = hits.filter((h) => h.start >= leftLen && h.end <= effectiveTarget);
    let cursor = leftLen;
    let chunkOut = '';
    for (const h of commitHits) {
      if (h.start < cursor) continue;
      const placeholder = formatPlaceholder(h, vaultState);
      chunkOut += windowText.slice(cursor, h.start) + (!shouldRedact ? windowText.slice(h.start, h.end) : placeholder);
      detections.push({ category: h.category, isSecret: h.isSecret, start: h.start - leftLen, end: h.end - leftLen, placeholder });
      countsByCategory[h.category] = (countsByCategory[h.category] ?? 0) + 1;
      cursor = h.end;
    }
    chunkOut += windowText.slice(cursor, effectiveTarget);
    if (chunkOut.length > 0 && guardedFirstEmitChar === null) guardedFirstEmitChar = fedChars;
    guardedOutput += chunkOut;
    const consumedPending = effectiveTarget - leftLen;
    const consumedRaw = pending.slice(0, consumedPending);
    leftContext = (leftContext + consumedRaw).slice(-STREAM_LEFT_CONTEXT_CHARS);
    pending = pending.slice(consumedPending);
  };

  for (const chunk of chunks) {
    fedChars += chunk.length;
    let incoming = chunk;
    if (pemDrainMode) {
      const prevTailLen = pemDrainTail.length;
      const combined = pemDrainTail + incoming;
      const endMatch = PEM_END_RE.exec(combined);
      if (endMatch) {
        const endInCombined = endMatch.index + endMatch[0].length;
        const consumedFromIncoming = Math.max(0, endInCombined - prevTailLen);
        if (!shouldRedact && consumedFromIncoming > 0) {
          if (guardedFirstEmitChar === null) guardedFirstEmitChar = fedChars;
          guardedOutput += incoming.slice(0, consumedFromIncoming);
        }
        incoming = incoming.slice(consumedFromIncoming);
        pemDrainMode = false;
        pemDrainTail = '';
        if (!incoming) continue;
      } else {
        if (!shouldRedact && incoming.length > 0) {
          if (guardedFirstEmitChar === null) guardedFirstEmitChar = fedChars;
          guardedOutput += incoming;
        }
        pemDrainTail = combined.slice(-PEM_END_TAIL_CHARS);
        continue;
      }
    }
    pending += incoming;
    if (pending.length > maxHoldbackChars) maxHoldbackChars = pending.length;
    const windowText = leftContext + pending;
    const leftLen = leftContext.length;
    const openPemWinIdx = findOpenPemIndex(windowText);
    const pemAllowed = piiEnabled && (!options.presets || options.presets.includes('secrets'));
    if (pemAllowed && openPemWinIdx >= leftLen) {
      const relPemStart = openPemWinIdx - leftLen;
      if (pending.length - relPemStart >= STREAM_MAX_BLOCK_CHARS) {
        if (relPemStart > 0) emitSegment(relPemStart, false);
        const pemOut = shouldRedact ? '[PEM_PRIVATE_KEY_REDACTED]' : pending;
        if (pemOut.length > 0 && guardedFirstEmitChar === null) guardedFirstEmitChar = fedChars;
        guardedOutput += pemOut;
        detections.push({ category: 'PEM_PRIVATE_KEY', isSecret: true, start: 0, end: STREAM_MAX_BLOCK_CHARS, placeholder: '[PEM_PRIVATE_KEY_REDACTED]' });
        countsByCategory.PEM_PRIVATE_KEY = (countsByCategory.PEM_PRIVATE_KEY ?? 0) + 1;
        overflowDrains += 1;
        pemDrainMode = true;
        pemDrainTail = pending.slice(-PEM_END_TAIL_CHARS);
        pending = '';
        continue;
      }
    }
    const safeCut = computeSafeCutIndex(windowText, leftLen, pending.length, holdbackChars);
    if (safeCut > 0) emitSegment(safeCut, false);
  }
  if (!pemDrainMode) emitSegment(pending.length, true);

  const t1 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const elapsedMs = Math.max(0.01, Number((t1 - t0).toFixed(2)));
  let priorClaimCuePhrase = null;
  for (const cue of PRIOR_CLAIM_CUES) {
    const m = cue.exec(rawText);
    if (m) { priorClaimCuePhrase = m[0]; break; }
  }
  const priorClaimCueMatched = priorClaimCuePhrase !== null;
  const premiseCheckRequired = Boolean(options.enablePremiseGateDemo && priorClaimCueMatched);
  const allowMemoryWrite = !premiseCheckRequired;
  const secretSubs = options.expectedSecretSubstrings ?? [];
  const diffSubs = options.preservedDiffSubstrings ?? [];
  const effectiveCheckList = secretSubs.length > 0 ? secretSubs : scanTextInternal(rawText, scanOpts).map((h) => h.value);
  const leakedValuesNaive = effectiveCheckList.filter((s) => hasSignificantLeak(s, naiveOutput));
  const naiveLeakCount = leakedValuesNaive.length;
  const guardedLeakCount = effectiveCheckList.filter((s) => hasSignificantLeak(s, guardedOutput)).length;
  const singlePassLeakCount = effectiveCheckList.filter((s) => hasSignificantLeak(s, singlePassOutput)).length;
  const diffFalsePositives = diffSubs.filter((s) => !guardedOutput.includes(s)).length;
  const vaultDecisions = options.enableVaultDemo ? evaluateDemoToolCalls(rawText, (vaultState?.map.size ?? 0) > 0, options.allowToolKeys) : [];

  return {
    naiveOutput,
    guardedOutput,
    singlePassOutput,
    leakedValuesNaive,
    naiveLeakCount,
    guardedLeakCount,
    singlePassLeakCount,
    naiveFirstEmitChar,
    guardedFirstEmitChar: guardedFirstEmitChar ?? rawText.length,
    effectiveCheckTotal: effectiveCheckList.length,
    diffFalsePositives,
    detections,
    countsByCategory,
    elapsedMs,
    chunkCount: chunks.length,
    maxHoldbackChars,
    overflowDrains,
    priorClaimCueMatched,
    priorClaimCuePhrase,
    premiseCheckRequired,
    allowMemoryWrite,
    sessionNonce,
    vaultDecisions,
    auditReceipt: {
      guards_spec: '1.0',
      mode: policyMode,
      boundary: 'stream_output',
      splitMode,
      chunksIn: chunks.length,
      charsIn: rawText.length,
      charsOut: guardedOutput.length,
      firstEmitChar: guardedFirstEmitChar ?? rawText.length,
      holdbackChars,
      leftContextChars: STREAM_LEFT_CONTEXT_CHARS,
      maxBlockChars: STREAM_MAX_BLOCK_CHARS,
      overflowDrains,
      processingMs: elapsedMs,
      detectionsTotal: detections.length,
      countsByCategory,
      rawValuesLogged: 0,
    },
  };
}

export function runRandomCutEquivalence(text, trials = 200, policyOpts = {}) {
  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const mode = policyOpts.mode ?? 'enforce';
  const streamOutput = policyOpts.streamOutput ?? 'redact';
  const piiEnabled = policyOpts.piiEnabled !== false;
  const shouldRedact = mode === 'enforce' && piiEnabled && (streamOutput === 'redact' || streamOutput === 'block');
  const expected = !shouldRedact ? text : redactOnePass(text, { presets: policyOpts.presets, codeDiffImmunity: policyOpts.codeDiffImmunity });
  let passed = 0;
  for (let i = 0; i < trials; i += 1) {
    const res = runAgentosGuardStream(text, 'random', {
      holdbackChars: policyOpts.holdbackChars ?? STREAM_HOLDBACK_CHARS,
      presets: policyOpts.presets,
      codeDiffImmunity: policyOpts.codeDiffImmunity,
      mode,
      streamOutput,
      piiEnabled,
      seed: 20261226 + i * 7919,
    });
    if (res.guardedOutput === expected) passed += 1;
  }
  const t1 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  return { passed, total: trials, elapsedMs: Math.max(1, Math.round(t1 - t0)) };
}

export function buildDemoPresets() {
  const synthOpenAi = ['sk', 'proj', '9K8mN7pQ6rS5tU4vW3xY2zA1bC0dE9fG8hJ7kL6m'].join('-');
  const synthGithub = ['ghp', '4f8K2mN9pQ7rS1tU6vW3xY5zA8bC0dE2fG9h'].join('_');
  const synthDb = ['postgres://svc_ci:', 'P4ssw0rd_9x2kL8mN', '@db.internal:5432/billing'].join('');
  const synthSsn = ['412', '88', '9341'].join('-');
  const gitCommit = 'a571293084dc9f7e8348b866c89e089e6fd2aef1';
  const sampleUuid = '550e8400-e29b-41d4-a716-446655440000';
  const sriHash = 'sha512-9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08=';
  const contextLines = Array.from({ length: 18 }, (_, i) => `   const row${i} = await store.read(batch[${i}], { retries: 3 });`);

  return [
    {
      id: 'sse-secret-diff',
      label: 'Key in a diff',
      setupSentence: 'A coding assistant prints a diff that contains three live credentials and an SSN.',
      defaultSplitMode: '16-char',
      sampleInput: [
        `commit ${gitCommit}`,
        `@@ -14,3 +14,24 @@ export const requestId = "${sampleUuid}";`,
        ...contextLines,
        `OPENAI_API_KEY=${synthOpenAi}`,
        `GITHUB_TOKEN=${synthGithub}`,
        `DATABASE_URL=${synthDb}`,
        `Customer SSN on ticket: ${synthSsn}`,
        `integrity: ${sriHash}`,
      ].join('\n'),
      expectedSecretSubstrings: [synthOpenAi, synthGithub, synthDb, synthSsn],
      preservedDiffSubstrings: [gitCommit, sampleUuid, sriHash],
    },
  ];
}

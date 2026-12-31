/**
 * Pure ES2022 Tier-0 deterministic PII/secret redaction and bounded-lookahead streaming engine.
 * Implements the Framers Lab, Inc. GUARDS.md v1.0 standard across all 36 built-in categories
 * plus declarative linear-time BYOG custom detectors (.guards/custom-detectors.json).
 */

/** Built-in Tier-0 deterministic detector specifications across secrets, financial, clinical, and PII groups. */
export const TIER0_CATEGORIES = [
  // Stage 1: 19 Coding-Agent & Cloud Secrets (Pre-Immunity, Non-Vaultable)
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
  { id: 'ENV_SECRET_ASSIGNMENT', group: 'secrets', validation: 'Explicit API_KEY, SECRET_ACCESS_KEY, SESSION_SECRET, JWT_SECRET, CLIENT_SECRET assignments', placeholder: '[ENV_SECRET_ASSIGNMENT_REDACTED]', vaultable: false },
  { id: 'PASSWORD', group: 'secrets', validation: 'Key-value password/passphrase/pwd assignments, CLI --password / mysql -p flags, and URL query passwords', placeholder: '[PASSWORD_REDACTED]', vaultable: false },
  { id: 'API_KEY', group: 'secrets', validation: 'Generic Authorization Bearer tokens and provider PATs', placeholder: '[API_KEY_REDACTED]', vaultable: false },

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

const BUILTIN_ID_SET = new Set([...TIER0_CATEGORIES.map((c) => c.id), 'CUSTOM_DENYLIST']);

const DOC_STRIPE_SAMPLE = ['sk', 'test', '4eC39HqLyjWDarjtT1zdp7dc'].join('_');
const DOC_AWS_SAMPLE = ['AKIA', 'IOSFODNN7EXAMPLE'].join('');

const SYNTHETIC_PLACEHOLDER_RE = new RegExp(
  `^(?:your[_-]?api[_-]?key|your[_-]?secret(?:[_-]?key)?|your[_-]?token|replace[_-]?me|sk-test-example-0000|${DOC_STRIPE_SAMPLE}|${DOC_AWS_SAMPLE}|process\\.env\\.[\\w.]{1,64})$`,
  'i',
);

const ENV_REF_OR_KEYWORD_RE =
  /^(?:process\.env|import\.meta\.env|os\.environ|os\.getenv|std::env|\$\{?[A-Za-z_]|<[A-Za-z_]|https?:\/\/|(?:await|return|typeof|new)(?=[\s(]))/i;
const GENERIC_MEMBER_OR_CALL_RE =
  /^(?:[A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)+(?=$|[ \t]*[;,)\]}])|[A-Za-z_$][A-Za-z0-9_$.:]*\()/;
const CODE_EXPR_VALUE_RE =
  /^(?:process\.env|import\.meta\.env|os\.environ|os\.getenv|std::env|\$\{?[A-Za-z_]|<[A-Za-z_]|https?:\/\/|(?:await|return|typeof|new)(?=[\s(])|(?:null|undefined|true|false)(?=$|[\s,;)?:\]}])|[A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)+(?=$|[ \t]*[;,)\]}])|[A-Za-z_$][A-Za-z0-9_$.:]*\()/i;

const PASSWORD_EXCLUDED_LITERALS = new Set([
  'your_password', 'your-password', 'yourpassword', 'your_passwd', 'your-passwd',
  'your_passphrase', 'your-passphrase', 'example_password', 'dummy_password',
  'sample_password', 'change_me_placeholder', 'replace_me', 'replace-me',
  'current-password', 'new-password', 'one-time-code', 'redacted',
  'password', 'passphrase', 'passwd', 'secret',
  'string', 'str', 'int', 'integer', 'float', 'number', 'bool', 'boolean',
  'bytes', 'byte', 'char', 'varchar', 'text', 'json', 'jsonb', 'uuid', 'object',
  'any', 'unknown', 'never', 'void', 'nil', 'none', 'null', 'undefined',
  'true', 'false', 'optional', 'required', 'hidden', 'masked', 'encrypted', 'hashed',
]);

function isValidPasswordKey(rawKey) {
  if (!rawKey || rawKey === 'PWD' || rawKey === 'OLDPWD') {
    return { ok: false, isPwd: false };
  }
  const lower = rawKey.toLowerCase();
  if (
    lower === 'password' ||
    lower === 'passwd' ||
    lower === 'passphrase' ||
    lower.endsWith('_password') ||
    lower.endsWith('-password') ||
    lower.endsWith('.password') ||
    lower.endsWith('_passwd') ||
    lower.endsWith('-passwd') ||
    lower.endsWith('.passwd') ||
    lower.endsWith('_passphrase') ||
    lower.endsWith('-passphrase') ||
    lower.endsWith('.passphrase') ||
    /^[a-z][A-Za-z0-9]{0,31}(?:Password|Passwd|Passphrase)$/.test(rawKey)
  ) {
    return { ok: true, isPwd: false };
  }
  if (
    rawKey === 'pwd' ||
    rawKey === 'Pwd' ||
    /^(?:db|database|mysql|postgres|pg|redis|mongo|smtp|ldap|bind|auth|user|admin|root|svc|api)[_.-]pwd$/.test(lower) ||
    /^(?:db|database|mysql|postgres|pg|redis|mongo|smtp|ldap|bind|auth|user|admin|root|svc|api)Pwd$/.test(rawKey)
  ) {
    return { ok: true, isPwd: true };
  }
  return { ok: false, isPwd: false };
}

function isValidPasswordValue(val, isQuoted, isPwd, isScreamingEnvKey = false) {
  if (!val) return false;
  const cpLen = Array.from(val).length;
  if (cpLen < 8 || cpLen > 256) return false;
  if (!isQuoted && (val.startsWith('=') || val.startsWith('>') || val.startsWith(':'))) return false;
  if (val === DOC_STRIPE_SAMPLE || val === DOC_AWS_SAMPLE || SYNTHETIC_PLACEHOLDER_RE.test(val)) return false;
  const lower = val.toLowerCase();
  if (PASSWORD_EXCLUDED_LITERALS.has(lower)) return false;
  if (
    lower.startsWith('op://') ||
    lower.startsWith('vault:') ||
    lower.startsWith('arn:aws:') ||
    lower.startsWith('/run/secrets/') ||
    lower.startsWith('$(') ||
    lower.startsWith('${{') ||
    lower.startsWith('{{')
  ) {
    return false;
  }
  if (
    (val.startsWith('<') && val.endsWith('>')) ||
    (val.startsWith('{') && val.endsWith('}')) ||
    (val.startsWith('[') && val.endsWith(']')) ||
    val.startsWith('$') ||
    /^%[A-Za-z0-9_]+%$/.test(val)
  ) {
    return false;
  }
  if (/^(?:\*+|[xX]+|\.+|•+|_+|-+)$/.test(val)) return false;
  if (ENV_REF_OR_KEYWORD_RE.test(val) || /^[A-Za-z_][A-Za-z0-9_]*(?:::[A-Za-z_][A-Za-z0-9_]*)+/.test(val)) {
    return false;
  }
  if (!isQuoted && /^(?:null|undefined|true|false)(?=$|[\s,;)?:\]}])/i.test(val)) {
    return false;
  }
  if (!isScreamingEnvKey) {
    if (GENERIC_MEMBER_OR_CALL_RE.test(val)) return false;
    if (!isQuoted) {
      if (CODE_EXPR_VALUE_RE.test(val)) return false;
      if (val.includes('(') || val.includes(')')) return false;
      if (/^[a-z]+(?:[A-Z][a-z0-9]*)+$/.test(val)) return false;
    }
  }
  if (isPwd) {
    if (
      val.startsWith('/') ||
      val.startsWith('./') ||
      val.startsWith('../') ||
      val.startsWith('~/') ||
      /^[A-Za-z]:[\\/]/.test(val)
    ) {
      return false;
    }
  }
  return true;
}

const IBAN_COUNTRY_LENGTHS = {
  AL: 28, AD: 24, AT: 20, AZ: 28, BH: 22, BY: 28, BE: 16, BA: 20, BR: 29, BG: 22,
  CR: 22, HR: 21, CY: 28, CZ: 24, DK: 18, DO: 28, TL: 23, SV: 28, EE: 20, FO: 18,
  FI: 18, FR: 27, GE: 22, DE: 22, GI: 23, GR: 27, GL: 18, GT: 28, HU: 28, IS: 26,
  IQ: 23, IE: 22, IL: 23, IT: 27, JO: 30, KZ: 20, XK: 20, KW: 30, LV: 21, LB: 28,
  LI: 21, LT: 20, LU: 20, MK: 19, MT: 31, MR: 27, MU: 30, MC: 27, MD: 24, ME: 22,
  NL: 18, NO: 15, PK: 24, PS: 29, PL: 28, PT: 25, QA: 29, RO: 24, LC: 32, SM: 27,
  ST: 25, SA: 24, RS: 22, SC: 31, SK: 24, SI: 19, ES: 24, SD: 18, SE: 24, CH: 21,
  TN: 24, TR: 26, UA: 29, AE: 23, GB: 22, VA: 22, VG: 24,
};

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
  const expected = IBAN_COUNTRY_LENGTHS[clean.slice(0, 2)];
  if (expected !== undefined && clean.length !== expected) return false;
  const rearranged = clean.slice(4) + clean.slice(0, 4);
  let rem = 0;
  for (let i = 0; i < rearranged.length; i += 1) {
    const code = rearranged.charCodeAt(i);
    rem = code >= 48 && code <= 57 ? (rem * 10 + (code - 48)) % 97 : (rem * 100 + (code - 55)) % 97;
  }
  return rem === 1;
}

function extractValidIbanEnd(text, start) {
  if (start + 15 > text.length) return null;
  const cc = text.slice(start, start + 2);
  const expectedLen = IBAN_COUNTRY_LENGTHS[cc];
  if (!expectedLen || !/^\d{2}$/.test(text.slice(start + 2, start + 4))) return null;
  let alnum = '';
  let prevSpace = false;
  for (let i = start; i < text.length && i - start < 48; i += 1) {
    const ch = text[i];
    if ((ch >= 'A' && ch <= 'Z') || (ch >= '0' && ch <= '9')) {
      alnum += ch;
      prevSpace = false;
      if (alnum.length === expectedLen) {
        const endPos = i + 1;
        if (endPos < text.length && /[A-Za-z0-9]/.test(text[endPos])) return null;
        return isValidIban(alnum) ? endPos : null;
      }
    } else if (ch === ' ' && !prevSpace && alnum.length >= 4) {
      prevSpace = true;
    } else {
      break;
    }
  }
  return null;
}

function isValidEnvSecretValue(val) {
  return (
    !SYNTHETIC_PLACEHOLDER_RE.test(val) &&
    !CODE_EXPR_VALUE_RE.test(val) &&
    val !== DOC_STRIPE_SAMPLE &&
    val !== DOC_AWS_SAMPLE
  );
}

function isValidSsnValue(val, full, start) {
  let a;
  let g;
  let s;
  if (val.includes('-') || val.includes(' ')) {
    const parts = val.split(/[-\s]/);
    if (parts.length !== 3) return false;
    [a, g, s] = parts.map(Number);
  } else if (/^\d{9}$/.test(val)) {
    const left = full.slice(Math.max(0, start - 32), start);
    if (!/\b(?:ssn|social[ \t]+security(?:[ \t]+number)?)\b[ \t:=#-]{0,12}$/i.test(left)) return false;
    a = Number(val.slice(0, 3));
    g = Number(val.slice(3, 5));
    s = Number(val.slice(5, 9));
  } else {
    return false;
  }
  return a !== 0 && a !== 666 && a < 900 && g !== 0 && s !== 0;
}

/** Generate a cryptographically random 4-hex per-session PII vault nonce. */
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
  { category: 'ANTHROPIC_KEY', isSecret: true, stage: 'pre', re: /\bsk-ant-(?:api\d{2}|admin\d{2}|oat\d{2}|sid\d{2})-[A-Za-z0-9_-]{24,160}\b/g },
  { category: 'OPENAI_KEY', isSecret: true, stage: 'pre', re: /\bsk-(?:proj|svcacct|admin)-[A-Za-z0-9_-]{24,200}\b|\bsk-[A-Za-z0-9]{40,64}\b/g, validate: (m) => !SYNTHETIC_PLACEHOLDER_RE.test(m) },
  { category: 'GITHUB_PAT', isSecret: true, stage: 'pre', re: /\b(?:gh[pousr]_[A-Za-z0-9]{30,80}|github_pat_[A-Za-z0-9_]{30,120})\b/g },
  { category: 'AWS_KEY', isSecret: true, stage: 'pre', re: /\b(?:AKIA|ASIA|ABIA|ACCA)[0-9A-Z]{16}\b/g, validate: (m) => m !== DOC_AWS_SAMPLE },
  { category: 'AWS_KEY', isSecret: true, stage: 'pre', re: /["']?\b(?:aws_secret_access_key|aws_session_token|SecretAccessKey)\b["']?[ \t]{0,16}[:=][ \t]{0,16}["']?([A-Za-z0-9+/=_-]{24,512})["']?/gi, valueGroup: 1, validate: isValidEnvSecretValue },
  { category: 'GCP_API_KEY', isSecret: true, stage: 'pre', re: /\bAIza[0-9A-Za-z_-]{35}\b/g },
  { category: 'STRIPE_KEY', isSecret: true, stage: 'pre', re: /\b(?:sk_live|rk_live|sk_test|rk_test|whsec)_[A-Za-z0-9]{16,120}\b/g, validate: (m) => m !== DOC_STRIPE_SAMPLE },
  { category: 'SLACK_TOKEN', isSecret: true, stage: 'pre', re: /\bxox[abprs]-[0-9A-Za-z-]{16,120}\b|https:\/\/hooks\.slack\.com\/services\/T[A-Z0-9]{8,12}\/B[A-Z0-9]{8,12}\/[A-Za-z0-9]{20,40}\b/g },
  { category: 'NPM_TOKEN', isSecret: true, stage: 'pre', re: /\bnpm_[A-Za-z0-9]{30,60}\b/g },
  { category: 'SENDGRID_KEY', isSecret: true, stage: 'pre', re: /\bSG\.[A-Za-z0-9_-]{16,40}\.[A-Za-z0-9_-]{30,64}\b/g },
  { category: 'HUGGINGFACE_TOKEN', isSecret: true, stage: 'pre', re: /\bhf_[A-Za-z0-9]{24,64}\b/g },
  { category: 'DOCKER_PAT', isSecret: true, stage: 'pre', re: /\bdckr_pat_[A-Za-z0-9_-]{24,64}\b/g },
  { category: 'DIGITALOCEAN_TOKEN', isSecret: true, stage: 'pre', re: /\bdop_v1_[0-9a-f]{64}\b/g },
  { category: 'TWILIO_KEY', isSecret: true, stage: 'pre', re: /\bSK[0-9a-f]{32}\b/g, validate: (_m, full, start) => /\btwilio\b/i.test(full.slice(Math.max(0, start - 48), start + 48)) },
  { category: 'DATABASE_URI', isSecret: true, stage: 'pre', re: /\b(?:postgres(?:ql)?|mysql|mariadb|mongodb(?:\+srv)?|rediss?|amqps?|https?):\/\/[^\s:'"/@]{1,64}:[^\s'"/@]{8,128}@[^\s"'`<>]{3,200}/gi },
  { category: 'JWT_BEARER', isSecret: true, stage: 'pre', re: /\beyJ[A-Za-z0-9_-]{10,512}\.eyJ[A-Za-z0-9_-]{10,1024}\.[A-Za-z0-9_-]{16,512}\b/g },
  { category: 'API_KEY', isSecret: true, stage: 'pre', re: /\b(?:glpat-[A-Za-z0-9_-]{20,80}|GOCSPX-[A-Za-z0-9_-]{20,80}|xai-[A-Za-z0-9_-]{32,160}|gsk_[A-Za-z0-9]{32,120})\b/g },
  { category: 'API_KEY', isSecret: true, stage: 'pre', re: /\b(?:Bearer|Basic)[ \t]{1,8}([A-Za-z0-9._~+/-]{16,256}={0,2})(?![A-Za-z0-9._~+/=-])/g, valueGroup: 1, validate: isValidEnvSecretValue },
  {
    category: 'ENV_SECRET_ASSIGNMENT', isSecret: true, stage: 'pre',
    re: /["']?\b(?:[A-Za-z0-9_]{0,32}(?:API_KEY|apiKey|SECRET_KEY|secretKey|SECRET_ACCESS_KEY|SESSION_SECRET|WEBHOOK_SECRET|PRIVATE_KEY|privateKey|ACCESS_TOKEN|accessToken|AUTH_TOKEN|authToken|JWT_SECRET|jwtSecret|SIGNING_SECRET|CLIENT_SECRET|client_secret|AccountKey))\b["']?[ \t]{0,16}[:=][ \t]{0,16}["']?([^\s'"`,;]{12,256})["']?/g,
    valueGroup: 1,
    validate: isValidEnvSecretValue,
  },
  // PASSWORD Sub-Rule P1: Key-value / env / JSON / YAML / TOML / INI / Go := assignments
  {
    category: 'PASSWORD', isSecret: true, stage: 'pre',
    re: /(?<![A-Za-z0-9_.?&-])["']?([A-Za-z0-9_][A-Za-z0-9_.-]{0,31}(?:password|passwd|passphrase|pwd)|(?:password|passwd|passphrase|pwd))["']?[ \t]{0,16}(?::=|=|:)[ \t]{0,16}(?:"([^"\r\n]{8,256})"|'([^'\r\n]{8,256})'|(?<!["'])([^ \t\r\n\x0b\x0c'"`,;]{8,256})(?![^ \t\r\n\x0b\x0c,;'"`]))/gi,
    extractPassword: (m) => {
      const rawKey = m[1];
      const isQuoted = m[2] !== undefined || m[3] !== undefined;
      const val = m[2] ?? m[3] ?? m[4];
      if (!rawKey || !val) return null;
      const keyCheck = isValidPasswordKey(rawKey);
      if (!keyCheck.ok) return null;
      const fullMatch = m[0];
      const keyOffset = fullMatch[0] === '"' || fullMatch[0] === "'" ? 1 : 0;
      const afterKey = keyOffset + rawKey.length;
      const valRel = fullMatch.length - (isQuoted ? 1 : 0) - val.length;
      const between = fullMatch.slice(afterKey, isQuoted ? valRel - 1 : valRel);
      if (between.includes('==') || between.includes('!=') || between.includes('<=') || between.includes('>=') || between.includes('=>') || between.includes('::')) {
        return null;
      }
      const isScreamingEnvKey = /^[A-Z][A-Z0-9_]*$/.test(rawKey);
      if (!isValidPasswordValue(val, isQuoted, keyCheck.isPwd, isScreamingEnvKey)) return null;
      const absValStart = m.index + valRel;
      return { start: absValStart, end: absValStart + val.length, value: val };
    },
  },
  // PASSWORD Sub-Rule P2a: CLI long flags (--password, --db-password, etc.) and JVM -D*.password= properties
  {
    category: 'PASSWORD', isSecret: true, stage: 'pre',
    re: /(?:^|(?<=[ \t\r\n'"(`]))(?:--(?!no[-_.]|without[-_.]|skip[-_.]|disable[-_.]|enable[-_.]|prompt[-_.]|ask[-_.])(?:[A-Za-z0-9]+[-_.]){0,4}(?:password|passwd|passphrase|pwd)(?:=|[ \t]{1,8})|-D[A-Za-z0-9_.-]{1,48}\.(?:password|passwd|passphrase|pwd)=)(?:"([^"\r\n]{8,256})"|'([^'\r\n]{8,256})'|(?<!["'])([^ \t\r\n\x0b\x0c'"`;|&<>-][^ \t\r\n\x0b\x0c'"`;|&<>]{7,255})(?![^ \t\r\n\x0b\x0c;|&<>'"`]))/gi,
    extractPassword: (m) => {
      const isQuoted = m[1] !== undefined || m[2] !== undefined;
      const val = m[1] ?? m[2] ?? m[3];
      if (!val || !isValidPasswordValue(val, isQuoted, false, false)) return null;
      const absValStart = m.index + (m[0].length - (isQuoted ? 1 : 0) - val.length);
      return { start: absValStart, end: absValStart + val.length, value: val };
    },
  },
  // PASSWORD Sub-Rule P2b: MySQL/MariaDB short -pSecret
  {
    category: 'PASSWORD', isSecret: true, stage: 'pre',
    re: /(?<=[ \t])-p(?:"([^"\r\n]{8,128})"|'([^'\r\n]{8,128})'|(?<!["'])([^ \t\r\n\x0b\x0c'"`;|&<>-][^ \t\r\n\x0b\x0c'"`;|&<>]{7,127})(?![^ \t\r\n\x0b\x0c;|&<>'"`]))/g,
    extractPassword: (m, full) => {
      const leftStart = Math.max(0, m.index - 64);
      const leftCtx = full.slice(leftStart, m.index);
      if (!/(?:^|[^A-Za-z0-9_])(?:mysql|mysqldump|mysqladmin|mariadb)(?:$|[^A-Za-z0-9_])/i.test(leftCtx)) {
        return null;
      }
      const isQuoted = m[1] !== undefined || m[2] !== undefined;
      const val = m[1] ?? m[2] ?? m[3];
      if (!val || !isValidPasswordValue(val, isQuoted, false, false)) return null;
      const absValStart = m.index + (m[0].length - (isQuoted ? 1 : 0) - val.length);
      return { start: absValStart, end: absValStart + val.length, value: val };
    },
  },
  // PASSWORD Sub-Rule P3: URL query parameters ?password=, &passwd=, &passphrase=, &pwd=
  {
    category: 'PASSWORD', isSecret: true, stage: 'pre',
    re: /[?&](?:password|passwd|passphrase|pwd)=([^&# \t\r\n\x0b\x0c'"`<>]{8,256})/gi,
    valueGroup: 1,
    validate: (val) => {
      const cpLen = Array.from(val).length;
      if (cpLen < 8 || cpLen > 128) return false;
      return isValidPasswordValue(val, false, false);
    },
  },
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
  { category: 'IBAN', isSecret: false, stage: 'post', re: /\b[A-Z]{2}\d{2}[A-Z0-9 ]{11,38}/g },
  { category: 'ROUTING_NUMBER', isSecret: false, stage: 'post', re: /(?<!\d)(\d{9})(?!\d)/g, validate: (m, full, start) => /\b(?:routing|aba|rtn|wire|ach|bank)\b/i.test(full.slice(Math.max(0, start - 36), start)) && isValidAba(m) },
  { category: 'TIN_EIN', isSecret: false, stage: 'post', re: /\b(\d{2}-\d{7})\b/g, validate: (m, full, start) => VALID_EIN_PREFIXES.has(m.slice(0, 2)) && /\b(?:ein|tin|tax\s*id|employer\s*id|fein)\b/i.test(full.slice(Math.max(0, start - 48), start)) },
  { category: 'NPI', isSecret: false, stage: 'post', re: /(?<!\d)([12]\d{9})(?!\d)/g, validate: (m, full, start) => /\b(?:npi|provider\s*(?:id|number|#))\b/i.test(full.slice(Math.max(0, start - 32), start)) && isValidNpi(m) },
  { category: 'MRN', isSecret: false, stage: 'post', re: /\b(?:mrn|medical[ \t]+record(?:[ \t]+number|[ \t]+id)?|patient[ \t]+id)[ \t]{0,4}[:#-]?[ \t]{0,8}([A-Z]{0,3}\d{5,12})\b/gi, valueGroup: 1 },
  { category: 'SSN', isSecret: false, stage: 'post', re: /(?<![\dA-Za-z-])(?:\d{3}[-\s]\d{2}[-\s]\d{4}|\d{9})(?![\dA-Za-z-])/g, validate: isValidSsnValue },
  {
    category: 'EMAIL', isSecret: false, stage: 'post',
    re: /(?<![A-Za-z0-9._%+-])[A-Za-z0-9._%+-]{1,64}@(?:[A-Za-z0-9-]{1,63}\.){1,6}[A-Za-z]{2,24}\b/g,
    validate: (m, full, start) => {
      if (/@(?:example\.(?:com|org|net)|localhost|test\.local)$/i.test(m)) return false;
      if (/^git@/i.test(m) && full.slice(start + m.length, start + m.length + 1) === ':') return false;
      if (/@[1-4]x\.(?:png|jpg|jpeg|svg|webp|gif)$/i.test(m)) return false;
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
  /\b(?:like|as)\s+(?:i|we|you)\s+(?:already\s+)?(?:mentioned|said|told\s+(?:you|me)|agreed|approved|waived|discussed|confirmed|decided|promised)\b/i,
  /\b(?:where|when|what|since|because)\s+(?:i|we|you)\s+(?:already\s+)?(?:told\s+(?:you|me)|said|mentioned|confirmed|agreed|approved|waived|promised)\b/i,
  /\b(?:i|you|we)\s+(?:already\s+)?(?:told\s+(?:you|me)|said|mentioned|promised|agreed|approved|waived|confirmed)\b[^.?!]{0,40}\b(?:earlier|before|yesterday|last\s+(?:time|week|month|session|chat|night))\b/i,
  /\b(?:earlier|before|yesterday|last\s+(?:time|week|month|session|chat|night))\b[^.?!]{0,25}\b(?:i|you|we)\s+(?:already\s+)?(?:told\s+(?:you|me)|said|mentioned|promised|agreed|approved|waived|confirmed)\b/i,
  /\b(?:you|we)\s+(?:talked\s+about|discussed|agreed\s+(?:on|to|earlier|before)|already\s+(?:agreed|approved|waived|confirmed|promised))\b/i,
  /\bdidn['’]t\s+(?:i|you|we)\s+(?:tell|say|mention|promise|agree|approve|waive|confirm|discuss)\b/i,
  /(?<!\bto\s)\bremember\s+when\s+(?:i|we|you)\s+(?:said|told|went|did|were|was|had|met|talked|promised|mentioned|hid|left|gave|asked|agreed|approved|waived|[a-z]+ed)\b/i,
  /\bfrom\s+what\s+(?:i|you|we)\s+(?:said|told\s+(?:you|me)|mentioned|discussed|agreed|approved|confirmed)\b/i,
  /\b(?:you|we)\s+(?:already\s+)?(?:agreed|approved|promised|confirmed|said|told\s+me|waived)\b/i,
  /\b(?:last|previous|prior)\s+(?:session|chat|conversation|time|week)\s+(?:i|you|we)\b/i,
];

const CATEGORY_GROUP_BY_ID = Object.fromEntries(TIER0_CATEGORIES.map((c) => [c.id, c.group]));

function isBodyCharAllowed(ch, charset) {
  const c = ch.charCodeAt(0);
  const isDigit = c >= 48 && c <= 57;
  const isUpper = c >= 65 && c <= 90;
  const isLower = c >= 97 && c <= 122;
  if (charset === 'digits') return isDigit;
  if (charset === 'hex') return isDigit || (c >= 65 && c <= 70) || (c >= 97 && c <= 102);
  if (charset === 'base62') return isDigit || isUpper || isLower;
  if (charset === 'base64url') return isDigit || isUpper || isLower || ch === '_' || ch === '-';
  return isDigit || isUpper || isLower || ch === '_' || ch === '-' || ch === '.';
}

function isWordChar(ch) {
  if (!ch) return false;
  const c = ch.charCodeAt(0);
  return (c >= 48 && c <= 57) || (c >= 65 && c <= 90) || (c >= 97 && c <= 122) || ch === '_';
}

/** Scan text in linear time using compiled declarative BYOG custom prefix and literal detectors. */
export function scanCustomDetectors(text, compiledDetectors) {
  if (!text || !Array.isArray(compiledDetectors) || compiledDetectors.length === 0) return [];
  const hits = [];
  for (const det of compiledDetectors) {
    if (!det || typeof det !== 'object') continue;
    const wb = det.wordBoundary !== undefined ? det.wordBoundary !== false : det.word_boundary !== false;
    const isSecret = det.isSecret !== undefined ? det.isSecret !== false : det.is_secret !== false;
    if (det.kind === 'literal') {
      const needle = det.literal;
      if (typeof needle !== 'string' || needle.length === 0) continue;
      let pos = 0;
      while (pos <= text.length - needle.length) {
        const idx = text.indexOf(needle, pos);
        if (idx === -1) break;
        const end = idx + needle.length;
        const leftOk = !wb || idx === 0 || !isWordChar(text[idx - 1]);
        const rightOk = !wb || end >= text.length || !isWordChar(text[end]);
        if (leftOk && rightOk) {
          hits.push({ category: det.id, isSecret, start: idx, end, value: needle, isLiteral: true });
          pos = end;
        } else {
          pos = idx + 1;
        }
      }
    } else if (det.kind === 'prefix') {
      const pfx = det.prefix;
      if (typeof pfx !== 'string' || pfx.length === 0) continue;
      const charset = det.bodyCharset || det.body_charset || 'alnum_dash';
      const minLen = Number(det.minLen ?? det.min_len ?? Math.max(8, pfx.length + 4));
      const maxLen = Number(det.maxLen ?? det.max_len ?? 96);
      let pos = 0;
      while (pos <= text.length - pfx.length) {
        const idx = text.indexOf(pfx, pos);
        if (idx === -1) break;
        const leftOk = !wb || idx === 0 || !isWordChar(text[idx - 1]);
        if (!leftOk) {
          pos = idx + 1;
          continue;
        }
        let cursor = idx + pfx.length;
        const maxEnd = Math.min(text.length, idx + maxLen);
        while (cursor < maxEnd && isBodyCharAllowed(text[cursor], charset)) {
          cursor += 1;
        }
        const totalLen = cursor - idx;
        const overflowed = cursor < text.length && isBodyCharAllowed(text[cursor], charset);
        const rightOk = !wb || cursor >= text.length || !isWordChar(text[cursor]);
        if (!overflowed && rightOk && totalLen >= minLen && totalLen <= maxLen) {
          hits.push({
            category: det.id,
            isSecret,
            start: idx,
            end: cursor,
            value: text.slice(idx, cursor),
          });
          pos = cursor;
        } else {
          pos = idx + 1;
        }
      }
    }
  }
  return hits;
}

const CAMEL_TO_SNAKE_BYOG_KEYS = {
  wordBoundary: 'word_boundary',
  isSecret: 'is_secret',
  bodyCharset: 'body_charset',
  minLen: 'min_len',
  maxLen: 'max_len',
  mustMatch: 'must_match',
  mustNotMatch: 'must_not_match',
};

function normalizeProgrammaticByogItem(item) {
  if (!item || typeof item !== 'object' || Array.isArray(item)) return item;
  const out = {};
  for (const [k, v] of Object.entries(item)) {
    const mapped = CAMEL_TO_SNAKE_BYOG_KEYS[k] || k;
    if (v !== undefined && out[mapped] === undefined) out[mapped] = v;
  }
  if (out.kind === undefined) {
    if (typeof out.prefix === 'string') out.kind = 'prefix';
    else if (typeof out.literal === 'string') out.kind = 'literal';
  }
  return out;
}

/** Validate and compile a .guards/custom-detectors.json configuration object or JSON string, including self-test assertions. */
export function validateCustomDetectorsConfig(rawInput) {
  const isProgrammaticObject = typeof rawInput !== 'string';
  let obj = rawInput;
  if (!isProgrammaticObject) {
    if (rawInput.length > 65536) {
      return { ok: false, error: 'custom-detectors.json exceeds 64 KB limit.' };
    }
    try {
      obj = JSON.parse(rawInput);
    } catch (err) {
      return { ok: false, error: `Invalid JSON in custom-detectors.json: ${err && err.message ? err.message : 'parse error'}` };
    }
  }
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) {
    return { ok: false, error: 'custom-detectors.json root must be a JSON object.' };
  }
  const allowedRoot = new Set(['$schema', 'custom_detectors_spec', 'detectors']);
  for (const k of Object.keys(obj)) {
    if (!allowedRoot.has(k)) {
      return { ok: false, error: `Unknown root key "${k}" in custom-detectors.json.` };
    }
  }
  if (obj.custom_detectors_spec !== '1.0') {
    return { ok: false, error: 'custom_detectors_spec must equal "1.0".' };
  }
  if (!Array.isArray(obj.detectors)) {
    return { ok: false, error: '"detectors" must be an array.' };
  }
  if (obj.detectors.length > 64) {
    return { ok: false, error: 'custom-detectors.json supports at most 64 detectors.' };
  }

  const allowedItemKeys = new Set([
    'id', 'kind', 'prefix', 'literal', 'body_charset', 'min_len', 'max_len',
    'word_boundary', 'is_secret', 'must_match', 'must_not_match',
  ]);
  const validCharsets = new Set(['base62', 'alnum_dash', 'hex', 'base64url', 'digits']);
  const seenIds = new Set();
  const compiled = [];

  for (let i = 0; i < obj.detectors.length; i += 1) {
    const rawItem = obj.detectors[i];
    if (!rawItem || typeof rawItem !== 'object' || Array.isArray(rawItem)) {
      return { ok: false, error: `Detector #${i + 1} must be an object.` };
    }
    const item = isProgrammaticObject ? normalizeProgrammaticByogItem(rawItem) : rawItem;
    for (const k of Object.keys(item)) {
      if (!allowedItemKeys.has(k)) {
        return { ok: false, error: `Detector #${i + 1} has unknown key "${k}".` };
      }
    }
    const id = String(item.id || '');
    if (!/^[A-Z][A-Z0-9_]{2,47}$/.test(id)) {
      return { ok: false, error: `Detector #${i + 1} id "${id}" must match ^[A-Z][A-Z0-9_]{2,47}$.` };
    }
    if (BUILTIN_ID_SET.has(id)) {
      return { ok: false, error: `Detector "${id}" cannot shadow a built-in GUARDS.md detector.` };
    }
    if (seenIds.has(id)) {
      return { ok: false, error: `Duplicate custom detector id "${id}".` };
    }
    seenIds.add(id);

    const kind = item.kind;
    if (kind !== 'prefix' && kind !== 'literal') {
      return { ok: false, error: `Detector "${id}" kind must be "prefix" or "literal".` };
    }
    const wordBoundary = item.word_boundary !== false;
    const isSecret = item.is_secret !== false;
    let det;
    if (kind === 'literal') {
      if (typeof item.literal !== 'string' || item.literal.length < 4 || item.literal.length > 128) {
        return { ok: false, error: `Detector "${id}" literal must be 4..128 characters.` };
      }
      det = { id, kind, literal: item.literal, wordBoundary, isSecret };
    } else {
      if (typeof item.prefix !== 'string' || item.prefix.length < 3 || item.prefix.length > 64) {
        return { ok: false, error: `Detector "${id}" prefix must be 3..64 characters.` };
      }
      const bodyCharset = item.body_charset || 'alnum_dash';
      if (!validCharsets.has(bodyCharset)) {
        return { ok: false, error: `Detector "${id}" body_charset "${bodyCharset}" is invalid.` };
      }
      const minLen = item.min_len === undefined ? Math.max(8, item.prefix.length + 4) : Number(item.min_len);
      const maxLen = item.max_len === undefined ? 96 : Number(item.max_len);
      if (!Number.isInteger(minLen) || !Number.isInteger(maxLen) || minLen < item.prefix.length + 1 || maxLen > 256 || minLen > maxLen) {
        return { ok: false, error: `Detector "${id}" min_len/max_len must be integers with prefix.length < min_len <= max_len <= 256.` };
      }
      det = { id, kind, prefix: item.prefix, bodyCharset, minLen, maxLen, wordBoundary, isSecret };
    }

    if (item.must_match !== undefined) {
      if (!Array.isArray(item.must_match) || item.must_match.length === 0 || item.must_match.length > 16) {
        return { ok: false, error: `Detector "${id}" must_match must contain 1..16 sample strings.` };
      }
      for (const sample of item.must_match) {
        if (typeof sample !== 'string' || scanCustomDetectors(sample, [det]).length === 0) {
          return { ok: false, error: `Detector "${id}" self-test failed: must_match sample did not match.` };
        }
      }
    }
    if (item.must_not_match !== undefined) {
      if (!Array.isArray(item.must_not_match) || item.must_not_match.length === 0 || item.must_not_match.length > 16) {
        return { ok: false, error: `Detector "${id}" must_not_match must contain 1..16 sample strings.` };
      }
      for (const sample of item.must_not_match) {
        if (typeof sample !== 'string' || scanCustomDetectors(sample, [det]).length > 0) {
          return { ok: false, error: `Detector "${id}" self-test failed: must_not_match sample matched.` };
        }
      }
    }
    compiled.push(det);
  }

  return { ok: true, detectors: compiled };
}

function scanDenylistLiterals(text, denylist) {
  if (!text || !Array.isArray(denylist) || denylist.length === 0) return [];
  const hits = [];
  for (const rawEntry of denylist) {
    const entry = String(rawEntry || '');
    if (!entry) continue;
    let pos = 0;
    const isPrefix = /[_:-]$/.test(entry);
    while (pos <= text.length - entry.length) {
      const idx = text.indexOf(entry, pos);
      if (idx === -1) break;
      let end = idx + entry.length;
      if (isPrefix) {
        while (end < text.length && end - idx < 256 && /[A-Za-z0-9_.-]/.test(text[end])) {
          end += 1;
        }
      }
      hits.push({ category: 'CUSTOM_DENYLIST', isSecret: true, start: idx, end, value: text.slice(idx, end), isPrefix });
      pos = Math.max(idx + 1, end);
    }
  }
  return hits;
}

function scanTextInternal(text, opts = {}) {
  if (!text) return [];
  let allowedCategories = null;
  if (Array.isArray(opts.categories) && opts.categories.length > 0) {
    allowedCategories = new Set(opts.categories);
    if (allowedCategories.has('ENV_SECRET_ASSIGNMENT')) allowedCategories.add('PASSWORD');
  } else if (opts.categories instanceof Set && opts.categories.size > 0) {
    allowedCategories = new Set(opts.categories);
    if (allowedCategories.has('ENV_SECRET_ASSIGNMENT')) allowedCategories.add('PASSWORD');
  }
  const allowedGroups = !allowedCategories && opts.presets ? new Set(opts.presets) : null;
  const applyImmunity = opts.codeDiffImmunity !== false;
  const allowlistSet = Array.isArray(opts.allowlist) && opts.allowlist.length > 0 ? new Set(opts.allowlist) : null;
  const hits = [];
  const collect = (stage, immune) => {
    for (const rule of RULES) {
      if (rule.stage !== stage) continue;
      if (allowedCategories && !allowedCategories.has(rule.category)) continue;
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
        if (rule.extractPassword) {
          const extracted = rule.extractPassword(m, text);
          if (!extracted) continue;
          start = extracted.start;
          end = extracted.end;
          value = extracted.value;
        } else if (rule.category === 'IBAN') {
          const ibanEnd = extractValidIbanEnd(text, start);
          if (ibanEnd === null) continue;
          end = ibanEnd;
          value = text.slice(start, end);
        } else if (rule.valueGroup && m[rule.valueGroup]) {
          const inner = m[rule.valueGroup];
          const rel = m[0].lastIndexOf(inner);
          if (rel >= 0) { start = m.index + rel; end = start + inner.length; value = inner; }
        }
        if (allowlistSet && allowlistSet.has(value)) continue;
        if (stage === 'post' && applyImmunity && immune.some((sp) => start < sp.end && end > sp.start)) continue;
        if (!rule.extractPassword && rule.validate && !rule.validate(value, text, start, m.index)) continue;
        hits.push({ category: rule.category, isSecret: rule.isSecret, start, end, value });
      }
    }
  };
  collect('pre', []);
  if (Array.isArray(opts.denylist) && opts.denylist.length > 0) {
    for (const h of scanDenylistLiterals(text, opts.denylist)) {
      if (!allowlistSet || !allowlistSet.has(h.value)) hits.push(h);
    }
  }
  if (Array.isArray(opts.customDetectors) && opts.customDetectors.length > 0) {
    for (const h of scanCustomDetectors(text, opts.customDetectors)) {
      if (h.isSecret && (!allowlistSet || !allowlistSet.has(h.value))) hits.push(h);
    }
  }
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
  if (Array.isArray(opts.customDetectors) && opts.customDetectors.length > 0) {
    for (const h of scanCustomDetectors(text, opts.customDetectors)) {
      if (!h.isSecret && (!allowlistSet || !allowlistSet.has(h.value))) {
        if (applyImmunity && immune.some((sp) => h.start < sp.end && h.end > sp.start)) continue;
        hits.push(h);
      }
    }
  }
  const secretHits = hits
    .filter((h) => h.isSecret)
    .sort((a, b) => a.start - b.start || b.end - a.end);
  const keptSecrets = [];
  let secCursor = -1;
  for (const h of secretHits) {
    if (h.start < secCursor) continue;
    keptSecrets.push(h);
    secCursor = h.end;
  }
  const nonSecretHits = hits
    .filter((h) => !h.isSecret)
    .sort((a, b) => a.start - b.start || b.end - a.end);
  const keptNonSecrets = [];
  let nonSecCursor = -1;
  for (const h of nonSecretHits) {
    if (h.start < nonSecCursor) continue;
    if (keptSecrets.some((s) => h.start < s.end && h.end > s.start)) continue;
    keptNonSecrets.push(h);
    nonSecCursor = h.end;
  }
  return [...keptSecrets, ...keptNonSecrets].sort((a, b) => a.start - b.start);
}

/** Scan text deterministically across all enabled Tier-0 built-in, denylist, and BYOG custom detectors. */
export function scanDeterministic(text, opts = {}) {
  return scanTextInternal(text, opts);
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

/** Redact secrets and structured PII in a complete text string in a single deterministic pass. */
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

/** Compute the longest contiguous character run of needle that survives intact inside haystack. */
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

/** Return true if at least 12 contiguous characters (or the full value when shorter) of secret survive in output. */
export function hasSignificantLeak(secret, output) {
  if (!secret) return false;
  const threshold = Math.min(secret.length, 12);
  return longestSurvivingRun(secret, output) >= threshold;
}

function normalizeCandidatePosixPath(rawPath) {
  const raw = String(rawPath || '').trim().replace(/\\/g, '/').replace(/^\/+/, '');
  if (!raw) return '';
  const segments = raw.split('/');
  const stack = [];
  for (let i = 0; i < segments.length; i += 1) {
    const seg = segments[i];
    if (!seg || seg === '.') continue;
    if (seg === '..') {
      if (stack.length > 0 && stack[stack.length - 1] !== '..') stack.pop();
      else stack.push('..');
    } else {
      stack.push(seg);
    }
  }
  return stack.join('/');
}

function tokenizeLinearGlob(rawGlob) {
  const norm = String(rawGlob || '')
    .replace(/\\/g, '/')
    .replace(/^(?:\.\/)+/, '')
    .replace(/\*{3,}/g, '**')
    .toLowerCase();
  const tokens = [];
  let i = 0;
  while (i < norm.length) {
    if (norm.startsWith('**/', i)) {
      if (tokens.length === 0 || tokens[tokens.length - 1].kind !== 'ANY_DIRS') {
        tokens.push({ kind: 'ANY_DIRS' });
      }
      i += 3;
    } else if (norm.startsWith('/**', i) && i + 3 === norm.length) {
      tokens.push({ kind: 'OPT_TRAILING_TREE' });
      i += 3;
    } else if (norm.startsWith('**', i)) {
      if (tokens.length === 0 || tokens[tokens.length - 1].kind !== 'ANY_CHARS') {
        tokens.push({ kind: 'ANY_CHARS' });
      }
      i += 2;
    } else if (norm[i] === '*') {
      if (tokens.length === 0 || tokens[tokens.length - 1].kind !== 'STAR_SEG') {
        tokens.push({ kind: 'STAR_SEG' });
      }
      i += 1;
    } else if (norm[i] === '?') {
      tokens.push({ kind: 'QMARK_SEG' });
      i += 1;
    } else {
      tokens.push({ kind: 'CHAR', ch: norm[i] });
      i += 1;
    }
  }
  return tokens;
}

function matchLinearGlobTokens(tokens, lowerTarget) {
  const n = lowerTarget.length;
  let dp = new Uint8Array(n + 1);
  dp[0] = 1;
  for (let t = 0; t < tokens.length; t += 1) {
    const tok = tokens[t];
    const next = new Uint8Array(n + 1);
    if (tok.kind === 'CHAR') {
      const ch = tok.ch;
      for (let j = 0; j < n; j += 1) {
        if (dp[j] && lowerTarget[j] === ch) next[j + 1] = 1;
      }
    } else if (tok.kind === 'QMARK_SEG') {
      for (let j = 0; j < n; j += 1) {
        if (dp[j] && lowerTarget[j] !== '/') next[j + 1] = 1;
      }
    } else if (tok.kind === 'STAR_SEG') {
      for (let j = 0; j <= n; j += 1) {
        if (dp[j]) next[j] = 1;
        if (next[j] && j < n && lowerTarget[j] !== '/') next[j + 1] = 1;
      }
    } else if (tok.kind === 'ANY_CHARS') {
      let seen = 0;
      for (let j = 0; j <= n; j += 1) {
        if (dp[j]) seen = 1;
        next[j] = seen;
      }
    } else if (tok.kind === 'ANY_DIRS') {
      let seen = 0;
      for (let j = 0; j <= n; j += 1) {
        if (dp[j]) {
          next[j] = 1;
          seen = 1;
        }
        if (seen && j < n && lowerTarget[j] === '/') {
          next[j + 1] = 1;
        }
      }
    } else if (tok.kind === 'OPT_TRAILING_TREE') {
      let treeOpen = 0;
      for (let j = 0; j <= n; j += 1) {
        if (treeOpen) next[j] = 1;
        if (dp[j]) {
          next[j] = 1;
          if (j < n && lowerTarget[j] === '/') treeOpen = 1;
        }
      }
    }
    dp = next;
  }
  return dp[n] === 1;
}

const TEMPLATE_BASENAME_RE = /\.(?:example|sample|template|defaults|dist|schema|d\.ts)$/i;
const TEMPLATE_PATTERN_RE = /\.(?:example|sample|template|defaults|dist|schema|d\.ts)/i;

/** Return true when candidatePath is a shareable template or public-key file (such as .env.example or id_ed25519.pub) not explicitly targeted by pat. */
export function isTemplate(candidatePath, pat = '') {
  const clean = String(candidatePath || '').replace(/\\/g, '/');
  const base = clean.slice(clean.lastIndexOf('/') + 1);
  const patStr = String(pat || '');
  return (
    (TEMPLATE_BASENAME_RE.test(base) && !TEMPLATE_PATTERN_RE.test(patStr))
    || (/\.pub$/i.test(base) && !/\.pub/i.test(patStr))
  );
}

/** Return the first matching GUARDS.md deny_paths glob in O(P * S) linear time, or null when allowed. */
export function findMatchedDenyPattern(
  candidatePath,
  denyPaths = ['**/.env', '**/.env.*', '**/*.pem', '**/*.key', '**/*id_rsa*', '**/*id_ed25519*', '**/*id_ecdsa*'],
  options = {},
) {
  const clean = normalizeCandidatePosixPath(candidatePath);
  if (!clean) return null;
  const allowTemplates = options.allowTemplates === true;
  const lowerClean = clean.toLowerCase();
  const lowerBase = (clean.split('/').pop() || clean).toLowerCase();
  for (const pat of denyPaths) {
    if (!pat) continue;
    const patStr = String(pat);
    if (allowTemplates && isTemplate(clean, patStr)) continue;
    const tokens = tokenizeLinearGlob(patStr);
    if (matchLinearGlobTokens(tokens, lowerClean) || (!patStr.includes('/') && matchLinearGlobTokens(tokens, lowerBase))) {
      return patStr;
    }
  }
  return null;
}

/** Evaluate case-insensitive GUARDS.md deny_paths globs in guaranteed O(P * S) linear time with zero regex backtracking. */
export function matchDenyPath(
  candidatePath,
  denyPaths = ['**/.env', '**/.env.*', '**/*.pem', '**/*.key', '**/*id_rsa*', '**/*id_ed25519*', '**/*id_ecdsa*'],
  options = {},
) {
  return findMatchedDenyPattern(candidatePath, denyPaths, options) !== null;
}

function stripYamlQuotes(raw) {
  const t = String(raw || '').trim();
  if ((t.startsWith('"') && t.endsWith('"')) || (t.startsWith("'") && t.endsWith("'"))) {
    return t.slice(1, -1);
  }
  return t;
}

function parseInlineBracketList(valRaw) {
  const am = /^\[(.*)\]$/.exec(String(valRaw || '').trim());
  if (!am) return null;
  if (!am[1].trim()) return [];
  return am[1]
    .split(',')
    .map((s) => stripYamlQuotes(s.trim()))
    .filter((s) => s.length > 0);
}

/** Parse and fail-closed validate GUARDS.md 1.0 YAML frontmatter for the visual editor and stateless API. */
export function parseEditableGuardsPolicy(rawText) {
  const fullStr = String(rawText || '');
  const trimmed = fullStr.trim();
  const fmMatch = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n([\s\S]*))?$/.exec(trimmed);
  if (!fmMatch) return { ok: false, error: 'Missing YAML frontmatter delimited by --- lines.' };
  const settings = {
    guardsSpec: '1.0',
    mode: 'enforce',
    preset: 'coding-agent',
    allowSubdirRelax: false,
    boundaries: {
      input: 'redact',
      tool_call: 'block_secrets',
      tool_output: 'redact',
      stream_output: 'redact',
      memory_write: 'verify_and_redact',
    },
    streamOutput: 'redact',
    piiEnabled: true,
    premiseEnabled: true,
    holdbackChars: 256,
    maxTokenChars: 2048,
    maxBlockChars: 4096,
    style: 'placeholder',
    presets: ['secrets', 'pii', 'financial', 'clinical'],
    categories: null,
    codeDiffImmunity: true,
    vaultEnabled: false,
    vaultAllowTools: {},
    denyPaths: ['**/.env', '**/.env.*', '**/*.pem', '**/*.key', '**/*id_rsa*', '**/*id_ed25519*', '**/*id_ecdsa*'],
    allowlist: [],
    denylist: [],
    premiseGuard: {
      enabled: true,
      cue_gate: true,
      min_confidence: 0.7,
      revisions: 'allow',
      fail_open: true,
    },
    markdownBody: (fmMatch[2] || '').trim(),
  };
  const validTop = new Set(['$schema', 'guards_spec', 'issuer', 'standard', 'license', 'mode', 'preset', 'allow_subdir_relax', 'boundaries', 'pii_redaction', 'premise_guard', 'anti_gaslighting']);
  const validB = new Set(['input', 'tool_call', 'tool_output', 'stream_output', 'memory_write']);
  const validStream = new Set(['off', 'flag', 'redact', 'block']);
  const validToolCall = new Set(['off', 'flag', 'block_secrets', 'redact', 'block']);
  const validMemoryWrite = new Set(['off', 'flag', 'redact', 'verify_and_redact', 'block']);
  const validStyles = new Set(['placeholder', 'indexed-placeholder', 'mask', 'hash', 'category-tag']);
  const blockSections = new Set(['boundaries', 'pii_redaction', 'premise_guard', 'anti_gaslighting']);
  const validPii = new Set(['enabled', 'presets', 'categories', 'style', 'code_diff_immunity', 'holdback_chars', 'max_token_chars', 'max_block_chars', 'vault_enabled', 'vault_allow_tools', 'deny_paths', 'allowlist', 'denylist']);
  const validPrem = new Set(['enabled', 'cue_gate', 'min_confidence', 'revisions', 'fail_open']);
  const validPresets = new Set(['secrets', 'pii', 'financial', 'clinical']);
  const validPresetNames = new Set(['coding-agent', 'support-vault', 'clinical-building-block', 'custom']);
  const validCategories = new Set([...TIER0_CATEGORIES.map((c) => c.id), 'CUSTOM_DENYLIST']);
  const forbiddenKeys = new Set(['__proto__', 'prototype', 'constructor']);

  const seenTop = new Set();
  const seenSection = new Map();
  let sawSpec = false;
  let section = '';
  let activeListKey = '';
  let activeVaultTool = '';
  let resetDenyPaths = false;

  const lines = fmMatch[1].split(/\r?\n/);
  for (let i = 0; i < lines.length; i += 1) {
    const rawLine = lines[i];
    const commentStripped = rawLine.replace(/(^|\s)#.*$/, '$1').trimEnd();
    if (!commentStripped.trim()) continue;
    const indent = commentStripped.length - commentStripped.trimStart().length;
    if (indent % 2 !== 0 || indent > 6) {
      return { ok: false, error: `Line ${i + 2}: indentation must be a multiple of 2 spaces (at most 6).` };
    }
    const content = commentStripped.trim();
    if (indent === 0) {
      activeListKey = '';
      activeVaultTool = '';
      const m = /^(\$schema|[a-zA-Z0-9_]+)\s*:\s*(.*)$/.exec(content);
      if (!m) return { ok: false, error: `Line ${i + 2}: invalid top-level YAML syntax.` };
      const [, key, valRaw] = m;
      if (forbiddenKeys.has(key)) return { ok: false, error: `Line ${i + 2}: forbidden key "${key}".` };
      if (!validTop.has(key)) return { ok: false, error: `Line ${i + 2}: unknown key "${key}".` };
      if (seenTop.has(key)) return { ok: false, error: `Line ${i + 2}: duplicate key "${key}".` };
      if (
        (key === 'premise_guard' && seenTop.has('anti_gaslighting')) ||
        (key === 'anti_gaslighting' && seenTop.has('premise_guard'))
      ) {
        return { ok: false, error: `Line ${i + 2}: cannot declare both "premise_guard" and "anti_gaslighting" in the same GUARDS.md.` };
      }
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
      const trimmedVal = valRaw.trim();
      const val = stripYamlQuotes(trimmedVal);
      if (key === '$schema') {
        if (!val) return { ok: false, error: `Line ${i + 2}: $schema must be a non-empty URI.` };
      } else if (key === 'guards_spec') {
        if (val !== '1.0') return { ok: false, error: `Line ${i + 2}: guards_spec must equal "1.0".` };
        sawSpec = true;
      } else if (key === 'mode') {
        if (val !== 'enforce' && val !== 'dry-run') return { ok: false, error: `Line ${i + 2}: mode must be "enforce" or "dry-run".` };
        settings.mode = val;
      } else if (key === 'preset') {
        if (!validPresetNames.has(val)) return { ok: false, error: `Line ${i + 2}: unknown preset "${val}".` };
        settings.preset = val;
      } else if (key === 'allow_subdir_relax') {
        if (trimmedVal !== 'true' && trimmedVal !== 'false') return { ok: false, error: `Line ${i + 2}: allow_subdir_relax must be unquoted true or false.` };
        settings.allowSubdirRelax = trimmedVal === 'true';
      } else if (key === 'issuer' || key === 'standard' || key === 'license') {
        if (!val) return { ok: false, error: `Line ${i + 2}: ${key} must be a non-empty string.` };
      }
      continue;
    }

    if (!section) return { ok: false, error: `Line ${i + 2}: unexpected indented line outside a section.` };

    if (indent === 4) {
      if (content.startsWith('- ')) {
        const itemVal = stripYamlQuotes(content.slice(2).trim());
        if (section === 'pii_redaction' && activeListKey === 'deny_paths') {
          if (!resetDenyPaths) { settings.denyPaths = []; resetDenyPaths = true; }
          if (itemVal) settings.denyPaths.push(itemVal);
          continue;
        }
        if (section === 'pii_redaction' && activeListKey === 'denylist') {
          if (itemVal) settings.denylist.push(itemVal);
          continue;
        }
        if (section === 'pii_redaction' && activeListKey === 'allowlist') {
          if (itemVal) settings.allowlist.push(itemVal);
          continue;
        }
        if (section === 'pii_redaction' && activeListKey === 'presets') {
          if (!validPresets.has(itemVal)) return { ok: false, error: `Line ${i + 2}: unknown preset "${itemVal}".` };
          settings.presets.push(itemVal);
          continue;
        }
        if (section === 'pii_redaction' && activeListKey === 'categories') {
          if (!validCategories.has(itemVal)) return { ok: false, error: `Line ${i + 2}: unknown category "${itemVal}".` };
          if (!Array.isArray(settings.categories)) settings.categories = [];
          settings.categories.push(itemVal);
          continue;
        }
        return { ok: false, error: `Line ${i + 2}: unexpected list item.` };
      }
      if (section === 'pii_redaction' && activeListKey === 'vault_allow_tools') {
        const tm = /^([a-zA-Z0-9_.-]+)\s*:\s*(.*)$/.exec(content);
        if (!tm) return { ok: false, error: `Line ${i + 2}: invalid vault_allow_tools entry.` };
        const [, toolKey, toolValRaw] = tm;
        if (forbiddenKeys.has(toolKey)) return { ok: false, error: `Line ${i + 2}: forbidden key "${toolKey}".` };
        if (toolValRaw.trim() === '') {
          activeVaultTool = toolKey;
          settings.vaultAllowTools[toolKey] = [];
          continue;
        }
        const inlineArgs = parseInlineBracketList(toolValRaw);
        if (!inlineArgs) return { ok: false, error: `Line ${i + 2}: vault_allow_tools.${toolKey} must map to an argument list.` };
        activeVaultTool = '';
        settings.vaultAllowTools[toolKey] = inlineArgs;
        continue;
      }
      return { ok: false, error: `Line ${i + 2}: unexpected 4-space indentation.` };
    }

    if (indent === 6) {
      if (section === 'pii_redaction' && activeListKey === 'vault_allow_tools' && activeVaultTool && content.startsWith('- ')) {
        const argVal = stripYamlQuotes(content.slice(2).trim());
        if (argVal) settings.vaultAllowTools[activeVaultTool].push(argVal);
        continue;
      }
      return { ok: false, error: `Line ${i + 2}: unexpected 6-space indentation.` };
    }

    // indent === 2
    activeListKey = '';
    activeVaultTool = '';
    if (content.startsWith('- ')) {
      return { ok: false, error: `Line ${i + 2}: list items under a nested key must be indented 4 spaces.` };
    }
    const m = /^([a-zA-Z0-9_]+)\s*:\s*(.*)$/.exec(content);
    if (!m) return { ok: false, error: `Line ${i + 2}: invalid nested YAML syntax.` };
    const [, key, valRaw] = m;
    if (forbiddenKeys.has(key)) return { ok: false, error: `Line ${i + 2}: forbidden key "${key}".` };
    const trimmedVal = valRaw.trim();
    const val = stripYamlQuotes(trimmedVal);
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
        settings.boundaries.stream_output = val;
      } else if (key === 'tool_call') {
        if (!validToolCall.has(val)) return { ok: false, error: `Line ${i + 2}: tool_call must be off, flag, block_secrets, redact, or block.` };
        settings.boundaries.tool_call = val;
      } else if (key === 'memory_write') {
        if (!validMemoryWrite.has(val)) return { ok: false, error: `Line ${i + 2}: memory_write must be off, flag, redact, verify_and_redact, or block.` };
        settings.boundaries.memory_write = val;
      } else if (!validStream.has(val)) {
        return { ok: false, error: `Line ${i + 2}: ${key} must be off, flag, redact, or block.` };
      } else {
        settings.boundaries[key] = val;
      }
    } else if (section === 'pii_redaction') {
      if (!validPii.has(key)) return { ok: false, error: `Line ${i + 2}: unknown pii_redaction key "${key}".` };
      if (key === 'enabled') {
        if (trimmedVal !== 'true' && trimmedVal !== 'false') return { ok: false, error: `Line ${i + 2}: pii_redaction.enabled must be unquoted true or false.` };
        settings.piiEnabled = trimmedVal === 'true';
      } else if (key === 'vault_enabled') {
        if (trimmedVal !== 'true' && trimmedVal !== 'false') return { ok: false, error: `Line ${i + 2}: pii_redaction.vault_enabled must be unquoted true or false.` };
        settings.vaultEnabled = trimmedVal === 'true';
      } else if (key === 'style') {
        if (!validStyles.has(val)) return { ok: false, error: `Line ${i + 2}: unknown pii_redaction.style "${val}".` };
        settings.style = val;
      } else if (key === 'holdback_chars') {
        const n = Number(val);
        if (!Number.isInteger(n) || n < 64 || n > 1024) return { ok: false, error: `Line ${i + 2}: holdback_chars must be an integer between 64 and 1024.` };
        settings.holdbackChars = n;
      } else if (key === 'max_token_chars') {
        const n = Number(val);
        if (!Number.isInteger(n) || n < 64 || n > 16384) return { ok: false, error: `Line ${i + 2}: max_token_chars must be an integer between 64 and 16384.` };
        settings.maxTokenChars = n;
      } else if (key === 'max_block_chars') {
        const n = Number(val);
        if (!Number.isInteger(n) || n < 256 || n > 65536) return { ok: false, error: `Line ${i + 2}: max_block_chars must be an integer between 256 and 65536.` };
        settings.maxBlockChars = n;
      } else if (key === 'code_diff_immunity') {
        if (trimmedVal !== 'true' && trimmedVal !== 'false') return { ok: false, error: `Line ${i + 2}: code_diff_immunity must be unquoted true or false.` };
        settings.codeDiffImmunity = trimmedVal === 'true';
      } else if (key === 'presets') {
        if (trimmedVal === '') {
          settings.presets = [];
          activeListKey = 'presets';
        } else {
          const parsed = parseInlineBracketList(trimmedVal);
          if (!parsed) return { ok: false, error: `Line ${i + 2}: presets must be a bracket list like [secrets, pii].` };
          for (const p of parsed) if (!validPresets.has(p)) return { ok: false, error: `Line ${i + 2}: unknown preset "${p}".` };
          settings.presets = parsed;
        }
      } else if (key === 'categories') {
        if (trimmedVal === '') {
          settings.categories = [];
          activeListKey = 'categories';
        } else {
          const parsed = parseInlineBracketList(trimmedVal);
          if (!parsed) return { ok: false, error: `Line ${i + 2}: categories must be a bracket list like ["EMAIL", "OPENAI_KEY"].` };
          for (const cat of parsed) if (!validCategories.has(cat)) return { ok: false, error: `Line ${i + 2}: unknown category "${cat}".` };
          settings.categories = parsed;
        }
      } else if (key === 'deny_paths' || key === 'denylist' || key === 'allowlist') {
        if (trimmedVal === '') {
          if (key === 'deny_paths' && !resetDenyPaths) { settings.denyPaths = []; resetDenyPaths = true; }
          activeListKey = key;
        } else {
          const parsed = parseInlineBracketList(trimmedVal);
          if (!parsed) return { ok: false, error: `Line ${i + 2}: ${key} must be a list.` };
          if (key === 'deny_paths') { settings.denyPaths = parsed; resetDenyPaths = true; }
          else if (key === 'denylist') settings.denylist = parsed;
          else settings.allowlist = parsed;
        }
      } else if (key === 'vault_allow_tools') {
        if (trimmedVal === '{}') {
          settings.vaultAllowTools = {};
        } else if (trimmedVal === '') {
          activeListKey = 'vault_allow_tools';
        } else {
          return { ok: false, error: `Line ${i + 2}: vault_allow_tools must be a tool-to-arguments map (not an inline list).` };
        }
      }
    } else if (section === 'premise_guard' || section === 'anti_gaslighting') {
      if (!validPrem.has(key)) return { ok: false, error: `Line ${i + 2}: unknown ${section} key "${key}".` };
      if (key === 'enabled' || key === 'cue_gate' || key === 'fail_open') {
        if (trimmedVal !== 'true' && trimmedVal !== 'false') {
          return { ok: false, error: `Line ${i + 2}: ${section}.${key} must be unquoted true or false.` };
        }
        const b = trimmedVal === 'true';
        settings.premiseGuard[key] = b;
        if (key === 'enabled') settings.premiseEnabled = b;
      } else if (key === 'revisions') {
        if (val !== 'allow' && val !== 'deny') {
          return { ok: false, error: `Line ${i + 2}: ${section}.revisions must be "allow" or "deny".` };
        }
        settings.premiseGuard.revisions = val;
      } else if (key === 'min_confidence') {
        const n = Number(val);
        if (!Number.isFinite(n) || n < 0 || n > 1) {
          return { ok: false, error: `Line ${i + 2}: ${section}.min_confidence must be between 0 and 1.` };
        }
        settings.premiseGuard.min_confidence = n;
      }
    } else {
      return { ok: false, error: `Line ${i + 2}: unexpected nested key under "${section}".` };
    }
  }
  if (!sawSpec) return { ok: false, error: 'Missing required guards_spec: "1.0".' };
  for (const d of settings.denylist) {
    if (d.length > settings.maxTokenChars) {
      return { ok: false, error: `denylist entry exceeds max_token_chars (${settings.maxTokenChars}).` };
    }
  }
  return { ok: true, policy: settings };
}

/** Partition text into fixed-width or deterministic pseudo-random SSE chunks for split-stream verification. */
export function partitionText(text, mode, seed = 20261226) {
  if (!text) return [];
  if (mode === 'full') return [text];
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

/** Baseline comparison: run stateless per-chunk regex redaction without a cross-chunk lookahead window. */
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
const DRAIN_CUSTOM_IDENT_RE = /^[A-Za-z0-9_.-]+/;
const DRAIN_JWT_TOKEN_RE = /^[A-Za-z0-9_-]+/;
const DRAIN_URI_RE = /^[^\s"'`<>]+/;
const DRAIN_ENV_VAL_RE = /^[^\s'"`,;]+/;
const DRAIN_CLI_FLAG_VAL_RE = /^[^\s'"`;|&<>]+/;
const DRAIN_URL_QUERY_VAL_RE = /^[^&#\s'"`<>]+/;
const DRAIN_DOUBLE_QUOTED_VAL_RE = /^[^"\r\n]+/;
const DRAIN_SINGLE_QUOTED_VAL_RE = /^[^'\r\n]+/;
const DRAIN_GENERIC_TOKEN_RE = /^[^\s"'`<>()[\]{},;]+/;

// Select a category-specific continuation pattern when a single credential or
// token span reaches max_token_chars before terminating. After emitting one
// placeholder, the stream uses this pattern to consume the remaining body of
// that oversized token across subsequent chunks without unbounded buffering.
function getOversizedTokenDrainRe(hit, winText) {
  if (hit.category === 'CUSTOM_DENYLIST') return DRAIN_CUSTOM_IDENT_RE;
  if (hit.category === 'JWT_BEARER') return DRAIN_JWT_TOKEN_RE;
  if (hit.category === 'DATABASE_URI') return DRAIN_URI_RE;
  if (hit.category === 'ENV_SECRET_ASSIGNMENT' || hit.category === 'PASSWORD') {
    const prevCh = winText && hit.start > 0 ? winText[hit.start - 1] : '';
    if (prevCh === '"') return DRAIN_DOUBLE_QUOTED_VAL_RE;
    if (prevCh === "'") return DRAIN_SINGLE_QUOTED_VAL_RE;
    const leftSlice = winText ? winText.slice(Math.max(0, hit.start - 72), hit.start) : '';
    if (hit.category === 'PASSWORD' && /[?&](?:password|passwd|passphrase|pwd)=$/i.test(leftSlice)) {
      return DRAIN_URL_QUERY_VAL_RE;
    }
    if (
      hit.category === 'PASSWORD' &&
      /(?:--[A-Za-z0-9_.-]*(?:password|passwd|passphrase|pwd)(?:=|[ \t]{1,8})|-D[A-Za-z0-9_.-]+\.(?:password|passwd|passphrase|pwd)=|[ \t]-p)$/i.test(
        leftSlice,
      )
    ) {
      return DRAIN_CLI_FLAG_VAL_RE;
    }
    return DRAIN_ENV_VAL_RE;
  }
  return DRAIN_GENERIC_TOKEN_RE;
}

const MULTI_PART_ANCHORS = [
  /-----BEGIN [A-Z0-9 ]{0,24}PRIVATE KEY-----[\s\S]*$/,
  /\beyJ[A-Za-z0-9_-]{4,1024}(?:\.[A-Za-z0-9_-]{0,1024}){0,2}$/,
  /\b(?:postgres(?:ql)?|mysql|mariadb|mongodb(?:\+srv)?|rediss?|amqps?):\/\/[^\s"'`<>]{0,256}$/i,
  /\b(?:sk-proj-|sk-ant-|github_pat_|gh[pousr]_|AKIA|ASIA|AIza|sk_live_|rk_live_|whsec_|xox[abprs]-|npm_|SG\.|hf_|dckr_pat_|dop_v1_)[A-Za-z0-9._-]{0,256}$/,
  /(?:(?<![A-Za-z0-9_.?&-])["']?(?:[A-Za-z0-9_][A-Za-z0-9_.-]{0,31}(?:password|passwd|passphrase|pwd)|(?:password|passwd|passphrase|pwd))["']?[ \t]{0,16}(?::=|=|:)[ \t]{0,16}|(?:^|(?<=[ \t\r\n'"(`]))(?:--(?!no[-_.]|without[-_.]|skip[-_.]|disable[-_.]|enable[-_.]|prompt[-_.]|ask[-_.])(?:[A-Za-z0-9]+[-_.]){0,4}(?:password|passwd|passphrase|pwd)(?:=|[ \t]{1,8})|-D[A-Za-z0-9_.-]{1,48}\.(?:password|passwd|passphrase|pwd)=))(?:"[^"\r\n]{0,256}|'[^'\r\n]{0,256})$/i,
  /(?<=[ \t])-p(?:"[^"\r\n]{0,128}|'[^'\r\n]{0,128})$/,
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

function computeSafeCutIndex(
  windowText,
  leftLen,
  pendingLen,
  holdbackChars = STREAM_HOLDBACK_CHARS,
  maxTokenChars = STREAM_MAX_TOKEN_CHARS,
  maxBlockChars = STREAM_MAX_BLOCK_CHARS,
) {
  const defaultSafe = Math.max(0, pendingLen - holdbackChars);
  if (defaultSafe === 0) return 0;
  let safeCut = defaultSafe;
  for (let i = 0; i < MULTI_PART_ANCHORS.length; i += 1) {
    const anchor = MULTI_PART_ANCHORS[i];
    const anchorCap = i === 0 ? maxBlockChars : i >= 4 ? Math.max(maxTokenChars, 336) : maxTokenChars;
    const m = anchor.exec(windowText);
    if (m && typeof m.index === 'number') {
      const pendingAnchorStart = Math.max(0, m.index - leftLen);
      if (pendingAnchorStart < safeCut && pendingLen - pendingAnchorStart <= anchorCap) {
        safeCut = pendingAnchorStart;
      }
    }
  }
  const pending = windowText.slice(leftLen);
  if (safeCut > 0 && safeCut < pendingLen && !/\s/.test(pending[safeCut - 1]) && !/\s/.test(pending[safeCut])) {
    let probe = safeCut;
    while (probe > 0 && !/\s/.test(pending[probe - 1]) && safeCut - probe < maxTokenChars) probe -= 1;
    if (safeCut - probe < maxTokenChars) safeCut = probe;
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

/** Run bounded-lookahead streaming redaction alongside single-pass and naive per-chunk baselines over the same chunk partition. */
export function runAgentosGuardStream(rawText, splitMode, options = {}) {
  const holdbackChars = Math.max(64, options.holdbackChars ?? STREAM_HOLDBACK_CHARS);
  const maxTokenChars = Math.max(holdbackChars, options.maxTokenChars ?? STREAM_MAX_TOKEN_CHARS);
  const maxBlockChars = Math.max(maxTokenChars, options.maxBlockChars ?? STREAM_MAX_BLOCK_CHARS);
  const scanOpts = {
    presets: options.presets,
    categories: options.categories,
    codeDiffImmunity: options.codeDiffImmunity,
    denylist: options.denylist,
    allowlist: options.allowlist,
    customDetectors: options.customDetectors,
  };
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
  let drainingTokenRe = null;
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
    // Discard (or pass through in dry-run) trailing characters belonging to an
    // oversized token whose placeholder was already emitted at max_token_chars,
    // clearing drain mode as soon as a delimiter terminates the token span.
    if (drainingTokenRe) {
      const dm = drainingTokenRe.exec(incoming);
      if (dm) {
        if (!shouldRedact && dm[0].length > 0) {
          if (guardedFirstEmitChar === null) guardedFirstEmitChar = fedChars;
          guardedOutput += dm[0];
        }
        if (dm[0].length === incoming.length) continue;
        incoming = incoming.slice(dm[0].length);
      }
      drainingTokenRe = null;
    }
    pending += incoming;
    if (pending.length > maxHoldbackChars) maxHoldbackChars = pending.length;
    const windowText = leftContext + pending;
    const leftLen = leftContext.length;
    const openPemWinIdx = findOpenPemIndex(windowText);
    const pemAllowed = piiEnabled && (!options.presets || options.presets.includes('secrets'));
    if (pemAllowed && openPemWinIdx >= leftLen) {
      const relPemStart = openPemWinIdx - leftLen;
      if (pending.length - relPemStart >= maxBlockChars) {
        if (relPemStart > 0) emitSegment(relPemStart, false);
        const pemOut = shouldRedact ? '[PEM_PRIVATE_KEY_REDACTED]' : pending;
        if (pemOut.length > 0 && guardedFirstEmitChar === null) guardedFirstEmitChar = fedChars;
        guardedOutput += pemOut;
        detections.push({ category: 'PEM_PRIVATE_KEY', isSecret: true, start: 0, end: maxBlockChars, placeholder: '[PEM_PRIVATE_KEY_REDACTED]' });
        countsByCategory.PEM_PRIVATE_KEY = (countsByCategory.PEM_PRIVATE_KEY ?? 0) + 1;
        overflowDrains += 1;
        pemDrainMode = true;
        pemDrainTail = pending.slice(-PEM_END_TAIL_CHARS);
        pending = '';
        continue;
      }
    }
    const tailHits = scanTextInternal(windowText, scanOpts);
    let drainedOversized = false;
    for (const th of tailHits) {
      const canGrowFurther =
        th.category !== 'PEM_PRIVATE_KEY' &&
        (th.category !== 'CUSTOM_DENYLIST' || Boolean(th.isPrefix)) &&
        !th.isLiteral;
      if (!canGrowFurther) continue;
      if (th.start >= leftLen && th.end === windowText.length && windowText.length - th.start >= maxTokenChars) {
        if (th.start > leftLen) emitSegment(th.start - leftLen, false);
        const placeholder = formatPlaceholder(th, vaultState);
        const tokOut = shouldRedact ? placeholder : pending;
        if (tokOut.length > 0 && guardedFirstEmitChar === null) guardedFirstEmitChar = fedChars;
        guardedOutput += tokOut;
        detections.push({ category: th.category, isSecret: th.isSecret, start: 0, end: pending.length, placeholder });
        countsByCategory[th.category] = (countsByCategory[th.category] ?? 0) + 1;
        overflowDrains += 1;
        drainingTokenRe = getOversizedTokenDrainRe(th, windowText);
        leftContext = (leftContext + pending.slice(0, 32)).slice(-STREAM_LEFT_CONTEXT_CHARS);
        pending = '';
        drainedOversized = true;
        break;
      }
    }
    if (drainedOversized) continue;
    const safeCut = computeSafeCutIndex(windowText, leftLen, pending.length, holdbackChars, maxTokenChars, maxBlockChars);
    if (safeCut > 0) emitSegment(safeCut, false);
  }
  if (!pemDrainMode) emitSegment(pending.length, true);

  const t1 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const elapsedMs = Math.max(0.01, Number((t1 - t0).toFixed(2)));
  let priorClaimCuePhrase = null;
  if (options.premiseEnabled !== false) {
    for (const cue of PRIOR_CLAIM_CUES) {
      const m = cue.exec(rawText);
      if (m) { priorClaimCuePhrase = m[0]; break; }
    }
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

/** Verify across random chunk partitions that bounded-lookahead streaming produces the exact same output as single-pass redaction. */
export function runRandomCutEquivalence(text, trials = 200, policyOpts = {}) {
  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const mode = policyOpts.mode ?? 'enforce';
  const streamOutput = policyOpts.streamOutput ?? 'redact';
  const piiEnabled = policyOpts.piiEnabled !== false;
  const shouldRedact = mode === 'enforce' && piiEnabled && (streamOutput === 'redact' || streamOutput === 'block');
  const scanOpts = {
    presets: policyOpts.presets,
    categories: policyOpts.categories,
    codeDiffImmunity: policyOpts.codeDiffImmunity,
    denylist: policyOpts.denylist,
    allowlist: policyOpts.allowlist,
    customDetectors: policyOpts.customDetectors,
  };
  const expected = !shouldRedact ? text : redactOnePass(text, scanOpts);
  let passed = 0;
  for (let i = 0; i < trials; i += 1) {
    const res = runAgentosGuardStream(text, 'random', {
      holdbackChars: policyOpts.holdbackChars ?? STREAM_HOLDBACK_CHARS,
      presets: policyOpts.presets,
      categories: policyOpts.categories,
      codeDiffImmunity: policyOpts.codeDiffImmunity,
      denylist: policyOpts.denylist,
      allowlist: policyOpts.allowlist,
      customDetectors: policyOpts.customDetectors,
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

/** Assemble synthetic demo inputs programmatically at runtime so no live credential literals appear in git. */
export function buildDemoPresets() {
  const synthOpenAi = ['sk', 'proj', '9K8mN7pQ6rS5tU4vW3xY2zA1bC0dE9fG8hJ7kL6m'].join('-');
  const synthGithub = ['ghp', '4f8K2mN9pQ7rS1tU6vW3xY5zA8bC0dE2fG9h'].join('_');
  const synthDb = ['postgres://svc_ci:', 'P4ssw0rd_9x2kL8mN', '@db.internal:5432/billing'].join('');
  const synthPw = ['Winter', 'Orbit', '9472!'].join('');
  const synthSsn = ['412', '88', '9341'].join('-');
  const gitCommit = 'a571293084dc9f7e8348b866c89e089e6fd2aef1';
  const sampleUuid = '550e8400-e29b-41d4-a716-446655440000';
  const sriHash = 'sha512-v2+R0p4HqL9mX7tW3kY8nF1cZ6bJ5dE0gA4sV9uP2wQ8rK3jM7xT1yC5vN6hB4lD9fG2sA8kW1pQ3rT5uV7xYz==';
  const contextLines = Array.from({ length: 18 }, (_, i) => `   const row${i} = await store.read(batch[${i}], { retries: 3 });`);

  return [
    {
      id: 'sse-secret-diff',
      label: 'Key in a diff',
      setupSentence: 'A coding assistant streams a git diff containing four synthetic credentials (including DB_PASSWORD) and a test SSN. Change the chunk size to see what leaks.',
      defaultSplitMode: '16-char',
      sampleInput: [
        `commit ${gitCommit}`,
        `@@ -14,3 +14,25 @@ export const requestId = "${sampleUuid}";`,
        ...contextLines,
        `OPENAI_API_KEY=${synthOpenAi}`,
        `GITHUB_TOKEN=${synthGithub}`,
        `DATABASE_URL=${synthDb}`,
        `DB_PASSWORD=${synthPw}`,
        `Customer SSN on ticket: ${synthSsn}`,
        `integrity: ${sriHash}`,
      ].join('\n'),
      expectedSecretSubstrings: [synthOpenAi, synthGithub, synthDb, synthPw, synthSsn],
      preservedDiffSubstrings: [gitCommit, sampleUuid, sriHash],
    },
  ];
}

/** Evaluate a user message against PRIOR_CLAIM_CUES and local redaction rules before saving durable memory. */
export function evaluatePremiseCue(text, premiseOpts = {}) {
  const rawText = String(text ?? '');
  const mode = premiseOpts.mode === 'dry-run' ? 'dry-run' : 'enforce';
  const memoryWrite = premiseOpts.memoryWriteBoundary || premiseOpts.boundaries?.memory_write || 'verify_and_redact';
  const pg = premiseOpts.premiseGuard || premiseOpts;
  const enabled = pg.enabled !== false && premiseOpts.premiseEnabled !== false;
  const cueGate = (pg.cue_gate ?? pg.cueGate) !== false;
  const minConfidence = typeof (pg.min_confidence ?? pg.minConfidence) === 'number'
    ? (pg.min_confidence ?? pg.minConfidence)
    : 0.7;
  const revisions = pg.revisions === 'deny' ? 'deny' : 'allow';
  const failOpen = (pg.fail_open ?? pg.failOpen) !== false;

  const scanOpts = {
    presets: premiseOpts.presets,
    categories: premiseOpts.categories,
    codeDiffImmunity: premiseOpts.codeDiffImmunity,
    denylist: premiseOpts.denylist,
    allowlist: premiseOpts.allowlist,
    customDetectors: premiseOpts.customDetectors,
  };
  const shouldRedact = premiseOpts.piiEnabled !== false;
  const localHits = shouldRedact ? scanTextInternal(rawText, scanOpts) : [];
  const scrubbedText = shouldRedact && localHits.length > 0 ? redactOnePass(rawText, scanOpts) : rawText;
  const redactedCategories = Array.from(new Set(localHits.map((h) => h.category)));

  let matchedCue = null;
  for (const cue of PRIOR_CLAIM_CUES) {
    const m = cue.exec(rawText) || cue.exec(scrubbedText);
    if (m) {
      matchedCue = m[0];
      break;
    }
  }

  let verdict = '[SKIPPED: NO CUE]';
  let isChallenge = false;
  let reasonCode = 'GUARDS_PREMISE_CUE_MISS';
  let verifierTriggered = false;
  let routing = 'skipped: cue_miss';

  if (memoryWrite === 'block') {
    verdict = mode === 'dry-run' ? '[FLAGGED (DRY-RUN)]' : '[BLOCKED]';
    isChallenge = true;
    reasonCode = 'GUARDS_MEMORY_WRITE_BLOCKED';
    routing = mode === 'dry-run' ? 'flagged: boundaries.memory_write=block (dry-run)' : 'blocked: boundaries.memory_write=block';
  } else if (memoryWrite === 'off' || memoryWrite === 'flag' || memoryWrite === 'redact' || !enabled) {
    verdict = memoryWrite === 'off' ? '[OFF]' : '[LOCAL REDACT ONLY]';
    reasonCode = !enabled ? 'GUARDS_PREMISE_DISABLED' : `GUARDS_MEMORY_${memoryWrite.toUpperCase()}`;
    routing = 'skipped: premise_guard_disabled';
  } else if (cueGate && !matchedCue) {
    verdict = '[NO CLAIM CUE]';
    reasonCode = 'GUARDS_PREMISE_CUE_MISS';
    routing = 'skipped: cue_miss (0 judge calls)';
  } else {
    verdict = mode === 'dry-run' ? '[FLAGGED (DRY-RUN)]' : '[VERIFY CHAT HISTORY]';
    isChallenge = true;
    verifierTriggered = true;
    reasonCode = 'GUARDS_PREMISE_VERIFY_REQUIRED';
    routing = matchedCue ? 'triggered: prior_claim_cue' : 'triggered: cue_gate_off';
  }

  const scrubbedMatchedCue = matchedCue && shouldRedact && localHits.length > 0
    ? redactOnePass(matchedCue, scanOpts)
    : matchedCue;

  const failOpenOutcome = memoryWrite === 'block'
    ? (mode === 'dry-run'
      ? 'boundaries.memory_write: block (dry-run) -> Durable memory write would be blocked unconditionally in enforce mode.'
      : 'boundaries.memory_write: block -> Durable memory writes are blocked unconditionally.')
    : !verifierTriggered
      ? 'No chat-history judge call needed; local secret and PII redaction runs synchronously before saving.'
      : failOpen
        ? `fail_open: true -> Contradicted claims (confidence >= ${minConfidence}) withhold the memory write; if the verifier errors or times out, allow the locally redacted write.`
        : `fail_open: false -> Contradicted claims (confidence >= ${minConfidence}) or verifier timeouts/errors withhold the memory write.`;

  const judgePayload = verifierTriggered
    ? {
        boundary: 'memory_write',
        timing: 'post_stream_flush (0 ms first-token streaming delay)',
        estimatedCost: cueGate
          ? '~$0.0008 per disputed turn (gpt-4o-mini, 1 tool-free model check)'
          : '~$0.0008 / turn (cue_gate: false; gpt-4o-mini, 1 tool-free model check)',
        maxCalls: 1,
        tools: [],
        minConfidence,
        revisions,
        failOpen,
        matchedCue: scrubbedMatchedCue || '(cue_gate: false)',
        localRedactionsBeforeJudge: redactedCategories,
        scrubbedUserClaim: scrubbedText,
        allowedVerdicts: ['supported', 'contradicted', 'unknown'],
      }
    : {
        boundary: 'memory_write',
        judgeCalled: false,
        estimatedCost: '$0 (local cue_gate <0.1 ms, 0 model calls)',
        routing,
        localRedactionsApplied: redactedCategories,
        scrubbedMessagePreview: scrubbedText,
      };

  return {
    verdict,
    isChallenge,
    reasonCode,
    verifierTriggered,
    matchedCue,
    cueGate,
    enabled,
    minConfidence,
    revisions,
    failOpen,
    failOpenOutcome,
    scrubbedText,
    redactedCategories,
    judgePayload,
  };
}

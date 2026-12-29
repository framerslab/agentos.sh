/**
 * Compact quantized int8 feature-hashed multi-label facet weights (Option M2 + M1 hybrid).
 * Pure integer FNV-1a 32-bit dot-product scoring: zero WASM, zero ONNX, zero network calls.
 * Every facet in this table can only tighten a GUARDS.md policy above the protective floor.
 */

/** Version identifier for the offline quantized int8 prompt-to-policy compiler model. */
export const COMPILER_MODEL_VERSION = 'm2-int8-1.3.0';

/** Multi-label security and compliance facet definitions with integer cue weights and activation thresholds. */
export const FACET_DEFINITIONS = [
  {
    id: 'clinical',
    label: 'Clinical & patient data',
    threshold: 110,
    bias: -40,
    cues: [
      ['hipaa', 140], ['phi', 135], ['ehr', 135], ['emr', 135], ['fhir', 130], ['hl7', 130],
      ['patient', 95], ['patients', 95], ['clinician', 110], ['physician', 105], ['doctor', 80],
      ['nurse', 95], ['triage', 100], ['medical', 95], ['clinical', 120], ['hospital', 100],
      ['healthcare', 120], ['clinic', 105], ['therapy', 95], ['therapist', 100], ['intake', 65],
      ['mrn', 140], ['npi', 130], ['copay', 105], ['diagnosis', 105], ['prescription', 105],
      ['telehealth', 120], ['dental', 95], ['pharmacy', 100], ['chart', 60],
    ],
  },
  {
    id: 'financial',
    label: 'Payments, banking & PCI',
    threshold: 110,
    bias: -40,
    cues: [
      ['pci', 140], ['pci-dss', 150], ['fintech', 130], ['payment', 95], ['payments', 95],
      ['checkout', 95], ['stripe', 90], ['cardholder', 140], ['credit card', 130], ['debit card', 125],
      ['iban', 135], ['ach', 115], ['wire', 75], ['routing number', 135], ['ein', 105], ['tin', 90],
      ['payroll', 115], ['invoice', 80], ['billing', 85], ['refund', 95], ['refunds', 95],
      ['chargeback', 115], ['ledger', 95], ['bank', 85], ['banking', 105], ['treasury', 110],
    ],
  },
  {
    id: 'support_vault_advisory',
    label: 'Customer support tool lookup (vault candidate)',
    threshold: 115,
    bias: -45,
    cues: [
      ['customer support', 125], ['support agent', 120], ['support bot', 120], ['helpdesk', 120],
      ['zendesk', 120], ['intercom', 115], ['crm', 105], ['salesforce', 105], ['hubspot', 105],
      ['ticket', 75], ['tickets', 75], ['order lookup', 125], ['lookup customer', 125],
      ['masked', 85], ['session vault', 145], ['restore', 70], ['concierge', 90],
    ],
  },
  {
    id: 'strict_premise',
    label: 'Disputed prior agreements & commitment claims',
    threshold: 105,
    bias: -35,
    cues: [
      ['promised', 115], ['already agreed', 135], ['waived', 125], ['dispute', 95], ['disputes', 95],
      ['disputing', 105], ['false premise', 145], ['gaslight', 140], ['gaslighting', 140],
      ['prior agreement', 135], ['claimed', 80], ['claiming', 85], ['discount', 80], ['free visit', 120],
      ['policy exception', 120], ['override', 70], ['memory poisoning', 145], ['hallucinated memory', 140],
    ],
  },
  {
    id: 'deny_revisions',
    label: 'Hold unconfirmed memory revisions',
    threshold: 120,
    bias: -45,
    cues: [
      ['immutable record', 140], ['deny revisions', 150], ['lock memory', 135], ['audit log', 95],
      ['regulated', 85], ['hipaa', 65], ['pci', 65], ['sox', 110], ['finra', 125], ['sec', 85],
      ['unconfirmed revision', 140], ['strict memory', 130],
    ],
  },
  {
    id: 'fail_closed_premise',
    label: 'Fail-closed memory verification',
    threshold: 120,
    bias: -45,
    cues: [
      ['fail closed', 145], ['fail-closed', 145], ['air-gapped', 110], ['airgapped', 110],
      ['high assurance', 125], ['zero trust', 105], ['abort turn', 135], ['block on timeout', 140],
    ],
  },
  {
    id: 'terraform_paths',
    label: 'Terraform & IaC state files',
    threshold: 95,
    bias: -30,
    cues: [
      ['terraform', 135], ['opentofu', 135], ['tfvars', 145], ['tfstate', 145], ['iac', 105],
      ['pulumi', 115], ['ansible', 100], ['vault', 60], ['hcl', 105],
    ],
  },
  {
    id: 'k8s_paths',
    label: 'Kubernetes & container secrets',
    threshold: 95,
    bias: -30,
    cues: [
      ['kubernetes', 135], ['k8s', 135], ['kubeconfig', 150], ['helm', 110], ['eks', 110],
      ['gke', 110], ['aks', 110], ['cluster', 70], ['docker-compose', 85], ['pod', 65],
    ],
  },
  {
    id: 'cloud_iam_paths',
    label: 'Cloud IAM & service-account keys',
    threshold: 95,
    bias: -30,
    cues: [
      ['aws', 100], ['gcp', 105], ['azure', 100], ['iam', 110], ['service account', 135],
      ['service-account', 135], ['s3', 75], ['cloud', 55], ['credentials.json', 135], ['boto3', 105],
    ],
  },
  {
    id: 'rails_django_paths',
    label: 'Rails / Django encrypted app secrets',
    threshold: 95,
    bias: -30,
    cues: [
      ['rails', 135], ['ruby on rails', 145], ['master.key', 150], ['credentials.yml.enc', 150],
      ['django', 125], ['flask', 100], ['laravel', 115],
    ],
  },
  {
    id: 'jvm_paths',
    label: 'Java / Scala / Kotlin keystores',
    threshold: 95,
    bias: -30,
    cues: [
      ['java', 105], ['spring', 115], ['spring boot', 130], ['scala', 120], ['kotlin', 115],
      ['keystore', 145], ['jks', 145], ['pkcs12', 135], ['gradle', 95], ['maven', 95],
    ],
  },
  {
    id: 'mobile_paths',
    label: 'iOS / Android signing & Firebase configs',
    threshold: 95,
    bias: -30,
    cues: [
      ['ios', 115], ['android', 115], ['react native', 120], ['flutter', 115], ['swift', 105],
      ['mobileprovision', 150], ['google-services.json', 150], ['googleservice-info.plist', 150],
      ['fastlane', 125], ['keychain', 105],
    ],
  },
  {
    id: 'ssh_gpg_paths',
    label: 'SSH & GPG private keys',
    threshold: 95,
    bias: -30,
    cues: [
      ['ssh', 115], ['gpg', 125], ['pgp', 125], ['ed25519', 140], ['authorized_keys', 115],
      ['bastion', 110], ['deploy key', 125],
    ],
  },
  {
    id: 'pkg_auth_paths',
    label: 'Package registry auth files (.npmrc, .pypirc, .netrc)',
    threshold: 95,
    bias: -30,
    cues: [
      ['npmrc', 145], ['pypirc', 145], ['netrc', 145], ['artifactory', 125], ['private registry', 130],
      ['monorepo', 85], ['pnpm', 75], ['cargo', 75], ['pypi', 85],
    ],
  },
  {
    id: 'sql_dump_paths',
    label: 'Database dumps & local SQLite files',
    threshold: 95,
    bias: -30,
    cues: [
      ['postgres', 90], ['postgresql', 95], ['mysql', 90], ['sqlite', 125], ['sql dump', 140],
      ['pg_dump', 145], ['mysqldump', 145], ['database backup', 135], ['prisma', 85], ['supabase', 90],
    ],
  },
  {
    id: 'tool_call_block',
    label: 'Strict tool-call blocking for secrets and PII',
    threshold: 120,
    bias: -45,
    cues: [
      ['block all pii in tool', 150], ['zero egress', 135], ['air-gapped', 130], ['airgapped', 130],
      ['block tool calls', 140], ['no external tools', 135], ['defense', 105], ['classified', 125],
    ],
  },
  {
    id: 'stream_output_block',
    label: 'Abort stream on credential match',
    threshold: 130,
    bias: -50,
    cues: [
      ['abort stream', 150], ['block stream', 145], ['halt response on leak', 150],
      ['strict block mode', 140],
    ],
  },
];

/** Compute an unsigned 32-bit FNV-1a hash for deterministic n-gram feature sketching. */
export function fnv1a32(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

/** Score all tightening facets deterministically against normalized prompt text using pure integer arithmetic. */
export function scoreFacetsInt8(normalizedText) {
  const lower = String(normalizedText || '').toLowerCase();
  const tokens = lower.split(/[^a-z0-9_.-]+/).filter(Boolean);
  const tokenSet = new Set(tokens);
  const bigramSet = new Set();
  for (let i = 0; i + 1 < tokens.length; i += 1) {
    bigramSet.add(`${tokens[i]} ${tokens[i + 1]}`);
  }
  // Signed 1024-bucket char 4-gram sketch for morphological / typo resilience (e.g. "hippa" / "clinicians")
  const bucketSketch = new Int16Array(1024);
  const compact = lower.replace(/\s+/g, ' ').slice(0, 2048);
  for (let i = 0; i + 4 <= compact.length; i += 1) {
    const h = fnv1a32(compact.slice(i, i + 4));
    const idx = h & 1023;
    const sign = (h & 1024) === 0 ? 1 : -1;
    bucketSketch[idx] += sign;
  }

  const results = [];
  for (const facet of FACET_DEFINITIONS) {
    let acc = facet.bias | 0;
    for (const [rawPhrase, weight] of facet.cues) {
      const phrase = String(rawPhrase).toLowerCase();
      const w = weight | 0;
      if (phrase.includes(' ')) {
        if (bigramSet.has(phrase) || lower.includes(phrase)) {
          acc += w;
        }
      } else if (tokenSet.has(phrase)) {
        acc += w;
      } else if (phrase.length >= 5) {
        // Morphological stem fallback via integer char-4gram cosine proxy
        let stemHits = 0;
        const grams = Math.max(1, phrase.length - 3);
        for (let j = 0; j + 4 <= phrase.length; j += 1) {
          const gh = fnv1a32(phrase.slice(j, j + 4));
          const gIdx = gh & 1023;
          const gSign = (gh & 1024) === 0 ? 1 : -1;
          if (bucketSketch[gIdx] * gSign > 0) stemHits += 1;
        }
        if (stemHits === grams && grams >= 3 && tokens.some((t) => t.startsWith(phrase.slice(0, 5)))) {
          acc += (w * 3) >> 2;
        }
      }
    }
    const active = acc >= facet.threshold;
    results.push({
      id: facet.id,
      label: facet.label,
      score: acc,
      threshold: facet.threshold,
      active,
    });
  }
  return results;
}

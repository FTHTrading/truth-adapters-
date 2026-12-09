/**
 * Discovery documents. Each one discloses the same labels as the manifest;
 * none may imply LIVE while the gateway is in test or dry-run mode.
 */
import type { AdapterSpec } from "../../adapters/src/types.ts";
import { formatAtomic, labelsOf, LIMITATIONS, type GatewayConfig } from "./config.ts";
import {
  GENESIS_AUDIT,
  GENESIS_CONTACT,
  GENESIS_EVIDENCE_POLICY,
  GENESIS_ORGANIZATION,
  GENESIS_REPOSITORY,
} from "./corporate.ts";

const CORPORATE_DISCOVERY = {
  provider: GENESIS_ORGANIZATION,
  contact: GENESIS_CONTACT,
  audit: GENESIS_AUDIT,
  repository: GENESIS_REPOSITORY,
  evidencePolicy: GENESIS_EVIDENCE_POLICY,
} as const;

const TRUTH_ATTESTATION_SCHEMA = {
  type: "object",
  required: ["outcome", "attestation", "cost"],
  properties: {
    outcome: { type: "string" },
    attestation: {
      type: "object",
      required: ["kind", "entry_hash", "segment_root"],
      properties: {
        kind: { type: "string", const: "truth-attestation-v1" },
        entry_hash: { type: "string", pattern: "^[0-9a-f]{64}$" },
        segment_root: { type: "string", pattern: "^[0-9a-f]{64}$" },
        verify_url: { type: "string", format: "uri" },
      },
    },
    cost: {
      type: "object",
      properties: {
        rail: { type: "string" },
        asset: { type: "string" },
        amount: { type: "string", pattern: "^\\d+$" },
        reference: { type: "string" },
      },
    },
  },
} as const;

function schemaFromExample(value: unknown): Record<string, unknown> {
  if (Array.isArray(value)) {
    return {
      type: "array",
      items: value.length ? schemaFromExample(value[0]) : {},
    };
  }
  if (value !== null && typeof value === "object") {
    const properties = Object.fromEntries(
      Object.entries(value).map(([key, nested]) => [key, schemaFromExample(nested)])
    );
    return { type: "object", properties, required: Object.keys(properties) };
  }
  if (typeof value === "boolean") return { type: "boolean" };
  if (typeof value === "number") return { type: Number.isInteger(value) ? "integer" : "number" };
  if (typeof value === "string") return { type: "string" };
  return {};
}

export function statusJson(cfg: GatewayConfig, head: { seq: number; hash: string } | null, kernelVersion: string): unknown {
  const labels = labelsOf(cfg);
  return {
    schema: "truth-status-v1",
    ...CORPORATE_DISCOVERY,
    labels,
    paid_routes: cfg.disabledReason ? { enabled: false, reason: cfg.disabledReason } : { enabled: true },
    rails: [...(cfg.x402 ? [`x402:exact:${cfg.x402.network.network}`] : []), ...(cfg.apostle ? ["apostle:atp"] : [])],
    ledger_head: head,
    kernel: kernelVersion,
    limitations: LIMITATIONS,
    generated_at: Date.now(),
  };
}

export function pricingJson(cfg: GatewayConfig, adapters: Readonly<Record<string, AdapterSpec>>): unknown {
  return {
    schema: "truth-pricing-v1",
    ...CORPORATE_DISCOVERY,
    label: labelsOf(cfg).mode === "live" ? "EARLY_ACCESS_PRICING" : "TEST_PRICING",
    note: "Prices are per observation, charged only on settlement. Test-mode prices settle on a testnet and carry no value.",
    asset: cfg.x402 ? { contract: cfg.x402.network.asset, network: cfg.x402.network.network, decimals: cfg.x402.network.decimals } : null,
    items: Object.values(adapters).map((a) => ({
      adapter: a.name,
      observation: a.observation,
      atomic: a.price.atomic,
      display: cfg.x402 ? formatAtomic(a.price.atomic, cfg.x402.network.decimals) : null,
    })),
    apostle: cfg.apostle ? { asset: "ATP", amount_raw: cfg.apostle.priceAtpRaw, decimals: 18 } : null,
  };
}

export function wellKnownX402(cfg: GatewayConfig, origin: string, adapters: Readonly<Record<string, AdapterSpec>>): unknown {
  const labels = labelsOf(cfg);
  const x = cfg.x402;
  return {
    x402Version: 2,
    mode: labels.mode === "live" ? "LIVE" : "DRY_RUN",
    disclosure:
      labels.mode === "live"
        ? "Payments settle on mainnet to the pay-to address below."
        : "Payments settle on a test network only. Nothing here carries value. Do not treat a test-mode receipt as a paid record.",
    provider: { ...GENESIS_ORGANIZATION, operator: GENESIS_ORGANIZATION.name, service: "Genesis402 truth gateway", origin },
    contact: GENESIS_CONTACT,
    audit: GENESIS_AUDIT,
    repository: GENESIS_REPOSITORY,
    evidencePolicy: GENESIS_EVIDENCE_POLICY,
    accepts: x
      ? [{ scheme: "exact", network: `eip155:${x.network.chainId}`, asset: x.network.asset, payTo: x.payTo, maxTimeoutSeconds: x.maxTimeoutSeconds, extra: { name: x.network.assetName, version: x.network.assetVersion }, facilitator: x.facilitatorUrl }]
      : [],
    wire: {
      v2: "402 carries PAYMENT-REQUIRED (base64 JSON); pay with PAYMENT-SIGNATURE; settlement returned in PAYMENT-RESPONSE",
      v1: "402 body carries {x402Version:1, accepts[]}; pay with X-PAYMENT; settlement returned in X-PAYMENT-RESPONSE",
    },
    resources: Object.values(adapters).map((a) => ({
      url: `${origin}/witness/${a.name}`,
      method: "POST",
      amount: a.price.atomic,
      description: a.description,
      observation: a.observation,
      input_schema: schemaFromExample(a.inputExample),
      output_schema: TRUTH_ATTESTATION_SCHEMA,
    })),
    limitations: LIMITATIONS,
  };
}

export function openapiJson(origin: string, adapters: Readonly<Record<string, AdapterSpec>>, labels: unknown): unknown {
  const witnessPaths: Record<string, unknown> = {};
  for (const a of Object.values(adapters)) {
    witnessPaths[`/witness/${a.name}`] = {
      post: {
        summary: a.description,
        description: `observation=${a.observation}. ${LIMITATIONS}`,
        requestBody: { required: true, content: { "application/json": {
          schema: schemaFromExample(a.inputExample),
          example: a.inputExample,
        } } },
        responses: {
          "200": {
            description: "truth-attestation-v1 (see docs/schema)",
            content: { "application/json": { schema: TRUTH_ATTESTATION_SCHEMA } },
          },
          "402": { description: "x402 payment required: { x402Version, accepts[], alt_rails[] }" },
          "400": { description: "body not observable before payment; nothing written" },
          "503": { description: "paid routes disabled (PENDING_CONFIGURATION)" },
        },
      },
    };
  }

  return {
    openapi: "3.1.0",
    info: {
      title: "Genesis402 truth gateway",
      version: "0.1.0",
      description: `An x402-paid witness observation gateway operated by UnyKorn LLC. Labels: ${JSON.stringify(labels)}. ${LIMITATIONS}`,
      contact: { name: "UnyKorn LLC", url: GENESIS_ORGANIZATION.url, email: GENESIS_CONTACT.email },
    },
    servers: [{ url: origin }],
    externalDocs: { description: "Genesis402 public audit and service discovery", url: GENESIS_AUDIT.overview },
    paths: {
      "/.well-known/truth.json": { get: { summary: "Manifest" } },
      "/status.json": { get: { summary: "Labels and rails" } },
      "/pricing.json": { get: { summary: "Per-observation prices with TEST/EARLY_ACCESS label" } },
      "/health": { get: { summary: "Head of ledger" } },
      "/anchor": { get: { summary: "Latest internal merkle anchor (UNANCHORED externally)" } },
      "/entries": { get: { summary: "Chain segment", parameters: [{ name: "from", in: "query" }, { name: "limit", in: "query" }] } },
      "/entries/{seq}": { get: { summary: "One entry" } },
      "/verify/{hash}": { get: { summary: "Entry, structural verdict, signature verdict, chain links, inclusion proof, referenced_by" } },
      ...witnessPaths,
    },
  };
}

export function llmsTxt(origin: string, adapters: Readonly<Record<string, AdapterSpec>>, labels: { mode: string; status: string; anchoring: string; review: string }): string {
  return [
    "# Genesis402 truth gateway",
    "",
    `> UnyKorn LLC operates an x402-paid service that records what happened, who paid, and when in a signed, append-only ledger. Labels: mode=${labels.mode} status=${labels.status} anchoring=${labels.anchoring} review=${labels.review}.`,
    "",
    "It does not judge intent, interpret meaning, decide fairness, resolve disputes, explain outcomes, grant exceptions, edit or delete history, or hold funds.",
    "",
    "## Organization",
    `- Operator: ${GENESIS_ORGANIZATION.name}`,
    `- Contact: ${GENESIS_CONTACT.email}`,
    `- Address: ${GENESIS_ORGANIZATION.address.streetAddress}, ${GENESIS_ORGANIZATION.address.addressLocality}, ${GENESIS_ORGANIZATION.address.addressRegion}, ${GENESIS_ORGANIZATION.address.addressCountry}`,
    `- Organization: ${GENESIS_ORGANIZATION.url}`,
    `- Repository: ${GENESIS_REPOSITORY}`,
    "",
    "## Public audit and discovery",
    ...Object.entries(GENESIS_AUDIT).map(([name, url]) => `- ${name}: ${url}`),
    "",
    "## How to use",
    `- Read ${origin}/.well-known/truth.json for adapters, prices, rails and the witness public key.`,
    `- POST JSON to ${origin}/witness/{adapter}. Expect 402 with x402 requirements; pay; retry with X-PAYMENT.`,
    `- Verify any entry at ${origin}/verify/{entry_hash}. No trust in the operator is required.`,
    "",
    "## Adapters",
    ...Object.values(adapters).map((a) => `- ${a.name} (${a.observation}): ${a.description}`),
    "",
    "## Limitations",
    LIMITATIONS,
    GENESIS_EVIDENCE_POLICY,
    "",
    `Schemas: ${origin}/openapi.json · status: ${origin}/status.json · pricing: ${origin}/pricing.json`,
  ].join("\n");
}

export function securityTxt(contact: string, origin: string): string {
  const expires = new Date(Date.now() + 180 * 24 * 3600 * 1000).toISOString();
  return [`Contact: ${contact}`, `Expires: ${expires}`, `Canonical: ${origin}/.well-known/security.txt`, "Preferred-Languages: en", "Policy: https://github.com/FTHTrading/truth-adapters/blob/main/SECURITY.md"].join("\n") + "\n";
}

# Status panel — what is real right now

Labels are literal and appear in the manifest, MCP tool descriptions and this
file. A label changes only when the evidence in the right-hand column changes.

| Capability | Label | Evidence |
|---|---|---|
| Kernel: canonical hash, chained ledger, Ed25519 witnesses, witnessed cost, merkle proofs | `LOCAL_VERIFIED` | 85/85 node:test; no external review yet |
| Adapters (6) with opinion-key refusal | `LOCAL_VERIFIED` | tests against mocked upstreams; git against a real temp repo |
| Gateway Worker | `LIVE_LIMITED` | Deployed at `https://genesis402.com` (`mode: "live"`, `status: "LIVE_LIMITED"`, `anchoring: "UNANCHORED"`, `review: "LOCAL_VERIFIED"`); endpoint `https://genesis402.com/.well-known/x402` and `https://genesis402.com/status.json` |
| D1 append-only triggers | `DEPLOYED_EXERCISED` | `truth-ledger-v1`; UPDATE and DELETE abort with `SQLITE_CONSTRAINT_TRIGGER` |
| x402 settlement (USDC) | `LIVE_LIMITED` | Base mainnet (`eip155:8453`, rail `x402:exact:base`) via Coinbase (CDP) facilitator; pay-to = UnyKorn treasury `0x7d9a65d06dcc435a52D5880C6310Bd6E96c156DB` |
| Mainnet settlement via Coinbase (CDP) facilitator | `LIVE_LIMITED` | Configured and live on `https://genesis402.com` (`X402_NETWORK=base`) |
| genesis402.com cut-over | `LIVE_LIMITED` | Live at `https://genesis402.com`; `/status.json` reports `mode: "live"`, `status: "LIVE_LIMITED"`, `anchoring: "UNANCHORED"`, `review: "LOCAL_VERIFIED"` |
| x402 wire versions | `LOCAL_VERIFIED` | v1 (`X-PAYMENT`) and v2 (`PAYMENT-SIGNATURE` / `PAYMENT-REQUIRED` / `PAYMENT-RESPONSE`, eip155 ids) both accepted; facilitator receives the payer's version |
| Rate limit on free reads | `IMPLEMENTED_NOT_DEPLOYED` | Workers Rate Limiting binding, 120 req / 60 s per client IP on GET; 429 with Retry-After; paid routes exempt |
| Apostle ATP rail | `PENDING_CONFIGURATION` | verify call shape reused from UnyKorn-X402-aws; advertised in `/status.json` rails (`apostle:atp`) |
| Mode | `live` (`LIVE_LIMITED`) | `packages/gateway/src/config.ts`; live `https://genesis402.com/status.json` reports `mode: "live"` |
| Anchoring | `UNANCHORED` externally | merkle anchors are internal ledger records signed by the same key; no OTS/TSA/chain anchor (`anchoring: "UNANCHORED"`) |
| Moltbook | `NOT_INSTALLED` | no client code on disk; founder flag F-4 |
| External security scan (HawkScan) | `NOT_AUDITED_EXTERNALLY` | no API key in this environment |
| Public domain, release | `LIVE_LIMITED` | Live at `https://genesis402.com` (`https://genesis402.com/.well-known/x402`, `https://genesis402.com/status.json`) |
| Upstream disclosure of substrate findings | `PENDING_GOVERNANCE_DECISION` | founder flag F-6 |
| Wire formats `truth-record-v1`, `truth-attestation-v1` | `FROZEN` (local) | `docs/schema/`; ajv and built-in checks agree on all vectors |
| Test vectors (7 positive/negative) | `LOCAL_VERIFIED`, reproducible | `pnpm vectors:check` byte-for-byte; committed test-only keys |
| Discovery documents (`/status.json`, `/pricing.json`, `/openapi.json`, `/llms.txt`, `/.well-known/x402`, `/.well-known/security.txt`) | `LIVE_LIMITED` | Served live at `https://genesis402.com`; `https://genesis402.com/.well-known/x402` reports `mode: "LIVE"` on `eip155:8453` |
| Fresh-machine install | `LOCAL_VERIFIED` | `scripts/fresh-check.ps1` PASS, 106/106 |
| Independent review (two reviewers, sec=CRITICAL) | `NOT_STARTED` | none yet |

Rules for these labels:

- `LOCAL_VERIFIED` never means `LIVE`.
- `UNANCHORED` never means immutable; the ledger is tamper-evident, not tamper-proof.
- `test` mode never means production-settled funds.
- Nothing in this repository is offered to a customer until a Phase 6 ship
  receipt exists in `.forge/` and the served manifest has been read back.

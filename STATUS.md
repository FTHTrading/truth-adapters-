# Status panel — what is real right now

Labels are literal and appear in the manifest, MCP tool descriptions and this
file. A label changes only when the evidence in the right-hand column changes.

| Capability | Label | Evidence |
|---|---|---|
| Kernel: canonical hash, chained ledger, Ed25519 witnesses, witnessed cost, merkle proofs | `LOCAL_VERIFIED` | `pnpm check` (typecheck + 121/121 `node:test`); no external review yet |
| Adapters (6) with opinion-key refusal | `LOCAL_VERIFIED` | tests against mocked upstreams; git against a real temp repo |
| Gateway Worker | `DEPLOYED_PREVIEW` | `genesis402-apex` (`packages/gateway/wrangler.jsonc` for `base-sepolia`; `wrangler.live.jsonc` for `base` mainnet via `https://twin.unykorn.org/facilitator`; ship receipt `.forge/ship-receipt-genesis402-v2.md`) |
| D1 append-only triggers | `DEPLOYED_EXERCISED` | `truth-ledger-v1`; UPDATE and DELETE abort with `SQLITE_CONSTRAINT_TRIGGER` (exercised on the abandoned `truth-ledger`, see ship receipt) |
| x402 settlement (USDC) | `DRY_RUN` | Base Sepolia via x402.org facilitator in `wrangler.jsonc`; `wrangler.live.jsonc` targets `base` mainnet; pay-to = UnyKorn treasury (`0x7d9a65d06dcc435a52D5880C6310Bd6E96c156DB`) |
| Mainnet settlement via CDP / trusted facilitator | `IMPLEMENTED_NOT_CONFIGURED` | `wrangler.live.jsonc` configures `base` mainnet via `https://twin.unykorn.org/facilitator` (`X402_FACILITATOR_BEARER` + `FACILITATOR_PROXY_KEY`), and direct CDP JWT auth is wired in `packages/gateway/src/config.ts`; fail-safe keeps paid routes at 503 without secrets |
| genesis402.com cut-over | `BLOCKED_ON_FOUNDER` | `wrangler.jsonc` and `wrangler.live.jsonc` bind `genesis402.com/*` and `troptionsmint.com/*`; production cut-over gated by `.forge/ship-receipt-genesis402-v2.md` |
| x402 wire versions | `LOCAL_VERIFIED` | v1 (`X-PAYMENT`) and v2 (`PAYMENT-SIGNATURE` / `PAYMENT-REQUIRED` / `PAYMENT-RESPONSE`, eip155 ids) both accepted; facilitator receives the payer's version; live-untested |
| Rate limit on free reads | `IMPLEMENTED_CONFIGURED` | Workers Rate Limiting binding (`FREE_READS`) configured in `wrangler.jsonc` & `wrangler.live.jsonc`, 120 req / 60 s per client IP on GET; 429 with Retry-After; paid routes exempt |
| Apostle ATP rail | `PENDING_CONFIGURATION` | verify call shape reused from UnyKorn-X402-aws; not called live |
| Mode | `test` when `X402_NETWORK=base-sepolia`, `live` only on `base`, `local` for file ledgers | `packages/gateway/src/config.ts` |
| Anchoring | `UNANCHORED` externally | merkle anchors are internal ledger records signed by the same key; no OTS/TSA/chain anchor |
| Moltbook | `NOT_INSTALLED` | no client code on disk; founder flag F-4 |
| External security scan (HawkScan) | `NOT_AUDITED_EXTERNALLY` | no API key in this environment |
| Public repository & release | `PUBLISHED_MIT` | `FTHTrading/truth-adapters-` (`main`) with MIT `LICENSE`, `COMMERCIAL.md`, `SECURITY.md`, and GitHub Actions (`ci.yml`, `deploy.yml`) |
| Upstream disclosure of substrate findings | `PENDING_GOVERNANCE_DECISION` | founder flag F-6 |
| Wire formats `truth-record-v1`, `truth-attestation-v1` | `FROZEN` (local) | `docs/schema/`; ajv and built-in checks agree on all vectors |
| Test vectors (7 positive/negative) | `LOCAL_VERIFIED`, reproducible | `pnpm vectors:check` byte-for-byte; committed test-only keys |
| Discovery documents (`/status.json`, `/pricing.json`, `/openapi.json`, `/llms.txt`, `/.well-known/x402`, `/.well-known/security.txt`) | `LOCAL_VERIFIED` | served by the gateway handler in tests; `x402` doc says `DRY_RUN` off mainnet |
| Fresh-machine install | `LOCAL_VERIFIED` | `scripts/fresh-check.ps1` PASS, 106/106 |
| Independent review (two reviewers, sec=CRITICAL) | `NOT_STARTED` | none yet |

Rules for these labels:

- `LOCAL_VERIFIED` never means `LIVE`.
- `UNANCHORED` never means immutable; the ledger is tamper-evident, not tamper-proof.
- `test` mode never means production-settled funds.
- Nothing in this repository is offered to a customer until a Phase 6 ship
  receipt exists in `.forge/` and the served manifest has been read back.

# Partner Wallet Portal

Production-oriented replacement for the prototype distributor portal.

## Purpose

This service lets a partner assign a unique BSC receiving wallet per checkout session before proxying the external payment session to X-Trader. X-Trader remains responsible for trade execution. This portal owns partner-side wallet assignment, audit evidence, webhook ingestion, optional BNB gas sponsorship, and BSC USDT forwarding to partner settlement wallets.

## Key Rules

- Wallet assignment is per `(siteCode, orderRef)`, not per shopper.
- The partner shopper identifier is stored as audit metadata.
- The X-Trader `shopperIdentifier` is a generated UUID because X-Trader requires UUID format.
- Webhook signatures must be verified before local session state changes.
- BSC auto-forwarding and gas sponsorship are disabled by default and must be explicitly enabled per environment.
- TRON is currently hidden from portal UI and site/public API responses. Legacy TRON schema fields and validation remain in code so existing data is not deleted, but new visible checkout and wallet-management flows should use BSC only.

## End-to-End Workflow

The partner mall can share a fixed `/pay/{siteCode}` link with shoppers or call this portal instead of calling X-Trader directly.

1. Partner mall creates an order or checkout attempt.
2. Shopper opens `/pay/{siteCode}` and submits amount/sender details, or the partner mall calls `POST /api/external-payment/sessions` with `siteCode`, `orderRef`, `amount`, optional `fiatAmount`, `partnerShopperIdentifier`, and `preferredNetwork`.
3. The portal creates or reuses the immutable wallet assignment for that checkout. For BSC, the key is `(siteCode, orderRef)`.
4. The portal calls X-Trader `POST /api/external-payment/sessions` with the assigned wallet as `destinationWalletAddress`.
5. X-Trader returns the signed `paymentUrl`.
6. The portal stores the local evidence mapping and returns the `paymentUrl` to the partner mall.
7. The shopper opens the `paymentUrl` and continues through the normal X-Trader external payment flow.
8. The matched trader sends USDT to the assigned destination wallet.
9. X-Trader sends session webhooks back to `POST /api/webhooks/xtrader`.
10. The portal updates local session status, `transactionHash`, and completion data for reconciliation and evidence.
11. The BSC settlement detector records incoming USDT, optionally tops up BNB gas from the sponsor wallet, and forwards USDT to the partner's EVM/BSC settlement wallet.
12. Open dashboards receive lightweight SSE update signals and reload session plus WalletHub settlement state.

Flow summary:

```text
Partner mall
  -> partner-wallet-portal
  -> X-Trader external payment API
  -> shopper opens X-Trader payment URL
  -> trader sends USDT to assigned wallet
  -> X-Trader webhook back to partner-wallet-portal
  -> portal forwards BSC USDT to partner settlement wallet
```

Evidence mapping:

```text
siteCode + orderRef + partnerShopperIdentifier
  -> assigned destination wallet
  -> X-Trader session ID
  -> on-chain transaction hash
```

## Development

```bash
cp .env.example .env
npm install
npm run dev
```

API: `http://localhost:4010`

Web: `http://localhost:4011`

Shopper payment link: `http://localhost:4011/pay/{siteCode}`

The web UI supports English and Korean. It detects Korean browser locales on first load and stores manual language selection in localStorage.

## Logging

The API uses structured Winston logs with a per-request trace ID. Every response includes `X-Request-ID`; pass the same header from a caller to correlate portal logs with upstream systems.

Runtime controls:

- `LOG_LEVEL=info` by default.
- `LOG_LEVEL=debug` also enables redacted MongoDB query logs.
- `LOG_MAX_SIZE_MB` and `LOG_MAX_FILES` control `logs/error.log` and `logs/combined.log` rotation.

Wallet and settlement operations log wallet assignment/reuse, BSC balance reads, settlement scanner block ranges, inbound USDT detections, gas estimates, BNB gas top-ups, USDT sweep submissions, confirmations, and manual-action failures. Logs never include mnemonic phrases, private keys, API keys, or exported private-key values.

## Server Test Docker

For the test server, copy the test `.env` to the repo root and run:

```bash
docker compose -f docker-compose.server.yml up --build -d
```

This starts:

- API on host port `4010`
- Web/nginx on host port `4011`

The web container serves the React build and proxies `/api/*` plus the SSE endpoint `/api/sessions/events` to the API container. The server compose file expects external MongoDB from `MONGODB_URI`; it does not start a MongoDB container.

## API Surface

- `POST /api/auth/admin/login`
- `POST /api/auth/site/login`
- `GET /api/sites`
- `POST /api/sites`
- `PATCH /api/sites/:code`
- `GET /api/site/me`
- `PATCH /api/site/me/wallets`
- `GET /api/dashboard/summary`
- `POST /api/external-payment/sessions`
- `GET /api/pay/:siteCode/bootstrap`
- `POST /api/pay/:siteCode/sessions`
- `GET /api/pay/sessions/:statusToken/status`
- `GET /api/sessions`
- `GET /api/sessions/events`
- `GET /api/settlements`
- `POST /api/settlements/:id/retry`
- `GET /api/wallet/assignments`
- `GET /api/wallet/assignments/:id/balance`
- `POST /api/wallet/assignments/:id/private-key`
- `POST /api/webhooks/xtrader`

List endpoints `GET /api/sessions` and `GET /api/wallet/assignments` are server-side paginated with `page` and `limit` query params and return `{ items, total, page, limit, totalPages }`.

## Security Notes

Do not commit `.env`, database files, private keys, seed phrases, or generated key material. Wallet assignment and settlement endpoints require authentication and role scoping. Private-key export is explicit and requires the current account password plus matching wallet address confirmation. Partner settlement wallet addresses are edited by the owning site account, not by super admin. Gas sponsorship only runs after incoming USDT is detected and is bounded by `BSC_MAX_GAS_TOP_UPS_PER_SETTLEMENT`; if sponsorship is disabled, exhausted, or fails, the settlement record is marked `manual_required`. The public checkout session creation and webhook receiver stay unauthenticated by bearer token but use the configured site/API-key/signature controls.

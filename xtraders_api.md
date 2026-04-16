# XTraders External Payment API Integration Guide
**Version:** 1.1 | **Confidential:** For partner integration use only

## Quick Reference
| Item | Value |
| :--- | :--- |
| **Base URL** | `https://api.xtraders.io` |
| **Auth** | `x-api-key: {your_api_key}` |
| **Content-Type** | `application/json` |
| **Supported Networks** | BSC (BEP-20 USDT), TRON (TRC-20 USDT), Ethereum (ERC-20 USDT), Solana (SPL USDT) |
| **Session TTL** | 15 minutes (extendable up to 3 times, +15 min each max 60 min from creation) |
| **API Key Format** | `xtp_<random hex>` shown once at creation, store it securely |

---

## 1. Overview
The XTraders External Payment API lets your mall trigger a USDT payment on behalf of a shopper. Your server creates a Payment Session, redirects the shopper to XTraders, and receives webhook notifications as the payment progresses. XTraders never holds funds; all USDT moves directly between the trader's wallet and your destination address.

### Flow
| Step | Actor | Action |
| :--- | :--- | :--- |
| 1 | Your server | Call `POST /api/external-payment/sessions` with order details |
| 2 | XTraders API | Returns `sessionId` + `paymentUrl` |
| 3 | Your frontend | Redirect shopper to `paymentUrl` |
| 4 | Shopper | Logs in to XTraders, selects a trader, confirms payment |
| 5 | XTraders | Trader sends USDT to your `destinationWalletAddress` |
| 6 | XTraders -> You | Webhook POSTed to your `webhookUrl` at each status change |
| 7 | Your server | Poll `GET /sessions/:sessionId/status` or rely on webhook to confirm completion |

---

## 2. Authentication
All partner-facing endpoints require your API key in the request header. Your API key is issued by XTraders and shown once at creation; store it securely.

* **Request Header:** `x-api-key: xtp_xxxxxxXXXXXXXXXXXXXXXXXXXXXXXXXX`
* **Security:** Never expose your API key in frontend code or public repositories. All API calls must originate from your backend server.
* **Origin Restriction (optional):** If your account has `allowedOrigins` configured, requests from origins outside that whitelist will receive `403 Forbidden`.

---

## 3. API Endpoints

### 3.1 Create Payment Session
`POST /api/external-payment/sessions`
Creates a new payment session for an order. Returns a `paymentUrl` to redirect the shopper to.

**Request Body**
| Field | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `orderRef` | string | Required | Your mall's unique order identifier. Max 100 chars. |
| `amount` | number | Required | USDT amount to collect. Min 0.000001. |
| `destinationWalletAddress` | string | Required* | Your USDT wallet address to receive funds. Falls back to default wallet configured during setup. |
| `fiatAmount` | number | Optional | Equivalent fiat amount displayed to shopper. |
| `fiatCurrency` | string | Optional | Fiat currency code. Default: KRW. |
| `shopperIdentifier` | string | Optional | Your internal user ID for the shopper. |
| `redirectUrl` | string (URL) | Optional | URL to redirect shopper after payment completes. |
| `preferredNetwork` | string | Optional | Preferred USDT network. |

**Response 201 Created**
```json
{
  "sessionId": "b3d2f1a0-4c5e-4f8a-9b0c-1d2e3f4a5b6c",
  "paymentUrl": "[https://xtraders.io/payment/b3d2f1a0](https://xtraders.io/payment/b3d2f1a0)...",
  "expiresAt": "2025-04-08T10:15:00.000Z"
}
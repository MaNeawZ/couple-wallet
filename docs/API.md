# API

Financial endpoints require Auth.js session cookies. All mutations require same-origin Origin and validated JSON. Base `/api/finance`. Responses are `{data: ...}` or `{error:{code,message}}`, with Thai messages and no raw SQL/stack traces. Unsupported paths currently return `{data:null}` with 404.

GET: `identity`, `bootstrap?view=PERSONAL|SHARED`, `transactions?view&from&to&q&page&trash&category`, `report?view&from&to`, `debt`, `notifications`, `audit/:resourceId`, `storage`, `devices`, `saving-history/:goalId`, `suggestions?merchant&view`, `favorites`.

POST:

| Path                                       | Operation                                                       |
| ------------------------------------------ | --------------------------------------------------------------- |
| wallets                                    | Create typed wallet, initial balance and audit                  |
| wallets/:id                                | Archive/unarchive own wallet                                    |
| transactions                               | Validate and atomically post transaction/ledger/idempotency     |
| transactions/:id/replace                   | Financial edit with original version, full transaction payload  |
| transactions/:id/edit                      | Edit merchant/description/note with version                     |
| transactions/:id/delete, restore, favorite | Version-checked creator operation                               |
| plans                                      | Create budget/savings/recurring/wishlist                        |
| plans/:id                                  | Creator pause/archive                                           |
| plans/:id/contribute                       | Allocate/withdraw savings, idempotencyKey                       |
| plans/:id/confirm                          | Recurring dueDate + full expense payload, or skip:true          |
| categories, categories/:id                 | Create; edit/archive own category                               |
| profile                                    | Nickname, color, householdName                                  |
| cycle                                      | Append startDay/visibility/effectiveDate                        |
| preferences                                | quietStart/quietEnd/pushEnabled/disabledTypes                   |
| notifications, notifications/:id           | Mark own notifications read                                     |
| push                                       | Register validated push subscription; remove:true revokes       |
| push-test                                  | Enqueue generic test push                                       |
| change-request                             | Request review of a visible shared transaction                  |
| duplicate                                  | Exact hash/reference/QR conflict and scoped potential duplicate |

`GET /api/files/:transactionId` lists visible evidence. `POST /api/attachments/:transactionId` accepts multipart file <=3 MB; `redactedCopy=true` explicitly shares a prepared redacted copy for a shared transaction. `GET /api/attachments/:attachmentId?thumbnail=1` authorizes before streaming/resizing private bytes. No private storage path or public Blob URL is returned.

`GET /api/export?format=csv|xlsx&view&from&to&q&category&wallet&type&favorite` exports authorized filtered transactions. More than 10,000 matches returns an explicit error asking for a narrower range; data is never silently truncated. `GET /api/cron` requires Bearer CRON_SECRET. Auth.js owns `/api/auth/*` and its CSRF-protected Google flow.

Additional endpoints: `GET cycles` (visible effective-dated configuration history), `GET shared-summary?from&to` (per-person contributions/withdrawals/shared spending without private source balances), `POST defaults` (defaultSplit percentages), `POST wallets/:id/reconcile` (target, reason, idempotencyKey), `POST push` with deviceId to revoke only one owned device. ADJUSTMENT accepts adjustmentDirection=INCREASE|DECREASE.

Idempotency keys are UUIDs, bound to user and validated payload fingerprint. Do not reuse a key with different transaction data. Settlements with originalId are receiver receipt confirmations; ordinary settlements omit it.

# ER diagram

```mermaid
erDiagram
  households ||--|{ users : "two slots"
  households ||--o{ wallets : contains
  users ||--o{ wallets : owns
  users ||--o{ categories : creates
  users ||--o{ transactions : creates
  transactions ||--|{ wallet_entries : affects
  wallets ||--o{ wallet_entries : receives
  categories o|--o{ transactions : classifies
  transactions ||--o{ attachments : evidence
  transactions o|--o{ transactions : "refund or settlement receipt"
  users ||--o{ plans : creates
  plans ||--o{ savings_contributions : allocates
  plans ||--o{ recurring_occurrences : confirms
  transactions o|--o| recurring_occurrences : pays
  users ||--o{ financial_cycles : configures
  users ||--o| settings : preferences
  users ||--o{ notifications : receives
  notifications ||--o| notification_outbox : queues
  users ||--o{ push_subscriptions : registers
  users ||--o{ idempotency_keys : deduplicates
  users ||--o{ audit_logs : changes
  transactions ||--o{ change_requests : requests
  users ||--o{ merchant_rules : maps
```

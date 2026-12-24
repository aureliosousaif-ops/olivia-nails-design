# 08 — Modelagem do banco (PostgreSQL)

Planejamento apenas — **nenhuma migração será executada nesta fase.** Convenções: chaves `uuid`, `created_at`/`updated_at` em todas as tabelas, datas em `timestamptz` (UTC), dinheiro em `numeric(10,2)`, exclusão lógica (`is_active`) onde houver histórico.

## Diagrama ER

```mermaid
erDiagram
    USER ||--o| PROFESSIONAL : "pode ser"
    USER ||--o| CLIENT : "pode ser (conta opcional)"
    CATEGORY ||--o{ SERVICE : agrupa
    SERVICE }o--o{ PROFESSIONAL : "executado por (PROFESSIONAL_SERVICE)"
    PROFESSIONAL ||--o{ AVAILABILITY_RULE : "jornada semanal"
    PROFESSIONAL ||--o{ AVAILABILITY_EXCEPTION : "exceções por data"
    PROFESSIONAL ||--o{ SCHEDULE_BLOCK : bloqueios
    PROFESSIONAL ||--o{ APPOINTMENT : atende
    CLIENT ||--o{ APPOINTMENT : agenda
    APPOINTMENT ||--|{ APPOINTMENT_SERVICE : inclui
    SERVICE ||--o{ APPOINTMENT_SERVICE : "em"
    APPOINTMENT ||--o{ PAYMENT : recebe
    APPOINTMENT ||--o{ APPOINTMENT_EVENT : historico
    APPOINTMENT ||--o| REVIEW : avaliado
    CLIENT ||--o{ REVIEW : escreve
    EXPENSE_CATEGORY ||--o{ EXPENSE : classifica
    SERVICE ||--o{ GALLERY_ITEM : ilustra
    GALLERY_TAG }o--o{ GALLERY_ITEM : marca
    APPOINTMENT ||--o{ REFERENCE_IMAGE : "foto de referência"

    USER {
        uuid id PK
        string email UK
        string password_hash
        string name
        string role "admin|profissional|recepcao|cliente"
        bool is_active
        timestamptz last_login
    }
    CLIENT {
        uuid id PK
        uuid user_id FK "nullable"
        string name
        string phone UK "E.164"
        string email "nullable"
        date birthday "nullable"
        text notes "alergias, preferências"
        int no_show_count
        timestamptz consent_at "LGPD"
        bool is_active
    }
    PROFESSIONAL {
        uuid id PK
        uuid user_id FK
        string display_name
        string bio
        string color
        bool accepts_online
        bool is_active
    }
    CATEGORY {
        uuid id PK
        string name
        string slug UK
        int sort_order
        bool is_active
    }
    SERVICE {
        uuid id PK
        uuid category_id FK
        string name
        string slug UK
        text short_description
        text description
        int duration_min
        int buffer_after_min
        numeric price
        bool price_is_from "a partir de"
        numeric deposit_amount "nullable = padrão"
        bool is_public
        bool bookable_online
        bool is_removal "serviço de remoção"
        int sort_order
        bool is_active
    }
    PROFESSIONAL_SERVICE {
        uuid professional_id FK
        uuid service_id FK
        int duration_override_min "nullable"
        numeric price_override "nullable"
    }
    AVAILABILITY_RULE {
        uuid id PK
        uuid professional_id FK
        int weekday "0-6"
        time start_time
        time end_time
        date valid_from
        date valid_until "nullable"
    }
    AVAILABILITY_EXCEPTION {
        uuid id PK
        uuid professional_id FK
        date date
        bool closed
        time start_time "nullable"
        time end_time "nullable"
        string reason
    }
    SCHEDULE_BLOCK {
        uuid id PK
        uuid professional_id FK
        timestamptz starts_at
        timestamptz ends_at
        string rrule "recorrência, nullable"
        string reason
    }
    APPOINTMENT {
        uuid id PK
        string code UK "OLV-XXXX"
        uuid client_id FK
        uuid professional_id FK
        timestamptz starts_at
        timestamptz ends_at
        timestamptz blocked_until "fim + intervalo"
        string status
        string source "site|painel"
        bool needs_removal
        text client_notes
        numeric total_price
        numeric deposit_amount
        timestamptz deposit_due_at
        int reschedule_count
        string manage_token_hash
        timestamptz policies_accepted_at
        string policies_version
    }
    APPOINTMENT_SERVICE {
        uuid id PK
        uuid appointment_id FK
        uuid service_id FK
        string name_snapshot
        int duration_min
        numeric price
    }
    APPOINTMENT_EVENT {
        uuid id PK
        uuid appointment_id FK
        uuid actor_user_id FK "nullable"
        string type "criado|confirmado|remarcado|cancelado|..."
        jsonb data
        timestamptz created_at
    }
    REFERENCE_IMAGE {
        uuid id PK
        uuid appointment_id FK
        string storage_key
    }
    PAYMENT {
        uuid id PK
        uuid appointment_id FK "nullable p/ avulso"
        string kind "sinal|restante|avulso|estorno"
        string method "pix|dinheiro|debito|credito"
        numeric amount
        numeric fee_amount "taxa maquininha"
        string status "pendente|confirmado|estornado|retido"
        timestamptz paid_at
        string external_id "gateway, v2"
        uuid recorded_by FK
    }
    EXPENSE_CATEGORY {
        uuid id PK
        string name
    }
    EXPENSE {
        uuid id PK
        uuid category_id FK
        string description
        numeric amount
        string method
        date due_date
        date paid_at "nullable"
        string receipt_key "nullable"
    }
    GALLERY_ITEM {
        uuid id PK
        uuid service_id FK "nullable"
        string storage_key
        string alt_text
        string caption
        bool is_featured
        bool is_published
        int sort_order
    }
    GALLERY_TAG {
        uuid id PK
        string name
        string slug UK
    }
    REVIEW {
        uuid id PK
        uuid appointment_id FK
        uuid client_id FK
        int rating "1-5"
        text comment
        string status "pendente|aprovada|oculta"
    }
    SETTING {
        string key PK
        jsonb value
        timestamptz updated_at
    }
```

## Observações de modelagem
- **Status do agendamento:** `AGUARDANDO_SINAL`, `CONFIRMADO`, `CONCLUIDO`, `FALTOU`, `CANCELADO`, `EXPIRADO` (ver [07](07-fluxo-agendamento.md#2-estados-do-agendamento)).
- **Anti-sobreposição:** extensão `btree_gist` + `EXCLUDE USING gist (professional_id WITH =, tstzrange(starts_at, blocked_until) WITH &&) WHERE (status IN ('AGUARDANDO_SINAL','CONFIRMADO'))`. Bloqueios (`SCHEDULE_BLOCK`) são verificados na transação de criação.
- **Snapshots:** `APPOINTMENT_SERVICE` guarda nome, duração e preço do momento do agendamento — alterar o catálogo não muda o histórico.
- **Cliente sem conta:** a cliente é identificada pelo WhatsApp; conta de login é opcional (v2). `phone` único, normalizado em E.164.
- **Gerenciar agendamento:** link com token aleatório (salvo apenas como hash) + código.
- **Configurações** (`SETTING`): `deposit_default` (30.00), `deposit_window_min` (120), `late_tolerance_min` (15), `reschedule_min_hours` (24), `min_notice_hours`, `max_days_ahead`, `slot_step_min`, `pix_key`, `timezone`, `policies_text`/`policies_version`, contatos, endereço.
- **Índices previstos:** `appointment (professional_id, starts_at)`, `appointment (status, deposit_due_at)` (job de expiração), `client (phone)`, `payment (paid_at)`, `expense (paid_at)`, `service (category_id, sort_order)`.
- **LGPD:** dados mínimos; `consent_at`; anonimização da cliente mantendo números financeiros agregados.

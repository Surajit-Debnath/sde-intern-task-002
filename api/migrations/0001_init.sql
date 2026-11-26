CREATE TABLE homes (
    id TEXT PRIMARY KEY NOT NULL,
    name TEXT NOT NULL,

    CONSTRAINT valid_home_name CHECK (length(trim(name)) > 0)
);

CREATE TABLE members (
    join_order INTEGER PRIMARY KEY AUTOINCREMENT,
    id TEXT NOT NULL UNIQUE,
    home_id TEXT NOT NULL,
    name TEXT NOT NULL,

    CONSTRAINT member_home_fk FOREIGN KEY (home_id) REFERENCES homes(id),
    CONSTRAINT valid_member_name CHECK (length(trim(name)) > 0)
);

CREATE TABLE bills (
    id TEXT PRIMARY KEY NOT NULL,
    home_id TEXT NOT NULL,
    title TEXT NOT NULL,
    total_cents INTEGER NOT NULL,

    CONSTRAINT bill_home_fk FOREIGN KEY (home_id) REFERENCES homes(id),
    CONSTRAINT valid_bill_title CHECK (length(trim(title)) > 0),
    CONSTRAINT valid_bill_amount
        CHECK (
            typeof(total_cents) = 'integer'
            AND total_cents > 0
        )
);

CREATE TABLE shares (
    id TEXT PRIMARY KEY NOT NULL,
    bill_id TEXT NOT NULL,
    member_id TEXT NOT NULL,
    amount_cents INTEGER NOT NULL,
    paid_at TEXT DEFAULT NULL,
    idempotency_key TEXT DEFAULT NULL,

    CONSTRAINT share_bill_fk
        FOREIGN KEY (bill_id) REFERENCES bills(id),

    CONSTRAINT share_member_fk
        FOREIGN KEY (member_id) REFERENCES members(id),

    CONSTRAINT unique_bill_member
        UNIQUE (bill_id, member_id),

    CONSTRAINT valid_share_amount
        CHECK (
            typeof(amount_cents) = 'integer'
            AND amount_cents >= 0
        ),

    CONSTRAINT valid_payment_state
        CHECK (
            (paid_at IS NULL AND idempotency_key IS NULL)
            OR
            (paid_at IS NOT NULL AND idempotency_key IS NOT NULL)
        )
);

CREATE INDEX idx_members_home
    ON members(home_id, join_order);

CREATE INDEX idx_bills_home
    ON bills(home_id);

CREATE INDEX idx_shares_member
    ON shares(member_id);
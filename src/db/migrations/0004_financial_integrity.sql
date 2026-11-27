-- Additional cross-column/domain invariants beyond Drizzle's generated schema.
ALTER TABLE categories ADD CONSTRAINT category_parent_fk FOREIGN KEY(parent_id) REFERENCES categories(id);
ALTER TABLE transactions ADD CONSTRAINT transaction_original_fk FOREIGN KEY(original_id) REFERENCES transactions(id);
ALTER TABLE categories ADD CONSTRAINT category_visibility CHECK(visibility IN ('PERSONAL','SHARED'));
ALTER TABLE plans ADD CONSTRAINT plan_visibility CHECK(visibility IN ('PERSONAL','SHARED'));
ALTER TABLE financial_cycles ADD CONSTRAINT cycle_visibility CHECK(visibility IN ('PERSONAL','SHARED'));
ALTER TABLE recurring_occurrences ADD CONSTRAINT occurrence_status CHECK(status IN ('PAID','SKIPPED','CANCELLED'));
ALTER TABLE wallet_entries ADD CONSTRAINT nonzero_ledger CHECK(amount<>0);
ALTER TABLE wallets ADD CONSTRAINT wallet_credit_days CHECK((closing_day IS NULL OR closing_day BETWEEN 1 AND 31) AND (due_day IS NULL OR due_day BETWEEN 1 AND 31));
CREATE FUNCTION couple_valid_split(parts jsonb, total numeric) RETURNS boolean LANGUAGE plpgsql IMMUTABLE AS $$
DECLARE entry record; s numeric := 0; n integer := 0;
BEGIN
  IF jsonb_typeof(parts) <> 'object' THEN RETURN false; END IF;
  FOR entry IN SELECT * FROM jsonb_each_text(parts) LOOP
    IF entry.value !~ '^\d+(\.\d{1,2})?$' THEN RETURN false; END IF;
    s := s + entry.value::numeric; n := n+1;
  END LOOP;
  RETURN n=0 OR (n=2 AND s=total);
END; $$;
ALTER TABLE transactions ADD CONSTRAINT split_total_matches CHECK(couple_valid_split(split_amounts,amount));

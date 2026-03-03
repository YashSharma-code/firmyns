CREATE UNIQUE INDEX IF NOT EXISTS bank_txn_dedup
ON public.bank_transactions (bank_account_id, transaction_date, description, debit, credit, balance);
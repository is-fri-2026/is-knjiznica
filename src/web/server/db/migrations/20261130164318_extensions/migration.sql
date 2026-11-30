-- Trigram indexes for substring and typo-tolerant catalogue search (books_*_trgm_idx).
-- Available on Neon and in the postgres Docker image.
CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE INDEX IF NOT EXISTS hn_item_search_idx ON "HnItem" USING GIN ("searchVector");

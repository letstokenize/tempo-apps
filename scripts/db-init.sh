#!/bin/bash
ENV="${1:-presto}"
DB_NAME="app-db-${ENV}"

# Map devnet to its different db name
if [ "$ENV" = "devnet" ]; then
  DB_NAME="app-db"
fi

wrangler d1 execute "$DB_NAME" --local --env "$ENV" --file scripts/schema.sql 2>/dev/null || true

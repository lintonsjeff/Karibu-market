# Release notes — Karibu Kenya v3.20

- PostgreSQL schema and lossless JSONB migration staging added.
- JSON store validation utility added.
- Transactional JSON-to-PostgreSQL import utility added.
- Existing corrupt JSON files are now preserved and cause startup to fail clearly rather than being silently replaced by demo seed data.
- JSON writes now use a temporary file and atomic rename.
- Production refuses to create demo seed data by default.

This is a migration-preparation release. Live application persistence remains JSON-backed until the asynchronous PostgreSQL repository cutover is implemented and tested.

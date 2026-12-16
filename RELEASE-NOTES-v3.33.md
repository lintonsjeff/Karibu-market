# Karibu Kenya v3.33.0

- Added an asynchronous request-scoped authentication boundary for PostgreSQL-backed account/session resolution.
- Added tests for cookie parsing, Bearer-token precedence, SHA-256 token hashing, invalid sessions, and adapter delegation.
- Updated release identifiers and documentation.

## Not yet complete
HTTP routes still use the legacy synchronous JSON-backed authentication helpers. The PostgreSQL authentication cutover and live database integration tests remain outstanding.

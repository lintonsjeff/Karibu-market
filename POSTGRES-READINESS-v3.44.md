# PostgreSQL readiness check — v3.44

Run `npm run check:postgres-readiness` in the deployment environment after installing dependencies and setting `DATABASE_URL`.

The check is read-only. It verifies the presence of the runtime-state table, account/session/token/audit tables, businesses and listings tables, and the singleton runtime-state row. It reports the state revision and missing schema objects. Exit code 0 means these basic schema/state checks passed; it does not mean the application is production-ready.

Still required before public launch:
- Run the full application against a real PostgreSQL instance and exercise registration, verification, login, logout, password reset and protected routes.
- Test email delivery, backups and restore, migrations, concurrency and failure recovery.
- Complete relational migration of marketplace entities; most marketplace data is still stored in the JSONB runtime document.
- Configure production hosting, domain, HTTPS, monitoring and secrets.
- Complete Android packaging, signing and Play Store preparation, plus privacy/legal and operational launch checks.

# Mutiara Community Connect

This integration brings the existing Part B database, APIs and authentication into the Part A website. The original frontend is preserved in Git commit 7e2ede3.

## Run locally

Use Node.js 22.11 or newer. No third-party packages are required.

1. Run `npm start` from this folder or double-click `START.cmd` on Windows.
2. Open http://127.0.0.1:3228/ while the server is running.
3. Register a citizen account to submit feedback and track your own cases.
4. Sign out and use the generated local staff credentials in `.data/local-accounts.txt` to review cases. Only administrators may change catalog records through the API.

The server listens on the local computer. Keep the generated staff credentials and SQLite database private. Git ignores the entire `.data` directory.

## Verification

Run `npm test` for database, catalog, case workflow and access control tests. Node may print an experimental SQLite warning.

## Scope

The six pages in `public/` use a shared API client. The server manages sessions and checks permissions for protected requests. This snapshot excludes event registration, QR check-in and deployment configuration.

Codex assisted with integrating and testing the existing project files.

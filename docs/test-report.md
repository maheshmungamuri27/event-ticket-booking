# Test report

Generated with the same typecheck, coverage, and build commands used by GitHub Actions.

## Backend (Vitest, supertest, SQLite)

- Test files: 7 passed
- Tests: 161 passed
- Statements: 96.52% (361/374)
- Branches: 89.32% (159/178)
- Functions: 98.29% (115/117)
- Lines: 97.94% (333/340)

## Frontend (Vitest, Testing Library)

- Test files: 5 passed
- Tests: 37 passed
- Statements: 43.89% (187/426)
- Branches: 43.87% (136/310)
- Functions: 36.77% (57/155)
- Lines: 44.44% (164/369)

Frontend tests include the event-list and booking flow, as well as loading, empty-state, and API-error behavior. Frontend coverage is still lower than backend coverage; authentication, analytics, and admin screens are not yet exercised by automated browser-level tests.

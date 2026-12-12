# Test report

Generated from `npm run test:coverage` in each package.

## Backend (Vitest, supertest, SQLite)

```
 Test Files  7 passed (7)
      Tests  158 passed (158)
   Duration  2.31s (tests 61%, import 28%, worker 8%, transform 3%)
 % Coverage report from v8
-------------------|---------|----------|---------|---------|-------------------
File               | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s 
-------------------|---------|----------|---------|---------|-------------------
All files          |   96.64 |    91.56 |    99.1 |   98.15 |                   
 src               |   94.64 |    87.75 |   93.75 |   98.03 |                   
  bootstrap.ts     |   85.71 |       50 |     100 |     100 | 10-58             
  clock.ts         |      50 |      100 |       0 |      50 | 7                 
  config.ts        |     100 |    96.42 |     100 |     100 | 37                
  container.ts     |     100 |       50 |     100 |     100 | 30                
  errors.ts        |     100 |    85.71 |     100 |     100 | 55                
 src/auth          |      98 |    93.75 |     100 |     100 |                   
  authRoutes.ts    |   91.66 |       50 |     100 |     100 | 20                
 src/db            |   88.88 |       50 |     100 |     100 |                   
  database.ts      |   85.71 |       50 |     100 |     100 | 50                
 src/events        |   99.28 |    96.55 |     100 |     100 |                   
  ...Repository.ts |   98.03 |     92.3 |     100 |     100 | 115,124           
 src/http          |      85 |    80.95 |     100 |   86.84 |                   
  errorHandler.ts  |   66.66 |     62.5 |     100 |   66.66 | 23-29             
  middleware.ts    |    92.3 |       90 |     100 |     100 | 36                
-------------------|---------|----------|---------|---------|-------------------

=============================== Coverage summary ===============================
```

## Frontend (Vitest, Testing Library)

```
 Test Files  4 passed (4)
      Tests  33 passed (33)
   Duration  3.15s (environment 55%, setup 20%, tests 16%, worker 4%, import 4%, transform 1%)
=============================== Coverage summary ===============================
Statements   : 29.67% ( 119/401 )
Branches     : 32.87% ( 96/292 )
Functions    : 21.23% ( 31/146 )
Lines        : 29.31% ( 102/348 )
================================================================================
```

Frontend coverage is lower because unit tests cover the formatting helpers, API client, ticket card and booking dialog; the pages were verified end-to-end with Playwright against a running backend (register, search, book, cancel, admin create/duplicate-code/add-seats/delete).

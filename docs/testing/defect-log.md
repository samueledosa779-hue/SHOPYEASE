# ShopEase defect log

## ENV-01 | API test server failed to start

- **Observed** on 30 December 2026 while running the API suite against 0884f77 on Windows.
- **Expected** the isolated test server would start. Python instead reported `ModuleNotFoundError: No module named 'waitress'`.
- **Classification** Local environment issue. Medium severity because it blocked the API checks on this machine. No production failure was established.
- **Resolution** The existing packages were in .venv/deps. Adding that directory to PYTHONPATH for the test session allowed the server to start. On a fresh checkout install requirements.txt in the active Python environment.
- **Status** Resolved for the test workspace. The API suite passed on rerun. See [results](test-results.md).

## Recording new defects

For each failed case, assign an ID and include the commit, device, case ID, reproduction steps, expected and actual behavior, severity and reason, evidence, owner, status and retest outcome. Remove private information before linking screenshots.

| ID | Case | Expected vs actual | Severity | Status | Evidence and retest |
| --- | --- | --- | --- | --- | --- |
| ENV-01 | API startup | Server failed to import Waitress | Medium | Resolved locally | API rerun passed |

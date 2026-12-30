# ShopEase maintenance report

SEN 201 | Phase 6 | [CR-01](change-request.md) | Pending implementation

No approved change, post-change test result or new release has been recorded in this report.

## 1. Change summary

| Record | Details |
| --- | --- |
| Approved request and reason | Pending |
| Original version and commit | Pending |
| Files modified and purpose of each change | Pending |
| Implementation commit or pull request | Pending |
| Reviewer, review date and outcome | Pending |
| Updated documentation and test files | Pending |

## 2. Before and after

Use the same user role, input and starting data for both observations. Link redacted screenshots or test output.

| Observation | Before change | After change |
| --- | --- | --- |
| Version and environment | Pending | Pending |
| Steps and input | Pending | Pending |
| Actual behavior | Pending | Pending |
| Evidence | Pending | Pending |

## 3. Regression and acceptance checks

The [Phase 4 report](../testing/test-results.md) provides earlier baseline evidence only. Run the relevant checks again against the changed revision. Record the commit, date, tester and environment. Mark a check passed or failed only after observing the outcome.

| Check | Expected outcome | Actual outcome and evidence | Status |
| --- | --- | --- | --- |
| AC-01 requested behavior | Meets the approved criterion | Pending | Not run |
| AC-02 boundary case | Handles invalid input as agreed | Pending | Not run |
| AC-03 related workflow | Preserves existing behavior | Pending | Not run |
| API and SQLite suite | All assertions pass | Pending | Not run |
| Simulated UI suite | All assertions pass | Pending | Not run |
| Live phone check | Updated task works over mobile data | Pending | Not run |

Run the existing suites from the repository root with dependencies installed. Add a targeted test for the approved change.

```sh
node tests/api-tests.cjs
node tests/ui-tests.cjs
```

Link any failures to the [defect log](../testing/defect-log.md). Record the fix and the retest result separately.

## 4. Release and closure

- Release version, deployed commit and date: Pending.
- Public URL and hosting environment: Pending.
- Backup and rollback readiness: Pending.
- Release notes, known limitations and user impact: Pending.
- Post-deployment checks and evidence: Pending.
- Requester feedback and outstanding actions: Pending.
- Closure decision, owner and date: Open.

If the change fails verification, record whether the team rolled back or deferred the release and explain the decision. Keep private setup links, customer data and credentials out of screenshots and logs.

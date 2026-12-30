# ShopEase maintenance plan

SEN 201 | Phase 6 | Proposed operating procedure

The quality lead coordinates maintenance. The development lead reviews code and database changes. The deployment lead handles backups, releases and recovery. The project lead records decisions and follows up with the requester.

## Types of maintenance

These examples illustrate how to classify future work. They do not describe confirmed defects or completed changes.

| Type | ShopEase example | How to check the result |
| --- | --- | --- |
| Corrective | Fix a cancellation that fails to restore stock. | Cancel one eligible order and confirm that stock returns to its original count exactly once. |
| Adaptive | Move the Flask service when a host changes its storage policy. | Restart the service and verify that a test order remains available. |
| Perfective | Improve the order history screen by adding a status filter. | Select each status and compare the results with the known orders. |
| Preventive | Add automated checks for delivery fees before changing pricing rules. | Check standard, express and free-shipping combinations before each release. |

## Reporting and prioritization

Customers can report product problems through the item report feature. For wider application issues, the team can log a sanitized GitHub issue. Collect the affected screen, device, steps, expected behavior and actual behavior. Keep personal data, credentials and private screenshots out of public issues.

| Priority | Example | Response |
| --- | --- | --- |
| Critical | Customer data exposed or orders lost | Alert the project lead immediately, restrict the affected feature and assess recovery. |
| High | Checkout unavailable for all customers | Reproduce promptly and prioritize a fix before routine improvements. |
| Normal | Confusing order status wording | Review at the next team meeting and schedule if approved. |

The quality lead checks for duplicates, reproduces the issue with test data and links any failure to the [defect log](../testing/defect-log.md). Track each request through review, approval, implementation, verification, release and closure. Record a reason for any deferral or rejection.

## Change and release procedure

1. Choose a real request from the lecturer or an acceptance tester. Complete the [change record](change-request.md) and agree on measurable acceptance criteria.
2. Capture the original behavior. Identify affected requirements, user roles, files, database records and risks. Obtain project lead approval before implementation.
3. Make the change on a branch. Add a regression test and ask another member to review the diff.
4. Run the relevant tests, record failures and retest fixes. Back up data before deploying the reviewed revision.
5. Check the live site on mobile data. Verify the changed workflow and an unaffected workflow. Record the commit, live URL and evidence in the [maintenance report](maintenance-report.md). Ask the requester to confirm the outcome.

## Backup and recovery

For the local SQLite version, stop writes and shut down ShopEase before copying the entire data folder containing shop.db. Keep a dated copy in restricted storage outside GitHub. For a hosted database, use the provider's consistent backup or export facility. Take a backup before each release and daily while the service accepts orders.

Restore to an isolated location before relying on a backup. Compare product and order counts and confirm that a test customer can sign in. If a release breaks checkout or changes data incorrectly, pause writes, preserve the current data, revert to a compatible stable version and reconcile newer orders before restoring any older data.

## Availability and hosting continuity

After deployment and daily during the demonstration period, the deployment lead should check the public homepage, product search and sign-in. Record the time, result and any outage. Review hosting usage and expiration notices weekly.

If the free plan changes, export the database, select a host with durable storage, configure secrets privately and test a restored copy. Freeze writes for the final transfer. Confirm that existing orders survive a restart before switching the published link. Keep the previous deployment available for rollback where possible.

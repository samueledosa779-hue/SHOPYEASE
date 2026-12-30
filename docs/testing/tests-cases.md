# ShopEase | Phase 4 test cases

**Baseline** [7f0c58d](https://github.com/samueledosa779-hue/SHOPYEASE/commit/7f0c58d) on 31 December 2026. The local application and test files matched this revision.

## Test plan

Check customer access, order processing, stock, payments and the storefront. Use isolated test accounts and test data. Run automated checks first, then exercise the application in a real browser. Record defects and repeat failed checks after fixes.

The IDs below identify test cases. Mapping to approved SRS requirement IDs is pending. Before sign-off, link each Must-have requirement to at least one case and add cases for uncovered requirements.

## Automated run

Windows, Python 3.14.6 and Node.js 26.15.1. The API suite started a local Waitress server with temporary SQLite storage and simulated Paystack responses. The UI suite simulated the browser document. Neither suite charged a payment card.

| ID | Action | Expected result | Observed result | Status |
| --- | --- | --- | --- | --- |
| A01 | Request the homepage and admin page | Both pages respond | Both returned HTTP 200 | Pass |
| A02 | Register through customer signup and request the admin dashboard | Admin access denied | HTTP 401 | Pass |
| A03 | Submit an incorrect order amount and an excessive quantity separately | Both orders rejected | HTTP 409 for each | Pass |
| A04 | Submit the same order request twice | One order and one stock deduction | Same order ID returned, one order listed, stock down by 1 | Pass |
| A05 | Skip from Placed to Delivered, then advance through each valid stage | Reject the skip and show valid updates to the customer | HTTP 400 for the skip. Packed, In transit and Delivered appeared in sequence. | Pass |
| A06 | Cancel a placed order as administrator | Restore the reserved stock | Stock returned to the previous count | Pass |
| A07 | Buy the final unit and attempt a second purchase | Reject the second order | HTTP 409 | Pass |
| A08 | Remove a review as administrator | Review disappears from the store | Review count fell to 0 | Pass |
| A09 | Open a second customer's order list | Other customers' orders remain private | Second customer saw 0 orders | Pass |
| A10 | Verify simulated payment with incorrect and correct amounts | Reject the mismatch and accept the correct amount | HTTP 409, then Test paid | Pass |
| A11 | Sign out, attempt an order and sign back in | Block signed-out order and recover history | HTTP 401, then 4 previous orders visible | Pass |
| A12 | Add a product and open checkout in simulated server and preview modes | Show checkout on the server and a preview notice on static pages | Place order and Storefront preview appeared in the respective modes | Pass |

### Test runner output

Run from the repository root with the Python dependencies available and Node.js installed. The recorded run used the existing local packages in .venv/deps through PYTHONPATH.

```text
node tests/api-tests.cjs
Passed HTTP and SQLite checks, including customer and admin workflows and simulated Paystack verification.
API exit 0

node tests/ui-tests.cjs
Server and static UI checks passed with simulated DOM
UI exit 0
```

See the [API checks](../../tests/api-tests.cjs) and [UI checks](../../tests/ui-tests.cjs). These are integration and simulated UI results. See [Python test results](test-results.md) for unit-test evidence.

## Manual browser checks

Start the full application using the [deployment guide](../deployment/deployment-guide.md). Record tester, date, browser, device and tested commit alongside the results. Use test accounts, dummy delivery details and pay on delivery. Do not publish credentials or personal information.

| ID | Starting point and steps | Expected result | Actual result and evidence | Status |
| --- | --- | --- | --- | --- |
| M01 | Signed out, register a new customer, sign out and sign back in | The same customer profile opens | - | Pending |
| M02 | Search for an existing product by name, then search for a random unmatched string | Matching products appear first, then no matching products | - | Pending |
| M03 | Add an in-stock item, increase quantity to 2, then remove it | Cart quantity and subtotal update, then the item disappears | - | Pending |
| M04 | With a test customer and stocked item, enter delivery details and place a pay-on-delivery order | One order appears in order history with the correct total | - | Pending |
| M05 | Open the eligible order from M04 and confirm customer cancellation | The order shows Cancelled after refreshing | - | Pending |
| M06 | Order from vendor A, then inspect the order lists of approved vendors A and B in separate sessions | A sees the relevant order and unrelated vendor B cannot see it | - | Pending |
| M07 | On a phone using mobile data, open the live URL and add a product to the cart | Storefront loads and the cart is usable on the phone | - | Pending |

Mark Pass or Fail only after executing each case. If a prerequisite is missing, mark Blocked and explain why. Link redacted screenshots or logs. Record each failure in the defect log with its ID, reproduction steps, severity, status and retest outcome.

## Acceptance testing

Pending. Run the agreed acceptance tasks with at least 5 people outside the group who represent the intended users. Record anonymized feedback and outcomes separately. Automated checks do not establish user acceptance.


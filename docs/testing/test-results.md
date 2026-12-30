# ShopEase test results | 31 December 2026

The local application matched commit 7f0c58d. The new [Python suite](../../tests/test_app.py) was added locally for this run. Windows, Python 3.14.6 and Node.js 26.15.1 were used with dependencies available through .venv/deps.

| Suite | Outcome | Scope |
| --- | --- | --- |
| Python unittest | 9 passed | 7 shipping and cart unit tests plus 2 Flask integration tests using temporary storage |
| HTTP and SQLite | Passed | Customer and admin workflows with simulated payments |
| Simulated UI | Passed | Storefront and static preview checks |
| Manual browser checks | Pending | [M01 to M07](test-cases.md) |
| External acceptance | Pending | [Participant sessions](uat-report.md) |

## Reproduce from the repository root

Install requirements.txt in an active Python environment and ensure Node.js is available. Run each command separately.

```text
python -m unittest -v tests.test_app
test_express_surcharge (tests.test_app.ShoppingRules.test_express_surcharge) ... ok
test_free_standard_delivery (tests.test_app.ShoppingRules.test_free_standard_delivery) ... ok
test_invalid_quantities (tests.test_app.ShoppingRules.test_invalid_quantities) ... ok
test_malformed_product_key (tests.test_app.ShoppingRules.test_malformed_product_key) ... ok
test_standard_delivery (tests.test_app.ShoppingRules.test_standard_delivery) ... ok
test_unknown_delivery (tests.test_app.ShoppingRules.test_unknown_delivery) ... ok
test_valid_cart_boundaries (tests.test_app.ShoppingRules.test_valid_cart_boundaries) ... ok
test_anonymous_catalogue (tests.test_app.Storefront.test_anonymous_catalogue) ... ok
test_storefront_loads (tests.test_app.Storefront.test_storefront_loads) ... ok

----------------------------------------------------------------------
Ran 9 tests in 0.221s

OK

node tests/api-tests.cjs
Passed HTTP and SQLite checks, including customer and admin workflows and simulated Paystack verification.
API exit 0

node tests/ui-tests.cjs
Server and static UI checks passed with simulated DOM
UI exit 0
```

## Outstanding evidence

Add actual browser screenshots with case IDs and redact personal details. Record any failed checks in the [defect log](defect-log.md). Approved SRS mapping, live deployment checks and user acceptance remain pending.

"""Run from the ShopEase root with python -m unittest -v tests.test_app."""
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch

from backend import app as shop


class ShoppingRules(unittest.TestCase):
    def test_standard_delivery(self):
        self.assertEqual(shop.shipping_quote(14, "", "Standard"), shop.fees[14])

    def test_free_standard_delivery(self):
        self.assertEqual(shop.shipping_quote(14, "SHIPFREE", "Standard"), 0)

    def test_express_surcharge(self):
        with patch.object(shop, "EXPRESS_FEE", 1500):
            self.assertEqual(shop.shipping_quote(14, "", "Express"), shop.fees[14] + 1500)
            self.assertEqual(shop.shipping_quote(14, "SHIPFREE", "Express"), 1500)

    def test_unknown_delivery(self):
        with self.assertRaises(shop.Invalid):
            shop.shipping_quote(14, "", "Unknown")

    def test_valid_cart_boundaries(self):
        shop.validate_bag({"8": 1, "9.1.1": 999})

    def test_invalid_quantities(self):
        for quantity in (0, -1, 1000, True, 1.5, "2"):
            with self.subTest(quantity=quantity), self.assertRaises(shop.Invalid):
                shop.validate_bag({"8": quantity})

    def test_malformed_product_key(self):
        with self.assertRaises(shop.Invalid):
            shop.validate_bag({"8.1": 2})


class Storefront(unittest.TestCase):
    def setUp(self):
        temp = TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        config = patch.dict(shop.app.config, DATA=Path(temp.name), TESTING=True)
        config.start()
        self.addCleanup(config.stop)
        with shop.app.app_context():
            shop.initialize()
        self.client = shop.app.test_client()

    def test_storefront_loads(self):
        with self.client.get("/", base_url=shop.origin) as response:
            self.assertEqual(response.status_code, 200)
            self.assertIn(b"storefront.js", response.data)

    def test_anonymous_catalogue(self):
        response = self.client.post("/api/store", base_url=shop.origin,
                                    headers={"Origin": shop.origin}, json={})
        self.assertEqual(response.status_code, 200)
        self.assertTrue(response.get_json()["products"])


if __name__ == "__main__":
    unittest.main()

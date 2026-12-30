from waitress import create_server
from backend import app
import sys
import tempfile
from pathlib import Path

# Isolated HTTP fixture for api-tests.cjs. Never contact a payment provider.
def simulated(endpoint,payload=None):
    if payload:
        return dict(reference=payload["reference"],authorization_url="https://checkout.paystack.com/test")
    simulated.calls += 1
    return dict(domain="test",reference=endpoint.split("/")[-1],status="success",
                currency="NGN",amount=1 if simulated.calls==1 else 3570000)


if __name__ == "__main__":
    simulated.calls = 0
    app.paystack = simulated
    app.daily = lambda: 1
    with tempfile.TemporaryDirectory() as data:
        app.app.config["DATA"] = Path(data)
        with app.app.app_context():
            app.initialize()
        server = create_server(app.app,host="127.0.0.1",port=app.port)
        print(app.setup,flush=True)
        server.run()

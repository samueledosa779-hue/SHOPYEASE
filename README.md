# ShopEase

ShopEase runs the storefront and admin dashboard on one Python Flask server using Waitress and SQLite. The frontend uses HTML, CSS and JavaScript.

## Repository layout

- `frontend/`: storefront, admin/vendor dashboard, shared messages, stylesheet and images in `assets/`.
- `backend/`: Flask routes, database schema and business logic in `app.py`; catalogue and initial product data.
- `tests/`: isolated API test fixture and simulated UI checks.
- `docs/`: documentation workspace and review/evidence checklist.
- `app.py`: compatibility entry point; existing launch commands still work.
- `data/`: generated SQLite database at runtime, ignored by Git. Keep it when updating.
- Root configuration: requirements, launchers, Dockerfile, Codespaces and VS Code settings.

## Windows

1. Download the ZIP and choose **Extract All**. Install [Python 3.12 or newer](https://www.python.org/downloads/).
2. Double-click **Start-ShopEase.cmd**. Keep the window open. The first run installs the Python packages and needs internet access.
3. Visit [the shop](http://127.0.0.1:8175/). Use the private link in the window to create the first administrator. Register a separate customer email to test pay on delivery.

## GitHub Codespaces

Create a Codespace on main. For an existing Codespace, save your changes, pull main, then run **Codespaces: Rebuild Container** from the command palette. Open **Ports**, find **ShopEase (8175)** and click the globe. Keep the port private. The Python server starts automatically upon attachment. For first admin setup, view the private link with `cat ~/.shopease.log`. Never share that log.

## Terminal or VS Code

From the extracted project root, in a Python virtual environment, run:

    python -m pip install -r requirements.txt
    python app.py

For F5, install the VS Code Python extension, select that environment and launch **Start ShopEase** from ShopEase.code-workspace. The Python server uses the same data/shop.db format as the previous release. Stop the old server and back up the entire data folder before upgrading. Never commit that folder.

## Developer notes

See START-HERE.txt for payments, Docker and operations. The server runs without Node.js. app.cjs is a compatibility shortcut. Optional developer tests use Node with the Python environment activated. Run `node tests/api-tests.cjs` and `node tests/ui-tests.cjs` for isolated API and simulated UI tests. The payment provider is simulated during testing.

## Preview without a backend

Open the root index.html or frontend/index.html with Live Server. GitHub Pages can also serve the repository root if enabled. The preview includes the built-in catalog, daily deals, search, cart and favourites. Stock is sample data. Sign-in, ordering, payments and administration require the full server.


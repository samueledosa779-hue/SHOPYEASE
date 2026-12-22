# ShopEase

## Run on GitHub

Choose **Code → Codespaces → Create codespace on main**. In an existing Codespace, pull the latest changes and run **Codespaces: Rebuild Container** from the command palette. The container starts the Node server and forwards port **8175**. Open its globe icon under **Ports** if the browser does not open automatically. Keep the port private.

For first-time admin setup, run `cat ~/.shopease.log` in the Codespaces terminal. Open the one-time setup URL privately. Never post the log or a screenshot of that link. If starting manually without the container configuration, run `npx -y node@24 app.cjs` from the project root and use the link printed there.

## Preview without a backend

Open the root index.html or source/index.html with Live Server. GitHub Pages can also serve the repository root if enabled. The preview includes the built-in catalog, daily deals, search, cart and favourites. Stock is sample data. Sign-in, ordering, payments and administration require the full server.

## Run locally

Extract the whole ZIP before opening the project. Use Node.js 24 or newer.

Open **ShopEase.code-workspace** in VS Code, select **Start ShopEase** in Run and Debug and press **F5**. Alternatively, run **Start-ShopEase.cmd** on Windows or use `npm start` in the project directory. No dependency installation is needed.

Use the private first-run link in the terminal to set up your administrator account. Keep the terminal running while you shop. See START-HERE.txt for complete instructions.

- [Store](http://127.0.0.1:8175/)
- [Admin](http://127.0.0.1:8175/admin)
- Run `npm test` for isolated server and interface logic tests.

Edit the customer page in source/index.html and source/shop.js. The admin dashboard uses source/admin.html, source/admin.css and source/admin.js. The server in app.cjs creates a new SQLite database from seed.json. Existing accounts, orders and payment credentials are excluded.

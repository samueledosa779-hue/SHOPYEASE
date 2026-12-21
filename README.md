# ShopEase

Extract the whole ZIP before opening the project. Use Node.js 24 or newer.

Open **ShopEase.code-workspace** in VS Code, select **Start ShopEase** in Run and Debug and press **F5**. Alternatively, run **Start-ShopEase.cmd** on Windows or use `npm start` in the project directory. No dependency installation is needed.

Use the private first-run link in the terminal to set up your administrator account. Keep the terminal running while you shop. See START-HERE.txt for complete instructions.

- [Store](http://127.0.0.1:8175/)
- [Admin](http://127.0.0.1:8175/admin)
- Run `npm test` for isolated server and interface logic tests.

Edit the customer page in source/index.html and source/shop.js. The admin dashboard uses source/admin.html, source/admin.css and source/admin.js. The server in app.cjs creates a new SQLite database from seed.json. Existing accounts, orders and payment credentials are excluded.

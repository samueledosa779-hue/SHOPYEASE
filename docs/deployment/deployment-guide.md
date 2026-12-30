deployment-guide.md
# ShopEase deployment guide

This guide runs ShopEase on a Windows computer for a local demonstration. The address works on the computer running the server. Public hosting is outside the scope of this guide.

## 1. Prepare the project

Install [Python 3.12 or newer](https://www.python.org/downloads/). Connect to the internet for the first installation. Open the [ShopEase repository](https://github.com/samueledosa779-hue/SHOPYEASE), select the main branch and choose **Code > Download ZIP**. Extract the archive into a new folder. If Windows Security flags a download, leave it quarantined and resolve the alert before continuing.

Open the folder containing **app.py**, **requirements.txt** and **Start-ShopEase.cmd**. Keep the frontend and backend folders together.

## 2. Start the application

Double-click **Start-ShopEase.cmd**. The launcher installs the required packages on first use. Keep its window open while using the shop.

Alternatively, open PowerShell in the project folder and run these commands one at a time. Use only one launch method at a time.

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe app.py
```

Waitress serves the Flask application and its frontend. Open [ShopEase](http://127.0.0.1:8175/) in a browser on the same computer. Opening index.html alone provides a limited preview.

## 3. Check the deployment

1. Confirm that the storefront loads and a product search returns the expected item.
2. Register a test customer and sign in. Use test details only.
3. Stop the server with Ctrl+C in its terminal. Restart it using the same launch method and sign in again to check that the account was saved.
4. For initial administrator setup, use the private link shown in the server window. Keep the link and credentials out of screenshots and GitHub.

ShopEase creates its SQLite database at `data/shop.db`. Stop the server and back up the entire data folder before updating. Keep database files out of Git.

## 4. Troubleshooting

| Symptom | What to check |
| --- | --- |
| Python is unavailable | Run `python --version`. Check the installation and reopen PowerShell. |
| A module is missing | Repeat the install command using the same virtual environment as the server. |
| The browser cannot connect | Check that the terminal is still open and the server started on port 8175. |
| Port 8175 is already in use | Check for an existing ShopEase window and stop the previous instance before restarting. |

## 5. Deployment record

Verification is pending. The deployment member should record the actual results and link any screenshots after removing private details.

| Check | Result or evidence |
| --- | --- |
| Tester, date and project commit | Pending |
| Windows and Python versions | Pending |
| Startup method and storefront search | Pending |
| Customer sign-in after restart | Pending |
| Issues encountered and fixes | Pending |
| Screenshot of the running storefront | Pending |


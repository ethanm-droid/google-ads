#!/usr/bin/env python3
"""Generate a Google Ads API refresh token. Run this on YOUR OWN computer, not in the cloud session.

1.  pip install google-auth-oauthlib
2.  python3 generate_refresh_token.py ~/Downloads/client_secret_XXXX.json
3.  A browser opens. Sign in with the Google login that has access to your Google Ads
    MANAGER account, and click Allow.
4.  Copy the printed values into the cloud environment's settings (environment variables).
    Never paste them into the chat.
"""
import json
import sys

from google_auth_oauthlib.flow import InstalledAppFlow

SCOPES = ["https://www.googleapis.com/auth/adwords"]


def main():
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    path = sys.argv[1]
    with open(path) as f:
        cfg = json.load(f)
    app = cfg.get("installed") or cfg.get("web")
    if not app or "installed" not in cfg:
        sys.exit("This JSON is not a 'Desktop app' OAuth client. In Google Cloud, create "
                 "Credentials > OAuth client ID > Application type: Desktop app, and download that.")

    flow = InstalledAppFlow.from_client_secrets_file(path, scopes=SCOPES)
    # offline + consent makes Google return a long-lived refresh token every time
    creds = flow.run_local_server(port=0, open_browser=True, access_type="offline", prompt="consent")
    if not creds.refresh_token:
        sys.exit("Google did not return a refresh token. Remove the app at "
                 "myaccount.google.com/permissions and run this again.")

    print("\nSuccess. Add these as environment variables in the cloud environment's settings")
    print("(do NOT paste them into the chat):\n")
    print(f"GOOGLE_ADS_CLIENT_ID={app['client_id']}")
    print(f"GOOGLE_ADS_CLIENT_SECRET={app['client_secret']}")
    print(f"GOOGLE_ADS_REFRESH_TOKEN={creds.refresh_token}")
    print("\nAlso add GOOGLE_ADS_DEVELOPER_TOKEN (from the manager account's API Center),")
    print("GOOGLE_ADS_LOGIN_CUSTOMER_ID (manager account ID, digits only) and GOOGLE_ADS_USE_PROTO_PLUS=True.")


if __name__ == "__main__":
    main()

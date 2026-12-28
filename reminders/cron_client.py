import os
import sys
import urllib.request
import urllib.error

api_url = os.environ["API_BASE_URL"].rstrip("/")
cron_secret = os.environ["CRON_SECRET"]

request = urllib.request.Request(
    f"{api_url}/api/internal/process-reminders",
    data=b"",
    headers={"X-Cron-Secret": cron_secret},
    method="POST",
)

try:
    with urllib.request.urlopen(request, timeout=30) as response:
        print(response.read().decode())
except urllib.error.HTTPError as error:
    print(f"Scheduler failed: HTTP {error.code}")
    print(error.read().decode())
    sys.exit(1)
except Exception as error:
    print(f"Scheduler failed: {error}")
    sys.exit(1)

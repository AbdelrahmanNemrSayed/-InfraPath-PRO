import subprocess
import time
import urllib.request
import json
import sys

def main():
    print("Testing live server startup...")
    proc = subprocess.Popen(
        [sys.executable, "server.py"],
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE
    )

    try:
        # Give server time to bind port 4173
        time.sleep(1.5)

        base_url = "http://127.0.0.1:4173"

        # 1. Test Root GET
        req = urllib.request.Request(f"{base_url}/")
        with urllib.request.urlopen(req, timeout=5) as resp:
            assert resp.status == 200
            html = resp.read().decode("utf-8")
            assert "InfraPath" in html
            print("✔ GET / returned HTTP 200 with InfraPath HTML")

        # 2. Test Workspaces API
        req = urllib.request.Request(f"{base_url}/api/workspaces")
        with urllib.request.urlopen(req, timeout=5) as resp:
            assert resp.status == 200
            data = json.loads(resp.read().decode("utf-8"))
            assert "workspaces" in data
            print(f"✔ GET /api/workspaces returned HTTP 200 with {len(data['workspaces'])} workspaces")

        # 3. Test Sync Status API
        req = urllib.request.Request(f"{base_url}/api/sync/status")
        with urllib.request.urlopen(req, timeout=5) as resp:
            assert resp.status == 200
            data = json.loads(resp.read().decode("utf-8"))
            assert "online" in data
            print(f"✔ GET /api/sync/status returned HTTP 200 (online={data['online']})")

        # 4. Test Topology API
        req = urllib.request.Request(f"{base_url}/api/topology")
        with urllib.request.urlopen(req, timeout=5) as resp:
            assert resp.status == 200
            data = json.loads(resp.read().decode("utf-8"))
            print("✔ GET /api/topology returned HTTP 200")

        # 5. Test SSH Status API
        req = urllib.request.Request(f"{base_url}/api/ssh/status")
        with urllib.request.urlopen(req, timeout=5) as resp:
            assert resp.status == 200
            data = json.loads(resp.read().decode("utf-8"))
            assert data.get("netmikoAvailable") is True
            print("✔ GET /api/ssh/status returned HTTP 200 (netmikoAvailable=True)")

        print("\nALL LIVE SERVER ENDPOINT TESTS PASSED!")

    finally:
        proc.terminate()
        try:
            proc.wait(timeout=2)
        except Exception:
            proc.kill()

if __name__ == "__main__":
    main()

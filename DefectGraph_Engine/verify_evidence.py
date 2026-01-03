import requests
import json
import time

def verify_scan():
    url = "http://localhost:8000/scan"
    # Use a site that definitely has issues or at least triggers the security checks designed (e.g. example.com might miss headers)
    payload = {"url": "https://example.com"}
    
    print(f"Sending scan request to {url}...")
    try:
        response = requests.post(url, json=payload, timeout=30)
        if response.status_code == 200:
            data = response.json()
            print("Scan successful!")
            defects = data.get("defects", [])
            print(f"Found {len(defects)} defects.")
            
            for d in defects:
                print(f"Defect: {d.get('message')}")
                print(f"  Screenshot: {d.get('screenshot')}")
                print(f"  HTML Context length: {len(d.get('html_context', ''))}")
                
                if d.get('screenshot') and d.get('html_context'):
                    print("  [PASS] Evidence present.")
                else:
                    print("  [FAIL] Evidence missing.")
                    
            if not defects:
                print("No defects found to verify evidence structure.")
        else:
            print(f"Error: {response.status_code} - {response.text}")
    except Exception as e:
        print(f"Exception: {e}")

if __name__ == "__main__":
    verify_scan()

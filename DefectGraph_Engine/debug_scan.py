import requests
import json

def debug_scan():
    url = "http://127.0.0.1:8000/scan"
    payload = {"url": "https://www.python.org"}
    try:
        print(f"Scanning {payload['url']}...")
        response = requests.post(url, json=payload)
        data = response.json()
        print(json.dumps(data, indent=2))
        
        nodes = data.get("nodes", [])
        link_nodes = [n for n in nodes if n.get("type") == "link"]
        print(f"Link nodes found: {len(link_nodes)}")

    except Exception as e:
        print(f"Error: {e}")

if __name__ == "__main__":
    debug_scan()

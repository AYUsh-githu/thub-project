import requests
import time

def verify():
    url = "http://127.0.0.1:8000/scan"
    payload = {"url": "http://example.com"}
    
    print(f"Scanning {payload['url']}...")
    try:
        response = requests.post(url, json=payload)
        response.raise_for_status()
        data = response.json()
        
        defects = data.get("defects", [])
        print(f"Found {len(defects)} defects.")
        
        has_ai = False
        for d in defects:
            if "ai_fix" in d and d["ai_fix"]:
                print(f"✅ Found AI Fix for '{d['title']}':")
                print(f"   {d['ai_fix'][:50]}...")
                has_ai = True
        
        if not has_ai:
            print("⚠️ No AI fixes found in defects (or no defects found).")
            # If no defects, we can't verify AI. But example.com usually triggers something or we can mock.
            # However, spider.py checks for headers, so example.com SHOULD trigger security issues.
            
    except Exception as e:
        print(f"❌ Scan failed: {e}")

if __name__ == "__main__":
    verify()

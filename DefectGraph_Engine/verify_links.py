import requests
import json
API_URL = "http://127.0.0.1:8000/scan"
TEST_TARGET = "https://example.com"
try:
    print(f"🔵 Sending Scan Request to {API_URL}...")
    response = requests.post(API_URL, json={"url": TEST_TARGET})
    if response.status_code != 200:
        print(f"❌ Error: {response.status_code} - {response.text}")
        exit()
        
    data = response.json()
    nodes = data.get("nodes", [])
    edges = data.get("links", [])
    
    link_nodes = [n for n in nodes if n.get("type") == "link"]
    link_edges = [e for e in edges if e.get("relation") == "LINKS_TO"]
    
    print(f"📊 Graph Analysis: {len(nodes)} nodes, {len(edges)} connections.")
    
    if link_nodes and link_edges:
        print(f"🎉 SUCCESS: Found {len(link_nodes)} link nodes and {len(link_edges)} connections.")
    else:
        print("❌ FAIL: No link nodes or connections found.")
        
except Exception as e:
    print(f"❌ CRITICAL ERROR: {e}")

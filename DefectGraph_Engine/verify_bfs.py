import asyncio
import aiohttp
import json

async def test_bfs_scan():
    url = "http://127.0.0.1:8000/scan"
    payload = {"url": "https://example.com"}
    
    print(f"🚀 Triggering BFS Scan on {payload['url']}...")
    
    async with aiohttp.ClientSession() as session:
        try:
            async with session.post(url, json=payload, timeout=60) as response:
                if response.status == 200:
                    data = await response.json()
                    nodes = data.get("nodes", [])
                    links = data.get("links", [])
                    defects = data.get("defects", [])
                    
                    print(f"✅ Scan Complete!")
                    print(f"📊 Nodes: {len(nodes)}")
                    print(f"🔗 Links: {len(links)}")
                    print(f"🐛 Defects: {len(defects)}")
                    
                    print("\n--- Node Sample ---")
                    for n in nodes[:5]:
                        print(f"- [{n.get('kind')}] {n.get('id')} ({n.get('label')})")
                        
                    print("\n--- Link Sample ---")
                    for l in links[:5]:
                        print(f"- {l.get('source')} -> {l.get('target')}")
                        
                    if len(links) > 0:
                        print("\n✨ SUCCESS: BFS detected links!")
                    else:
                        print("\n⚠️ WARNING: No links found (BFS might be shallow or site has no links).")
                        
                else:
                    print(f"❌ Error: {response.status} - {await response.text()}")
        except Exception as e:
            print(f"❌ Exception: {e}")

if __name__ == "__main__":
    asyncio.run(test_bfs_scan())

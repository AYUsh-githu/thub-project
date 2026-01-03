import asyncio
import base64
import time
import uuid
from playwright.async_api import async_playwright, Playwright, Browser, Page

class SmartSpider:
    def __init__(self):
        self.playwright: Playwright = None
        self.browser: Browser = None

    async def launch_browser(self):
        """Launches a headless Chromium browser."""
        self.playwright = await async_playwright().start()
        self.browser = await self.playwright.chromium.launch(headless=True)

    async def close_browser(self):
        """Closes the browser and playwright instance."""
        if self.browser:
            await self.browser.close()
        if self.playwright:
            await self.playwright.stop()

    async def _capture_evidence(self, page: Page):
        """Captures screenshot and HTML context."""
        timestamp = int(time.time() * 1000)
        uid = uuid.uuid4().hex[:6]
        filename = f"defect_{timestamp}_{uid}.png"
        filepath = f"static/{filename}"
        
        # Save screenshot locally
        await page.screenshot(path=filepath)
        
        # Capture first 2000 chars of HTML
        content = await page.content()
        html_context = content[:2000]
        
        return f"/static/{filename}", html_context

    async def crawl(self, start_url: str) -> dict:
        """
        Crawls a target URL using Robust Parallel BFS (Turbo Mode).
        """
        if not self.browser:
            await self.launch_browser()

        # Config
        MAX_DEPTH = 3
        MAX_PAGES = 60
        MAX_CONCURRENT_TABS = 5
        
        queue = [(start_url, 0)]
        visited = set()
        
        graph_nodes = []
        graph_links = []
        all_defects = []

        context = await self.browser.new_context(
            user_agent="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
            viewport={'width': 1920, 'height': 1080}
        )
        semaphore = asyncio.Semaphore(MAX_CONCURRENT_TABS)

        async def process_page(url, depth):
            if url in visited:
                return None
            visited.add(url) # Mark as visited

            page_data = {
                "nodes": [],
                "links": [],
                "defects": [],
                "new_links": []
            }

            async with semaphore:
                try:
                    page = await context.new_page()
                    print(f"🕷️ [Galaxy] Crawling: {url}")
                    
                    try:
                        # 1. Navigation (Fast timeout to skip stuck pages)
                        response = await page.goto(url, timeout=30000, wait_until="commit")
                        
                        # Small wait to let HTML body populate (1s)
                        await page.wait_for_timeout(1000)
                        status_code = response.status if response else 0
                        title = await page.title()

                        # 2. Security Checks
                        headers = response.headers if response else {}
                        
                        # Helper for fail-safe evidence capture
                        async def capture_evidence_safe():
                            try:
                                return await self._capture_evidence(page)
                            except Exception:
                                print(f"⚠️ Screenshot skipped for {url}")
                                return "", ""

                        if not (headers.get('x-frame-options') or headers.get('X-Frame-Options')):
                            screenshot, html = await capture_evidence_safe()
                            page_data["defects"].append({
                                "type": "security_risk",
                                "message": "Security Risk: Clickjacking Vulnerability (Missing X-Frame-Options)",
                                "screenshot": screenshot,
                                "html_context": html,
                                "url": url
                            })

                        if not (headers.get('strict-transport-security') or headers.get('Strict-Transport-Security')):
                            screenshot, html = await capture_evidence_safe()
                            page_data["defects"].append({
                                "type": "security_risk",
                                "message": "Security Risk: HSTS Missing",
                                "screenshot": screenshot,
                                "html_context": html,
                                "url": url
                            })

                        # 3. Store Node
                        page_data["nodes"].append({
                            "id": url,
                            "label": title[:20] if title else "Page",
                            "kind": "page",
                            "status": status_code,
                            "defect_count": len(page_data["defects"])
                        })

                        # 4. Extract Links
                        if depth < MAX_DEPTH:
                            links = await page.evaluate("""
                                () => {
                                    return Array.from(document.querySelectorAll('a'))
                                        .map(a => a.href)
                                        .filter(href => href.startsWith('http'));
                                }
                            """)
                            unique_links = list(set(links))[:8]
                            for link in unique_links:
                                page_data["new_links"].append((link, depth + 1))
                                page_data["links"].append({"source": url, "target": link})
                        
                        print(f"✅ Scanned: {url}")

                    except Exception as e:
                        print(f"⚠️ Error scanning {url}: {e}")
                        # Mark as error node
                        page_data["nodes"].append({
                            "id": url, 
                            "label": "Error", 
                            "kind": "error", 
                            "status": 0, 
                            "defect_count": 1
                        })
                        page_data["defects"].append({"type": "crawl_error", "message": str(e), "url": url})
                    finally:
                        await page.close()
                except Exception as page_e:
                     print(f"⚠️ Critical Page Error {url}: {page_e}")
                
                return page_data

        try:
            while queue and len(visited) < MAX_PAGES:
                # Prepare Batch
                limit_remaining = MAX_PAGES - len(visited)
                if limit_remaining <= 0: break
                
                batch_size = min(MAX_CONCURRENT_TABS, len(queue), limit_remaining)
                batch = []
                for _ in range(batch_size):
                    if queue:
                        batch.append(queue.pop(0))
                
                if not batch: break

                # Launch Parallel Tasks
                # Check visited again to be safe
                tasks = [process_page(url, d) for url, d in batch if url not in visited]
                if not tasks: continue
                
                results = await asyncio.gather(*tasks)

                # Aggregate
                for res in results:
                    if not res: continue
                    graph_nodes.extend(res["nodes"])
                    graph_links.extend(res["links"])
                    all_defects.extend(res["defects"])
                    
                    for link_tuple in res["new_links"]:
                         # Avoid adding duplicates to queue if already visited or in queue
                         if link_tuple[0] not in visited and link_tuple[0] not in [q[0] for q in queue]:
                             queue.append(link_tuple)
            
            return {
                "nodes": graph_nodes,
                "links": graph_links,
                "defects": all_defects
            }
        
        except Exception as main_e:
            print(f"🔥 Critical Spider Error: {main_e}")
            return {"nodes": [], "links": [], "defects": []}
        finally:
             await context.close()

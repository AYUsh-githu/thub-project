import asyncio
import json
from app.crawler.spider import SmartSpider

async def main():
    spider = SmartSpider()
    try:
        url = "https://example.com"
        print(f"Crawling {url}...")
        result = await spider.crawl(url)
        
        # Don't print the huge base64 string to keep terminal output clean, 
        # but indicate it is present.
        if result.get("screenshot"):
            result["screenshot"] = "<BASE64_STRING_TRUNCATED>"
        
        print(json.dumps(result, indent=2))
    except Exception as e:
        print(f"An error occurred: {e}")
    finally:
        await spider.close_browser()

if __name__ == "__main__":
    asyncio.run(main())

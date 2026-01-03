import asyncio
from app.crawler.spider import SmartSpider

async def debug_spider():
    spider = SmartSpider()
    try:
        url = "https://www.python.org"
        print(f"Crawling {url}...")
        data = await spider.crawl(url)
        print(f"Status: {data['status']}")
        print(f"Title: {data['title']}")
        print(f"Links found: {len(data['links'])}")
        print(f"First 5 links: {data['links'][:5]}")
        print(f"Console errors: {data['console_errors']}")
    except Exception as e:
        print(f"Error: {e}")
    finally:
        await spider.close_browser()

if __name__ == "__main__":
    asyncio.run(debug_spider())

import asyncio
import sys
import uvicorn

if __name__ == "__main__":
    # 🛡️ FIX: Force Windows to use ProactorLoop for Playwright support
    if sys.platform == 'win32':
        asyncio.set_event_loop_policy(asyncio.WindowsProactorEventLoopPolicy())
    
    print("🚀 Starting Sentinel Security Engine...")
    uvicorn.run("app.main:app", host="127.0.0.1", port=8000, reload=False, loop="asyncio")

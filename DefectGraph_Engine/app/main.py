from fastapi import FastAPI, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from sqlmodel import Session, select
from sqlalchemy.orm import selectinload
from contextlib import asynccontextmanager
from typing import List
import sys
import asyncio
import os

# 🛡️ FIX: Force Windows to use ProactorLoop for Playwright support (Worker Process Safety)
if sys.platform == 'win32':
    asyncio.set_event_loop_policy(asyncio.WindowsProactorEventLoopPolicy())

from app.crawler.spider import SmartSpider
from app.graph.builder import DefectGraph
from app.core.ai_brain import CyberBrain
from app.database import create_db_and_tables, get_session
from app.models import Scan, Defect, ScanRead
from app.utils import cleanup_screenshots
from app.services.report_generator import generate_pdf
from fastapi.responses import FileResponse

# App Setup & Lifecycle
@asynccontextmanager
async def lifespan(app: FastAPI):
    create_db_and_tables()
    yield

app = FastAPI(lifespan=lifespan)
# ... (skip to endpoint)

# Endpoint
@app.get("/history", response_model=List[ScanRead])
def get_history(session: Session = Depends(get_session)):
    # Use selectinload to fetch the related 'defects' automatically
    scans = session.exec(select(Scan).options(selectinload(Scan.defects)).order_by(Scan.timestamp.desc())).all()
    return scans

# Add this line after creating the 'app' object
from fastapi.staticfiles import StaticFiles
app.mount("/static", StaticFiles(directory="static"), name="static")

cyber_brain = CyberBrain()

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Data Model
class ScanRequest(BaseModel):
    url: str

class ChatRequest(BaseModel):
    user_message: str

class FixRequest(BaseModel):
    remediation: str

from fastapi.responses import FileResponse
from app.services.patch_generator import create_patch_file

@app.post("/fix/download")
def download_patch(request: FixRequest):
    file_path = create_patch_file(request.remediation)
    filename = os.path.basename(file_path)
    return FileResponse(file_path, media_type='application/octet-stream', filename=filename)
    context: str = ""

# Endpoint
# Endpoint
# Endpoint
@app.post("/chat")
async def chat_with_sentinel(request: ChatRequest):
    response = await cyber_brain.chat(request.user_message, request.context)
    return {"reply": response}

@app.post("/scan")
async def scan_url(request: ScanRequest, session: Session = Depends(get_session)):
    # Run cleanup before scan to keep storage healthy
    # Ensure "static" is correct relative to where main.py runs or app context
    cleanup_screenshots("static")
    
    spider = SmartSpider()
    try:
        # Step 1: Run BFS Spider
        # Returns: { "nodes": [...], "links": [...], "defects": [...] }
        data = await spider.crawl(request.url)
    finally:
        await spider.close_browser()

    # DB: Create Main Scan Record
    scan_record = Scan(url=request.url, status="completed")
    session.add(scan_record)
    session.commit()
    session.refresh(scan_record)

    # Step 2: Initialize Graph Builder
    graph = DefectGraph()

    # Step 3: Process Nodes (Pages)
    for node in data.get('nodes', []):
        graph.add_page(node['id'], node.get('label', 'Unknown Page'))

    # Step 4: Process Links
    for link in data.get('links', []):
        graph.add_link(link['source'], link['target'])

    # Step 5: Process Defects (with AI)
    defects_with_ai = []
    
    for i, defect in enumerate(data.get('defects', [])):
        error_msg = defect.get("message", "Unknown Error")
        screenshot = defect.get("screenshot", "")
        html_context = defect.get("html_context", "")
        defect_url = defect.get("url", request.url) # Default to main url if missing

        # Add to Graph
        graph.add_defect(defect_url, error_msg, "high")
        
        # AI Analysis
        ai_fix = None
        if "Security Risk" in error_msg:
            print(f"[AI] Analyzing: {error_msg}")
            ai_fix = await cyber_brain.analyze_defect(error_msg, html_context=html_context)

        # Retry/Fallback AI if critical (optional, simplified here)
        if not ai_fix and "Security" in error_msg:
             ai_fix = await cyber_brain.analyze_defect(error_msg, html_context=html_context)

        # DB: Save Defect
        db_defect = Defect(
            scan_id=scan_record.id,
            url=defect_url,
            message=error_msg,
            risk_score=10, 
            screenshot=screenshot,
            html_context=html_context[:1000] if html_context else None,
            ai_suggestion=ai_fix,
            type="error" if "Security" not in error_msg else "security"
        )
        session.add(db_defect)

        defects_with_ai.append({
            "id": f"defect-{i}",
            "title": error_msg[:50] + "..." if len(error_msg) > 50 else error_msg,
            "message": error_msg,
            "detail": f"Found on {defect_url}",
            "screenshot": screenshot,
            "html_context": html_context,
            "ai_fix": ai_fix,
            "url": defect_url
        })

    session.commit()

    # Step 6: Return Graph
    result = graph.export_to_json()
    result['defects'] = defects_with_ai
    result['status'] = 200 # Global status
    result['scan_id'] = scan_record.id
    
    return result


@app.get("/history", response_model=List[ScanRead])
def get_history(session: Session = Depends(get_session)):
    # Use selectinload to fetch the related 'defects' automatically
    scans = session.exec(select(Scan).options(selectinload(Scan.defects)).order_by(Scan.timestamp.desc())).all()
    return scans

@app.get("/report/download")
async def download_report(session: Session = Depends(get_session)):
    # Get latest scan
    scan = session.exec(select(Scan).options(selectinload(Scan.defects)).order_by(Scan.timestamp.desc())).first()
    
    if not scan:
        print("[WARNING] No scan found. Generating DEMO report.")
        class DemoScan:
            url = "https://demo-target.com (No active scan)"
        
        class DemoDefect:
            message = "Demo Vulnerability (Run a real scan to see results)"
            url = "https://demo-target.com/login"
            ai_suggestion = "This is a placeholder. Run a scan to see real AI fixes."
        
        scan_data = DemoScan()
        defects = [DemoDefect(), DemoDefect()]
        pdf_path = generate_pdf(scan_data, defects)
    else:
        pdf_path = generate_pdf(scan, scan.defects)
    
    return FileResponse(
        pdf_path, 
        media_type='application/pdf', 
        filename='Sentinel_Executive_Report.pdf'
    )

# Run: uvicorn app.main:app --reload

from typing import Optional, List
from sqlmodel import Field, SQLModel, Relationship
from datetime import datetime

# 1. Base Models (Shared Fields)
class ScanBase(SQLModel):
    url: str
    timestamp: datetime = Field(default_factory=datetime.utcnow)
    status: str

class DefectBase(SQLModel):
    url: str
    message: str
    risk_score: int
    screenshot: Optional[str] = None
    html_context: Optional[str] = None
    ai_suggestion: Optional[str] = None
    type: str

# 2. Database Tables (The "Real" Data)
class Scan(ScanBase, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    defects: List["Defect"] = Relationship(back_populates="scan")

class Defect(DefectBase, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    scan_id: Optional[int] = Field(default=None, foreign_key="scan.id")
    
    scan: Optional[Scan] = Relationship(back_populates="defects")

# 3. Read Models (What the API sends to the Browser)
class ScanRead(ScanBase):
    id: int
    defects: List[DefectBase] = []

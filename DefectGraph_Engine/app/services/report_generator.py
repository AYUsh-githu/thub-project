from fpdf import FPDF
from datetime import datetime

class CyberReport(FPDF):
    def header(self):
        # Dark Background (Cyberpunk Black)
        self.set_fill_color(10, 10, 20)
        self.rect(0, 0, 210, 297, 'F')

        # Title (Neon Green)
        self.set_font('Arial', 'B', 16)
        self.set_text_color(0, 255, 128)
        self.cell(0, 10, 'SENTINEL: SECURITY MISSION LOG', 0, 1, 'C')
        self.ln(5)

    def footer(self):
        self.set_y(-15)
        self.set_font('Arial', 'I', 8)
        self.set_text_color(100, 100, 100) # Gray
        self.cell(0, 10, f'Page {self.page_no()}', 0, 0, 'C')

def generate_pdf(scan_data, defects):
    pdf = CyberReport()
    pdf.add_page()
    pdf.set_auto_page_break(auto=True, margin=15)

    # 1. Mission Status (White Text)
    pdf.set_text_color(255, 255, 255)
    pdf.set_font('Arial', 'B', 12)
    
    # Fix: Ensure we print the Root URL, not the defect msg. 
    # scan_data is the Scan object which has 'url' attribute.
    target_url = getattr(scan_data, 'url', 'Unknown Target')
    pdf.cell(0, 10, f"TARGET SYSTEM: {target_url}", 0, 1)
    pdf.cell(0, 10, f"SCAN DATE: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}", 0, 1)
    
    # Risk Score (Red or Green)
    risk_score = max(0, 100 - (len(defects) * 5))
    
    pdf.set_font('Arial', 'B', 14)
    if risk_score < 50:
        pdf.set_text_color(255, 50, 50) # Red
    else:
        pdf.set_text_color(50, 255, 50) # Green
    
    pdf.cell(0, 10, f"SYSTEM INTEGRITY SCORE: {risk_score}/100", 0, 1)
    pdf.ln(5)

    # 2. Defect List
    pdf.set_font('Arial', 'B', 12)
    pdf.set_text_color(0, 255, 255) # Cyan
    pdf.cell(0, 10, "DETECTED VULNERABILITIES:", 0, 1)
    
    pdf.set_font('Arial', '', 10)
    for defect in defects:
        pdf.set_text_color(255, 100, 100) # Light Red
        pdf.cell(0, 8, f"[CRITICAL] {defect.message}", 0, 1)
        
        pdf.set_text_color(200, 200, 200) # Light Gray
        # Handle attribute variance if needed (ai_fix vs ai_suggestion)
        remediation = getattr(defect, 'ai_suggestion', None) or getattr(defect, 'ai_fix', None) or "Analysis pending..."
        
        # Ensure defect.url exists
        loc = getattr(defect, 'url', 'Unknown Location')
        
        pdf.multi_cell(0, 5, f"Location: {loc}\nFix: {remediation}\n")
        pdf.ln(2)

    filename = "static/executive_report.pdf"
    pdf.output(filename)
    return filename

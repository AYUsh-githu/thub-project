import re
import os

def create_patch_file(remediation_text: str) -> str:
    """
    Parses the AI remediation text, extracts code blocks, determines the file type,
    and saves it to a static file for download.
    """
    
    # 1. Extraction: Look for code blocks ```code```
    code_match = re.search(r"```(?:\w+)?\n(.*?)```", remediation_text, re.DOTALL)
    
    if code_match:
        content = code_match.group(1).strip()
    else:
        # Fallback: Use the whole text if no code block found (might be a config snippet without ticks)
        content = remediation_text.strip()

    # 2. File Type Detection
    filename = "security_patch.txt"
    
    # Heuristics for file naming
    if "<!DOCTYPE" in content or "<html" in content or "<meta" in content:
        filename = "index_patch.html"
    elif "Header set" in content or "RewriteEngine" in content or "X-Frame-Options" in content:
        filename = ".htaccess"
    elif "server {" in content or "location /" in content or "add_header" in content:
        filename = "nginx.conf"
    elif "import " in content or "def " in content or "class " in content:
        filename = "security_fix.py"
    elif "{" in content and "}" in content and ":" in content:
        # Generic JSON or CSS check (simple)
        if "body" in content or "iframe" in content:
            filename = "style_fix.css"
        else:
            filename = "config_patch.json"

    # 3. Save File
    static_dir = "static"
    os.makedirs(static_dir, exist_ok=True)
    
    file_path = os.path.join(static_dir, filename)
    
    with open(file_path, "w", encoding="utf-8") as f:
        f.write(content)
        
    return file_path

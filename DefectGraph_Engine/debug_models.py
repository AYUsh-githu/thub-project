import os
from dotenv import load_dotenv
import google.generativeai as genai

load_dotenv()
api_key = os.getenv("GEMINI_API_KEY")

if not api_key:
    print("❌ Error: GEMINI_API_KEY not found in .env")
    exit(1)

genai.configure(api_key=api_key)

print(f"🔍 Checking available models for Key prefix: {api_key[:8]}...")

try:
    count = 0
    # List models to see what this key has access to
    for m in genai.list_models():
        if 'generateContent' in m.supported_generation_methods:
            print(f"✅ FOUND: {m.name}")
            count += 1
    
    if count == 0:
        print("❌ No models found! Your Key might be inactive, restricted, or requires a billing project.")
        
except Exception as e:
    print(f"❌ Error listing models: {e}")

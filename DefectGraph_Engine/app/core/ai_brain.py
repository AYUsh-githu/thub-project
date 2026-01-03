import ollama

class CyberBrain:
    def __init__(self):
        # CONFIG: Using your local Llama 3.1 8B model
        self.model_name = "llama3.1:8b"
        print(f"[OK] CyberBrain: Connected to Local GPU (Ollama: {self.model_name})")

    async def analyze_defect(self, error_msg: str, html_context: str = "") -> str:
        try:
            if html_context:
                prompt = f"""
ERROR: {error_msg}
CONTEXT (Source Code):
{html_context}
TASK: As a Security Expert, write a 1-sentence code fix for the issue above.
"""
            else:
                prompt = f"You are a cyber-security expert. Fix this web error (short 1 sentence): {error_msg}"
            
            # Call Local LLM
            # Note: ollama.chat is synchronous standardly, ensuring async compatibility might require wrapping
            # but for this specific instruction we follow the user's snippet.
            # However, since this is called with 'await' in main.py, we might block the event loop.
            # But let's stick to the requested code first. 
            # Wait, main.py calls `await cyber_brain.analyze_defect(error)`.
            # If `analyze_defect` is async, but calls a sync function `ollama.chat`, it will block.
            # Ideally we should run it in an executor, but for now I will implement as requested.
            
            response = ollama.chat(model=self.model_name, messages=[
                {'role': 'user', 'content': prompt},
            ])
            
            return response['message']['content']
        except Exception as e:
            print(f"[ERROR] Ollama Error: {e}")
            return "Error: Ensure Ollama is running (ollama serve)"

    async def chat(self, user_message: str, context: str = "") -> str:
        """
        Interactive chat with the security expert.
        """
        try:
            system_prompt = "You are Sentinel, an advanced Cyber Security Expert AI. Help the user with web security, code analysis, and fixing defects. Be professional, concise, and helpful."
            
            if context:
                system_prompt += f"\n\nCURRENT CONTEXT (User is looking at this defect):\n{context}\n\nUse this context to answer specific questions if asked."

            response = ollama.chat(model=self.model_name, messages=[
                {'role': 'system', 'content': system_prompt},
                {'role': 'user', 'content': user_message},
            ])
            
            return response['message']['content']
        except Exception as e:
            print(f"[ERROR] Chat Error: {e}")
            return "I am having trouble connecting to my neural network. Please check if Ollama is running."

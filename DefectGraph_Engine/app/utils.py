import os
import glob

def cleanup_screenshots(folder_path: str = "app/static", limit: int = 50):
    try:
        # 1. Resolve Absolute Path (Fixes "folder not found" errors)
        if not os.path.isabs(folder_path):
            # Assuming run.py is in the root, and static is in app/static
            # __file__ is app/utils.py, so dirname is app/
            base_dir = os.path.dirname(os.path.abspath(__file__)) # Gets app/
            
            # We target the 'static' folder inside 'app'
            target_folder = os.path.join(base_dir, "static")
        else:
            target_folder = folder_path
            
        print(f"[CLEANUP] Target Folder: {target_folder}")
        
        # 2. Find Files
        search_pattern = os.path.join(target_folder, "*.png")
        files = glob.glob(search_pattern)
        print(f"[CLEANUP] Found {len(files)} images. Limit is {limit}.")
        
        # 3. Delete Excess
        files.sort(key=os.path.getmtime, reverse=True) # Newest first
        
        if len(files) > limit:
            files_to_delete = files[limit:]
            for f in files_to_delete:
                os.remove(f)
            print(f"[CLEANUP] 🧹 Successfully deleted {len(files_to_delete)} old images.")
        else:
            print("[CLEANUP] Storage is within limits.")
            
    except Exception as e:
        print(f"[ERROR] Cleanup failed: {e}")

import os
import re
import base64
import sqlite3
from typing import List, Optional
from datetime import datetime

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import httpx
from dotenv import load_dotenv

load_dotenv()

app = FastAPI(title="Avacasa Image-to-Video API")

# Initialize SQLite Database
DB_FILE = "avacasa_history.db"

def init_db():
    conn = sqlite3.connect(DB_FILE)
    cursor = conn.cursor()
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS property_videos (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            property_name TEXT NOT NULL,
            file_name TEXT NOT NULL,
            video_url TEXT NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    ''')
    conn.commit()
    conn.close()

init_db()

# Setup CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

SEEDREAM_URL = "https://ark.ap-southeast.bytepluses.com/api/v3/images/generations"
SEEDANCE_URL = "https://ark.ap-southeast.bytepluses.com/api/v3/contents/generations/tasks"

class VideoGenerationRequest(BaseModel):
    images: List[str]
    seedream_api_key: Optional[str] = None
    seedance_api_key: Optional[str] = None
    ark_api_key: Optional[str] = None
    aspect_ratio: Optional[str] = "9:16"
    normalize: Optional[bool] = False

def resolve_url(url: str, index: int) -> dict | None:
    """Converts standard Google Drive share links or Base64 uploads to direct CDN links."""
    if isinstance(url, str) and url.startswith("data:image/"):
        return {
            "fileName": f"uploaded_image_{index}",
            "imageRef": url,
            "isDrive": False
        }

    if not isinstance(url, str) or not url.startswith("http"):
        return None
        
    drive_match = re.search(r"/d/([a-zA-Z0-9_-]+)", url)
    if drive_match:
        file_id = drive_match.group(1)
        return {
            "fileName": f"drive_image_{index}.jpg",
            "imageRef": f"https://lh3.googleusercontent.com/d/{file_id}",
            "isDrive": True
        }
    
    # Extract filename from standard URL
    file_name = url.split("/")[-1].split("?")[0]
    if not file_name:
        file_name = f"image_{index}"
        
    return {
        "fileName": file_name,
        "imageRef": url,
        "isDrive": False
    }

@app.post("/api/generate-videos")
async def generate_videos(request: VideoGenerationRequest):
    urls = request.images
    
    # API Key resolution logic (body keys override env variables)
    seedream_key = request.seedream_api_key or request.ark_api_key or os.getenv("SEEDREAM_API_KEY")
    seedance_key = request.seedance_api_key or request.ark_api_key or os.getenv("SEEDANCE_API_KEY")

    if not seedance_key:
        raise HTTPException(status_code=400, detail="Missing seedance_api_key in request body or environment")
    if not urls:
        raise HTTPException(status_code=400, detail="Missing images array in request body")

    print(f"Received request to process {len(urls)} images.")
    print(f"Requested Aspect Ratio: {request.aspect_ratio}")

    images = [resolve_url(u, i) for i, u in enumerate(urls)]
    images = [img for img in images if img is not None]
    
    if not images:
        raise HTTPException(status_code=400, detail="No valid URLs found")

    # Normalization toggle — controlled by frontend
    needs_normalization = request.normalize
    print(f"Normalization required: {needs_normalization}")

    results = []

    # Using an async HTTP client to process requests
    async with httpx.AsyncClient() as client:
        for img in images:
            print(f"Processing image: {img['fileName']}")
            final_ref = img["imageRef"]
            was_normalized = False
            error_msg = None
            task_id = None
            task_status = None

            try:
                # Step 1: Handle Image Data
                if img["imageRef"].startswith("data:image/"):
                    print(" -> Image is already a Base64 Data URI")
                    data_uri = img["imageRef"]
                else:
                    print(" -> Downloading image...")
                    img_response = await client.get(img["imageRef"], timeout=30.0, follow_redirects=True)
                    img_response.raise_for_status()
                    
                    content_type = img_response.headers.get("content-type", "image/jpeg")
                    mime_type = content_type.split(";")[0].strip()
                    base64_data = base64.b64encode(img_response.content).decode("utf-8")
                    data_uri = f"data:{mime_type};base64,{base64_data}"

                if needs_normalization:
                    if not seedream_key:
                        raise ValueError("Normalization required but no seedream_api_key provided")
                    
                    print(" -> Normalizing with Seedream...")
                    seedream_headers = {
                        "Authorization": f"Bearer {seedream_key}",
                        "Content-Type": "application/json"
                    }
                    seedream_payload = {
                        "model": "seedream-5-0-260128",
                        "prompt": "Upscale and enhance image quality. CRITICAL: Identify and completely remove ALL marketing elements including: property dealer logos, watermarks, text overlays, phone numbers, decorative border frames, colored edge frames, corner decorations, vignette effects, Instagram-style color filters, and any artificial tinting or color grading overlays. Restore the natural colors and edges of the photograph where these elements were removed. Keep all actual objects, people, furniture, architecture, and spatial layout exactly as they are. Do not add, remove, or hallucinate any real element of the property.",
                        "image": data_uri,
                        "size": "2K"
                    }
                    
                    seedream_res = await client.post(
                        SEEDREAM_URL, 
                        json=seedream_payload, 
                        headers=seedream_headers, 
                        timeout=120.0
                    )
                    
                    if seedream_res.status_code != 200:
                        raise ValueError(f"Seedream API Error: {seedream_res.text}")
                        
                    res_data = seedream_res.json()
                    if res_data.get("data") and len(res_data["data"]) > 0 and res_data["data"][0].get("url"):
                        final_ref = res_data["data"][0]["url"]
                        was_normalized = True
                    else:
                        raise ValueError(f"Seedream returned no URL: {res_data}")
                else:
                    # Pass-through: use the Base64 data URI directly for Seedance
                    final_ref = data_uri

                # Step 3: Generate Video with Seedance
                print(" -> Generating video task with Seedance...")
                seedance_headers = {
                    "Authorization": f"Bearer {seedance_key}",
                    "Content-Type": "application/json"
                }
                seedance_payload = {
                    "model": "seedance-1-5-pro-251215",
                    "content": [
                        { 
                            "type": "text", 
                            "text": "STRICT RULES — FOLLOW EXACTLY: 1) ZERO HALLUCINATION: Do NOT add, remove, modify, or hallucinate ANY object, person, furniture, wall, window, door, plant, or architectural element. Every single pixel of content must come from the provided image ONLY. 2) CAMERA: Use extremely smooth and slow cinematic camera movement — choose ONE of: slow dolly forward, gentle horizontal pan, subtle vertical tilt, or smooth parallax drift. Camera speed must be very slow and steady with no jerky transitions. 3) FORBIDDEN: No morphing objects. No appearing/disappearing elements. No changing colors or lighting. No lens flares. No particle effects. No text or titles. No split screens. 4) AUDIO: Subtle ambient natural sound ONLY — gentle wind, distant birds, soft room tone. Absolutely NO music, NO soundtrack, NO voiceover, NO sound effects. 5) STABILITY: The scene must feel like a real camera slowly moving through a real space. Walls stay walls. Floors stay floors. Nothing warps, stretches, or transforms." 
                        },
                        { "type": "image_url", "image_url": { "url": final_ref } }
                    ],
                    "generate_audio": True,
                    "ratio": request.aspect_ratio,
                    "duration": 5,
                    "watermark": False
                }

                seedance_res = await client.post(
                    SEEDANCE_URL, 
                    json=seedance_payload, 
                    headers=seedance_headers, 
                    timeout=60.0
                )
                
                if seedance_res.status_code != 200:
                    raise ValueError(f"Seedance API Error: {seedance_res.text}")
                    
                s_data = seedance_res.json()
                task_id = s_data.get("id") or s_data.get("task_id")
                task_status = s_data.get("status")
                
                if not task_id:
                    raise ValueError(f"Seedance returned no task_id: {s_data}")

            except httpx.HTTPStatusError as e:
                print(f"HTTP Error processing {img['fileName']}: {e}")
                error_msg = f"HTTP Error: {e.response.text}"
            except Exception as e:
                print(f"Error processing {img['fileName']}: {e}")
                error_msg = str(e)

            results.append({
                "fileName": img["fileName"],
                "normalized": was_normalized,
                "task_id": task_id,
                "task_status": task_status,
                "status": "submitted" if task_id else "failed",
                "error": error_msg
            })

    # Aggregate and return response
    succeeded = [r for r in results if r["status"] == "submitted"]
    failed = [r for r in results if r["status"] == "failed"]

    status_str = "success"
    if len(failed) > 0:
        status_str = "partial" if len(succeeded) > 0 else "failed"

    response_payload = {
        "status": status_str,
        "total_images": len(results),
        "total_submitted": len(succeeded),
        "total_failed": len(failed),
        "note": "Video generation is async. Use each task_id to poll for the final video URL.",
        "task_status_api": "GET https://ark.ap-southeast.bytepluses.com/api/v3/contents/generations/tasks/{task_id}",
        "videos": [{"fileName": r["fileName"], "task_id": r["task_id"], "status": r["task_status"], "normalized": r["normalized"]} for r in succeeded],
        "failed_images": [{"fileName": r["fileName"], "error": r["error"]} for r in failed],
        "generated_at": datetime.utcnow().isoformat() + "Z"
    }

    print(f"Processing complete. Success: {len(succeeded)}, Failed: {len(failed)}")
    return response_payload

# ---------------------------------------------------------
# Property History Endpoints
# ---------------------------------------------------------

class SaveVideoRequest(BaseModel):
    property_name: str
    file_name: str
    video_url: str

@app.post("/api/save-video")
async def save_video(request: SaveVideoRequest):
    """Silently saves a generated video to a specific property group."""
    if not request.property_name.strip():
        # If the user didn't provide a property name, we just ignore the save gracefully
        return {"status": "ignored", "message": "No property name provided"}
        
    try:
        conn = sqlite3.connect(DB_FILE)
        cursor = conn.cursor()
        cursor.execute(
            "INSERT INTO property_videos (property_name, file_name, video_url) VALUES (?, ?, ?)",
            (request.property_name.strip(), request.file_name.strip(), request.video_url.strip())
        )
        conn.commit()
        conn.close()
        return {"status": "success", "message": "Video saved to history"}
    except Exception as e:
        print(f"Error saving video to DB: {e}")
        raise HTTPException(status_code=500, detail="Failed to save video")

@app.get("/api/properties")
async def get_properties():
    """Retrieves all generated videos grouped by property name."""
    try:
        conn = sqlite3.connect(DB_FILE)
        conn.row_factory = sqlite3.Row
        cursor = conn.cursor()
        
        # Get all records ordered by newest first
        cursor.execute("SELECT * FROM property_videos ORDER BY created_at DESC")
        rows = cursor.fetchall()
        conn.close()
        
        # Group by property_name
        properties = {}
        for row in rows:
            prop_name = row["property_name"]
            if prop_name not in properties:
                properties[prop_name] = []
            
            properties[prop_name].append({
                "id": row["id"],
                "fileName": row["file_name"],
                "videoUrl": row["video_url"],
                "createdAt": row["created_at"]
            })
            
        # Convert dictionary to array for easier React mapping
        property_list = [{"name": name, "videos": vids} for name, vids in properties.items()]
        return {"properties": property_list}
        
    except Exception as e:
        print(f"Error fetching properties from DB: {e}")
        raise HTTPException(status_code=500, detail="Failed to retrieve history")

@app.delete("/api/properties/{property_name}")
async def delete_property(property_name: str):
    """Deletes all videos associated with a property name."""
    try:
        conn = sqlite3.connect(DB_FILE)
        cursor = conn.cursor()
        cursor.execute("DELETE FROM property_videos WHERE property_name = ?", (property_name,))
        deleted_count = cursor.rowcount
        conn.commit()
        conn.close()
        return {"status": "success", "message": f"Deleted {deleted_count} video(s) for '{property_name}'"}
    except Exception as e:
        print(f"Error deleting property from DB: {e}")
        raise HTTPException(status_code=500, detail="Failed to delete property")

if __name__ == "__main__":
    import uvicorn
    port = int(os.getenv("PORT", 8000))
    print(f"\n🚀 Avacasa Image-to-Video API running on http://localhost:{port}")
    print(f"Send POST requests to http://localhost:{port}/api/generate-videos\n")
    uvicorn.run("main:app", host="0.0.0.0", port=port, reload=True)

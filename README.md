# Avacasa AI Video Studio 🏠🎥

A professional-grade, AI-powered property video generation platform. Avacasa AI Video Studio transforms static property photos into stunning, cinematic cinematic walkthroughs while automatically handling image cleanup, normalization, and property history management.

## 🌟 Key Features

-   **Cinematic Video Generation**: Uses the BytePlus Seedance 1.5 PRO model to create stable, high-fidelity property walkthroughs.
-   **Intelligent Image Normalization**: Integrated BytePlus Seedream engine to surgically remove dealer logos, watermarks, text overlays, and decorative borders.
-   **Zero-Hallucination Policy**: Custom-engineered strict prompting ensures that the AI never adds or removes real architectural elements or furniture.
-   **Property Vault**: A built-in SQLite database that automatically archives generated videos by property name for easy retrieval.
-   **Flexible Formats**: On-the-fly aspect ratio selector supporting 9:16 (Reels), 16:9 (Widescreen), 1:1 (Square), 4:3, 3:4, and Adaptive modes.
-   **Security First**: Environment-based API key management and comprehensive `.gitignore` protection.

---

## 🛠️ Technology Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend** | React, Vite, Tailwind CSS, Lucide Icons |
| **Backend** | Python 3.x, FastAPI, Uvicorn, HTTPX |
| **Database** | SQLite (Local History) |
| **AI (Video)** | BytePlus Seedance API (`seedance-1-5-pro-251215`) |
| **AI (Cleanup)** | BytePlus Seedream API (`seedream-5-0-260128`) |
| **Automation** | n8n (Optional workflow support) |

---

## 🔄 Detailed Workflow

### 1. Image Capture & Preparation
The user inputs property images via local file upload or direct URLs (supporting Google Drive and public CDN links). The user provides a **Property Name** to ensure the results are saved to the correct vault.

### 2. Normalization Decision (The "Cleanup" Engine)
If the **"Clean & Enhance"** toggle is enabled:
-   The images are routed to the **Seedream API**.
-   The system applies an aggressive "anti-marketing" prompt to strip away:
    -   Dealer logos and phone numbers.
    -   Yellow/Colored border frames and corner decorations.
    -   Marketing text overlays (e.g., "Actual Site", "Premium FSI").
    -   Instagram-style vignettes and artificial filters.
-   The engine heals the background and restores natural lighting.

### 3. Cinematic Generation
Cleaned images are sent to the **Seedance API** with a strictly engineered prompt that enforces:
-   **Zero Hallucination**: No objects added or removed.
-   **Cinematic Motion**: Controlled slow-dolly, pans, or parallax drifts.
-   **Ambient Sound**: Only natural room tone or breeze; no artificial music.

### 4. Real-time Polling & Auto-Save
The React frontend polls the task status every 10 seconds. Upon success:
-   The generated `.mp4` link is retrieved.
-   The video is automatically saved to the **SQLite database** under the property name.
-   The video is automatically opened in a new browser tab for instant review.

### 5. Management in the Property Vault
Users can open the **Property Vault** sidebar to view all past generations grouped by property. Features include:
-   Instant **Copy Link** and **View Video** buttons.
-   **Accordion-style** UI for clean organization.
-   **Delete Hierarchy**: Ability to permanently remove an entire property and its associated videos.

---

## 📜 Documentation & Guidelines

This repository contains critical brand and architectural documents:
-   [`Avacasa_AI_Video_Brand_Rulebook.md`](./Avacasa_AI_Video_Brand_Rulebook.md): The official guide for high-fidelity AI output and "Taboo" constraint lists.
-   [`flowchart.html`](./flowchart.html): An interactive Mermaid.js flowchart visualizing the entire system logic.
-   [`commands.txt`](./commands.txt): Quick-reference command guide for starting the project.

---

## 🚀 Setting Up

1.  **Environment Variables**: Create a `.env` file in both `/frontend` and `/backend-py` using the provided samples.
2.  **Dependencies**:
    -   Frontend: `npm install`
    -   Backend: `pip install -r requirements.txt` (or install `fastapi uvicorn httpx python-dotenv`)
3.  **Run**: Follow the instructions in `commands.txt`.

---

© 2026 Avacasa AI Video Studio. Private Repository.

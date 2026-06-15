from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse

from backend.app.routes import router

ROOT = Path(__file__).resolve().parents[1]


app = FastAPI(
    title="Robot Framework Web Console",
    version="0.1.0",
    description="Battery regression dashboard backend for manual, scenario, and device-preview execution.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(router, prefix="/api")


@app.get("/")
def index() -> FileResponse:
    return FileResponse(ROOT / "index.html")


@app.get("/api/assets/main.js")
def main_js() -> FileResponse:
    return FileResponse(ROOT / "main.js", media_type="application/javascript")


@app.get("/api/assets/styles.css")
def styles_css() -> FileResponse:
    return FileResponse(ROOT / "styles.css", media_type="text/css")

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes.health import router as health_router
from app.api.routes.auth import router as auth_router
from app.api.routes.patients import router as patient_router
from app.api.routes.documents import router as document_router
from app.api.routes.extraction import router as extraction_router
from app.api.routes.clinical_facts import router as clinical_facts_router
from app.api.routes.ai_extraction import router as ai_extraction_router
from app.api.routes.timeline import router as timeline_router
from app.api.routes import cross_document
from app.api.routes import patient_briefing
from app.api.routes import ai_comparison
from app.api.routes import prescription_explanation

app = FastAPI(
    title="Continuity Engine API",
    description="AI-powered reconstruction of fragmented patient health records",
    version="0.1.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health_router)
app.include_router(auth_router)
app.include_router(patient_router)
app.include_router(document_router)
app.include_router(extraction_router)
app.include_router(ai_extraction_router)
app.include_router(clinical_facts_router)
app.include_router(timeline_router)
app.include_router(cross_document.router)
app.include_router(patient_briefing.router)
app.include_router(ai_comparison.router)
app.include_router(prescription_explanation.router)


@app.get("/", tags=["Health"])
def api_root():
    return {
        "service": "Continuity Engine API",
        "status": "ok",
        "health": "/health",
        "docs": "/docs",
    }
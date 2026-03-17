"""
FastAPI Application Entrypoint
==============================
• Swagger UI   → http://localhost:8000/docs
• ReDoc        → http://localhost:8000/redoc
• OpenAPI JSON → http://localhost:8000/openapi.json
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.core.database import Base, engine
from app.api import materials, calculators, dimensions, projects

# Auto-create all database tables on startup (use Alembic for production migrations)
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    description=(
        "Professional Engineering Hub V4 API. "
        "All endpoints accept dynamic user units and convert internally to SI. "
        "Test all endpoints via Swagger UI below."
    ),
    docs_url="/docs",
    redoc_url="/redoc",
    openapi_url="/openapi.json",
)

# ---------------------------------------------------------------------------
# CORS — allow the React dev server and any future origins
# ---------------------------------------------------------------------------
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---------------------------------------------------------------------------
# Routers
# ---------------------------------------------------------------------------
app.include_router(materials.router)
app.include_router(calculators.router)
app.include_router(dimensions.router)
app.include_router(projects.router)


@app.get("/", tags=["Health"])
def root():
    return {
        "app": settings.APP_NAME,
        "version": settings.APP_VERSION,
        "docs": "/docs",
        "status": "online",
    }


@app.get("/health", tags=["Health"])
def health_check():
    return {"status": "ok"}

"""
Application entry point: builds the FastAPI app and wires in middleware, routes and error handlers.

Run from the backend/ folder:
    uvicorn app.main:app --reload --port 8000
"""

import logging

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from slowapi.errors import RateLimitExceeded

from app.api.routes.auth import register_auth_error_handler, router as auth_router
from app.api.routes.projects import router as projects_router
from app.core.config import get_settings
from app.core.rate_limit import limiter
from app.api.routes.context import router as context_router
from app.api.routes.context_chunks import router as context_chunks_router
from app.api.routes.notes import router as notes_router
from app.api.routes.mappings import router as mappings_router
from app.api.routes.brd import router as brd_router
from app.api.routes.artifact_studio import router as artifact_studio_router
from app.api.routes.answers import router as answers_router
from app.api.routes.tech_answers import router as tech_answers_router
from app.api.routes.data_answers import router as data_answers_router
from app.api.routes.mom import router as mom_router
from app.api.routes.discovery import router as discovery_router
from app.api.routes.project_documents import list_router as project_documents_list_router
from app.api.routes.project_documents import router as project_documents_router

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s %(levelname)-7s %(name)s: %(message)s",
)

settings = get_settings()

app = FastAPI(title="DiscoveryHub API")

# --- CORS ------------------------------------------------------------------
# Lets the Next.js app (a different origin, http://localhost:3000) call this API.
# allow_credentials=True is required so the browser sends and accepts cookies.
# Origins must be explicit when credentials are allowed: "*" is not permitted.
app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.frontend_url],
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE"],
    # Lets the browser read the file name of an artifact export.
    expose_headers=["Content-Disposition"],
    allow_headers=["Content-Type"],
)

# --- Rate limiting ------------------------------------------------------------
app.state.limiter = limiter


async def _rate_limited(_request: Request, exc: RateLimitExceeded) -> JSONResponse:
    # Same JSON shape as the other auth errors, so the frontend handles it the same way.
    return JSONResponse(
        status_code=429,
        content={
            "detail": {
                "code": "RATE_LIMITED",
                "message": "Too many attempts. Please wait a minute and try again.",
            }
        },
    )


app.add_exception_handler(RateLimitExceeded, _rate_limited)

# --- Auth error shape -----------------------------------------------------------
register_auth_error_handler(app)

# --- Routes -----------------------------------------------------------------------
app.include_router(auth_router)
app.include_router(projects_router)
app.include_router(context_router)
app.include_router(context_chunks_router)
app.include_router(notes_router)
app.include_router(mappings_router)
app.include_router(brd_router)
app.include_router(artifact_studio_router)
app.include_router(answers_router)
app.include_router(tech_answers_router)
app.include_router(data_answers_router)
app.include_router(mom_router)
app.include_router(discovery_router)
app.include_router(project_documents_router)
app.include_router(project_documents_list_router)


@app.get("/")
def root():
    return {"message": "FastAPI backend is running"}


@app.get("/health")
def health():
    return {"status": "ok"}

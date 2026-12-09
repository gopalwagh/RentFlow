import os
from fastapi import FastAPI, Depends
from sqlalchemy import text
from sqlalchemy.orm import Session
from dotenv import load_dotenv
from fastapi.middleware.cors import CORSMiddleware

from app.database import get_db

from app.routes.auth import router as auth_router
from app.routes.room import router as room_router
from app.routes.tenant import router as tenant_router
from app.routes.allocation import router as allocation_router
from app.routes.invoice import router as invoice_router
from app.routes.payment import router as payment_router
from app.routes.dashboard import router as dashboard_router
from app.routes.webhooks import router as webhook_router

from app.core.exceptions import AppException
from app.core.exception_handlers import (
    app_exception_handler,
    validation_exception_handler,
    http_exception_handler,
    global_exception_handler,
)

from fastapi.exceptions import RequestValidationError
from starlette.exceptions import HTTPException as StarletteHTTPException

load_dotenv()
frontend_url = os.getenv("VITE_FRONTEND_URL")

origins = [
    "http://localhost:5173",
]

if frontend_url:
    origins.append(frontend_url.rstrip("/"))

app = FastAPI(
    title="Rental Management API",
    description="Backend API for managing rental properties",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.add_exception_handler(
    AppException,
    app_exception_handler
)

app.add_exception_handler(
    RequestValidationError,
    validation_exception_handler
)

app.add_exception_handler(
    StarletteHTTPException,
    http_exception_handler
)

app.add_exception_handler(
    Exception,
    global_exception_handler
)

@app.get("/db-check")
def database_check(db: Session = Depends(get_db)):
    db.execute(text("SELECT 1"))

    return {
        "database": "connected"
    }

@app.get("/")
def home():
    return {
        "message": "Rental Management API is running"
    }


@app.get("/health")
def health_check():
    return {
        "status": "healthy"
    }

app.include_router(auth_router)
app.include_router(tenant_router)
app.include_router(room_router)
app.include_router(allocation_router)
app.include_router(invoice_router)
app.include_router(payment_router)
app.include_router(dashboard_router)
app.include_router(webhook_router)
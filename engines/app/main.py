"""Point d'entrée du moteur de calcul PROTEK. Lancement : uvicorn app.main:app --reload --port 8000 """
import logging
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI

from app.api.error_handlers import register_error_handlers
from app.api.routes import health
from app.config import get_settings

logger = logging.getLogger("protek_engine")


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    logger.info("Démarrage de %s v%s", app.title, app.version)
    yield
    logger.info("Arrêt du moteur de calcul")


def create_app() -> FastAPI:
    """Fabrique l'application (facilite les tests)."""
    settings = get_settings()
    logging.basicConfig(
        level=settings.log_level.upper(),
        format="%(asctime)s %(levelname)s %(name)s : %(message)s",
    )

    app = FastAPI(
        title=settings.app_name,
        version=settings.version,
        lifespan=lifespan,
        # Documentation masquée en production
        docs_url=None if settings.is_production else "/docs",
        redoc_url=None,
        openapi_url=None if settings.is_production else "/openapi.json",
    )

    register_error_handlers(app)
    app.include_router(health.router)
    # À venir : app.include_router(circuits.router, prefix="/api/v1")
    return app


app = create_app()
import logging

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

from app.core.errors import NormativeError

logger = logging.getLogger(__name__)


def _error(status: int, code: str, message: str, **extra) -> JSONResponse:
    return JSONResponse(
        status_code=status,
        content={"success": False, "error": {"code": code, "message": message, **extra}},
    )


async def normative_error_handler(request: Request, exc: NormativeError) -> JSONResponse:
    return _error(422, exc.code, exc.message, reference=exc.reference)


async def validation_error_handler(
    request: Request, exc: RequestValidationError
) -> JSONResponse:
    fields = [
        {"field": ".".join(str(p) for p in e["loc"][1:]), "detail": e["msg"]}
        for e in exc.errors()
    ]
    return _error(422, "INVALID_INPUT", "Données d'entrée invalides.", fields=fields)


async def unexpected_error_handler(request: Request, exc: Exception) -> JSONResponse:
    logger.error("Erreur non gérée sur %s", request.url.path, exc_info=exc)
    return _error(500, "INTERNAL_ERROR", "Erreur interne du moteur de calcul.")


def register_error_handlers(app: FastAPI) -> None:
    app.add_exception_handler(NormativeError, normative_error_handler)
    app.add_exception_handler(RequestValidationError, validation_error_handler)
    app.add_exception_handler(Exception, unexpected_error_handler)
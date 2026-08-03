# pyrefly: ignore [missing-import]
from fastapi import FastAPI, Request, status
# pyrefly: ignore [missing-import]
from fastapi.responses import JSONResponse
from backend.app.config.logging import logger


class ChatPTPException(Exception):
    """Base domain exception for ChatPTP Platform."""
    def __init__(self, message: str, status_code: int = status.HTTP_500_INTERNAL_SERVER_ERROR):
        self.message = message
        self.status_code = status_code
        super().__init__(message)


class ProviderUnavailableException(ChatPTPException):
    """Raised when an requested AI provider is unregistered or offline."""
    def __init__(self, message: str = "Requested AI provider is unavailable."):
        super().__init__(message=message, status_code=status.HTTP_503_SERVICE_UNAVAILABLE)


class ProviderExecutionException(ChatPTPException):
    """Raised when an AI provider fails during execution/inference."""
    def __init__(self, message: str = "AI Provider execution failed."):
        super().__init__(message=message, status_code=status.HTTP_502_BAD_GATEWAY)


class ConversationException(ChatPTPException):
    """Raised when conversation validation or processing fails."""
    def __init__(self, message: str = "Conversation processing error."):
        super().__init__(message=message, status_code=status.HTTP_400_BAD_REQUEST)


def register_exception_handlers(app: FastAPI) -> None:
    """Registers global exception handlers for FastAPI application."""

    @app.exception_handler(ChatPTPException)
    async def chatptp_exception_handler(request: Request, exc: ChatPTPException) -> JSONResponse:
        logger.error(f"ChatPTP Domain Exception [{exc.__class__.__name__}]: {exc.message}")
        return JSONResponse(
            status_code=exc.status_code,
            content={
                "error": {
                    "code": exc.__class__.__name__,
                    "message": exc.message,
                    "status_code": exc.status_code
                }
            }
        )

    @app.exception_handler(Exception)
    async def global_unhandled_exception_handler(request: Request, exc: Exception) -> JSONResponse:
        logger.error(f"Unhandled Global Exception on {request.url.path}: {str(exc)}", exc_info=True)
        return JSONResponse(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            content={
                "error": {
                    "code": "InternalServerError",
                    "message": "An unexpected error occurred processing your request.",
                    "status_code": 500
                }
            }
        )

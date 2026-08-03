from fastapi import Depends
from backend.app.config.settings import settings
from backend.app.providers.factory import ProviderFactory
from backend.app.services.ai_service import AIService
from backend.app.services.conversation.service import ConversationService


def get_ai_service() -> AIService:
    """
    FastAPI dependency providing a configured AIService instance.

    Resolves the active provider using DEFAULT_PROVIDER from settings.
    All callers that need AI execution should depend on this function.
    """
    return AIService(provider_name=settings.DEFAULT_PROVIDER)


def get_conversation_service(
    ai_service: AIService = Depends(get_ai_service),
) -> ConversationService:
    """
    FastAPI dependency providing a ConversationService with injected AIService.

    ConversationService delegates all AI execution to AIService —
    it never communicates with providers directly.
    """
    return ConversationService(ai_service=ai_service)


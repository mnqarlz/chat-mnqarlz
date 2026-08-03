from fastapi import APIRouter, Depends, status
from backend.app.models.chat import ChatRequest, ChatResponse
from backend.app.services.conversation.service import ConversationService
from backend.app.core.dependencies import get_conversation_service

router = APIRouter(tags=["Chat"])


@router.post(
    "/chat",
    response_model=ChatResponse,
    status_code=status.HTTP_200_OK,
    summary="Send a chat message to the Enterprise AI Platform",
    description="Processes user input via active AI Provider and returns assistant response with conversation metadata."
)
async def chat(
    request: ChatRequest,
    conversation_service: ConversationService = Depends(get_conversation_service)
) -> ChatResponse:
    """
    POST /api/v1/chat endpoint handler.
    Validates request body and delegates orchestration to ConversationService.
    ConversationService delegates all AI execution to AIService.
    """
    return await conversation_service.process_chat(request=request)


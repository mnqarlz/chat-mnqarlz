import uuid
from typing import Optional
from backend.app.models.chat import ChatRequest, ChatResponse, ChatMessage, generate_timestamp
from backend.app.services.ai_service import AIService
from backend.app.services.conversation.formatter import ResponseFormatter
from backend.app.config.logging import logger
from backend.app.core.exceptions import ConversationException, ProviderExecutionException


class ConversationService:
    """
    Core domain service orchestrating chat conversations.

    Responsibilities:
      - Validate and process incoming ChatRequest objects
      - Delegate all AI execution to AIService (never to providers directly)
      - Format and return ChatResponse objects

    Architecture principle:
      ConversationService owns conversation management logic only.
      AIService owns all AI execution, provider resolution, and future
      routing/RAG/memory integration.

    Decoupled from HTTP logic and FastAPI framework objects.
    """

    def __init__(
        self,
        ai_service: AIService,
        formatter: Optional[ResponseFormatter] = None
    ) -> None:
        self.ai_service = ai_service
        self.formatter = formatter or ResponseFormatter()

    async def process_chat(
        self,
        request: ChatRequest,
        provider_name: str | None = None,
    ) -> ChatResponse:
        """
        Orchestrates conversation execution for an incoming chat request.

        Delegates all AI inference to AIService — ConversationService never
        communicates directly with AI providers.

        :param request:       ChatRequest validation model containing user message.
        :param provider_name: Provider identifier for response metadata.
                              Defaults to the AIService's active provider.
        :return:              ChatResponse object with formatted response and metadata.
        :raises ConversationException:      On invalid request input.
        :raises ProviderExecutionException: On AI execution failure.
        """
        if not request.message or not request.message.strip():
            raise ConversationException("Message content cannot be empty.")

        conversation_id = request.conversation_id or str(uuid.uuid4())
        active_provider = provider_name or self.ai_service.provider_name

        logger.info(
            f"ConversationService processing conversation [{conversation_id}] "
            f"via AIService → provider=[{active_provider}]"
        )

        try:
            # Construct standard message contract
            user_msg = ChatMessage(role="user", content=request.message.strip())

            # Delegate AI execution entirely to AIService
            raw_response = await self.ai_service.process_chat([user_msg])

            # Clean and format response
            formatted_text = self.formatter.format_response(raw_response)

            return ChatResponse(
                response=formatted_text,
                conversation_id=conversation_id,
                provider=active_provider,
                timestamp=generate_timestamp()
            )
        except Exception as exc:
            if isinstance(exc, ConversationException):
                raise exc
            logger.error(
                f"ConversationService execution failure [{conversation_id}]: {str(exc)}",
                exc_info=True,
            )
            raise ProviderExecutionException(f"Failed to process chat: {str(exc)}") from exc


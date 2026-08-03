"""
ChatPTP Enterprise AI Platform
AIService – Phase 2A

AIService is the single authoritative entry point for all AI execution.
ConversationService and all other callers must use AIService exclusively —
never instantiate or call providers directly.

Current responsibilities:
  - process_chat()  : Single-turn chat completion
  - stream_chat()   : Streaming chat completion

Architecture note:
  This service is intentionally kept minimal in Phase 2A.
  In future phases, this layer will host:
    - Smart Router (route by intent: general chat vs. enterprise RAG)
    - Enterprise RAG context injection
    - Conversation memory retrieval
    - Tool Calling orchestration
    - Provider fallback logic

  Adding those capabilities requires changes only to this file —
  all callers (ConversationService, API routers) remain unchanged.
"""

from typing import Any, AsyncGenerator, Dict, List, Union

from backend.app.config.logging import logger
from backend.app.config.settings import settings
from backend.app.core.exceptions import ProviderExecutionException
from backend.app.models.chat import ChatMessage
from backend.app.providers.base import BaseAIProvider
from backend.app.providers.factory import ProviderFactory


class AIService:
    """
    Central AI execution service for the ChatPTP Enterprise AI Platform.

    Resolves the active provider through ProviderFactory and delegates
    all inference calls accordingly. Callers are fully decoupled from
    provider implementation details.

    Attributes:
        _provider_name : Resolved provider identifier (e.g. 'qwen', 'mock').
        _provider      : Active BaseAIProvider instance.
    """

    def __init__(self, provider_name: str | None = None) -> None:
        """
        Initialises AIService with the configured or specified provider.

        :param provider_name: Optional provider override. Defaults to
                              settings.DEFAULT_PROVIDER if not provided.
        """
        self._provider_name: str = (
            provider_name or settings.DEFAULT_PROVIDER
        )
        self._provider: BaseAIProvider = ProviderFactory.get_provider(
            self._provider_name
        )
        logger.info(
            f"AIService initialised with provider [{self._provider_name}]"
        )

    # ------------------------------------------------------------------
    # Public API
    # ------------------------------------------------------------------

    @property
    def provider_name(self) -> str:
        """Returns the active provider identifier string."""
        return self._provider_name

    async def process_chat(
        self,
        messages: Union[List[ChatMessage], List[Dict[str, Any]], str],
        **kwargs: Any,
    ) -> str:
        """
        Executes a single-turn chat completion through the active provider.

        Future phases will extend this method to:
          - Retrieve conversation history from the memory layer
          - Inject enterprise RAG context when the query matches company docs
          - Route to specialist sub-providers based on intent classification

        :param messages: User messages in any BaseAIProvider-compatible format.
        :param kwargs:   Optional inference parameters (temperature, max_tokens).
        :return:         Complete AI response string.
        :raises ProviderExecutionException: On provider failure.
        """
        logger.info(
            f"AIService.process_chat → provider=[{self._provider_name}]"
        )
        try:
            response = await self._provider.chat(messages, **kwargs)
            logger.info(
                f"AIService.process_chat completed | provider=[{self._provider_name}] | "
                f"response_length={len(response)}"
            )
            return response
        except ProviderExecutionException:
            raise
        except Exception as exc:
            logger.error(
                f"AIService.process_chat unexpected failure: {exc}",
                exc_info=True,
            )
            raise ProviderExecutionException(
                f"AIService failed to complete chat via [{self._provider_name}]: {exc}"
            ) from exc

    async def stream_chat(
        self,
        messages: Union[List[ChatMessage], List[Dict[str, Any]], str],
        **kwargs: Any,
    ) -> AsyncGenerator[str, None]:
        """
        Streams chat completion tokens through the active provider.

        :param messages: User messages in any BaseAIProvider-compatible format.
        :param kwargs:   Optional inference parameters.
        :return:         Async generator yielding response token chunks.
        :raises ProviderExecutionException: On provider failure.
        """
        logger.info(
            f"AIService.stream_chat → provider=[{self._provider_name}]"
        )
        try:
            async for chunk in self._provider.stream(messages, **kwargs):
                yield chunk
        except ProviderExecutionException:
            raise
        except Exception as exc:
            logger.error(
                f"AIService.stream_chat unexpected failure: {exc}",
                exc_info=True,
            )
            raise ProviderExecutionException(
                f"AIService failed to stream chat via [{self._provider_name}]: {exc}"
            ) from exc

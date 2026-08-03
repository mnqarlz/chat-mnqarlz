import asyncio
from typing import AsyncGenerator, List, Union, Any, Dict
from backend.app.models.chat import ChatMessage
from backend.app.providers.base import BaseAIProvider
from backend.app.config.logging import logger


class MockProvider(BaseAIProvider):
    """
    Mock AI Provider used during Phase 1 prototype testing.
    Simulates real-world network latency (300ms–500ms) to ensure frontend
    loading states and typing indicators are thoroughly verified.
    """

    def __init__(self, mock_response: str = "Hello from ChatPTP Prototype") -> None:
        self._mock_response = mock_response

    async def chat(
        self,
        messages: Union[List[ChatMessage], List[Dict[str, Any]], str],
        **kwargs: Any
    ) -> str:
        logger.info("Executing MockProvider.chat with simulated latency")
        # Simulate realistic network/inference latency (~400ms)
        await asyncio.sleep(0.4)
        return self._mock_response

    async def stream(
        self,
        messages: Union[List[ChatMessage], List[Dict[str, Any]], str],
        **kwargs: Any
    ) -> AsyncGenerator[str, None]:
        logger.info("Executing MockProvider.stream with simulated token chunks")
        tokens = self._mock_response.split(" ")
        for i, token in enumerate(tokens):
            await asyncio.sleep(0.1)
            yield token + (" " if i < len(tokens) - 1 else "")

    async def embeddings(
        self,
        text: Union[str, List[str]],
        **kwargs: Any
    ) -> Union[List[float], List[List[float]]]:
        logger.info("Executing MockProvider.embeddings placeholder")
        await asyncio.sleep(0.1)
        # Mock 1536-dimensional embedding vector placeholder
        mock_vec = [0.01 * (i % 10) for i in range(1536)]
        if isinstance(text, list):
            return [mock_vec for _ in text]
        return mock_vec

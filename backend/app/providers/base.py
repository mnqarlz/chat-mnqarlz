from abc import ABC, abstractmethod
from typing import AsyncGenerator, List, Union, Any, Dict
from backend.app.models.chat import ChatMessage


class BaseAIProvider(ABC):
    """
    Abstract Base Class defining the contract for all AI Model Providers.
    Future providers (e.g. Qwen, Enterprise RAG Router) must implement this interface.
    """

    @abstractmethod
    async def chat(
        self,
        messages: Union[List[ChatMessage], List[Dict[str, Any]], str],
        **kwargs: Any
    ) -> str:
        """
        Executes a synchronous/complete chat completion.

        :param messages: List of ChatMessage objects, list of message dicts, or raw prompt string.
        :param kwargs: Additional model hyper-parameters (temperature, max_tokens, etc.).
        :return: Completed string response from model.
        """
        pass

    @abstractmethod
    async def stream(
        self,
        messages: Union[List[ChatMessage], List[Dict[str, Any]], str],
        **kwargs: Any
    ) -> AsyncGenerator[str, None]:
        """
        Streams chat completion tokens asynchronously.

        :param messages: List of ChatMessage objects, list of message dicts, or raw prompt string.
        :param kwargs: Additional model hyper-parameters.
        :return: Async generator yielding response chunks.
        """
        pass

    @abstractmethod
    async def embeddings(
        self,
        text: Union[str, List[str]],
        **kwargs: Any
    ) -> Union[List[float], List[List[float]]]:
        """
        Generates vector embeddings for input text or list of texts.

        :param text: Input string or list of strings.
        :param kwargs: Additional embedding parameters.
        :return: Vector embedding list or list of vectors.
        """
        pass

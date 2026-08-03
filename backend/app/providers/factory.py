from typing import Dict, Type
from backend.app.providers.base import BaseAIProvider
from backend.app.providers.mock.provider import MockProvider
from backend.app.providers.qwen.provider import QwenProvider
from backend.app.config.constants import PROVIDER_MOCK, PROVIDER_QWEN
# pyrefly: ignore [missing-import]
from backend.app.core.exceptions import ProviderUnavailableException
from backend.app.config.logging import logger


class ProviderFactory:
    """
    Factory pattern for instantiating AI Providers.

    Registered providers:
      - 'mock'  : MockProvider  (Phase 1 prototype)
      - 'qwen'  : QwenProvider  (Phase 2A – local Qwen via Ollama/vLLM)

    Registering a new provider requires only adding an entry to _registry.
    No application code or router changes are necessary when switching providers.
    """

    _registry: Dict[str, Type[BaseAIProvider]] = {
        PROVIDER_MOCK: MockProvider,
        PROVIDER_QWEN: QwenProvider,
    }

    @classmethod
    def register_provider(cls, name: str, provider_cls: Type[BaseAIProvider]) -> None:
        """Dynamically register a new AI provider at runtime."""
        cls._registry[name.lower()] = provider_cls
        logger.info(f"Registered AI Provider: {name}")

    @classmethod
    def get_provider(cls, provider_name: str = PROVIDER_MOCK) -> BaseAIProvider:
        """
        Retrieves an instance of the requested AI provider.

        :param provider_name: Name identifier of the provider (default: 'mock').
        :return: BaseAIProvider instance.
        :raises ProviderUnavailableException: If provider is unregistered.
        """
        provider_key = provider_name.lower()
        if provider_key not in cls._registry:
            logger.error(f"Requested provider '{provider_name}' is not registered.")
            raise ProviderUnavailableException(
                f"AI Provider '{provider_name}' is not registered or unavailable."
            )

        provider_cls = cls._registry[provider_key]
        logger.debug(f"ProviderFactory resolved '{provider_key}' → {provider_cls.__name__}")
        return provider_cls()

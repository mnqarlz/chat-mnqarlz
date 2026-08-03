"""
ChatPTP Enterprise AI Platform
QwenProvider – Phase 2A

Connects to a locally hosted Qwen model through an OpenAI-compatible API.

Supports multiple deployment backends, selectable via environment variable:

  QWEN_BACKEND=ollama   → uses OLLAMA_BASE_URL  (default)
  QWEN_BACKEND=vllm     → uses VLLM_BASE_URL
  QWEN_BACKEND=custom   → uses QWEN_CUSTOM_BASE_URL

This design means switching between Ollama, vLLM, or any future on-premises
deployment requires only a configuration change — no code modifications.

If the company later provides a dedicated enterprise gateway, set:
  QWEN_BACKEND=custom
  QWEN_CUSTOM_BASE_URL=https://ai-gateway.company.internal

Environment Variables
---------------------
QWEN_BACKEND          : Backend runtime selector (ollama | vllm | custom).
                        Default: ollama
OLLAMA_BASE_URL       : Ollama server base URL.
                        Default: http://localhost:11434
VLLM_BASE_URL         : vLLM server base URL.
                        Default: http://localhost:8000
QWEN_CUSTOM_BASE_URL  : Any custom OpenAI-compatible endpoint.
                        Default: (none)
QWEN_MODEL_NAME       : Model identifier string sent to the endpoint.
                        Default: qwen2.5
QWEN_TIMEOUT_SECONDS  : Request timeout in seconds.
                        Default: 120
"""

import json
import os
from typing import Any, AsyncGenerator, Dict, List, Union

# pyrefly: ignore [missing-import]
import httpx

from backend.app.config.settings import settings
from backend.app.config.logging import logger
from backend.app.core.exceptions import ProviderExecutionException
from backend.app.models.chat import ChatMessage
from backend.app.providers.base import BaseAIProvider


# ---------------------------------------------------------------------------
# Endpoint Resolution
# ---------------------------------------------------------------------------

def _resolve_base_url() -> str:
    """
    Resolves the active inference backend base URL from environment variables.

    Priority:
      1. QWEN_BACKEND=custom  → QWEN_CUSTOM_BASE_URL
      2. QWEN_BACKEND=vllm    → VLLM_BASE_URL
      3. QWEN_BACKEND=ollama  → OLLAMA_BASE_URL (default)

    Raises:
        ValueError: If QWEN_BACKEND=custom but QWEN_CUSTOM_BASE_URL is unset.
    """
    backend = os.getenv("QWEN_BACKEND", "ollama").lower().strip()

    if backend == "custom":
        custom_url = os.getenv("QWEN_CUSTOM_BASE_URL", "").strip()
        if not custom_url:
            raise ValueError(
                "QWEN_BACKEND is set to 'custom' but QWEN_CUSTOM_BASE_URL "
                "is not defined. Set QWEN_CUSTOM_BASE_URL to your enterprise "
                "Qwen gateway URL."
            )
        logger.info(f"QwenProvider using custom enterprise endpoint: {custom_url}")
        return custom_url

    if backend == "vllm":
        url = settings.VLLM_BASE_URL.rstrip("/")
        logger.info(f"QwenProvider using vLLM endpoint: {url}")
        return url

    # Default: Ollama
    url = settings.OLLAMA_BASE_URL.rstrip("/")
    logger.info(f"QwenProvider using Ollama endpoint: {url}")
    return url


def _build_chat_endpoint(base_url: str) -> str:
    """Constructs the OpenAI-compatible chat completions endpoint URL."""
    return f"{base_url}/v1/chat/completions"


# ---------------------------------------------------------------------------
# Message Normalisation
# ---------------------------------------------------------------------------

def _normalize_messages(
    messages: Union[List[ChatMessage], List[Dict[str, Any]], str]
) -> List[Dict[str, str]]:
    """
    Normalises diverse input formats into the OpenAI message list format.

    Supports:
    - List[ChatMessage] Pydantic models
    - List[Dict] already-formatted dicts
    - Raw string prompt (wrapped as a user message)

    The system prompt for ChatPTP is automatically prepended if not already
    present in the message list.
    """
    from backend.app.config.constants import DEFAULT_SYSTEM_PROMPT

    if isinstance(messages, str):
        return [
            {"role": "system", "content": DEFAULT_SYSTEM_PROMPT},
            {"role": "user", "content": messages},
        ]

    normalized: List[Dict[str, str]] = []
    has_system = False

    for msg in messages:
        if isinstance(msg, ChatMessage):
            normalized.append({"role": msg.role, "content": msg.content})
            if msg.role == "system":
                has_system = True
        elif isinstance(msg, dict):
            normalized.append({"role": msg.get("role", "user"), "content": msg.get("content", "")})
            if msg.get("role") == "system":
                has_system = True

    # Prepend system prompt if not already present
    if not has_system and normalized:
        normalized.insert(0, {"role": "system", "content": DEFAULT_SYSTEM_PROMPT})

    return normalized


# ---------------------------------------------------------------------------
# QwenProvider
# ---------------------------------------------------------------------------

class QwenProvider(BaseAIProvider):
    """
    AI Provider for locally hosted Qwen models via an OpenAI-compatible API.

    Compatible with:
    - Ollama  (QWEN_BACKEND=ollama,  default)
    - vLLM    (QWEN_BACKEND=vllm)
    - Custom enterprise gateway  (QWEN_BACKEND=custom + QWEN_CUSTOM_BASE_URL)

    Switching between backends requires only environment variable changes.
    No code modifications are necessary when a new deployment endpoint is
    provided by the company.
    """

    def __init__(self) -> None:
        self._model: str = settings.QWEN_MODEL_NAME
        self._base_url: str = _resolve_base_url()
        self._chat_url: str = _build_chat_endpoint(self._base_url)
        self._timeout: float = float(os.getenv("QWEN_TIMEOUT_SECONDS", "120"))

        logger.info(
            f"QwenProvider initialised | model={self._model} | "
            f"endpoint={self._chat_url} | timeout={self._timeout}s"
        )

    # ------------------------------------------------------------------
    # chat() – Single Completion
    # ------------------------------------------------------------------

    async def chat(
        self,
        messages: Union[List[ChatMessage], List[Dict[str, Any]], str],
        **kwargs: Any,
    ) -> str:
        """
        Sends a chat completion request and returns the complete response.

        :param messages: Conversation messages in any supported format.
        :param kwargs:   Optional overrides: temperature, max_tokens, etc.
        :return:         Model response string.
        :raises ProviderExecutionException: On network failure or model error.
        """
        normalized = _normalize_messages(messages)

        payload: Dict[str, Any] = {
            "model": self._model,
            "messages": normalized,
            "stream": False,
            "temperature": kwargs.get("temperature", 0.7),
            "max_tokens": kwargs.get("max_tokens", 2048),
        }

        logger.info(
            f"QwenProvider.chat → {self._chat_url} | "
            f"model={self._model} | messages={len(normalized)}"
        )

        try:
            async with httpx.AsyncClient(timeout=self._timeout) as client:
                response = await client.post(self._chat_url, json=payload)
                response.raise_for_status()

            data = response.json()
            content: str = data["choices"][0]["message"]["content"]
            logger.info(f"QwenProvider.chat completed | tokens={data.get('usage', {})}")
            return content

        except httpx.ConnectError as exc:
            raise ProviderExecutionException(
                f"QwenProvider cannot reach inference endpoint [{self._chat_url}]. "
                f"Ensure Ollama/vLLM is running. Details: {exc}"
            ) from exc
        except httpx.TimeoutException as exc:
            raise ProviderExecutionException(
                f"QwenProvider request timed out after {self._timeout}s. "
                f"The model may still be loading. Details: {exc}"
            ) from exc
        except httpx.HTTPStatusError as exc:
            raise ProviderExecutionException(
                f"QwenProvider received HTTP {exc.response.status_code} from "
                f"inference endpoint. Details: {exc.response.text}"
            ) from exc
        except (KeyError, IndexError) as exc:
            raise ProviderExecutionException(
                f"QwenProvider received unexpected response structure: {exc}"
            ) from exc
        except Exception as exc:
            raise ProviderExecutionException(
                f"QwenProvider unexpected failure in chat(): {exc}"
            ) from exc

    # ------------------------------------------------------------------
    # stream() – Streaming Completion (Server-Sent Events)
    # ------------------------------------------------------------------

    async def stream(
        self,
        messages: Union[List[ChatMessage], List[Dict[str, Any]], str],
        **kwargs: Any,
    ) -> AsyncGenerator[str, None]:
        """
        Streams chat completion tokens as they are generated.

        Consumes the OpenAI-compatible SSE (Server-Sent Events) stream
        from Ollama or vLLM and yields individual content delta strings.

        :param messages: Conversation messages in any supported format.
        :param kwargs:   Optional overrides: temperature, max_tokens, etc.
        :return:         Async generator yielding response token chunks.
        :raises ProviderExecutionException: On network failure or model error.
        """
        normalized = _normalize_messages(messages)

        payload: Dict[str, Any] = {
            "model": self._model,
            "messages": normalized,
            "stream": True,
            "temperature": kwargs.get("temperature", 0.7),
            "max_tokens": kwargs.get("max_tokens", 2048),
        }

        logger.info(
            f"QwenProvider.stream → {self._chat_url} | "
            f"model={self._model} | messages={len(normalized)}"
        )

        try:
            async with httpx.AsyncClient(timeout=self._timeout) as client:
                async with client.stream("POST", self._chat_url, json=payload) as response:
                    response.raise_for_status()
                    async for line in response.aiter_lines():
                        if not line or not line.startswith("data: "):
                            continue
                        raw = line[len("data: "):].strip()
                        if raw == "[DONE]":
                            break
                        try:
                            chunk = json.loads(raw)
                            delta = chunk["choices"][0].get("delta", {})
                            content_chunk = delta.get("content", "")
                            if content_chunk:
                                yield content_chunk
                        except (json.JSONDecodeError, KeyError, IndexError):
                            # Skip malformed SSE chunks gracefully
                            continue

        except httpx.ConnectError as exc:
            raise ProviderExecutionException(
                f"QwenProvider stream cannot reach endpoint [{self._chat_url}]: {exc}"
            ) from exc
        except httpx.TimeoutException as exc:
            raise ProviderExecutionException(
                f"QwenProvider stream timed out after {self._timeout}s: {exc}"
            ) from exc
        except httpx.HTTPStatusError as exc:
            raise ProviderExecutionException(
                f"QwenProvider stream received HTTP {exc.response.status_code}: "
                f"{exc.response.text}"
            ) from exc
        except Exception as exc:
            raise ProviderExecutionException(
                f"QwenProvider unexpected failure in stream(): {exc}"
            ) from exc

    # ------------------------------------------------------------------
    # embeddings() – Placeholder (Phase 2A)
    # ------------------------------------------------------------------

    async def embeddings(
        self,
        text: Union[str, List[str]],
        **kwargs: Any,
    ) -> Union[List[float], List[List[float]]]:
        """
        Embedding generation placeholder for Phase 2A.

        Returns an empty vector. This method will be fully implemented
        in Phase 3 (Enterprise RAG) when ChromaDB integration is introduced.

        Note: Returns an empty list intentionally — does NOT raise
        NotImplementedError to avoid breaking the provider contract.

        :param text: Input string or list of strings.
        :return:     Empty embedding vector(s) — placeholder.
        """
        logger.info(
            "QwenProvider.embeddings called (Phase 2A placeholder — "
            "returns empty vectors until Phase 3 RAG integration)"
        )
        if isinstance(text, list):
            return [[] for _ in text]
        return []

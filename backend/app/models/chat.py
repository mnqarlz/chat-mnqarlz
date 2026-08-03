from datetime import datetime, timezone
from typing import Any, Dict, List, Optional
import uuid
# pyrefly: ignore [missing-import]
from pydantic import BaseModel, Field


def generate_uuid() -> str:
    return str(uuid.uuid4())


def generate_timestamp() -> str:
    return datetime.now(timezone.utc).isoformat()


class ChatMessage(BaseModel):
    """
    Represents an individual chat message in the conversation thread.
    Metadata field is designed to generically support future extensions such as
    citations, confidence scores, latency, provider info, routing details, and tool calls.
    """
    id: str = Field(default_factory=generate_uuid, description="Unique message ID")
    role: str = Field(..., description="Message sender role: 'user', 'assistant', or 'system'")
    content: str = Field(..., description="Text content of the message")
    timestamp: str = Field(default_factory=generate_timestamp, description="ISO-8601 UTC timestamp")
    metadata: Optional[Dict[str, Any]] = Field(
        default=None,
        description="Extensible metadata dictionary for future RAG, citations, memory, and metrics"
    )


class ChatRequest(BaseModel):
    """
    API payload for sending a chat message.
    """
    message: str = Field(..., min_length=1, description="User prompt message")
    conversation_id: Optional[str] = Field(
        default=None,
        description="Optional conversation thread identifier for persistent sessions"
    )


class ChatResponse(BaseModel):
    """
    API response model returning AI response and metadata.
    """
    response: str = Field(..., description="Generated reply from the AI provider")
    conversation_id: str = Field(..., description="Active conversation thread ID")
    provider: str = Field(..., description="Name of the executing AI provider")
    timestamp: str = Field(default_factory=generate_timestamp, description="ISO-8601 UTC timestamp")

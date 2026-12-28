
from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class ChatRequest(BaseModel):
    question: str = Field(min_length=1, max_length=5000)
    conversation_id: int | None = None


class ChatResponse(BaseModel):
    answer: str
    sources: list[dict]
    conversation_id: int
    title: str


class DocumentResponse(BaseModel):
    document_id: str
    filename: str
    total_chunks: int


class ChatConversationSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    created_at: datetime
    updated_at: datetime


class ChatMessageResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    role: str
    content: str
    sources: list[dict]
    created_at: datetime


class ChatConversationResponse(ChatConversationSummary):
    messages: list[ChatMessageResponse]

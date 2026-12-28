from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.chat_history import ChatConversation, ChatMessage


def list_user_conversations(db: Session, user_id: int) -> list[ChatConversation]:
    statement = (
        select(ChatConversation)
        .where(ChatConversation.user_id == user_id)
        .order_by(ChatConversation.updated_at.desc(), ChatConversation.id.desc())
    )
    return list(db.scalars(statement).all())


def get_user_conversation(
    db: Session,
    user_id: int,
    conversation_id: int,
) -> ChatConversation | None:
    statement = select(ChatConversation).where(
        ChatConversation.id == conversation_id,
        ChatConversation.user_id == user_id,
    )
    return db.scalar(statement)


def delete_user_conversation(
    db: Session,
    user_id: int,
    conversation_id: int,
) -> bool:
    conversation = get_user_conversation(db, user_id, conversation_id)
    if conversation is None:
        return False

    db.delete(conversation)
    db.commit()
    return True


def save_chat_exchange(
    db: Session,
    user_id: int,
    question: str,
    answer: str,
    sources: list[dict],
    conversation: ChatConversation | None = None,
) -> ChatConversation:
    if conversation is None:
        normalized_question = " ".join(question.split())
        title = normalized_question[:117]
        if len(normalized_question) > 117:
            title += "..."
        conversation = ChatConversation(user_id=user_id, title=title)
        db.add(conversation)
        db.flush()

    db.add_all(
        [
            ChatMessage(
                conversation_id=conversation.id,
                role="user",
                content=question,
            ),
            ChatMessage(
                conversation_id=conversation.id,
                role="assistant",
                content=answer,
                sources=sources,
            ),
        ]
    )
    conversation.updated_at = func.now()
    db.commit()
    db.refresh(conversation)
    return conversation

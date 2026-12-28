
import logging
import os
import tempfile

from fastapi import (
    APIRouter,
    UploadFile,
    File,
    Depends,
    HTTPException,
    Response,
    status,
)
from sqlalchemy.orm import Session

from app.database import get_db
from app.repositories.chat_history_repository import (
    delete_user_conversation,
    get_user_conversation,
    list_user_conversations,
    save_chat_exchange,
)
from starlette.concurrency import run_in_threadpool

from app.schemas.rag import (
    ChatConversationResponse,
    ChatConversationSummary,
    ChatRequest,
    ChatResponse,
)
from app.services.rag_service import rag_service

from app.controllers.auth import get_authenticated_user


logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/api/rag",
    tags=["RAG"]
)

MAX_UPLOAD_SIZE = int(
    os.getenv("MAX_UPLOAD_SIZE", 10485760)
)


# ----------------------------------
# Upload document
# ----------------------------------

@router.post("/upload")
async def upload_document(
    file: UploadFile = File(...),
    current_user=Depends(get_authenticated_user)
):

    filename = file.filename or ""
    extension = filename.lower().rsplit(".", 1)[-1]

    if extension not in ["pdf", "docx"]:
        raise HTTPException(
            status_code=400,
            detail="Only PDF and DOCX files are allowed"
        )

    content = await file.read()

    if not content:
        raise HTTPException(
            status_code=400,
            detail="Empty file"
        )

    if len(content) > MAX_UPLOAD_SIZE:
        raise HTTPException(
            status_code=413,
            detail="File size exceeds 10 MB limit"
        )

    # Basic file signature validation
    if extension == "pdf" and not content.startswith(b"%PDF-"):
        raise HTTPException(
            status_code=400,
            detail="Invalid PDF file"
        )

    if extension == "docx" and not content.startswith(b"PK"):
        raise HTTPException(
            status_code=400,
            detail="Invalid DOCX file"
        )

    temp_path = None

    try:

        with tempfile.NamedTemporaryFile(
            delete=False,
            suffix=f".{extension}"
        ) as temp_file:

            temp_file.write(content)
            temp_path = temp_file.name

        result = await run_in_threadpool(
            rag_service.process_document,
            temp_path,
            os.path.basename(filename),
            current_user.id
        )

        return {
            "message": "Document uploaded successfully",
            **result
        }

    except ValueError as e:

        raise HTTPException(
            status_code=400,
            detail=str(e)
        )

    except Exception as e:

        raise HTTPException(
            status_code=500,
            detail="Document processing failed"
        )

    finally:

        if temp_path and os.path.exists(temp_path):
            os.remove(temp_path)


# ----------------------------------
# Chat endpoint
# ----------------------------------

@router.post("/chat", response_model=ChatResponse)
async def chat(
    request: ChatRequest,
    current_user=Depends(get_authenticated_user),
    db: Session = Depends(get_db),
):

    conversation = None
    if request.conversation_id is not None:
        conversation = get_user_conversation(
            db,
            current_user.id,
            request.conversation_id,
        )
        if conversation is None:
            raise HTTPException(
                status_code=404,
                detail="Conversation not found",
            )

    try:
        result = await run_in_threadpool(
            rag_service.chat,
            request.question,
            current_user.id
        )

        conversation = save_chat_exchange(
            db,
            current_user.id,
            request.question,
            result["answer"],
            result["sources"],
            conversation,
        )

        return {
            **result,
            "conversation_id": conversation.id,
            "title": conversation.title,
        }

    except Exception:
        logger.exception("RAG chat processing failed")

        raise HTTPException(
            status_code=500,
            detail="Chat processing failed"
        )


@router.get(
    "/conversations",
    response_model=list[ChatConversationSummary],
)
def get_chat_conversations(
    current_user=Depends(get_authenticated_user),
    db: Session = Depends(get_db),
):
    return list_user_conversations(db, current_user.id)


@router.get(
    "/conversations/{conversation_id}",
    response_model=ChatConversationResponse,
)
def get_chat_conversation(
    conversation_id: int,
    current_user=Depends(get_authenticated_user),
    db: Session = Depends(get_db),
):
    conversation = get_user_conversation(
        db,
        current_user.id,
        conversation_id,
    )
    if conversation is None:
        raise HTTPException(
            status_code=404,
            detail="Conversation not found",
        )
    return conversation


@router.delete(
    "/conversations/{conversation_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
def delete_chat_conversation(
    conversation_id: int,
    current_user=Depends(get_authenticated_user),
    db: Session = Depends(get_db),
):
    deleted = delete_user_conversation(
        db,
        current_user.id,
        conversation_id,
    )
    if not deleted:
        raise HTTPException(
            status_code=404,
            detail="Conversation not found",
        )
    return Response(status_code=status.HTTP_204_NO_CONTENT)


# ----------------------------------
# List user's documents
# ----------------------------------

@router.get("/documents")
async def get_documents(
    current_user=Depends(get_authenticated_user)
):

    result = await run_in_threadpool(
        rag_service.vector_store.get,
        where={"user_id": str(current_user.id)},
        include=["metadatas"]
    )

    documents = {}

    for metadata in result["metadatas"]:

        document_id = metadata["document_id"]

        if document_id not in documents:

            documents[document_id] = {
                "document_id": document_id,
                "filename": metadata["filename"]
            }

    return {
        "documents": list(documents.values())
    }


# ----------------------------------
# Delete user's document
# ----------------------------------

@router.delete("/documents/{document_id}")
async def delete_document(
    document_id: str,
    current_user=Depends(get_authenticated_user)
):

    existing = await run_in_threadpool(
        rag_service.vector_store.get,
        where={
            "$and": [
                {"user_id": str(current_user.id)},
                {"document_id": document_id}
            ]
        },
        include=["metadatas"]
    )

    if not existing["ids"]:

        raise HTTPException(
            status_code=404,
            detail="Document not found"
        )

    await run_in_threadpool(
        rag_service.delete_document,
        document_id,
        current_user.id
    )

    return {
        "message": "Document deleted successfully"
    }

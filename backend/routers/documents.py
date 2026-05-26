from fastapi import APIRouter, Depends, HTTPException
from auth_utils import get_current_user

router = APIRouter()


@router.get("/")
async def list_documents(user: dict = Depends(get_current_user)):
    docs = user.get("documents", [])
    return {"documents": docs, "total": len(docs)}


@router.get("/{doc_id}")
async def get_document(doc_id: str, user: dict = Depends(get_current_user)):
    doc = next((d for d in user.get("documents", []) if d["id"] == doc_id), None)
    if not doc:
        raise HTTPException(404, "文书未找到")
    return doc

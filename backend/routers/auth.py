from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
import auth_utils
import logging

router = APIRouter()
logger = logging.getLogger(__name__)


class RegisterRequest(BaseModel):
    email: str
    password: str
    name: str


class LoginRequest(BaseModel):
    email: str
    password: str


@router.post("/register")
async def register(req: RegisterRequest):
    if len(req.password) < 8:
        raise HTTPException(400, "密码至少8位")
    if not req.name.strip():
        raise HTTPException(400, "请输入姓名")
    try:
        user = auth_utils.create_user(req.email.lower().strip(), req.password, req.name.strip())
        token = auth_utils.create_token(user["email"])
        return {
            "token": token,
            "user": {
                "id": user["id"],
                "email": user["email"],
                "name": user["name"],
                "is_pro": user["is_pro"],
            },
        }
    except ValueError as e:
        raise HTTPException(409, str(e))


@router.post("/login")
async def login(req: LoginRequest):
    user = auth_utils.get_user_by_email(req.email.lower().strip())
    if not user or not auth_utils.verify_password(req.password, user["password_hash"]):
        raise HTTPException(401, "邮箱或密码错误")
    token = auth_utils.create_token(user["email"])
    return {
        "token": token,
        "user": {
            "id": user["id"],
            "email": user["email"],
            "name": user["name"],
            "is_pro": user["is_pro"],
        },
    }


@router.get("/me")
async def me(user: dict = Depends(auth_utils.get_current_user)):
    return {
        "id": user["id"],
        "email": user["email"],
        "name": user["name"],
        "is_pro": user["is_pro"],
        "generations_this_month": user.get("generations_this_month", 0),
        "free_limit": 3,
    }

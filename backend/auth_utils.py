from datetime import datetime, timedelta
from typing import Optional
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
import jwt
import bcrypt
from config import settings

security = HTTPBearer(auto_error=False)

# In-memory store — replace with Supabase/PostgreSQL for production
_users: dict = {}


def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()


def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode(), hashed.encode())


def create_token(email: str) -> str:
    expire = datetime.utcnow() + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    return jwt.encode(
        {"sub": email, "exp": expire},
        settings.SECRET_KEY,
        algorithm=settings.ALGORITHM,
    )


def decode_token(token: str) -> Optional[str]:
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        return payload.get("sub")
    except jwt.ExpiredSignatureError:
        return None
    except jwt.InvalidTokenError:
        return None


def get_user_by_email(email: str) -> Optional[dict]:
    return _users.get(email)


def get_all_users() -> dict:
    return _users


def create_user(email: str, password: str, name: str) -> dict:
    if email in _users:
        raise ValueError("该邮箱已注册")
    user = {
        "id": f"user_{len(_users) + 1}",
        "email": email,
        "name": name,
        "password_hash": hash_password(password),
        "is_pro": False,
        "generations_this_month": 0,
        "month_key": datetime.utcnow().strftime("%Y-%m"),
        "documents": [],
        "stripe_customer_id": None,
        "stripe_subscription_id": None,
        "created_at": datetime.utcnow().isoformat(),
    }
    _users[email] = user
    return user


def update_user(email: str, **kwargs) -> Optional[dict]:
    if email not in _users:
        return None
    _users[email].update(kwargs)
    return _users[email]


def increment_generation(email: str) -> bool:
    """Returns False if the free limit has been reached."""
    user = _users.get(email)
    if not user:
        return True

    current_month = datetime.utcnow().strftime("%Y-%m")
    if user.get("month_key") != current_month:
        user["generations_this_month"] = 0
        user["month_key"] = current_month

    if (
        not user.get("is_pro")
        and user.get("generations_this_month", 0) >= settings.FREE_GENERATIONS_PER_MONTH
    ):
        return False

    user["generations_this_month"] = user.get("generations_this_month", 0) + 1
    return True


def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security),
) -> dict:
    if not credentials:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="未登录")
    email = decode_token(credentials.credentials)
    if not email:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="登录已过期，请重新登录")
    user = get_user_by_email(email)
    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="用户不存在")
    return user


def get_optional_user(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(security),
) -> Optional[dict]:
    if not credentials:
        return None
    email = decode_token(credentials.credentials)
    if not email:
        return None
    return get_user_by_email(email)

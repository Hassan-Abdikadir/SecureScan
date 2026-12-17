from datetime import datetime, timezone
import uuid
from fastapi import APIRouter, Depends, Header, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.core.security import create_access_token, decode_access_token, hash_password, verify_password
from app.db.database import get_db
from app.db.models import UserRecord

router = APIRouter(prefix="/auth", tags=["auth"])


class LoginRequest(BaseModel):
    email: str = Field(..., min_length=4, max_length=255)
    password: str = Field(..., min_length=6, max_length=128)


class RegisterRequest(BaseModel):
    email: str = Field(..., min_length=4, max_length=255)
    full_name: str = Field(..., min_length=2, max_length=120)
    password: str = Field(..., min_length=6, max_length=128)
    role: str = Field(default="analyst")


class UserProfile(BaseModel):
    id: str
    email: str
    full_name: str
    role: str


class AuthResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserProfile


def seed_default_admin(db: Session) -> None:
    existing = db.query(UserRecord).filter(UserRecord.email == "admin@securescan.local").first()
    if not existing:
        admin = UserRecord(
            id=str(uuid.uuid4()),
            email="admin@securescan.local",
            full_name="Hassan Abdikadir",
            role="admin",
            password_hash=hash_password("SecureScan@2026"),
            created_at=datetime.now(timezone.utc),
        )
        db.add(admin)
        db.commit()


@router.post("/login", response_model=AuthResponse)
def login(payload: LoginRequest, db: Session = Depends(get_db)) -> AuthResponse:
    email = payload.email.strip().lower()
    user = db.query(UserRecord).filter(UserRecord.email == email).first()
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )
    token = create_access_token(user.email, user.role, user.full_name)
    return AuthResponse(
        access_token=token,
        user=UserProfile(id=user.id, email=user.email, full_name=user.full_name, role=user.role),
    )


@router.post("/register", response_model=AuthResponse, status_code=status.HTTP_201_CREATED)
def register(payload: RegisterRequest, db: Session = Depends(get_db)) -> AuthResponse:
    email = payload.email.strip().lower()
    if db.query(UserRecord).filter(UserRecord.email == email).first():
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists.",
        )
    safe_role = "analyst" if payload.role not in {"admin", "analyst"} else payload.role
    user = UserRecord(
        id=str(uuid.uuid4()),
        email=email,
        full_name=payload.full_name.strip(),
        role=safe_role,
        password_hash=hash_password(payload.password),
        created_at=datetime.now(timezone.utc),
    )
    db.add(user)
    db.commit()
    token = create_access_token(user.email, user.role, user.full_name)
    return AuthResponse(
        access_token=token,
        user=UserProfile(id=user.id, email=user.email, full_name=user.full_name, role=user.role),
    )


@router.get("/me", response_model=UserProfile)
def me(
    authorization: str | None = Header(default=None),
    db: Session = Depends(get_db),
) -> UserProfile:
    if not authorization or not authorization.lower().startswith("bearer "):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Missing bearer token.")
    token = authorization.split(" ", 1)[1].strip()
    claims = decode_access_token(token)
    if not claims:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid or expired token.")
    user = db.query(UserRecord).filter(UserRecord.email == claims["sub"]).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="User not found.")
    return UserProfile(id=user.id, email=user.email, full_name=user.full_name, role=user.role)

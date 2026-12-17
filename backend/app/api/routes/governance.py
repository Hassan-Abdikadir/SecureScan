from datetime import datetime, timezone
import hashlib
import secrets
import uuid
from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, Field
from sqlalchemy import desc
from sqlalchemy.orm import Session

from app.db.audit import record_audit
from app.db.database import get_db
from app.db.models import ApiKeyRecord, AuditLogRecord

router = APIRouter(prefix="/governance", tags=["governance"])


class ApiKeyCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=120)


class ApiKeyItem(BaseModel):
    id: str
    name: str
    key_prefix: str
    created_by: str
    created_at: datetime


class ApiKeyCreatedResponse(ApiKeyItem):
    plaintext_key: str


class AuditLogItem(BaseModel):
    id: str
    actor: str
    action: str
    target: str
    detail: str
    created_at: datetime


@router.get("/api-keys", response_model=list[ApiKeyItem])
def list_api_keys(db: Session = Depends(get_db)) -> list[ApiKeyItem]:
    rows = db.query(ApiKeyRecord).order_by(desc(ApiKeyRecord.created_at)).all()
    return [
        ApiKeyItem(
            id=r.id,
            name=r.name,
            key_prefix=r.key_prefix,
            created_by=r.created_by,
            created_at=r.created_at,
        )
        for r in rows
    ]


@router.post("/api-keys", response_model=ApiKeyCreatedResponse, status_code=status.HTTP_201_CREATED)
def create_api_key(payload: ApiKeyCreate, db: Session = Depends(get_db)) -> ApiKeyCreatedResponse:
    raw_secret = f"ss_live_{secrets.token_urlsafe(28)}"
    key_hash = hashlib.sha256(raw_secret.encode("utf-8")).hexdigest()
    prefix = raw_secret[:14] + "..."

    rec = ApiKeyRecord(
        id=str(uuid.uuid4()),
        name=payload.name.strip(),
        key_prefix=prefix,
        key_hash=key_hash,
        created_by="admin@securescan.local",
        created_at=datetime.now(timezone.utc),
    )
    db.add(rec)
    db.commit()
    db.refresh(rec)

    record_audit(
        db,
        action="API_KEY_CREATED",
        target=rec.name,
        detail=f"Issued scoped API key {rec.key_prefix}",
    )

    return ApiKeyCreatedResponse(
        id=rec.id,
        name=rec.name,
        key_prefix=rec.key_prefix,
        created_by=rec.created_by,
        created_at=rec.created_at,
        plaintext_key=raw_secret,
    )


@router.delete("/api-keys/{key_id}", status_code=status.HTTP_204_NO_CONTENT)
def revoke_api_key(key_id: str, db: Session = Depends(get_db)) -> None:
    rec = db.query(ApiKeyRecord).filter(ApiKeyRecord.id == key_id).first()
    if not rec:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="API key not found.")
    name = rec.name
    db.delete(rec)
    db.commit()
    record_audit(db, action="API_KEY_REVOKED", target=name, detail=f"Revoked API key {key_id}")


@router.get("/audit-logs", response_model=list[AuditLogItem])
def list_audit_logs(
    limit: int = Query(default=100, ge=1, le=500),
    db: Session = Depends(get_db),
) -> list[AuditLogItem]:
    rows = db.query(AuditLogRecord).order_by(desc(AuditLogRecord.created_at)).limit(limit).all()
    return [
        AuditLogItem(
            id=r.id,
            actor=r.actor,
            action=r.action,
            target=r.target,
            detail=r.detail,
            created_at=r.created_at,
        )
        for r in rows
    ]

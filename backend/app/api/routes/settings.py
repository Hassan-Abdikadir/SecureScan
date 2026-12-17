from datetime import datetime, timezone
from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.db.audit import record_audit
from app.db.database import get_db
from app.db.models import AppSettingsRecord
from app.services.alert_dispatcher import dispatch_webhook_alert

router = APIRouter(prefix="/settings", tags=["settings"])


class ScopeSettingsResponse(BaseModel):
    request_timeout_seconds: float
    allow_private_networks: bool
    authorized_domains: list[str]
    strict_allowlist_mode: bool
    webhook_url: str = ""
    updated_at: datetime


class ScopeSettingsUpdate(BaseModel):
    request_timeout_seconds: float = Field(default=10.0, ge=2.0, le=30.0)
    allow_private_networks: bool = False
    authorized_domains: list[str] = Field(default_factory=list)
    strict_allowlist_mode: bool = False
    webhook_url: str = Field(default="", max_length=2048)


def get_or_create_settings(db: Session) -> AppSettingsRecord:
    record = db.query(AppSettingsRecord).filter(AppSettingsRecord.id == 1).first()
    if not record:
        env = get_settings()
        record = AppSettingsRecord(
            id=1,
            request_timeout_seconds=env.request_timeout_seconds,
            allow_private_networks=env.allow_private_networks,
            authorized_domains_csv="",
            strict_allowlist_mode=False,
            updated_at=datetime.now(timezone.utc),
        )
        db.add(record)
        db.commit()
        db.refresh(record)
    return record


def _to_response(record: AppSettingsRecord) -> ScopeSettingsResponse:
    domains = [d.strip().lower() for d in record.authorized_domains_csv.split(",") if d.strip()]
    return ScopeSettingsResponse(
        request_timeout_seconds=record.request_timeout_seconds,
        allow_private_networks=record.allow_private_networks,
        authorized_domains=domains,
        strict_allowlist_mode=record.strict_allowlist_mode,
        webhook_url=record.webhook_url or "",
        updated_at=record.updated_at,
    )


@router.get("", response_model=ScopeSettingsResponse)
def read_settings(db: Session = Depends(get_db)) -> ScopeSettingsResponse:
    return _to_response(get_or_create_settings(db))


@router.put("", response_model=ScopeSettingsResponse)
def update_settings(
    payload: ScopeSettingsUpdate, db: Session = Depends(get_db)
) -> ScopeSettingsResponse:
    record = get_or_create_settings(db)
    cleaned_domains = sorted(
        {d.strip().lower().removeprefix("https://").removeprefix("http://").split("/")[0] for d in payload.authorized_domains if d.strip()}
    )
    record.request_timeout_seconds = payload.request_timeout_seconds
    record.allow_private_networks = payload.allow_private_networks
    record.authorized_domains_csv = ",".join(cleaned_domains)
    record.strict_allowlist_mode = payload.strict_allowlist_mode
    record.webhook_url = payload.webhook_url.strip()
    record.updated_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(record)
    record_audit(
        db,
        action="SETTINGS_UPDATED",
        target="defensive_scope",
        detail=f"strict_allowlist={record.strict_allowlist_mode}, allow_private={record.allow_private_networks}, timeout={record.request_timeout_seconds}s",
    )
    return _to_response(record)


@router.post("/test-webhook")
async def test_webhook(db: Session = Depends(get_db)) -> dict[str, object]:
    record = get_or_create_settings(db)
    ok, detail = await dispatch_webhook_alert(
        record.webhook_url,
        "SecureScan Webhook Test",
        "Your SecureScan defensive monitoring webhook is connected and ready for real-time alerts.",
    )
    return {"delivered": ok, "detail": detail}

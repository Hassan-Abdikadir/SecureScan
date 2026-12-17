from datetime import datetime, timezone
import uuid
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy import desc
from sqlalchemy.orm import Session

from app.api.routes.settings import get_or_create_settings
from app.db.database import get_db
from app.db.models import ScanRecord, WatchlistRecord
from app.schemas.scan import ScanRequest
from app.services.alert_dispatcher import dispatch_webhook_alert
from app.services.scanner import run_defensive_scan
from app.services.url_validator import UrlValidationError, validate_target_url

router = APIRouter(prefix="/watchlist", tags=["watchlist"])


class WatchlistCreate(BaseModel):
    target_url: str = Field(..., min_length=4, max_length=2048)
    interval_minutes: int = Field(default=60, ge=5, le=10080)
    min_score_threshold: int = Field(default=80, ge=0, le=100)
    authorized_confirmation: bool


class WatchlistItemResponse(BaseModel):
    id: str
    target_url: str
    hostname: str
    interval_minutes: int
    min_score_threshold: int
    last_score: int | None = None
    last_grade: str | None = None
    last_scan_id: str | None = None
    alert_status: str
    last_checked_at: datetime | None = None
    created_at: datetime


def _to_item(rec: WatchlistRecord) -> WatchlistItemResponse:
    return WatchlistItemResponse(
        id=rec.id,
        target_url=rec.target_url,
        hostname=rec.hostname,
        interval_minutes=rec.interval_minutes,
        min_score_threshold=rec.min_score_threshold,
        last_score=rec.last_score,
        last_grade=rec.last_grade,
        last_scan_id=rec.last_scan_id,
        alert_status=rec.alert_status,
        last_checked_at=rec.last_checked_at,
        created_at=rec.created_at,
    )


@router.get("", response_model=list[WatchlistItemResponse])
def list_watchlist(db: Session = Depends(get_db)) -> list[WatchlistItemResponse]:
    records = db.query(WatchlistRecord).order_by(desc(WatchlistRecord.created_at)).all()
    return [_to_item(r) for r in records]


@router.post("", response_model=WatchlistItemResponse, status_code=status.HTTP_201_CREATED)
def add_watchlist_target(
    payload: WatchlistCreate, db: Session = Depends(get_db)
) -> WatchlistItemResponse:
    if not payload.authorized_confirmation:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Authorization confirmation is required to monitor a target.",
        )
    scope_cfg = get_or_create_settings(db)
    try:
        validated = validate_target_url(
            payload.target_url, allow_private_override=scope_cfg.allow_private_networks
        )
    except UrlValidationError as exc:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=str(exc)) from exc

    rec = WatchlistRecord(
        id=str(uuid.uuid4()),
        target_url=validated.normalized_url,
        hostname=validated.hostname,
        interval_minutes=payload.interval_minutes,
        min_score_threshold=payload.min_score_threshold,
        alert_status="pending",
        created_at=datetime.now(timezone.utc),
    )
    db.add(rec)
    db.commit()
    db.refresh(rec)
    return _to_item(rec)


@router.post("/{target_id}/check-now", response_model=WatchlistItemResponse)
async def check_watchlist_target_now(
    target_id: str, db: Session = Depends(get_db)
) -> WatchlistItemResponse:
    rec = db.query(WatchlistRecord).filter(WatchlistRecord.id == target_id).first()
    if not rec:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Watchlist target not found.")

    scope_cfg = get_or_create_settings(db)
    allowed_domains = [
        d.strip().lower() for d in scope_cfg.authorized_domains_csv.split(",") if d.strip()
    ]

    try:
        report = await run_defensive_scan(
            ScanRequest(
                target_url=rec.target_url,
                authorized_confirmation=True,
                check_headers=True,
                check_ssl=True,
                check_api=False,
            ),
            allow_private_override=scope_cfg.allow_private_networks,
            allowed_domains=allowed_domains,
            strict_allowlist=scope_cfg.strict_allowlist_mode,
            timeout_seconds=scope_cfg.request_timeout_seconds,
        )
    except UrlValidationError as exc:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=str(exc)) from exc

    scan_record = ScanRecord(
        id=report.id,
        target_url=report.target_url,
        hostname=report.hostname,
        api_endpoint=report.api_endpoint,
        status=report.status,
        overall_score=report.overall_score,
        grade=report.grade,
        critical_count=report.severity_summary.critical,
        high_count=report.severity_summary.high,
        medium_count=report.severity_summary.medium,
        low_count=report.severity_summary.low,
        info_count=report.severity_summary.info,
        report_json=report.model_dump_json(),
        created_at=report.created_at,
    )
    db.add(scan_record)

    rec.last_score = report.overall_score
    rec.last_grade = report.grade
    rec.last_scan_id = report.id
    rec.last_checked_at = datetime.now(timezone.utc)
    rec.alert_status = "alert" if report.overall_score < rec.min_score_threshold else "healthy"
    db.commit()
    db.refresh(rec)

    if rec.alert_status == "alert" and scope_cfg.webhook_url:
        await dispatch_webhook_alert(
            scope_cfg.webhook_url,
            f"SecureScan Alert: {rec.hostname} dropped to {report.overall_score}/100 ({report.grade})",
            f"Target: {rec.target_url}\nThreshold: {rec.min_score_threshold}/100\nCritical: {report.severity_summary.critical} | High: {report.severity_summary.high}",
        )

    return _to_item(rec)


@router.delete("/{target_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_watchlist_target(target_id: str, db: Session = Depends(get_db)) -> None:
    rec = db.query(WatchlistRecord).filter(WatchlistRecord.id == target_id).first()
    if not rec:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Watchlist target not found.")
    db.delete(rec)
    db.commit()

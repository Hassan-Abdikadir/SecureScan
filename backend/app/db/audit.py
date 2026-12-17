from datetime import datetime, timezone
import uuid
from sqlalchemy.orm import Session

from app.db.models import AuditLogRecord


def record_audit(
    db: Session,
    *,
    action: str,
    target: str = "",
    detail: str = "",
    actor: str = "admin@securescan.local",
) -> None:
    entry = AuditLogRecord(
        id=str(uuid.uuid4()),
        actor=actor,
        action=action,
        target=target,
        detail=detail,
        created_at=datetime.now(timezone.utc),
    )
    db.add(entry)
    db.commit()

import httpx


async def dispatch_webhook_alert(webhook_url: str, title: str, message: str) -> tuple[bool, str]:
    """Send a defensive security alert to Slack, Discord, Teams, or a custom JSON webhook."""
    cleaned = (webhook_url or "").strip()
    if not cleaned or not (cleaned.startswith("https://") or cleaned.startswith("http://")):
        return False, "Invalid or empty webhook URL."

    # Dual-compatible payload (works for Slack `text`, Discord `content`, and generic webhooks)
    payload = {
        "text": f"*{title}*\n{message}",
        "content": f"**{title}**\n{message}",
        "source": "SecureScan",
        "title": title,
        "message": message,
    }
    try:
        async with httpx.AsyncClient(timeout=8.0) as client:
            resp = await client.post(cleaned, json=payload)
            if 200 <= resp.status_code < 300:
                return True, f"Delivered (HTTP {resp.status_code})"
            return False, f"Webhook returned HTTP {resp.status_code}"
    except httpx.HTTPError as exc:
        return False, f"Webhook delivery failed: {exc}"

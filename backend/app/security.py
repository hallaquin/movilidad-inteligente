"""Telemetry key and in-memory rate limiting per client IP (single backend process)."""
import secrets
import time
from collections import defaultdict, deque

from fastapi import Header, HTTPException, Request
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.responses import JSONResponse

from .config import KEY_LOCKOUT_MINUTES, MAX_FAILED_KEYS, RATE_LIMIT_PER_MINUTE, TELEMETRY_KEY


class SlidingWindow:
    def __init__(self, limit: int, seconds: float):
        self.limit = limit
        self.seconds = seconds
        self.hits: dict[str, deque[float]] = defaultdict(deque)

    def retry_after(self, key: str) -> int:
        """Seconds until `key` may act again; 0 if it is under the limit."""
        now = time.monotonic()
        q = self.hits.get(key)
        while q and q[0] <= now - self.seconds:
            q.popleft()
        if not q:
            self.hits.pop(key, None)  # keep memory bounded for one-off clients
            return 0
        return 0 if len(q) < self.limit else max(1, int(q[0] + self.seconds - now) + 1)

    def add(self, key: str) -> None:
        self.hits[key].append(time.monotonic())


api_limiter = SlidingWindow(RATE_LIMIT_PER_MINUTE, 60)
failed_key_limiter = SlidingWindow(MAX_FAILED_KEYS, KEY_LOCKOUT_MINUTES * 60)


def client_ip(request: Request) -> str:
    # Behind nginx, uvicorn --proxy-headers sets request.client from X-Forwarded-For.
    return request.client.host if request.client else "unknown"


def valid_key(candidate: str) -> bool:
    # compare_digest takes the same time whether the key is almost right or not.
    return secrets.compare_digest(candidate.encode(), TELEMETRY_KEY.encode())


def require_telemetry_key(request: Request, x_api_key: str = Header(default="")):
    ip = client_ip(request)
    wait = failed_key_limiter.retry_after(ip)
    if wait:
        raise HTTPException(429, "Demasiados intentos con clave errada.", headers={"Retry-After": str(wait)})
    if not valid_key(x_api_key):
        failed_key_limiter.add(ip)
        raise HTTPException(401, "Clave de telemetría inválida")


class ApiRateLimitMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request, call_next):
        path = request.url.path
        # A fleet reports far more often than a person browses: valid reports are not counted.
        trusted = path == "/api/telemetry" and valid_key(request.headers.get("x-api-key", ""))
        if path.startswith("/api/") and not trusted:
            ip = client_ip(request)
            wait = api_limiter.retry_after(ip)
            if wait:
                return JSONResponse({"detail": "Demasiadas peticiones. Espere un momento."},
                                    status_code=429, headers={"Retry-After": str(wait)})
            api_limiter.add(ip)
        return await call_next(request)

"""Keeps the access log readable: a fleet reports many times per second."""
import logging


def _is_worth_logging(record: logging.LogRecord) -> bool:
    # uvicorn access records carry (client, method, path, http_version, status).
    args = record.args
    return not (isinstance(args, tuple) and len(args) == 5
                and args[1:3] == ("POST", "/api/telemetry") and args[4] == 204)


def hide_accepted_telemetry() -> None:
    """Accepted positions are not logged; rejected ones still are."""
    logging.getLogger("uvicorn.access").addFilter(_is_worth_logging)

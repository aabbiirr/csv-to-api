"""Compatibility entry point for existing commands that import ``server:app``."""

from app.main import app


__all__ = ["app"]

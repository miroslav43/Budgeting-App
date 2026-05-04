"""Supabase client factories: service-role (bypasses RLS) and per-user (RLS-enforced)."""
from __future__ import annotations

from supabase import AsyncClient, acreate_client

from app.config import get_settings

_service_client: AsyncClient | None = None


async def get_service_client() -> AsyncClient:
    """Cached singleton bypassing RLS. Use only in BackgroundTasks / admin paths."""
    global _service_client
    if _service_client is None:
        s = get_settings()
        _service_client = await acreate_client(
            s.supabase_url, s.supabase_service_role_key
        )
    return _service_client


async def get_user_client(jwt: str) -> AsyncClient:
    """Per-request client. anon key + user JWT → RLS enforced server-side.

    Used by request-scoped routes for defense-in-depth: even if a service
    accidentally drops a `user_id` filter, RLS will reject the row.
    """
    s = get_settings()
    client = await acreate_client(s.supabase_url, s.supabase_anon_key)
    # Forward the user JWT to PostgREST and Storage so RLS sees `auth.uid()`.
    client.postgrest.auth(jwt)
    try:
        client.storage._client.headers["Authorization"] = f"Bearer {jwt}"
    except Exception:
        # storage3 internals may evolve; failing here means storage RLS is
        # not user-scoped, but PostgREST RLS still holds.
        pass
    return client

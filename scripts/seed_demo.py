#!/usr/bin/env python3
"""
seed_demo.py — Idempotently provisions the demo user (demo@example.com) via the
Supabase Admin API and writes its UUID to supabase/.demo_user_id so seed.sql
can attach demo business data.

Usage:
    python scripts/seed_demo.py

Requirements:
    - SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in ../.env (relative to this
      script) or in the process environment.
    - The `supabase` Python SDK installed in the active environment.

Notes:
    - Email confirmation is bypassed (`email_confirm=True`) so the demo user
      can sign in immediately.
    - The password below is intended for local development only. Rotate it
      before exposing publicly.
"""
from __future__ import annotations

import os
import pathlib
import sys
from typing import Optional

DEMO_EMAIL = "demo@example.com"
DEMO_PASSWORD = "DemoPass!2026"  # rotate before any non-local use


def _load_dotenv(env_path: pathlib.Path) -> None:
    """
    Minimal .env loader: tries python-dotenv if present, otherwise parses
    KEY=VALUE lines manually. Existing process env wins.
    """
    if not env_path.is_file():
        return

    try:
        from dotenv import load_dotenv  # type: ignore[import-not-found]

        load_dotenv(dotenv_path=str(env_path), override=False)
        return
    except ImportError:
        pass

    # Stdlib fallback: parse a subset of the .env grammar (KEY=VALUE, '#' comments,
    # optional surrounding quotes). Good enough for our well-formed .env file.
    for raw_line in env_path.read_text(encoding="utf-8").splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#"):
            continue
        if "=" not in line:
            continue
        key, _, value = line.partition("=")
        key = key.strip()
        value = value.strip()
        # Strip surrounding single or double quotes if balanced.
        if len(value) >= 2 and value[0] == value[-1] and value[0] in ("'", '"'):
            value = value[1:-1]
        os.environ.setdefault(key, value)


def _find_existing_user(sb, email: str) -> Optional[object]:
    """
    Walk the paginated admin list_users API and return the user whose email
    matches `email`, or None. Caps at a reasonable number of pages so a huge
    project doesn't loop forever in dev.
    """
    page = 1
    per_page = 1000
    max_pages = 20  # 20k users worth — way more than any dev/demo will hit
    while page <= max_pages:
        try:
            resp = sb.auth.admin.list_users(page=page, per_page=per_page)
        except TypeError:
            # Older SDKs return a plain list with no kwargs
            resp = sb.auth.admin.list_users()
            users = resp if isinstance(resp, list) else getattr(resp, "users", [])
            for u in users:
                if getattr(u, "email", None) == email:
                    return u
            return None

        users = resp if isinstance(resp, list) else getattr(resp, "users", resp)
        if not users:
            return None
        for u in users:
            if getattr(u, "email", None) == email:
                return u
        if len(users) < per_page:
            return None
        page += 1
    return None


def main() -> int:
    script_dir = pathlib.Path(__file__).resolve().parent
    project_root = script_dir.parent
    _load_dotenv(project_root / ".env")

    url = os.environ.get("SUPABASE_URL", "").strip()
    service_key = os.environ.get("SUPABASE_SERVICE_ROLE_KEY", "").strip()

    missing = [
        name
        for name, value in (
            ("SUPABASE_URL", url),
            ("SUPABASE_SERVICE_ROLE_KEY", service_key),
        )
        if not value
    ]
    if missing:
        print(
            f"[FAIL] Missing env vars: {', '.join(missing)}.\n"
            f"       Set them in {project_root / '.env'} or in your shell.",
            file=sys.stderr,
        )
        return 1

    try:
        from supabase import create_client
    except ImportError:
        print(
            "[FAIL] The `supabase` Python SDK is not installed.\n"
            "       Activate backend/.venv or run: pip install supabase",
            file=sys.stderr,
        )
        return 1

    sb = create_client(url, service_key)

    existing = _find_existing_user(sb, DEMO_EMAIL)
    if existing is not None:
        user_id = getattr(existing, "id", None)
        if not user_id:
            print("[FAIL] Could not read id from existing user object.", file=sys.stderr)
            return 1
        action = "already exists"
    else:
        try:
            created = sb.auth.admin.create_user(
                {
                    "email": DEMO_EMAIL,
                    "password": DEMO_PASSWORD,
                    "email_confirm": True,
                    "user_metadata": {"full_name": "Demo User"},
                }
            )
        except Exception as exc:  # noqa: BLE001 - surface SDK error verbatim
            # Defensive: a race with a concurrent run could mean the user got
            # created between our list and our create. Try to recover.
            recovered = _find_existing_user(sb, DEMO_EMAIL)
            if recovered is not None:
                created = None
                user_id = getattr(recovered, "id", None)
                action = "already exists (raced)"
            else:
                print(f"[FAIL] create_user failed: {exc}", file=sys.stderr)
                return 1
        else:
            # SDK returns either a UserResponse with .user, or raw user — handle both.
            if hasattr(created, "user") and created.user is not None:
                user_id = created.user.id
            else:
                user_id = getattr(created, "id", None)
            action = "created"

        if not user_id:
            print("[FAIL] Could not read id from create_user response.", file=sys.stderr)
            return 1

    # Persist the id where seed.sql / docs can pick it up.
    out_path = project_root / "supabase" / ".demo_user_id"
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(str(user_id), encoding="utf-8")

    print(f"[OK] Demo user provisioned ({action}): {DEMO_EMAIL} (id: {user_id})")
    print(f"     Password: {DEMO_PASSWORD}")
    print(f"     Wrote id to: {out_path.relative_to(project_root)}")
    print("     Note: rotate this password before exposing publicly.")
    return 0


if __name__ == "__main__":
    sys.exit(main())

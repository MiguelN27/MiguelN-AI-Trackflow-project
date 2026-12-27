"""Load the demo data, then serve the API, all in one process.

A free Render server forgets its files each time it sleeps, so this runs on every
start. One process loads the libraries once, which matters on a very small CPU.
"""

import os
import sys
from collections.abc import Callable

import uvicorn

from data.process import knowledge_base
from scripts import seed_incidents, seed_inventory
from services.suppliers import seed as seed_suppliers
from services.users import seed as seed_users
from services.users import service as users


def run(label: str, command: Callable[[], object], *arguments: str) -> None:
    """Run one of the project's own commands. A failure is logged, never fatal."""
    sys.argv = [label, *arguments]
    try:
        code = command()
    except SystemExit as stop:
        code = stop.code
    except Exception as error:  # noqa: BLE001 - the API must start anyway
        code = type(error).__name__
    print(f"[start] {label}: {'ok' if not code else f'SKIPPED ({code})'}", flush=True)


email = os.environ["ADMIN_EMAIL"]
password = os.environ["ADMIN_PASSWORD"]
run("suppliers", seed_suppliers.main)
run("incidents", seed_incidents.main)
login = ["--email", email, "--password", password]
run("admin account", seed_users.main, *login, "--role", "admin")
admin = users.get_user_by_email(email)
if admin is not None:
    run("inventory", lambda: seed_inventory.main(["--user-uuid", str(admin.id)]))
run("knowledge base", knowledge_base.main)

sys.argv = ["uvicorn"]
uvicorn.run(
    "services.main:app",
    host="0.0.0.0",
    port=int(os.environ.get("PORT", "8000")),
    proxy_headers=True,
    forwarded_allow_ips="*",
)

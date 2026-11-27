import os
import shutil
import hashlib
import json

BACKUP_DIR = "backups/milestone7_release_backup"
os.makedirs(BACKUP_DIR, exist_ok=True)

TRACKED_FILES = [
    "index.html",
    "manifest.webmanifest",
    "sw.js",
    "server.py",
    "cloud_server.py",
    "workspace_service.py",
    "ssh_verifier.py",
    "notion_service.py",
    "css/main.css",
    "js/data.js",
    "js/i18n.js",
    "js/domain.js",
    "js/store.js",
    "js/timer.js",
    "js/ai.js",
    "js/notion.js",
    "js/views.js",
    "js/app.js",
    "js/sync-engine.js",
    "js/topology.js",
    "js/exam-engine.js",
    "js/exam-data.js",
    "database/schema.sql",
    "tests/test_core.mjs",
    "tests/test_storage.mjs",
    "tests/test_ipam.mjs",
    "tests/test_topology.mjs",
    "tests/test_sync.mjs",
    "tests/test_exam_engine.mjs",
    "tests/test_views_integration.mjs",
    "tests/test_server.py",
    "tests/test_isolation_rls.py",
    "tests/test_ssh_verifier.py",
    "tests/test_workspace_service.py"
]

manifest = {}

for rel in TRACKED_FILES:
    if os.path.exists(rel):
        dest = os.path.join(BACKUP_DIR, rel)
        os.makedirs(os.path.dirname(dest), exist_ok=True)
        shutil.copy2(rel, dest)
        with open(rel, "rb") as f:
            digest = hashlib.sha256(f.read()).hexdigest()
        manifest[rel] = digest

manifest_path = os.path.join(BACKUP_DIR, "manifest_sha256.json")
with open(manifest_path, "w", encoding="utf-8") as f:
    json.dump(manifest, f, indent=2)

print(f"Release backup completed with {len(manifest)} files in {BACKUP_DIR}")

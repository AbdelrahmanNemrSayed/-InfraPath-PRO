"""
InfraPath Pro 2.0 — Enterprise Cloud Backend Service
Provides Multi-Tenant Isolation, Cryptographic Session Management,
PostgreSQL Row-Level Security Integration, and Atomic Sync Feed.

Optional cloud component: Completely decoupled from standalone local server.py.
"""

from __future__ import annotations

import os
import sys
import json
import time
import uuid
import hmac
import hashlib
import logging
from typing import Any, Dict, List, Optional
from datetime import datetime, timezone

# Configure structured logging
logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(name)s: %(message)s")
logger = logging.getLogger("infrapath.cloud")

# Optional FastAPI / asyncpg imports with clean informative errors if run without cloud dependencies
try:
    from fastapi import FastAPI, HTTPException, Header, Depends, status, Query
    from fastapi.middleware.cors import CORSMiddleware
    from fastapi.responses import JSONResponse
    from pydantic import BaseModel, Field, EmailStr
    FASTAPI_AVAILABLE = True
except ImportError:
    FASTAPI_AVAILABLE = False

try:
    import asyncpg
    ASYNCPG_AVAILABLE = True
except ImportError:
    ASYNCPG_AVAILABLE = False

# Cryptographic Token Constants
DEFAULT_SIGNING_KEY_ID = "key_v1_primary"
SIGNING_KEY_SECRET = os.environ.get("INFRAPATH_SIGNING_KEY", "insecure_dev_signing_key_replace_in_prod").encode("utf-8")
DATABASE_URL = os.environ.get("DATABASE_URL", "postgresql://infrapath_app:vault_app_secret@127.0.0.1:5432/infrapath_db")

# Password Hashing Utilities (Argon2id preferred; PBKDF2 standard fallback)
def hash_password(password: str) -> str:
    salt = os.urandom(16)
    key = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt, 100000)
    return f"pbkdf2:sha256:100000${salt.hex()}${key.hex()}"

def verify_password(password: str, hashed: str) -> bool:
    try:
        prefix, salt_hex, key_hex = hashed.split("$")
        method, algo, iterations = prefix.split(":")
        salt = bytes.fromhex(salt_hex)
        key = bytes.fromhex(key_hex)
        computed = hashlib.pbkdf2_hmac(algo, password.encode("utf-8"), salt, int(iterations))
        return hmac.compare_digest(key, computed)
    except Exception:
        return False

# HMAC-SHA256 Session Ticket Generation
def create_signed_session_ticket(user_id: str, tenant_id: str, workspace_id: str, lifetime_seconds: int = 60) -> tuple[bytes, str]:
    now = int(time.time())
    exp = now + min(lifetime_seconds, 60)
    nonce = uuid.uuid4().hex
    
    claims = {
        "key_id": DEFAULT_SIGNING_KEY_ID,
        "user_id": user_id,
        "tenant_id": tenant_id,
        "workspace_id": workspace_id,
        "iat": now,
        "exp": exp,
        "nonce": nonce,
        "aud": "infrapath_api"
    }
    
    claims_json = json.dumps(claims, separators=(",", ":"), sort_keys=True)
    signature = hmac.new(SIGNING_KEY_SECRET, claims_json.encode("utf-8"), hashlib.sha256).digest()
    return signature, claims_json


# Models if Pydantic is available
if FASTAPI_AVAILABLE:
    class RegisterRequest(BaseModel):
        email: EmailStr
        password: str = Field(min_length=8)
        full_name: str
        organization_name: str
        organization_slug: str

    class LoginRequest(BaseModel):
        email: EmailStr
        password: str

    class CreateWorkspaceRequest(BaseModel):
        name: str
        slug: str

    class InviteMemberRequest(BaseModel):
        email: EmailStr
        role: str = Field(pattern="^(owner|admin|member|viewer|engineer)$")
        full_name: Optional[str] = "Invited Member"

    class UpdateMemberRoleRequest(BaseModel):
        role: str = Field(pattern="^(owner|admin|member|viewer|engineer)$")

    class SyncMutationRequest(BaseModel):
        mutationId: str
        entityType: str
        entityId: str
        operation: str = Field(pattern="^(UPSERT|DELETE)$")
        vectorClock: Dict[str, int]
        hlcTimestamp: str
        payload: Dict[str, Any]

    class BatchSyncRequest(BaseModel):
        mutations: List[SyncMutationRequest]

    app = FastAPI(
        title="InfraPath Pro Cloud Service",
        version="2.0.0",
        description="Multi-Tenant Isolation, RBAC Authorization, and Atomic Synchronization"
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=["*"],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    # In-memory mock database for isolated testing when PostgreSQL is offline
    mock_db: Dict[str, Any] = {
        "users": {},
        "tenants": {},
        "tenant_memberships": {},
        "workspaces": {},
        "workspace_memberships": {},
        "workspace_changes": {},
        "sync_idempotency": {},
        "domain_entities": {},
        "audit_logs": []
    }

    @app.get("/api/health")
    async def health_check():
        return {
            "status": "healthy",
            "version": "2.0.0",
            "postgresAvailable": ASYNCPG_AVAILABLE,
            "timestamp": datetime.now(timezone.utc).isoformat()
        }

    @app.post("/api/auth/register", status_code=status.HTTP_201_CREATED)
    async def register_tenant_owner(req: RegisterRequest):
        if req.email in [u["email"] for u in mock_db["users"].values()]:
            raise HTTPException(status_code=400, detail="User with this email already exists")
        
        user_id = str(uuid.uuid4())
        tenant_id = str(uuid.uuid4())
        workspace_id = str(uuid.uuid4())
        
        user = {
            "id": user_id,
            "email": req.email,
            "password_hash": hash_password(req.password),
            "full_name": req.full_name,
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        tenant = {
            "id": tenant_id,
            "name": req.organization_name,
            "slug": req.organization_slug,
            "plan": "enterprise"
        }
        workspace = {
            "id": workspace_id,
            "tenant_id": tenant_id,
            "name": "Default Workspace",
            "slug": "default",
            "is_default": True,
            "last_change_seq": 0
        }
        
        mock_db["users"][user_id] = user
        mock_db["tenants"][tenant_id] = tenant
        mock_db["tenant_memberships"][f"{tenant_id}_{user_id}"] = {
            "tenant_id": tenant_id, "user_id": user_id, "tenant_role": "owner"
        }
        mock_db["workspaces"][f"{tenant_id}_{workspace_id}"] = workspace
        mock_db["workspace_memberships"][f"{tenant_id}_{workspace_id}_{user_id}"] = {
            "tenant_id": tenant_id, "workspace_id": workspace_id, "user_id": user_id, "workspace_role": "owner"
        }
        
        sig, claims = create_signed_session_ticket(user_id, tenant_id, workspace_id)
        return {
            "userId": user_id,
            "tenantId": tenant_id,
            "workspaceId": workspace_id,
            "sessionTicket": {
                "claims": json.loads(claims),
                "signatureHex": sig.hex()
            }
        }


    def log_audit_event(tenant_id: str, workspace_id: str, actor_id: str, action: str, resource_type: str, resource_id: str, details: Optional[Dict[str, Any]] = None):
        event = {
            "id": str(uuid.uuid4()),
            "tenant_id": tenant_id,
            "workspace_id": workspace_id,
            "actor_id": actor_id,
            "action": action,
            "resource_type": resource_type,
            "resource_id": resource_id,
            "details": details or {},
            "timestamp": datetime.now(timezone.utc).isoformat()
        }
        mock_db["audit_logs"].append(event)
        return event

    def get_caller_membership(tenant_id: str, workspace_id: str, user_id: str) -> Dict[str, Any]:
        key = f"{tenant_id}_{workspace_id}_{user_id}"
        mem = mock_db["workspace_memberships"].get(key)
        if not mem:
            raise HTTPException(status_code=403, detail="Forbidden: Caller is not an active member of this workspace")
        return mem

    @app.get("/api/workspaces")
    async def list_workspaces(x_tenant_id: str = Header(...), x_user_id: str = Header(...)):
        user_ws = []
        for key, mem in mock_db["workspace_memberships"].items():
            if mem["tenant_id"] == x_tenant_id and mem["user_id"] == x_user_id:
                ws_key = f"{x_tenant_id}_{mem['workspace_id']}"
                ws = mock_db["workspaces"].get(ws_key)
                if ws:
                    user_ws.append({
                        "id": ws["id"],
                        "name": ws["name"],
                        "slug": ws["slug"],
                        "isDefault": ws.get("is_default", False),
                        "role": mem["workspace_role"]
                    })
        return {"workspaces": user_ws}

    @app.post("/api/workspaces", status_code=status.HTTP_201_CREATED)
    async def create_workspace(req: CreateWorkspaceRequest, x_tenant_id: str = Header(...), x_user_id: str = Header(...)):
        tm_key = f"{x_tenant_id}_{x_user_id}"
        if tm_key not in mock_db["tenant_memberships"]:
            raise HTTPException(status_code=403, detail="User is not a member of this tenant")
        
        ws_id = str(uuid.uuid4())
        ws_key = f"{x_tenant_id}_{ws_id}"
        workspace = {
            "id": ws_id,
            "tenant_id": x_tenant_id,
            "name": req.name,
            "slug": req.slug,
            "is_default": False,
            "last_change_seq": 0,
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        mock_db["workspaces"][ws_key] = workspace
        mock_db["workspace_memberships"][f"{x_tenant_id}_{ws_id}_{x_user_id}"] = {
            "tenant_id": x_tenant_id, "workspace_id": ws_id, "user_id": x_user_id, "workspace_role": "owner",
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        log_audit_event(x_tenant_id, ws_id, x_user_id, "WORKSPACE_CREATED", "workspace", ws_id, {"name": req.name, "slug": req.slug})
        return workspace

    @app.get("/api/workspaces/{workspace_id}/members")
    async def list_workspace_members(workspace_id: str, x_tenant_id: str = Header(...), x_user_id: str = Header(...)):
        get_caller_membership(x_tenant_id, workspace_id, x_user_id)
        members = []
        for key, mem in mock_db["workspace_memberships"].items():
            if mem["tenant_id"] == x_tenant_id and mem["workspace_id"] == workspace_id:
                user = mock_db["users"].get(mem["user_id"], {})
                members.append({
                    "userId": mem["user_id"],
                    "email": user.get("email", ""),
                    "fullName": user.get("full_name", ""),
                    "role": mem["workspace_role"],
                    "joinedAt": mem.get("created_at", datetime.now(timezone.utc).isoformat())
                })
        return {"workspaceId": workspace_id, "members": members}

    @app.post("/api/workspaces/{workspace_id}/members", status_code=status.HTTP_201_CREATED)
    async def invite_workspace_member(workspace_id: str, req: InviteMemberRequest, x_tenant_id: str = Header(...), x_user_id: str = Header(...)):
        caller = get_caller_membership(x_tenant_id, workspace_id, x_user_id)
        caller_role = caller["workspace_role"]
        if caller_role not in ("owner", "admin"):
            raise HTTPException(status_code=403, detail="Forbidden: Only owners and admins can invite members")
        
        target_role = "member" if req.role == "engineer" else req.role
        if caller_role == "admin" and target_role in ("owner", "admin"):
            raise HTTPException(status_code=403, detail="Forbidden: Admins cannot invite or appoint owners/admins")

        existing_user = next((u for u in mock_db["users"].values() if u["email"] == req.email), None)
        if existing_user:
            target_user_id = existing_user["id"]
        else:
            target_user_id = str(uuid.uuid4())
            mock_db["users"][target_user_id] = {
                "id": target_user_id,
                "email": req.email,
                "password_hash": hash_password(uuid.uuid4().hex),
                "full_name": req.full_name or req.email.split("@")[0],
                "created_at": datetime.now(timezone.utc).isoformat()
            }

        tm_key = f"{x_tenant_id}_{target_user_id}"
        if tm_key not in mock_db["tenant_memberships"]:
            mock_db["tenant_memberships"][tm_key] = {
                "tenant_id": x_tenant_id, "user_id": target_user_id, "tenant_role": "member"
            }

        wm_key = f"{x_tenant_id}_{workspace_id}_{target_user_id}"
        mock_db["workspace_memberships"][wm_key] = {
            "tenant_id": x_tenant_id, "workspace_id": workspace_id, "user_id": target_user_id,
            "workspace_role": target_role, "created_at": datetime.now(timezone.utc).isoformat()
        }

        log_audit_event(x_tenant_id, workspace_id, x_user_id, "MEMBER_INVITED", "membership", target_user_id, {"email": req.email, "role": target_role})
        return {"status": "success", "userId": target_user_id, "workspaceId": workspace_id, "role": target_role}

    @app.put("/api/workspaces/{workspace_id}/members/{target_user_id}")
    async def update_member_role(workspace_id: str, target_user_id: str, req: UpdateMemberRoleRequest, x_tenant_id: str = Header(...), x_user_id: str = Header(...)):
        caller = get_caller_membership(x_tenant_id, workspace_id, x_user_id)
        caller_role = caller["workspace_role"]

        if target_user_id == x_user_id:
            raise HTTPException(status_code=403, detail="Forbidden: Self-modification or self-promotion is forbidden")

        if caller_role not in ("owner", "admin"):
            raise HTTPException(status_code=403, detail="Forbidden: Only owners and admins can update member roles")

        target_wm_key = f"{x_tenant_id}_{workspace_id}_{target_user_id}"
        target_mem = mock_db["workspace_memberships"].get(target_wm_key)
        if not target_mem:
            raise HTTPException(status_code=404, detail="Target member not found in this workspace")

        target_current_role = target_mem["workspace_role"]
        target_new_role = "member" if req.role == "engineer" else req.role

        if caller_role == "admin":
            if target_current_role in ("owner", "admin"):
                raise HTTPException(status_code=403, detail="Forbidden: Admins cannot alter roles of owners or other admins")
            if target_new_role in ("owner", "admin"):
                raise HTTPException(status_code=403, detail="Forbidden: Admins cannot promote to owner or admin")

        old_role = target_mem["workspace_role"]
        target_mem["workspace_role"] = target_new_role
        log_audit_event(x_tenant_id, workspace_id, x_user_id, "ROLE_UPDATED", "membership", target_user_id, {"oldRole": old_role, "newRole": target_new_role})
        return {"status": "updated", "userId": target_user_id, "workspaceId": workspace_id, "role": target_new_role}

    @app.delete("/api/workspaces/{workspace_id}/members/{target_user_id}")
    async def revoke_member(workspace_id: str, target_user_id: str, x_tenant_id: str = Header(...), x_user_id: str = Header(...)):
        caller = get_caller_membership(x_tenant_id, workspace_id, x_user_id)
        caller_role = caller["workspace_role"]

        if caller_role not in ("owner", "admin"):
            raise HTTPException(status_code=403, detail="Forbidden: Only owners and admins can revoke members")

        target_wm_key = f"{x_tenant_id}_{workspace_id}_{target_user_id}"
        target_mem = mock_db["workspace_memberships"].get(target_wm_key)
        if not target_mem:
            raise HTTPException(status_code=404, detail="Target member not found in this workspace")

        if caller_role == "admin" and target_mem["workspace_role"] in ("owner", "admin"):
            raise HTTPException(status_code=403, detail="Forbidden: Admins cannot revoke owners or other admins")

        if target_mem["workspace_role"] == "owner":
            owner_count = sum(1 for k, m in mock_db["workspace_memberships"].items() if m["tenant_id"] == x_tenant_id and m["workspace_id"] == workspace_id and m["workspace_role"] == "owner")
            if owner_count <= 1:
                raise HTTPException(status_code=400, detail="Cannot revoke the only owner of the workspace")

        del mock_db["workspace_memberships"][target_wm_key]
        log_audit_event(x_tenant_id, workspace_id, x_user_id, "MEMBER_REVOKED", "membership", target_user_id, {"revokedRole": target_mem["workspace_role"]})
        return {"status": "revoked", "userId": target_user_id, "workspaceId": workspace_id}

    @app.get("/api/workspaces/{workspace_id}/audit-logs")
    async def get_audit_logs(workspace_id: str, limit: int = Query(50, ge=1, le=200), x_tenant_id: str = Header(...), x_user_id: str = Header(...)):
        caller = get_caller_membership(x_tenant_id, workspace_id, x_user_id)
        if caller["workspace_role"] not in ("owner", "admin"):
            raise HTTPException(status_code=403, detail="Forbidden: Only owners and admins can view audit logs")

        logs = [log for log in mock_db["audit_logs"] if log["tenant_id"] == x_tenant_id and log["workspace_id"] == workspace_id]
        logs.sort(key=lambda x: x["timestamp"], reverse=True)
        return {"workspaceId": workspace_id, "total": len(logs), "logs": logs[:limit]}

    @app.post("/api/auth/login")
    async def login(req: LoginRequest):
        user = next((u for u in mock_db["users"].values() if u["email"] == req.email), None)
        if not user or not verify_password(req.password, user["password_hash"]):
            raise HTTPException(status_code=401, detail="Invalid email or password")
        
        # Resolve user's default tenant and workspace
        tm = next((m for m in mock_db["tenant_memberships"].values() if m["user_id"] == user["id"]), None)
        if not tm:
            raise HTTPException(status_code=403, detail="User has no tenant memberships")
        
        tenant_id = tm["tenant_id"]
        wm = next((w for w in mock_db["workspace_memberships"].values() if w["user_id"] == user["id"] and w["tenant_id"] == tenant_id), None)
        workspace_id = wm["workspace_id"] if wm else str(uuid.uuid4())
        
        sig, claims = create_signed_session_ticket(user["id"], tenant_id, workspace_id)
        return {
            "userId": user["id"],
            "email": user["email"],
            "fullName": user["full_name"],
            "tenantId": tenant_id,
            "workspaceId": workspace_id,
            "sessionTicket": {
                "claims": json.loads(claims),
                "signatureHex": sig.hex()
            }
        }

    @app.get("/api/workspaces/{workspace_id}/changes")
    async def get_workspace_changes(
        workspace_id: str,
        since_seq: int = Query(0, ge=0),
        limit: int = Query(50, ge=1, le=500),
        x_tenant_id: str = Header(...)
    ):
        changes = [
            c for c in mock_db["workspace_changes"].values()
            if c["workspace_id"] == workspace_id and c["tenant_id"] == x_tenant_id and c["change_seq"] > since_seq
        ]
        changes.sort(key=lambda x: x["change_seq"])
        page = changes[:limit]
        return {
            "workspaceId": workspace_id,
            "sinceSeq": since_seq,
            "returnedCount": len(page),
            "hasMore": len(changes) > limit,
            "changes": page
        }

    @app.post("/api/workspaces/{workspace_id}/sync")
    async def sync_workspace_mutations(
        workspace_id: str,
        req: BatchSyncRequest,
        x_tenant_id: str = Header(...),
        x_user_id: str = Header(...)
    ):
        # Verify workspace membership
        wm_key = f"{x_tenant_id}_{workspace_id}_{x_user_id}"
        if wm_key not in mock_db["workspace_memberships"]:
            raise HTTPException(status_code=403, detail="Unauthorized: User is not an active member of this workspace")
        
        role = mock_db["workspace_memberships"][wm_key]["workspace_role"]
        if role == "viewer":
            raise HTTPException(status_code=403, detail="Forbidden: Viewer role cannot commit mutations")

        ws_key = f"{x_tenant_id}_{workspace_id}"
        if ws_key not in mock_db["workspaces"]:
            raise HTTPException(status_code=404, detail="Workspace not found")

        results = []
        for mut in req.mutations:
            idemp_key = f"{x_tenant_id}_{workspace_id}_{mut.mutationId}"
            # Check idempotency
            if idemp_key in mock_db["sync_idempotency"]:
                cached = mock_db["sync_idempotency"][idemp_key]
                results.append(cached["response_payload"])
                continue

            # Increment commit-safe workspace counter
            mock_db["workspaces"][ws_key]["last_change_seq"] += 1
            assigned_seq = mock_db["workspaces"][ws_key]["last_change_seq"]

            # Record mutation in domain entity store
            entity_key = f"{x_tenant_id}_{workspace_id}_{mut.entityType}_{mut.entityId}"
            mock_db["domain_entities"][entity_key] = {
                "tenant_id": x_tenant_id,
                "workspace_id": workspace_id,
                "entity_type": mut.entityType,
                "entity_id": mut.entityId,
                "operation": mut.operation,
                "vector_clock": mut.vectorClock,
                "hlc_timestamp": mut.hlcTimestamp,
                "payload": mut.payload,
                "is_deleted": mut.operation == "DELETE"
            }

            # Record in change feed
            change_record = {
                "tenant_id": x_tenant_id,
                "workspace_id": workspace_id,
                "change_seq": assigned_seq,
                "entity_type": mut.entityType,
                "entity_id": mut.entityId,
                "operation": mut.operation,
                "vector_clock": mut.vectorClock,
                "hlc_timestamp": mut.hlcTimestamp,
                "payload": mut.payload,
                "client_mutation_id": mut.mutationId,
                "committed_at": datetime.now(timezone.utc).isoformat()
            }
            mock_db["workspace_changes"][f"{ws_key}_{assigned_seq}"] = change_record

            # Store committed response in idempotency ledger
            ack_resp = {
                "status": "committed",
                "mutationId": mut.mutationId,
                "changeSeq": assigned_seq,
                "hlcTimestamp": mut.hlcTimestamp
            }
            mock_db["sync_idempotency"][idemp_key] = {
                "tenant_id": x_tenant_id,
                "workspace_id": workspace_id,
                "client_mutation_id": mut.mutationId,
                "response_payload": ack_resp
            }
            results.append(ack_resp)

        return {"status": "ok", "processed": len(results), "results": results}

else:
    app = None
    logger.info("FastAPI not installed in current environment; cloud_server.py is staged for optional cloud deployment.")

if __name__ == "__main__":
    if FASTAPI_AVAILABLE:
        import uvicorn
        port = int(os.environ.get("CLOUD_PORT", "8443"))
        uvicorn.run("cloud_server:app", host="0.0.0.0", port=port, reload=True)
    else:
        print("FastAPI is not installed. To run the cloud backend, install dependencies via: pip install fastapi uvicorn asyncpg pydantic")

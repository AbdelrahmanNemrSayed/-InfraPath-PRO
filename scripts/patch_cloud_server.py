import os
import sys

filepath = 'F:/Infrastructure-Roadmap/cloud_server.py'
with open(filepath, 'r', encoding='utf-8') as f:
    text = f.read()

# 1. Update models
target_models = """    class CreateWorkspaceRequest(BaseModel):
        name: str
        slug: str"""

replacement_models = """    class CreateWorkspaceRequest(BaseModel):
        name: str
        slug: str

    class InviteMemberRequest(BaseModel):
        email: EmailStr
        role: str = Field(pattern="^(owner|admin|member|viewer|engineer)$")
        full_name: Optional[str] = "Invited Member"

    class UpdateMemberRoleRequest(BaseModel):
        role: str = Field(pattern="^(owner|admin|member|viewer|engineer)$")"""

if target_models in text and "class InviteMemberRequest" not in text:
    text = text.replace(target_models, replacement_models, 1)
    print("Models updated.")

# 2. Update mock_db
target_db = '"domain_entities": {}'
replacement_db = '"domain_entities": {},\n        "audit_logs": []'
if target_db in text and '"audit_logs"' not in text:
    text = text.replace(target_db, replacement_db, 1)
    print("mock_db updated.")

# 3. Add helper functions and endpoints
helper_and_endpoints = '''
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

        if target_mem["workspace_role"] == "owner":
            owner_count = sum(1 for k, m in mock_db["workspace_memberships"].items() if m["tenant_id"] == x_tenant_id and m["workspace_id"] == workspace_id and m["workspace_role"] == "owner")
            if owner_count <= 1:
                raise HTTPException(status_code=400, detail="Cannot revoke the only owner of the workspace")

        if caller_role == "admin" and target_mem["workspace_role"] in ("owner", "admin"):
            raise HTTPException(status_code=403, detail="Forbidden: Admins cannot revoke owners or other admins")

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
'''

target_anchor = "    @app.post(\"/api/auth/login\")"
if "def get_caller_membership" not in text and target_anchor in text:
    text = text.replace(target_anchor, helper_and_endpoints + "\n" + target_anchor, 1)
    print("Endpoints inserted.")

with open(filepath, 'w', encoding='utf-8') as f:
    f.write(text)
print("Successfully patched cloud_server.py!")

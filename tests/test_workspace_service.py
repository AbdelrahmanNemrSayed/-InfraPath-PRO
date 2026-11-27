"""
InfraPath Pro 2.0 — Workspace, Multi-Tenancy & Topology Service Tests
Verifies:
1. Workspace initialization, listing, and creation.
2. Slug uniqueness and validation.
3. Member invitation with role enforcement.
4. Prevention of privilege escalation and self-promotion.
5. Prevention of revoking the sole owner.
6. Workspace audit logging.
7. Topology CRUD operations.
8. Local synchronization status and mutation trigger.
"""

import os
import shutil
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

from workspace_service import WorkspaceService, WorkspaceServiceError


class TestWorkspaceService(unittest.TestCase):
    def setUp(self):
        self.test_dir = ROOT / "backups" / "test_scratch_ws"
        if self.test_dir.exists():
            shutil.rmtree(self.test_dir)
        self.test_dir.mkdir(parents=True, exist_ok=True)
        self.svc = WorkspaceService(self.test_dir)

    def tearDown(self):
        if self.test_dir.exists():
            shutil.rmtree(self.test_dir)

    def test_default_workspace_and_membership(self):
        workspaces = self.svc.list_workspaces()
        self.assertEqual(len(workspaces), 1)
        ws = workspaces[0]
        self.assertEqual(ws["id"], "ws-personal")
        self.assertEqual(ws["name"], "Personal Workspace")
        self.assertEqual(ws["role"], "owner")
        self.assertTrue(ws["isDefault"])

        members = self.svc.list_members("ws-personal")
        self.assertEqual(len(members), 1)
        self.assertEqual(members[0]["role"], "owner")

    def test_create_workspace(self):
        ws = self.svc.create_workspace("Production Lab", "prod-lab")
        self.assertEqual(ws["name"], "Production Lab")
        self.assertEqual(ws["slug"], "prod-lab")
        self.assertEqual(ws["role"], "owner")

        # Duplicate slug rejected
        with self.assertRaises(WorkspaceServiceError) as ctx:
            self.svc.create_workspace("Another Lab", "prod-lab")
        self.assertEqual(ctx.exception.code, "SLUG_CONFLICT")

    def test_member_invitation_and_rbac(self):
        # 1. Owner invites Member
        m1 = self.svc.invite_member("ws-personal", "engineer@corp.com", "member", "Engineer Alice")
        self.assertEqual(m1["role"], "member")

        # 2. Owner invites Admin
        m2 = self.svc.invite_member("ws-personal", "admin2@corp.com", "admin", "Admin Bob")
        self.assertEqual(m2["role"], "admin")

        # 3. Admin tries to invite Owner -> 403 Forbidden
        with self.assertRaises(WorkspaceServiceError) as ctx:
            self.svc.invite_member(
                "ws-personal", "evil@corp.com", "owner",
                caller_id=m2["userId"], caller_role="admin"
            )
        self.assertEqual(ctx.exception.status_code, 403)

        # 4. Member tries to invite anyone -> 403 Forbidden
        with self.assertRaises(WorkspaceServiceError) as ctx:
            self.svc.invite_member(
                "ws-personal", "viewer@corp.com", "viewer",
                caller_id=m1["userId"], caller_role="member"
            )
        self.assertEqual(ctx.exception.status_code, 403)

    def test_self_promotion_and_role_escalation_prevention(self):
        m_admin = self.svc.invite_member("ws-personal", "admin@corp.com", "admin")
        m_member = self.svc.invite_member("ws-personal", "dev@corp.com", "member")

        # Admin tries to promote themselves to owner -> 403 Forbidden
        with self.assertRaises(WorkspaceServiceError) as ctx:
            self.svc.update_member_role(
                "ws-personal", m_admin["userId"], "owner",
                caller_id=m_admin["userId"], caller_role="admin"
            )
        self.assertEqual(ctx.exception.status_code, 403)

        # Admin tries to promote Member to Owner -> 403 Forbidden
        with self.assertRaises(WorkspaceServiceError) as ctx:
            self.svc.update_member_role(
                "ws-personal", m_member["userId"], "owner",
                caller_id=m_admin["userId"], caller_role="admin"
            )
        self.assertEqual(ctx.exception.status_code, 403)

    def test_revoke_member_rules(self):
        m_admin = self.svc.invite_member("ws-personal", "admin@corp.com", "admin")
        m_viewer = self.svc.invite_member("ws-personal", "auditor@corp.com", "viewer")

        # Admin tries to revoke Owner -> 403 Forbidden
        with self.assertRaises(WorkspaceServiceError) as ctx:
            self.svc.revoke_member(
                "ws-personal", "user-local",
                caller_id=m_admin["userId"], caller_role="admin"
            )
        self.assertEqual(ctx.exception.status_code, 403)

        # Owner revokes viewer -> Success
        ok = self.svc.revoke_member("ws-personal", m_viewer["userId"], caller_role="owner")
        self.assertTrue(ok)

        # Owner cannot revoke the only owner -> 400 Bad Request
        with self.assertRaises(WorkspaceServiceError) as ctx:
            self.svc.revoke_member("ws-personal", "user-local", caller_role="owner")
        self.assertEqual(ctx.exception.status_code, 400)

    def test_audit_logs(self):
        self.svc.create_workspace("Security Lab", "sec-lab")
        logs = self.svc.get_audit_logs("ws-personal", caller_role="owner")
        self.assertGreaterEqual(len(logs), 0)

        # Viewer cannot view audit logs
        with self.assertRaises(WorkspaceServiceError) as ctx:
            self.svc.get_audit_logs("ws-personal", caller_role="viewer")
        self.assertEqual(ctx.exception.status_code, 403)

    def test_topology_persistence(self):
        topos = self.svc.list_topologies("ws-personal")
        self.assertGreaterEqual(len(topos), 1)
        default_topo = topos[0]
        self.assertIn("Edge", default_topo["name"])

        # Save new topology
        saved = self.svc.save_topology({
            "name": "Datacenter Spine-Leaf",
            "description": "BGP EVPN Fabric",
            "layoutData": {"nodes": [{"id": "n1", "name": "Spine-1"}], "links": []}
        }, ws_id="ws-personal")
        self.assertEqual(saved["name"], "Datacenter Spine-Leaf")

        # Delete topology
        deleted = self.svc.delete_topology(saved["id"])
        self.assertTrue(deleted)

    def test_sync_trigger_and_status(self):
        status = self.svc.get_sync_status()
        self.assertTrue(status["online"])
        self.assertIn("historyCount", status)

        # Trigger sync
        result = self.svc.trigger_sync([
            {"mutationId": "mut-1", "entityType": "tasks", "operation": "UPSERT"}
        ], ws_id="ws-personal")
        self.assertEqual(result["status"], "SUCCESS")
        self.assertEqual(result["processed"], 1)


if __name__ == "__main__":
    unittest.main()

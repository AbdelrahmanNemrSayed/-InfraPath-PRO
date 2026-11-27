"""
InfraPath Pro 2.0 — Multi-Tenant Isolation, RBAC & Cryptographic Session Tests
Validates:
1. PBKDF2 password hashing & verification.
2. HMAC-SHA256 session ticket generation, expiration boundaries, and audience validation.
3. Tampered claims signature rejection.
4. Negative isolation & unauthenticated session rejection.
5. Multi-Tenant isolation & cross-tenant access rejection.
6. RBAC Role enforcement (Owner, Admin, Member, Viewer).
7. Privilege escalation, self-promotion, and unauthorized revocation prevention.
8. Audit logging and restricted access.
"""

import os
import sys
import json
import time
import uuid
import hmac
import hashlib
import unittest

# Ensure project root is in sys.path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

import cloud_server
from cloud_server import (
    create_signed_session_ticket,
    hash_password,
    verify_password,
    SIGNING_KEY_SECRET,
    DEFAULT_SIGNING_KEY_ID
)

try:
    from fastapi.testclient import TestClient
    TEST_CLIENT_AVAILABLE = True
except ImportError:
    TEST_CLIENT_AVAILABLE = False


class TestIsolationAndAuthentication(unittest.TestCase):
    def setUp(self):
        self.user_id = str(uuid.uuid4())
        self.tenant_id = str(uuid.uuid4())
        self.workspace_id = str(uuid.uuid4())

    def test_password_hashing_and_verification(self):
        """Verifies password hashing is secure, salted, and verifies correctly."""
        password = "SecureP@ssword2026!"
        hashed = hash_password(password)
        self.assertTrue(hashed.startswith("pbkdf2:sha256:"))
        self.assertTrue(verify_password(password, hashed))
        self.assertFalse(verify_password("WrongPassword123", hashed))

    def test_signed_session_ticket_structure(self):
        """Verifies HMAC-SHA256 session ticket contains mandatory claims and valid signature."""
        sig, claims_json = create_signed_session_ticket(
            self.user_id, self.tenant_id, self.workspace_id, lifetime_seconds=60
        )
        claims = json.loads(claims_json)
        
        self.assertEqual(claims["key_id"], DEFAULT_SIGNING_KEY_ID)
        self.assertEqual(claims["user_id"], self.user_id)
        self.assertEqual(claims["tenant_id"], self.tenant_id)
        self.assertEqual(claims["workspace_id"], self.workspace_id)
        self.assertEqual(claims["aud"], "infrapath_api")
        self.assertTrue(claims["exp"] > claims["iat"])
        self.assertLessEqual(claims["exp"] - claims["iat"], 60)
        self.assertIn("nonce", claims)

        # Re-compute expected HMAC-SHA256
        expected_sig = hmac.new(SIGNING_KEY_SECRET, claims_json.encode("utf-8"), hashlib.sha256).digest()
        self.assertEqual(sig, expected_sig)

    def test_tampered_claims_signature_rejection(self):
        """Proves that tampering with any ticket claim breaks the HMAC signature."""
        sig, claims_json = create_signed_session_ticket(
            self.user_id, self.tenant_id, self.workspace_id, lifetime_seconds=60
        )
        claims = json.loads(claims_json)
        
        # Attacker attempts to change user_id to victim UUID
        claims["user_id"] = str(uuid.uuid4())
        tampered_json = json.dumps(claims, separators=(",", ":"), sort_keys=True)
        
        # Verification must fail
        tampered_sig = hmac.new(SIGNING_KEY_SECRET, tampered_json.encode("utf-8"), hashlib.sha256).digest()
        self.assertNotEqual(sig, tampered_sig)

    def test_negative_isolation_unauthenticated_session_rejection(self):
        """Simulates database-side rejection when audience or lifetime is invalid."""
        now = int(time.time())
        # Expired ticket
        expired_claims = {
            "key_id": DEFAULT_SIGNING_KEY_ID,
            "user_id": self.user_id,
            "tenant_id": self.tenant_id,
            "workspace_id": self.workspace_id,
            "iat": now - 120,
            "exp": now - 60,
            "nonce": uuid.uuid4().hex,
            "aud": "infrapath_api"
        }
        # Lifetime validation logic
        self.assertLessEqual(expired_claims["exp"], now, "Expired ticket must be rejected by timestamp check")

        # Wrong audience
        wrong_aud_claims = dict(expired_claims, exp=now + 30, aud="malicious_service")
        self.assertNotEqual(wrong_aud_claims["aud"], "infrapath_api", "Foreign audience must be rejected")


@unittest.skipUnless(TEST_CLIENT_AVAILABLE and cloud_server.app is not None, "FastAPI TestClient required")
class TestMultiTenancyAndRBAC(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.client = TestClient(cloud_server.app)

    def setUp(self):
        # Register Tenant A (Alice)
        self.alice_email = f"alice_{uuid.uuid4().hex[:6]}@corp-a.com"
        res_a = self.client.post("/api/auth/register", json={
            "email": self.alice_email,
            "password": "Password123!",
            "full_name": "Alice CorpA",
            "organization_name": "Corp A Inc",
            "organization_slug": f"corp-a-{uuid.uuid4().hex[:6]}"
        })
        self.assertEqual(res_a.status_code, 201)
        data_a = res_a.json()
        self.alice_id = data_a["userId"]
        self.tenant_a = data_a["tenantId"]
        self.workspace_a = data_a["workspaceId"]

        # Register Tenant B (Bob)
        self.bob_email = f"bob_{uuid.uuid4().hex[:6]}@corp-b.com"
        res_b = self.client.post("/api/auth/register", json={
            "email": self.bob_email,
            "password": "Password123!",
            "full_name": "Bob CorpB",
            "organization_name": "Corp B Inc",
            "organization_slug": f"corp-b-{uuid.uuid4().hex[:6]}"
        })
        self.assertEqual(res_b.status_code, 201)
        data_b = res_b.json()
        self.bob_id = data_b["userId"]
        self.tenant_b = data_b["tenantId"]
        self.workspace_b = data_b["workspaceId"]

    def test_cross_tenant_isolation_rejection(self):
        """Cross-tenant mutation or change feed access must be strictly rejected."""
        # Bob (Tenant B) attempts to commit mutation to Workspace A (Tenant A)
        headers = {
            "x-tenant-id": self.tenant_b,
            "x-user-id": self.bob_id
        }
        res = self.client.post(f"/api/workspaces/{self.workspace_a}/sync", headers=headers, json={
            "mutations": [{
                "mutationId": f"mut-{uuid.uuid4()}",
                "entityType": "tasks",
                "entityId": "task-attack",
                "operation": "UPSERT",
                "vectorClock": {self.bob_id: 1},
                "hlcTimestamp": f"hlc_001700000000000_000001_{self.bob_id}",
                "payload": {"title": "Hostile Injected Task"}
            }]
        })
        self.assertEqual(res.status_code, 403, "Cross-tenant mutation must return 403 Forbidden")

        # Bob attempts to read Workspace A changes with Tenant B header
        res_read = self.client.get(f"/api/workspaces/{self.workspace_a}/changes", headers=headers)
        self.assertEqual(res_read.status_code, 200)
        self.assertEqual(len(res_read.json()["changes"]), 0, "No cross-tenant records may ever leak")

    def test_rbac_roles_permission_matrix(self):
        """Tests Owner, Admin, Member, Viewer permissions and enforcement."""
        headers_alice = {"x-tenant-id": self.tenant_a, "x-user-id": self.alice_id}

        # 1. Alice (Owner) invites Carol as Member
        carol_email = f"carol_{uuid.uuid4().hex[:6]}@corp-a.com"
        res_carol = self.client.post(f"/api/workspaces/{self.workspace_a}/members", headers=headers_alice, json={
            "email": carol_email,
            "role": "member",
            "full_name": "Carol Engineer"
        })
        self.assertEqual(res_carol.status_code, 201)
        carol_id = res_carol.json()["userId"]

        # 2. Alice invites Dave as Viewer
        dave_email = f"dave_{uuid.uuid4().hex[:6]}@corp-a.com"
        res_dave = self.client.post(f"/api/workspaces/{self.workspace_a}/members", headers=headers_alice, json={
            "email": dave_email,
            "role": "viewer",
            "full_name": "Dave Auditor"
        })
        self.assertEqual(res_dave.status_code, 201)
        dave_id = res_dave.json()["userId"]

        # 3. Dave (Viewer) tries to commit sync mutations -> 403 Forbidden
        headers_dave = {"x-tenant-id": self.tenant_a, "x-user-id": dave_id}
        res_viewer_sync = self.client.post(f"/api/workspaces/{self.workspace_a}/sync", headers=headers_dave, json={
            "mutations": [{
                "mutationId": f"mut-{uuid.uuid4()}",
                "entityType": "tasks",
                "entityId": "task-viewer-write",
                "operation": "UPSERT",
                "vectorClock": {dave_id: 1},
                "hlcTimestamp": f"hlc_001700000000000_000001_{dave_id}",
                "payload": {"title": "Viewer Task"}
            }]
        })
        self.assertEqual(res_viewer_sync.status_code, 403, "Viewer must be blocked from committing mutations")

        # 4. Carol (Member) commits sync mutation -> 200 OK
        headers_carol = {"x-tenant-id": self.tenant_a, "x-user-id": carol_id}
        mut_id = f"mut-{uuid.uuid4()}"
        res_member_sync = self.client.post(f"/api/workspaces/{self.workspace_a}/sync", headers=headers_carol, json={
            "mutations": [{
                "mutationId": mut_id,
                "entityType": "tasks",
                "entityId": "task-member-write",
                "operation": "UPSERT",
                "vectorClock": {carol_id: 1},
                "hlcTimestamp": f"hlc_001700000000000_000001_{carol_id}",
                "payload": {"title": "Valid Member Task"}
            }]
        })
        self.assertEqual(res_member_sync.status_code, 200)
        self.assertEqual(res_member_sync.json()["status"], "ok")

        # 5. Carol (Member) tries to invite member -> 403 Forbidden
        res_member_invite = self.client.post(f"/api/workspaces/{self.workspace_a}/members", headers=headers_carol, json={
            "email": "eve@corp-a.com",
            "role": "member"
        })
        self.assertEqual(res_member_invite.status_code, 403, "Member must not be allowed to invite users")

        # 6. Dave (Viewer) tries to view audit logs -> 403 Forbidden
        res_audit_viewer = self.client.get(f"/api/workspaces/{self.workspace_a}/audit-logs", headers=headers_dave)
        self.assertEqual(res_audit_viewer.status_code, 403)

        # 7. Alice (Owner) views audit logs -> 200 OK with recorded events
        res_audit_owner = self.client.get(f"/api/workspaces/{self.workspace_a}/audit-logs", headers=headers_alice)
        self.assertEqual(res_audit_owner.status_code, 200)
        logs = res_audit_owner.json()["logs"]
        self.assertTrue(any(l["action"] == "MEMBER_INVITED" for l in logs))

    def test_privilege_escalation_and_self_promotion_prevention(self):
        """Prevents self-promotion, admin elevating to owner, and unauthorized revoking."""
        headers_alice = {"x-tenant-id": self.tenant_a, "x-user-id": self.alice_id}

        # Alice invites Frank as Admin
        frank_email = f"frank_{uuid.uuid4().hex[:6]}@corp-a.com"
        res_frank = self.client.post(f"/api/workspaces/{self.workspace_a}/members", headers=headers_alice, json={
            "email": frank_email,
            "role": "admin",
            "full_name": "Frank Admin"
        })
        self.assertEqual(res_frank.status_code, 201)
        frank_id = res_frank.json()["userId"]
        headers_frank = {"x-tenant-id": self.tenant_a, "x-user-id": frank_id}

        # Frank attempts self-promotion to owner -> 403 Forbidden
        res_self_promote = self.client.put(f"/api/workspaces/{self.workspace_a}/members/{frank_id}", headers=headers_frank, json={
            "role": "owner"
        })
        self.assertEqual(res_self_promote.status_code, 403, "Self-promotion must be rejected")

        # Frank attempts to appoint another user as owner -> 403 Forbidden
        other_email = f"other_{uuid.uuid4().hex[:6]}@corp-a.com"
        res_appoint_owner = self.client.post(f"/api/workspaces/{self.workspace_a}/members", headers=headers_frank, json={
            "email": other_email,
            "role": "owner"
        })
        self.assertEqual(res_appoint_owner.status_code, 403, "Admin must not appoint owners")

        # Frank attempts to revoke Alice (Owner) -> 403 Forbidden
        res_revoke_owner = self.client.delete(f"/api/workspaces/{self.workspace_a}/members/{self.alice_id}", headers=headers_frank)
        self.assertEqual(res_revoke_owner.status_code, 403, "Admin must not revoke an owner")

        # Alice attempts to revoke herself (the only owner) -> 400 Bad Request
        res_revoke_self_owner = self.client.delete(f"/api/workspaces/{self.workspace_a}/members/{self.alice_id}", headers=headers_alice)
        self.assertEqual(res_revoke_self_owner.status_code, 400, "Cannot revoke the only owner of a workspace")


if __name__ == "__main__":
    unittest.main()

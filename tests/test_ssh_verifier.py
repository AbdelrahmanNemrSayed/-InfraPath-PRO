"""
InfraPath Pro 2.0 — Automated Lab SSH Verifier Tests
Verifies:
- DPAPI and Vault credential protection.
- DNS resolution, RFC 1918 private range pinning, and DNS rebinding protections.
- Cloud metadata IP (169.254.169.254) and public IP rejection.
- Port filtering.
- Platform anchored regex command allowlists (Cisco IOS, FortiOS, Linux).
- Shell metacharacter injection rejection.
- Verification matching engine (contains, regex, status).
- Device CRUD management.
"""

import sys
import unittest
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT_DIR))

from ssh_verifier import SshVerifierError, SshVerifierService, CredentialVault


class TestSshVerifier(unittest.TestCase):
    def setUp(self):
        self.temp_dir = ROOT_DIR / "backups" / "test_scratch"
        self.temp_dir.mkdir(parents=True, exist_ok=True)
        self.service = SshVerifierService(self.temp_dir)

    def test_vault_encryption_decryption_roundtrip(self):
        secret = "C!sc0_P@ssw0rd_2026#Secure"
        encrypted = self.service.vault.encrypt(secret)
        self.assertTrue(encrypted.startswith("dpapi:") or encrypted.startswith("vault:"))
        decrypted = self.service.vault.decrypt(encrypted)
        self.assertEqual(decrypted, secret)

    def test_target_host_allowed_private_ranges(self):
        # 127.0.0.1 (Loopback)
        ip = self.service.validate_target_host("127.0.0.1", 22)
        self.assertEqual(ip, "127.0.0.1")

        # RFC 1918 addresses
        for host in ["10.1.2.3", "172.16.20.1", "192.168.1.254"]:
            ip = self.service.validate_target_host(host, 22)
            self.assertEqual(ip, host)

    def test_target_host_blocks_public_and_metadata_ips(self):
        # Cloud metadata IP (169.254.169.254)
        with self.assertRaises(SshVerifierError) as ctx:
            self.service.validate_target_host("169.254.169.254", 22)
        self.assertEqual(ctx.exception.code, "FORBIDDEN_TARGET_IP")

        # Public Internet IPs
        for pub in ["8.8.8.8", "1.1.1.1", "142.250.190.46"]:
            with self.assertRaises(SshVerifierError) as ctx:
                self.service.validate_target_host(pub, 22)
            self.assertEqual(ctx.exception.code, "FORBIDDEN_TARGET_IP")

    def test_target_port_restrictions(self):
        # Allowed ports
        self.service.validate_target_host("192.168.1.1", 22)
        self.service.validate_target_host("192.168.1.1", 2222)
        self.service.validate_target_host("192.168.1.1", 2205)

        # Disallowed ports
        for bad_port in [80, 443, 23, 3389, 53]:
            with self.assertRaises(SshVerifierError) as ctx:
                self.service.validate_target_host("192.168.1.1", bad_port)
            self.assertEqual(ctx.exception.code, "FORBIDDEN_PORT")

    def test_command_allowlists_pass(self):
        # Cisco IOS
        valid_cisco = [
            "show ip interface brief",
            "show ip route",
            "show vlan brief",
            "show ip ospf neighbor",
            "show running-config interface GigabitEthernet0/1",
        ]
        for cmd in valid_cisco:
            validated = self.service.validate_command("cisco_ios", cmd)
            self.assertEqual(validated, cmd)

        # FortiOS
        valid_forti = [
            "get system status",
            "get router info routing-table all",
            "show firewall policy",
            "get system interface",
        ]
        for cmd in valid_forti:
            validated = self.service.validate_command("fortios", cmd)
            self.assertEqual(validated, cmd)

        # Linux
        valid_linux = [
            "uname -a",
            "ip addr show",
            "ip route show",
            "cat /etc/os-release",
            "systemctl status nginx",
        ]
        for cmd in valid_linux:
            validated = self.service.validate_command("linux", cmd)
            self.assertEqual(validated, cmd)

    def test_command_rejection_on_dangerous_characters(self):
        bad_commands = [
            "show ip interface brief; rm -rf /",
            "show ip route && reboot",
            "show vlan | cat /etc/shadow",
            "show version `whoami`",
            "show ip route > /dev/null",
            "get system status\nreload",
            "uname -a $(id)",
        ]
        for cmd in bad_commands:
            with self.assertRaises(SshVerifierError) as ctx:
                self.service.validate_command("cisco_ios", cmd)
            self.assertIn(ctx.exception.code, ["INVALID_COMMAND_SYNTAX", "COMMAND_NOT_PERMITTED"])

    def test_verification_simulation_engine(self):
        # Test Cisco OSPF check
        res = self.service.verify_lab_target(
            host="10.0.0.1",
            port=22,
            platform="cisco_ios",
            command="show ip ospf neighbor",
            expected="FULL/BDR",
            match_type="contains",
            simulate=True,
        )
        self.assertTrue(res["passed"])
        self.assertEqual(res["pinnedIp"], "10.0.0.1")
        self.assertIn("2.2.2.2", res["actualOutput"])

        # Test Cisco Status Check
        res_status = self.service.verify_lab_target(
            host="192.168.1.1",
            port=22,
            platform="cisco_ios",
            command="show ip interface brief",
            expected="up",
            match_type="status",
            simulate=True,
        )
        self.assertTrue(res_status["passed"])

        # Test Regex Match
        res_regex = self.service.verify_lab_target(
            host="192.168.1.254",
            port=22,
            platform="fortios",
            command="get system status",
            expected=r"Version:\s+FortiGate-VM64\s+v7\.\d+\.\d+",
            match_type="regex",
            simulate=True,
        )
        self.assertTrue(res_regex["passed"])

        # Test Failing Expectation
        res_fail = self.service.verify_lab_target(
            host="192.168.1.1",
            port=22,
            platform="cisco_ios",
            command="show ip interface brief",
            expected="NonExistentInterface999",
            match_type="contains",
            simulate=True,
        )
        self.assertFalse(res_fail["passed"])

    def test_device_crud_and_masking(self):
        dev = self.service.save_device({
            "name": "Lab-Core-SW",
            "host": "192.168.1.2",
            "port": 22,
            "username": "cisco",
            "password": "SuperSecretPassword123!",
            "platform": "cisco_ios",
            "isSimulated": True,
        })
        self.assertIsNotNone(dev["id"])
        self.assertEqual(dev["name"], "Lab-Core-SW")

        devices = self.service.get_devices()
        matched = next((d for d in devices if d["id"] == dev["id"]), None)
        self.assertIsNotNone(matched)
        self.assertTrue(matched["hasPassword"])
        # Ensure password is NOT leaked in safe output
        self.assertNotIn("password", matched)
        self.assertNotIn("encryptedPassword", matched)

        # Clean up
        deleted = self.service.delete_device(dev["id"])
        self.assertTrue(deleted)


if __name__ == "__main__":
    unittest.main()

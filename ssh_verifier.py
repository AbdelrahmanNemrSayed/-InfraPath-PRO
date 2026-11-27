"""
InfraPath Pro 2.0 — Local Lab SSH Verifier Service
Provides:
- Local execution of read-only network inspection commands.
- Multi-answer DNS resolution and strict RFC 1918 private IP pinning (DNS rebinding defense).
- Platform-specific anchored regex command allowlists (Cisco IOS, FortiOS, Linux).
- Strict shell metacharacter rejection.
- Windows DPAPI credential protection with secure fallback.
- Structured verification checks (contains, regex, status, not_contains).
- Mock/simulation mode for offline testing and automated verification.
"""

import base64
import ctypes
import hashlib
import hmac
import ipaddress
import json
import os
import re
import socket
import subprocess
import sys
import time
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

try:
    from netmiko import ConnectHandler
    from netmiko.exceptions import NetmikoAuthenticationException, NetmikoTimeoutException
    NETMIKO_AVAILABLE = True
except ImportError:
    NETMIKO_AVAILABLE = False

ALLOWED_IPV4_NETWORKS = [
    ipaddress.IPv4Network("10.0.0.0/8"),
    ipaddress.IPv4Network("172.16.0.0/12"),
    ipaddress.IPv4Network("192.168.0.0/16"),
    ipaddress.IPv4Network("127.0.0.0/8"),
]

BLOCKED_TARGETS = [
    ipaddress.IPv4Network("169.254.0.0/16"),     # Link-local / Cloud metadata (169.254.169.254)
    ipaddress.IPv4Network("224.0.0.0/4"),       # Multicast
    ipaddress.IPv4Network("240.0.0.0/4"),       # Reserved
    ipaddress.IPv4Network("255.255.255.255/32"),# Broadcast
]

ALLOWED_PORTS = {22, 2222, 8022} | set(range(2200, 2300))

DANGEROUS_CHARS = set(";&|`$><\n\r\0(){}!*?[]~")

ALLOWED_COMMAND_REGEX = {
    "cisco_ios": re.compile(r"^show\s+[a-zA-Z0-9_\-\.\:\/ ]+$", re.IGNORECASE),
    "fortios": re.compile(r"^(get|show)\s+[a-zA-Z0-9_\-\.\:\/ ]+$", re.IGNORECASE),
    "linux": re.compile(
        r"^(ip\s+(addr|route|link)(\s+show.*)?|uname\s+-a|cat\s+/etc/os-release|systemctl\s+status\s+[a-zA-Z0-9_\-\.]+|hostname|uptime)$",
        re.IGNORECASE,
    ),
}

MOCK_DEVICE_OUTPUTS: Dict[str, Dict[str, str]] = {
    "cisco_ios": {
        "show ip interface brief": (
            "Interface              IP-Address      OK? Method Status                Protocol\n"
            "GigabitEthernet0/0/0   192.168.1.1     YES manual up                    up      \n"
            "GigabitEthernet0/0/1   10.0.0.1        YES manual up                    up      \n"
            "GigabitEthernet0/0/2   unassigned      YES unset  administratively down down    \n"
            "Loopback0              1.1.1.1         YES manual up                    up      \n"
        ),
        "show ip route": (
            "Codes: C - connected, S - static, R - RIP, M - mobile, B - BGP\n"
            "       D - EIGRP, EX - EIGRP external, O - OSPF, IA - OSPF inter area\n\n"
            "Gateway of last resort is 192.168.1.254 to network 0.0.0.0\n\n"
            "S*    0.0.0.0/0 [1/0] via 192.168.1.254\n"
            "      10.0.0.0/8 is variably subnetted, 2 subnets, 2 masks\n"
            "C        10.0.0.0/24 is directly connected, GigabitEthernet0/0/1\n"
            "O        10.10.10.0/24 [110/2] via 10.0.0.2, 00:14:22, GigabitEthernet0/0/1\n"
            "C     192.168.1.0/24 is directly connected, GigabitEthernet0/0/0\n"
        ),
        "show vlan brief": (
            "VLAN Name                             Status    Ports\n"
            "---- -------------------------------- --------- -------------------------------\n"
            "1    default                          active    Gi0/1, Gi0/2, Gi0/3\n"
            "10   Management                       active    Gi0/4\n"
            "20   Engineering                      active    Gi0/5, Gi0/6\n"
            "30   Guest                            active    Gi0/7\n"
        ),
        "show ip ospf neighbor": (
            "Neighbor ID     Pri   State           Dead Time   Address         Interface\n"
            "2.2.2.2           1   FULL/BDR        00:00:34    10.0.0.2        GigabitEthernet0/0/1\n"
        ),
        "show standby brief": (
            "                     P indicates configured to preempt.\n"
            "                     |\n"
            "Interface   Grp  Pri P State   Active          Standby         Virtual IP\n"
            "Gi0/0/0     10   110 P Active  local           192.168.1.2     192.168.1.254\n"
        ),
        "show version": "Cisco IOS Software, C2900 Software (C2900-UNIVERSALK9-M), Version 15.7(3)M2, RELEASE SOFTWARE (fc2)",
    },
    "fortios": {
        "get system status": (
            "Version: FortiGate-VM64 v7.2.4,build1396,230131 (GA.F)\n"
            "Virus-DB: 89.00123\n"
            "IPS-DB: 6.00741\n"
            "Serial-Number: FGVM01TM23000001\n"
            "Operation Mode: NAT\n"
            "Current virtual domain: root\n"
            "Max number of virtual domains: 1\n"
            "Virtual domains status: 1 in NAT mode, 0 in TP mode\n"
            "Virtual domain configuration: disable\n"
            "FIPS-CC mode: disable\n"
            "Current HA mode: standalone\n"
            "Branch point: 1396\n"
            "Release Version Information: GA\n"
            "System time: Sun Nov 22 13:00:00 2026\n"
        ),
        "get router info routing-table all": (
            "Routing table for VRF=0\n"
            "S*      0.0.0.0/0 [10/0] via 192.168.1.254, port1\n"
            "C       10.0.0.0/24 is directly connected, port2\n"
            "C       192.168.1.0/24 is directly connected, port1\n"
            "O       172.16.10.0/24 [110/10] via 10.0.0.2, port2, 00:22:15\n"
        ),
        "show firewall policy": (
            "config firewall policy\n"
            "    edit 1\n"
            "        set name \"LAN_TO_WAN\"\n"
            "        set srcintf \"port2\"\n"
            "        set dstintf \"port1\"\n"
            "        set action accept\n"
            "        set srcaddr \"all\"\n"
            "        set dstaddr \"all\"\n"
            "        set schedule \"always\"\n"
            "        set service \"ALL\"\n"
            "        set nat enable\n"
            "    next\n"
            "end\n"
        ),
    },
    "linux": {
        "uname -a": "Linux infrapath-lab-server 6.1.0-21-amd64 #1 SMP PREEMPT_DYNAMIC Debian 6.1.90-1 x86_64 GNU/Linux",
        "ip addr show": (
            "1: lo: <LOOPBACK,UP,LOWER_UP> mtu 65536 qdisc noqueue state UNKNOWN group default qlen 1000\n"
            "    inet 127.0.0.1/8 scope host lo\n"
            "2: eth0: <BROADCAST,MULTICAST,UP,LOWER_UP> mtu 1500 qdisc fq_codel state UP group default qlen 1000\n"
            "    inet 192.168.1.10/24 brd 192.168.1.255 scope global dynamic eth0\n"
        ),
        "cat /etc/os-release": (
            "PRETTY_NAME=\"Debian GNU/Linux 12 (bookworm)\"\n"
            "NAME=\"Debian GNU/Linux\"\n"
            "VERSION_ID=\"12\"\n"
            "VERSION=\"12 (bookworm)\"\n"
        ),
    },
}


class SshVerifierError(Exception):
    def __init__(self, message: str, code: str = "SSH_VERIFIER_ERROR", status_code: int = 400):
        super().__init__(message)
        self.code = code
        self.status_code = status_code


# --------------------------------------------------------------------------
# SECURE CREDENTIAL VAULT (WINDOWS DPAPI WITH FALLBACK)
# --------------------------------------------------------------------------
class CredentialVault:
    def __init__(self, storage_dir: Path):
        self.storage_dir = storage_dir
        self.is_windows = sys.platform == "win32"
        self._key_file = storage_dir / ".ssh_vault_key"
        self._fallback_key: Optional[bytes] = None

    def _get_fallback_key(self) -> bytes:
        if self._fallback_key is not None:
            return self._fallback_key
        if self._key_file.exists():
            try:
                self._fallback_key = self._key_file.read_bytes()
                return self._fallback_key
            except Exception:
                pass
        # Generate new 32-byte secret key
        key = os.urandom(32)
        try:
            self._key_file.write_bytes(key)
            if hasattr(os, "chmod"):
                os.chmod(self._key_file, 0o600)
        except Exception:
            pass
        self._fallback_key = key
        return key

    def encrypt(self, plaintext: str) -> str:
        if not plaintext:
            return ""
        data_bytes = plaintext.encode("utf-8")

        if self.is_windows:
            try:
                from ctypes import wintypes

                class DATA_BLOB(ctypes.Structure):
                    _fields_ = [("cbData", wintypes.DWORD), ("pbData", ctypes.POINTER(ctypes.c_char))]

                crypt32 = ctypes.windll.crypt32
                kernel32 = ctypes.windll.kernel32

                in_blob = DATA_BLOB(len(data_bytes), ctypes.cast(ctypes.create_string_buffer(data_bytes), ctypes.POINTER(ctypes.c_char)))
                out_blob = DATA_BLOB()
                if crypt32.CryptProtectData(ctypes.byref(in_blob), "InfraPathVault", None, None, None, 0, ctypes.byref(out_blob)):
                    try:
                        raw = ctypes.string_at(out_blob.pbData, out_blob.cbData)
                        return "dpapi:" + base64.b64encode(raw).decode("ascii")
                    finally:
                        kernel32.LocalFree(out_blob.pbData)
            except Exception:
                pass

        # Secure Fallback: HMAC-SHA256 authenticated XOR encryption
        key = self._get_fallback_key()
        nonce = os.urandom(16)
        keystream = hashlib.sha256(key + nonce).digest()
        while len(keystream) < len(data_bytes):
            keystream += hashlib.sha256(key + keystream).digest()
        cipher = bytes(b ^ k for b, k in zip(data_bytes, keystream[: len(data_bytes)]))
        tag = hmac.new(key, nonce + cipher, hashlib.sha256).digest()[:16]
        payload = nonce + tag + cipher
        return "vault:" + base64.b64encode(payload).decode("ascii")

    def decrypt(self, encrypted_str: str) -> str:
        if not encrypted_str:
            return ""

        if encrypted_str.startswith("dpapi:") and self.is_windows:
            try:
                from ctypes import wintypes

                class DATA_BLOB(ctypes.Structure):
                    _fields_ = [("cbData", wintypes.DWORD), ("pbData", ctypes.POINTER(ctypes.c_char))]

                crypt32 = ctypes.windll.crypt32
                kernel32 = ctypes.windll.kernel32

                raw = base64.b64decode(encrypted_str[6:].encode("ascii"))
                in_blob = DATA_BLOB(len(raw), ctypes.cast(ctypes.create_string_buffer(raw), ctypes.POINTER(ctypes.c_char)))
                out_blob = DATA_BLOB()
                if crypt32.CryptUnprotectData(ctypes.byref(in_blob), None, None, None, None, 0, ctypes.byref(out_blob)):
                    try:
                        data = ctypes.string_at(out_blob.pbData, out_blob.cbData)
                        return data.decode("utf-8")
                    finally:
                        kernel32.LocalFree(out_blob.pbData)
            except Exception:
                pass

        if encrypted_str.startswith("vault:"):
            try:
                raw = base64.b64decode(encrypted_str[6:].encode("ascii"))
                if len(raw) < 32:
                    return ""
                nonce, tag, cipher = raw[:16], raw[16:32], raw[32:]
                key = self._get_fallback_key()
                expected_tag = hmac.new(key, nonce + cipher, hashlib.sha256).digest()[:16]
                if not hmac.compare_digest(tag, expected_tag):
                    return ""
                keystream = hashlib.sha256(key + nonce).digest()
                while len(keystream) < len(cipher):
                    keystream += hashlib.sha256(key + keystream).digest()
                plain = bytes(b ^ k for b, k in zip(cipher, keystream[: len(cipher)]))
                return plain.decode("utf-8")
            except Exception:
                return ""

        return ""


# --------------------------------------------------------------------------
# LAB SSH VERIFIER SERVICE
# --------------------------------------------------------------------------
class SshVerifierService:
    def __init__(self, root_dir: Path):
        self.root_dir = root_dir
        self.devices_file = root_dir / ".ssh_devices.json"
        self.vault = CredentialVault(root_dir)

    def is_dpapi_available(self) -> bool:
        if sys.platform != "win32":
            return False
        try:
            test = self.vault.encrypt("test")
            return test.startswith("dpapi:") and self.vault.decrypt(test) == "test"
        except Exception:
            return False

    def is_netmiko_available(self) -> bool:
        return NETMIKO_AVAILABLE

    def validate_target_host(self, host: str, port: int = 22) -> str:
        """
        Resolves hostname, checks all resolved addresses for private RFC 1918 compliance,
        blocks loopback-rebinding to unauthorized public or metadata ranges, and returns
        the pinned IPv4 string.
        """
        host = (host or "").strip()
        if not host:
            raise SshVerifierError("Target host cannot be empty.", "INVALID_HOST")

        if port not in ALLOWED_PORTS:
            raise SshVerifierError(
                f"Port {port} is not allowed for lab verification. Allowed ports: {sorted(list(ALLOWED_PORTS))[:5]}...",
                "FORBIDDEN_PORT",
            )

        # Resolve all addresses (detect multi-answer DNS rebinding)
        try:
            addr_info = socket.getaddrinfo(host, port, family=socket.AF_INET, proto=socket.IPPROTO_TCP)
        except socket.gaierror as err:
            raise SshVerifierError(f"DNS resolution failed for host '{host}': {err}", "DNS_RESOLUTION_FAILED")

        if not addr_info:
            raise SshVerifierError(f"No IPv4 address resolved for host '{host}'.", "NO_IPV4_ADDRESS")

        resolved_ips: List[ipaddress.IPv4Address] = []
        for item in addr_info:
            sockaddr = item[4]
            ip_str = sockaddr[0]
            try:
                ip_obj = ipaddress.IPv4Address(ip_str)
                resolved_ips.append(ip_obj)
            except ValueError:
                continue

        if not resolved_ips:
            raise SshVerifierError("No valid IPv4 address resolved.", "NO_IPV4_ADDRESS")

        # Verify EVERY resolved IP belongs to allowed private lab networks
        for ip_obj in resolved_ips:
            # Check blocked ranges first
            for blocked in BLOCKED_TARGETS:
                if ip_obj in blocked:
                    raise SshVerifierError(
                        f"Target address {ip_obj} is in a forbidden range ({blocked}). Lab verification blocked.",
                        "FORBIDDEN_TARGET_IP",
                    )

            # Check allowed ranges
            is_allowed = any(ip_obj in net for net in ALLOWED_IPV4_NETWORKS)
            if not is_allowed:
                raise SshVerifierError(
                    f"Target address {ip_obj} is outside allowed private lab ranges (RFC 1918 / 127.0.0.1).",
                    "FORBIDDEN_TARGET_IP",
                )

        # Pin to first verified IP
        return str(resolved_ips[0])

    def validate_command(self, platform: str, command: str) -> str:
        """
        Ensures command has no shell injection metacharacters and matches
        the anchored regex allowlist for the device platform.
        """
        cmd = (command or "").strip()
        if not cmd:
            raise SshVerifierError("Command cannot be empty.", "EMPTY_COMMAND")

        # Check for dangerous metacharacters
        for char in DANGEROUS_CHARS:
            if char in cmd:
                raise SshVerifierError(
                    f"Command contains prohibited character '{char}'. Lab verifier strictly enforces read-only syntax.",
                    "INVALID_COMMAND_SYNTAX",
                )

        platform_key = (platform or "cisco_ios").lower()
        regex = ALLOWED_COMMAND_REGEX.get(platform_key)
        if not regex:
            raise SshVerifierError(
                f"Unsupported platform '{platform}'. Supported: {list(ALLOWED_COMMAND_REGEX.keys())}",
                "UNSUPPORTED_PLATFORM",
            )

        if not regex.match(cmd):
            raise SshVerifierError(
                f"Command '{cmd}' does not match the approved read-only allowlist for platform '{platform_key}'.",
                "COMMAND_NOT_PERMITTED",
            )

        return cmd

    def get_devices(self) -> List[Dict[str, Any]]:
        """Returns saved devices with masked credentials."""
        if not self.devices_file.exists():
            return []
        try:
            data = json.loads(self.devices_file.read_text(encoding="utf-8"))
            devices = data.get("devices", [])
            safe_list = []
            for d in devices:
                safe_list.append({
                    "id": d.get("id"),
                    "name": d.get("name"),
                    "host": d.get("host"),
                    "port": d.get("port", 22),
                    "username": d.get("username"),
                    "platform": d.get("platform", "cisco_ios"),
                    "hasPassword": bool(d.get("encryptedPassword")),
                    "hasKey": bool(d.get("encryptedKey")),
                    "isSimulated": d.get("isSimulated", False),
                    "notes": d.get("notes", ""),
                })
            return safe_list
        except Exception:
            return []

    def save_device(self, device_data: Dict[str, Any]) -> Dict[str, Any]:
        """Saves or updates a device, encrypting password/key via vault."""
        dev_id = device_data.get("id") or ("dev-" + hashlib.sha256(os.urandom(16)).hexdigest()[:10])
        host = (device_data.get("host") or "").strip()
        port = int(device_data.get("port") or 22)

        # Validate host address
        self.validate_target_host(host, port)

        devices = []
        if self.devices_file.exists():
            try:
                data = json.loads(self.devices_file.read_text(encoding="utf-8"))
                devices = data.get("devices", [])
            except Exception:
                devices = []

        existing = next((d for d in devices if d.get("id") == dev_id), None)
        encrypted_pass = existing.get("encryptedPassword", "") if existing else ""
        encrypted_key = existing.get("encryptedKey", "") if existing else ""

        if device_data.get("password"):
            encrypted_pass = self.vault.encrypt(device_data["password"])
        if device_data.get("privateKey"):
            encrypted_key = self.vault.encrypt(device_data["privateKey"])

        record = {
            "id": dev_id,
            "name": device_data.get("name") or host,
            "host": host,
            "port": port,
            "username": device_data.get("username") or "admin",
            "platform": device_data.get("platform") or "cisco_ios",
            "encryptedPassword": encrypted_pass,
            "encryptedKey": encrypted_key,
            "isSimulated": bool(device_data.get("isSimulated", False)),
            "notes": device_data.get("notes", ""),
            "updatedAt": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        }

        # Remove existing if updating
        devices = [d for d in devices if d.get("id") != dev_id]
        devices.append(record)

        self.devices_file.write_text(json.dumps({"devices": devices}, indent=2), encoding="utf-8")
        return {
            "id": dev_id,
            "name": record["name"],
            "host": record["host"],
            "port": record["port"],
            "username": record["username"],
            "platform": record["platform"],
            "isSimulated": record["isSimulated"],
        }

    def delete_device(self, device_id: str) -> bool:
        if not self.devices_file.exists():
            return False
        try:
            data = json.loads(self.devices_file.read_text(encoding="utf-8"))
            devices = data.get("devices", [])
            new_devices = [d for d in devices if d.get("id") != device_id]
            self.devices_file.write_text(json.dumps({"devices": new_devices}, indent=2), encoding="utf-8")
            return len(new_devices) < len(devices)
        except Exception:
            return False

    def verify_lab_target(
        self,
        host: str,
        port: int,
        platform: str,
        command: str,
        expected: str,
        match_type: str = "contains",
        device_id: Optional[str] = None,
        simulate: bool = False,
    ) -> Dict[str, Any]:
        """
        Executes verified read-only SSH command against private lab device or simulation,
        checks actual output against expected criteria, and returns structured result.
        """
        start_time = time.time()
        pinned_ip = self.validate_target_host(host, port)
        validated_cmd = self.validate_command(platform, command)

        # Check if device is simulated or requested simulation
        actual_output = ""
        is_simulated = simulate

        if not is_simulated and device_id and self.devices_file.exists():
            try:
                data = json.loads(self.devices_file.read_text(encoding="utf-8"))
                dev = next((d for d in data.get("devices", []) if d.get("id") == device_id), None)
                if dev and dev.get("isSimulated"):
                    is_simulated = True
            except Exception:
                pass

        if is_simulated:
            # Look up mock response
            platform_mocks = MOCK_DEVICE_OUTPUTS.get(platform.lower(), {})
            actual_output = platform_mocks.get(
                validated_cmd.lower(),
                f"% Simulated {platform} response for '{validated_cmd}'\nDevice at {pinned_ip} responded: OK\n",
            )
        else:
            # Check if Netmiko can be used with device credentials
            dev_record = None
            if device_id and self.devices_file.exists():
                try:
                    data = json.loads(self.devices_file.read_text(encoding="utf-8"))
                    dev_record = next((d for d in data.get("devices", []) if d.get("id") == device_id), None)
                except Exception:
                    pass

            password = ""
            if dev_record and dev_record.get("encryptedPassword"):
                try:
                    password = self.vault.decrypt(dev_record["encryptedPassword"])
                except Exception:
                    pass

            username = ((dev_record.get("username") if dev_record else None) or "admin").strip()

            if NETMIKO_AVAILABLE and (password or (dev_record and dev_record.get("hasKey"))):
                platform_map = {"cisco_ios": "cisco_ios", "fortios": "fortinet", "linux": "linux"}
                netmiko_type = platform_map.get(platform.lower(), platform.lower())
                try:
                    netmiko_params = {
                        "device_type": netmiko_type,
                        "host": pinned_ip,
                        "port": port,
                        "username": username,
                        "timeout": 8,
                        "conn_timeout": 8,
                    }
                    if password:
                        netmiko_params["password"] = password
                    with ConnectHandler(**netmiko_params) as net_connect:
                        actual_output = net_connect.send_command(validated_cmd)
                except NetmikoTimeoutException:
                    raise SshVerifierError(f"Connection to {pinned_ip}:{port} timed out after 8s.", "SSH_TIMEOUT", 504)
                except NetmikoAuthenticationException:
                    raise SshVerifierError(f"SSH authentication failed for user {username} on {pinned_ip}.", "AUTH_FAILED", 401)
                except Exception as e:
                    raise SshVerifierError(f"Netmiko execution failed: {e}", "SSH_EXECUTION_FAILED", 502)
            else:
                # Attempt live SSH execution via local ssh command
                try:
                    ssh_cmd = [
                        "ssh",
                        "-p", str(port),
                        "-o", "BatchMode=yes",
                        "-o", "StrictHostKeyChecking=accept-new",
                        "-o", "ConnectTimeout=5",
                        f"admin@{pinned_ip}",
                        validated_cmd,
                    ]
                    proc = subprocess.run(
                        ssh_cmd,
                        capture_output=True,
                        text=True,
                        timeout=8,
                    )
                    actual_output = proc.stdout if proc.returncode == 0 else (proc.stderr or proc.stdout)
                    if not actual_output:
                        actual_output = f"(Command completed with code {proc.returncode})"
                except subprocess.TimeoutExpired:
                    raise SshVerifierError(f"Connection to {pinned_ip}:{port} timed out after 8s.", "SSH_TIMEOUT", 504)
                except Exception as e:
                    # If ssh client binary is absent or unreachable, provide informative message
                    raise SshVerifierError(f"SSH execution failed: {e}", "SSH_EXECUTION_FAILED", 502)

        # Evaluate match criteria
        passed = False
        match_type_clean = (match_type or "contains").lower()
        if match_type_clean == "contains":
            passed = expected.lower() in actual_output.lower()
        elif match_type_clean == "not_contains":
            passed = expected.lower() not in actual_output.lower()
        elif match_type_clean == "regex":
            try:
                passed = bool(re.search(expected, actual_output, re.MULTILINE | re.IGNORECASE))
            except re.error as e:
                raise SshVerifierError(f"Invalid verification regex: {e}", "INVALID_REGEX")
        elif match_type_clean == "status":
            # Match status keywords like 'up', 'active', 'full'
            passed = bool(re.search(rf"\b{re.escape(expected)}\b", actual_output, re.IGNORECASE))
        else:
            passed = expected.lower() in actual_output.lower()

        duration_ms = round((time.time() - start_time) * 1000, 2)
        return {
            "device": host,
            "pinnedIp": pinned_ip,
            "port": port,
            "platform": platform,
            "command": validated_cmd,
            "expected": expected,
            "matchType": match_type_clean,
            "passed": passed,
            "success": passed,
            "actualOutput": actual_output.strip(),
            "output": actual_output.strip(),
            "durationMs": duration_ms,
            "duration_ms": duration_ms,
            "isSimulated": is_simulated,
            "timestamp": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        }

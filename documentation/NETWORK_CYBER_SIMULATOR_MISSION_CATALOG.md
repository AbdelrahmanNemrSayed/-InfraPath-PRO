# InfraPath Pro 2.0 — Network & Cyber Security Simulator Mission Catalog

> **Catalog Version:** 1.0.0  
> **Total Scenarios:** 20 Guided Missions · 5 SOC Incidents · 5 CTF Challenges  
> **Language Support:** Complete English & Arabic (العربية) Parity  
> **Total Experience Points Available:** 4,850 XP  

---

## 1. Overview & Pedagogical Roadmap

The **Mission Catalog** provides a progressive curriculum aligned with real-world enterprise infrastructure and cybersecurity certifications (Cisco CCNA 200-301, CompTIA Network+ & Security+, Fortinet NSE 4, and Blue Team Tier 1 operations).

The 20 Guided Missions are grouped into four specialized tracks:
- **Track 1: Host Fundamentals & Layer 2/3 Triage (Missions 01 – 08)**
- **Track 2: Enterprise Switching, VLANs & Trunking (Missions 09 – 11, 14)**
- **Track 3: Enterprise Routing & Dynamic Protocols (Missions 12 – 13)**
- **Track 4: Perimeter Security, Firewalls & Defense (Missions 15 – 20)**

---

## 2. Guided Missions Directory (Missions 01 – 20)

### Track 1: Host Fundamentals & Layer 2/3 Triage

#### Mission 01: Host IP & Subnet Mask Mismatch (`m-01-ip-repair`)
- **Arabic Title:** المهمة 01: تعارض عنوان IP وقناع الشبكة الفرعية
- **Category:** Host Configuration · **Difficulty:** Beginner (Level 1)
- **Rewards:** 100 XP · 20 Coins
- **Topology:** `pc-1` (192.168.1.10/24) ── `sw-1` (Switch) ── `pc-2` (192.168.2.15/24)
- **Problem Statement:** `pc-2` was incorrectly configured with an IP address from `192.168.2.0/24`, preventing local communication with `pc-1`.
- **Objectives:**
  1. Inspect network configuration on `pc-2` (`ipconfig`).
  2. Reassign `pc-2` to `192.168.1.15` with mask `255.255.255.0`.
  3. Verify ICMP reachability to `pc-1` (`192.168.1.10`).

---

#### Mission 02: Broken Default Gateway Configuration (`m-02-default-gateway`)
- **Arabic Title:** المهمة 02: بوابة افتراضية غير صالحة
- **Category:** Host Configuration · **Difficulty:** Beginner (Level 1)
- **Rewards:** 100 XP · 20 Coins
- **Topology:** `ws-eng` (Workstation) ── `sw-edge` ── `rtr-gw` (10.0.0.1/24) ── `srv-web` (172.16.0.10)
- **Problem Statement:** Engineering workstation cannot reach the intranet web server because its default gateway was set to an unreachable address (`10.0.0.254` instead of `10.0.0.1`).
- **Objectives:**
  1. Discover router gateway IP via ARP or router inspection.
  2. Update workstation default gateway to `10.0.0.1`.
  3. Test connectivity to `172.16.0.10`.

---

#### Mission 03: Resolving DNS Lookup Failures (`m-03-dns-resolution`)
- **Arabic Title:** المهمة 03: معالجة فشل الاستعلام عن أسماء النطاقات (DNS)
- **Category:** Systems Triage · **Difficulty:** Beginner (Level 1)
- **Rewards:** 100 XP · 20 Coins
- **Topology:** `client-01` ── `rtr-core` ── `dns-srv` (192.168.50.2)
- **Problem Statement:** Client can ping IP addresses but fails to resolve domain names (`intranet.local`) due to a loopback or nonexistent DNS server setting.
- **Objectives:**
  1. Check client DNS settings (`ipconfig /all` or `resolvectl`).
  2. Update primary DNS server to `192.168.50.2`.
  3. Verify domain resolution with `nslookup intranet.local`.

---

#### Mission 04: DHCP Lease & Auto-Configuration (`m-04-dhcp-scope`)
- **Arabic Title:** المهمة 04: تكوين نطاق DHCP وتوزيع العناوين التلقائي
- **Category:** Infrastructure Services · **Difficulty:** Intermediate (Level 1)
- **Rewards:** 150 XP · 30 Coins
- **Topology:** `client-pc` ── `sw-floor1` ── `srv-dhcp` (10.10.10.2)
- **Problem Statement:** Client PC receives an APIPA address (`169.254.x.x`) because the DHCP server scope is disabled or port forwarding is blocked.
- **Objectives:**
  1. Inspect DHCP service status on `srv-dhcp`.
  2. Start DHCP scope for `10.10.10.0/24`.
  3. Issue `ipconfig /renew` on client and confirm receipt of dynamic lease.

---

#### Mission 05: ARP Table & Layer 2 Resolution (`m-05-arp-table`)
- **Arabic Title:** المهمة 05: جدول ARP وحل عناوين الطبقة الثانية
- **Category:** Layer 2 Triage · **Difficulty:** Beginner (Level 1)
- **Rewards:** 100 XP · 20 Coins
- **Topology:** `host-a` ── `sw-core` ── `host-b`
- **Problem Statement:** Stale or conflicting static ARP entry on `host-a` causes dropped packets to `host-b`.
- **Objectives:**
  1. Display ARP cache using `arp -a`.
  2. Clear invalid ARP cache entry or replace with dynamic resolution.
  3. Confirm updated MAC entry and successful ping.

---

#### Mission 06: TCP Port Reachability & Socket Triage (`m-06-tcp-udp-diagnostics`)
- **Arabic Title:** المهمة 06: تشخيص منافذ TCP/UDP واستجابة المقابس البرمجية
- **Category:** Systems Diagnostics · **Difficulty:** Intermediate (Level 1)
- **Rewards:** 150 XP · 30 Coins
- **Topology:** `ws-ops` ── `fw-internal` ── `srv-app` (10.20.0.100)
- **Problem Statement:** Web browser connects to HTTP (port 80) but fails on HTTPS (port 443) because the web daemon is only bound to port 80.
- **Objectives:**
  1. Inspect listening ports on `srv-app` with `netstat -tuln`.
  2. Enable SSL binding on port 443 in the web service configuration.
  3. Verify port 443 is in `LISTEN` state and accessible.

---

#### Mission 07: Windows Network Diagnostic Suite (`m-07-win-cli-triage`)
- **Arabic Title:** المهمة 07: حزمة تشخيص شبكات ويندوز المتقدمة
- **Category:** Windows Administration · **Difficulty:** Beginner (Level 1)
- **Rewards:** 100 XP · 20 Coins
- **Topology:** `win-station-1` ── `sw-access` ── `rtr-hq`
- **Problem Statement:** System administrator needs full network posture audit using native Windows command-line tools.
- **Objectives:**
  1. Execute `ipconfig /all` and extract default gateway and physical MAC.
  2. Execute `route print` and identify active default route (`0.0.0.0/0`).
  3. Execute `netstat -ano` and map listening processes.

---

#### Mission 08: End-to-End Layer 2 LAN Verification (`m-08-lan-connectivity`)
- **Arabic Title:** المهمة 08: التحقق الشامل من اتصال الشبكة المحلية (الطبقة الثانية)
- **Category:** Layer 2 Triage · **Difficulty:** Beginner (Level 1)
- **Rewards:** 100 XP · 20 Coins
- **Topology:** `pc-sales` ── `sw-sales` ── `pc-mgr`
- **Problem Statement:** Physical interface connecting `pc-sales` to `sw-sales` was administratively disabled (`shutdown`).
- **Objectives:**
  1. Inspect switch interface status (`show interfaces status`).
  2. Issue `no shutdown` on interface connecting to `pc-sales`.
  3. Validate full-duplex 1 Gbps link negotiation and ping.

---

### Track 2: Enterprise Switching, VLANs & Trunking

#### Mission 09: Departmental VLAN Segmentation (`m-09-vlan-segmentation`)
- **Arabic Title:** المهمة 09: تقسيم الشبكة المحلية إلى شبكات افتراضية VLAN
- **Category:** Switching · **Difficulty:** Intermediate (Level 2)
- **Rewards:** 150 XP · 30 Coins
- **Topology:** `sw-access` with `pc-hr` (VLAN 10) and `pc-finance` (VLAN 20)
- **Problem Statement:** `pc-finance` is plugged into an access port assigned to VLAN 10, causing security policy violation and broadcast domain leakage.
- **Objectives:**
  1. Query VLAN membership (`show vlan brief`).
  2. Reassign port to access VLAN 20 (`switchport access vlan 20`).
  3. Verify isolation between VLAN 10 and VLAN 20.

---

#### Mission 10: 802.1Q Multi-VLAN Trunking (`m-10-trunking-8021q`)
- **Arabic Title:** المهمة 10: ربط المفاتيح عبر قنوات التمرير 802.1Q Trunk
- **Category:** Switching · **Difficulty:** Intermediate (Level 2)
- **Rewards:** 150 XP · 30 Coins
- **Topology:** `sw-dist-1` ═══ (Trunk Link) ═══ `sw-dist-2`
- **Problem Statement:** Inter-switch link is operating in access mode, dropping traffic for VLANs 10, 20, and 30.
- **Objectives:**
  1. Inspect trunk status (`show interfaces trunk`).
  2. Configure trunk encapsulation and mode:
     ```cisco
     interface gig0/1
      switchport mode trunk
      switchport trunk allowed vlan 10,20,30
     ```
  3. Verify 802.1Q encapsulation is active.

---

#### Mission 11: Inter-VLAN Router-on-a-Stick (`m-11-router-on-stick`)
- **Arabic Title:** المهمة 11: التوجيه بين شبكات VLAN عبر الراوتر (Router-on-a-Stick)
- **Category:** Routing & Switching · **Difficulty:** Advanced (Level 2)
- **Rewards:** 200 XP · 40 Coins
- **Topology:** `rtr-gateway` ── (802.1Q Sub-interfaces) ── `sw-core` ── [VLAN 10 & 20 Hosts]
- **Problem Statement:** VLAN 10 hosts cannot communicate with VLAN 20 hosts because router sub-interfaces lack proper 802.1Q encapsulation tags.
- **Objectives:**
  1. Configure `rtr-gateway` sub-interface `Gig0/0.10`:
     ```cisco
     encapsulation dot1Q 10
     ip address 192.168.10.1 255.255.255.0
     ```
  2. Configure `Gig0/0.20`:
     ```cisco
     encapsulation dot1Q 20
     ip address 192.168.20.1 255.255.255.0
     ```
  3. Verify routed ping between hosts on VLAN 10 and VLAN 20.

---

#### Mission 14: Spanning Tree Protocol Loop Prevention (`m-14-stp-loop-prevention`)
- **Arabic Title:** المهمة 14: حماية الشبكة من حلقات التكرار عبر بروتوكول STP
- **Category:** Switching · **Difficulty:** Intermediate (Level 2)
- **Rewards:** 150 XP · 30 Coins
- **Topology:** Triangle topology across `sw-a`, `sw-b`, `sw-c`
- **Problem Statement:** A broadcast storm occurs because Rapid STP is disabled on redundant links.
- **Objectives:**
  1. Inspect STP tree topology (`show spanning-tree`).
  2. Set `sw-a` as root bridge (`spanning-tree vlan 1 priority 4096`).
  3. Verify one alternate port transitions to `BLOCKING`/`DISCARDING` state.

---

### Track 3: Enterprise Routing & Dynamic Protocols

#### Mission 12: Next-Hop Static Routing (`m-12-static-route`)
- **Arabic Title:** المهمة 12: التوجيه الثابت للوثبة التالية (Static Routing)
- **Category:** Routing · **Difficulty:** Intermediate (Level 2)
- **Rewards:** 150 XP · 30 Coins
- **Topology:** `rtr-branch` (10.0.1.0/24) ── `wan-link` ── `rtr-hq` (10.0.2.0/24)
- **Problem Statement:** Packets from branch reach HQ, but return packets are dropped because `rtr-hq` lacks a route back to `10.0.1.0/24`.
- **Objectives:**
  1. Check routing tables on both routers (`show ip route`).
  2. Add missing static route on `rtr-hq`:
     ```cisco
     ip route 10.0.1.0 255.255.255.0 192.168.100.1
     ```
  3. Confirm end-to-end symmetric bidirectional ping.

---

#### Mission 13: OSPF Single-Area Neighbor Adjacency (`m-13-ospf-single-area`)
- **Arabic Title:** المهمة 13: بناء الجوار في بروتوكول التوجيه الديناميكي OSPF (منطقة واحدة)
- **Category:** Dynamic Routing · **Difficulty:** Advanced (Level 2)
- **Rewards:** 200 XP · 40 Coins
- **Topology:** `rtr-core-1` (Area 0) ── `rtr-core-2` (Area 0)
- **Problem Statement:** OSPF adjacency is stuck in `EXSTART`/`DOWN` because `rtr-core-2` was configured with mismatched hello timer or MTU.
- **Objectives:**
  1. Diagnose OSPF failure (`show ip ospf neighbor`, `show ip ospf interface`).
  2. Align timers and activate area 0:
     ```cisco
     router ospf 1
      network 10.255.0.0 0.0.0.3 area 0
     ```
  3. Verify adjacency transitions to `FULL` and dynamic routes appear in routing table.

---

### Track 4: Perimeter Security, Firewalls & Defense

#### Mission 15: Standard IPv4 Access Control List (ACL) (`m-15-standard-acl`)
- **Arabic Title:** المهمة 15: قوائم التحكم بالوصول القياسية (Standard ACL)
- **Category:** Network Security · **Difficulty:** Intermediate (Level 3)
- **Rewards:** 150 XP · 30 Coins
- **Topology:** `rtr-edge` filtering traffic from Guest Subnet (`172.16.50.0/24`) to Server Farm (`10.0.0.0/24`)
- **Problem Statement:** Guests have unrestricted access to confidential finance database.
- **Objectives:**
  1. Create standard numbered ACL:
     ```cisco
     access-list 10 deny 172.16.50.0 0.0.0.255
     access-list 10 permit any
     ```
  2. Apply ACL outbound on server-facing interface.
  3. Validate guest subnet is blocked while corp subnet retains access.

---

#### Mission 16: Stateful Firewall Policy Ordering (`m-16-fw-policy-order`)
- **Arabic Title:** المهمة 16: الترتيب المنطقي لقواعد جدار الحماية (Firewall Policy Ordering)
- **Category:** Firewall Engineering · **Difficulty:** Intermediate (Level 3)
- **Rewards:** 150 XP · 30 Coins
- **Topology:** `fw-fortigate` governing `LAN` to `WAN`
- **Problem Statement:** Web browsing is blocked because a blanket `DENY ALL` rule was placed ahead of the `ALLOW HTTP/HTTPS` rule.
- **Objectives:**
  1. Inspect policy sequence table.
  2. Reorder policy so specific permit rule (`seq 10`) precedes catch-all deny rule (`seq 99`).
  3. Verify outbound TCP 443 traffic flows successfully.

---

#### Mission 17: Source NAT / PAT Masquerade (`m-17-nat-pat`)
- **Arabic Title:** المهمة 17: ترجمة عناوين الشبكة ومنافذها (NAT/PAT Masquerade)
- **Category:** Perimeter Security · **Difficulty:** Intermediate (Level 3)
- **Rewards:** 150 XP · 30 Coins
- **Topology:** Internal RFC1918 LAN (`192.168.1.0/24`) ── `fw-perimeter` ── Public Internet (`203.0.113.1`)
- **Problem Statement:** Private LAN clients cannot browse the Internet because their non-routable private IPs are transmitted without translation.
- **Objectives:**
  1. Configure overload NAT / PAT pool bound to external interface.
  2. Verify translation session table creates dynamic port mappings.
  3. Test external reachability to `8.8.8.8`.

---

#### Mission 18: DMZ Isolation & Inbound Web Publishing (`m-18-dmz-segmentation`)
- **Arabic Title:** المهمة 18: عزل المنطقة منزوعة السلاح (DMZ) ونشر خادم الويب بأمان
- **Category:** Security Architecture · **Difficulty:** Advanced (Level 3)
- **Rewards:** 200 XP · 40 Coins
- **Topology:** Three-Zone Firewall: `WAN` (Internet), `DMZ` (Web Server), and `LAN` (Internal Corporate)
- **Problem Statement:** Compromising the DMZ server exposes the internal LAN because no inter-zone barrier exists between DMZ and LAN.
- **Objectives:**
  1. Author strict DMZ-to-LAN rule: `DENY ANY`.
  2. Author WAN-to-DMZ rule: `ALLOW TCP 443` (VIP Destination NAT).
  3. Authorize LAN-to-DMZ management rule on TCP 22 only.
  4. Test perimeter reachability and verify internal LAN isolation.

---

#### Mission 19: Site-to-Site IPsec VPN Gateway (`m-19-ipsec-vpn`)
- **Arabic Title:** المهمة 19: بوابة الشبكة الخاصة الافتراضية IPsec (Site-to-Site VPN)
- **Category:** VPN & Cryptography · **Difficulty:** Advanced (Level 3)
- **Rewards:** 200 XP · 40 Coins
- **Topology:** `fw-hq` (198.51.100.1) ═══ (Encrypted Tunnel) ═══ `fw-branch` (203.0.113.5)
- **Problem Statement:** Phase 1 IKE proposal fails due to mismatched pre-shared key (PSK) and encryption cipher.
- **Objectives:**
  1. Audit Phase 1 / Phase 2 crypto proposals.
  2. Harmonize PSK secret and AES-256-GCM cipher suite.
  3. Bring tunnel up and confirm encrypted private subnet transit.

---

#### Mission 20: Intrusion Detection & Malicious Packet Drop (`m-20-ids-alert-triage`)
- **Arabic Title:** المهمة 20: كشف التسلل واعتراض الحزم الخبيثة (IDS/IPS Triage)
- **Category:** Intrusion Defense · **Difficulty:** Advanced (Level 3)
- **Rewards:** 200 XP · 40 Coins
- **Topology:** Inline IPS Sensor between WAN and Core Switch
- **Problem Statement:** Malicious external host is launching syn flood and CVE exploit probes.
- **Objectives:**
  1. Analyze alert telemetry and identify signature matches.
  2. Implement automated shun / quarantine policy for malicious IP `198.51.100.99`.
  3. Validate sensor drops attack traffic with zero latency impact on benign flows.

---

## 3. SOC Scenarios Directory (Incidents 101 – 105)

| ID | Title (EN / AR) | Severity | Category | Target Asset | Attacker IP | Action |
|---|---|---|---|---|---|---|
| `soc-01-bruteforce` | Incident 101: RDP Brute-Force Alert<br>تنبيه هجوم التخمين على بروتوكول RDP | High | Identity Threat | `srv-dc-01` | `198.51.100.88` | Firewall Ban & Account Lockout |
| `soc-02-dns-tunneling` | Incident 102: Anomalous High-Entropy DNS Exfiltration<br>تسريب بيانات مشفرة عبر استعلامات DNS الشاذة | Critical | Data Exfiltration | `ws-dev-14` | `203.0.113.45` | Isolate Host & Block Rogue Resolver |
| `soc-03-phishing-cred` | Incident 103: Suspicious Credential Harvest Alert<br>محاولة اصطياد إلكتروني وسرقة بيانات الدخول | Medium | Social Engineering | `mail-user-09` | `192.0.2.77` | Revoke Active Session & Reset MFA |
| `soc-04-malware-canary`| Incident 104: Canary File Tamper & Ransomware Indicator<br>مؤشر نشاط برمجيات الفدية وتعديل ملف الفخ | Critical | Malware Containment | `srv-files-02` | `10.10.20.44` | Network Isolation & Kill Process |
| `soc-05-smb-lateral` | Incident 105: Lateral Movement via PsExec / SMB<br>محاولة تحرك جانبي خبيث عبر بروتوكول SMB | High | Internal Compromise | `srv-app-03` | `10.10.15.12` | Restrict SMB to Admin Subnet Only |

---

## 4. CTF Challenges Directory (Challenges 01 – 05)

| ID | Title (EN / AR) | Category | Difficulty | Target Host | Educational Remediation |
|---|---|---|---|---|---|
| `ctf-01-weak-credentials` | Challenge 01: Default Equipment Credentials<br>بيانات الاعتماد الافتراضية لأجهزة الشبكة | Authentication | Beginner | `192.168.1.1` | Replace default admin passwords with complex passphrases and enforce MFA. |
| `ctf-02-idor-parameter` | Challenge 02: Insecure Direct Object Reference (IDOR)<br>الوصول المباشر غير الآمن إلى الكائنات | Web Security | Intermediate | `10.0.0.50` | Implement server-side authorization checks comparing user session ID to resource owner. |
| `ctf-03-cleartext-sniffing` | Challenge 03: Legacy Cleartext Protocol Exposure<br>بروتوكولات الإدارة غير المشفرة (Telnet/HTTP) | Cryptography | Intermediate | `192.168.10.1` | Disable Telnet, HTTP, and FTP; migrate exclusively to SSHv2 and HTTPS (TLS 1.3). |
| `ctf-04-input-sanitization` | Challenge 04: Command Injection via Network Diagnostic Form<br>حقن الأوامر في نموذج فحص الشبكة | Application Security | Advanced | `172.16.1.100` | Avoid shell execution wrappers; use parameterized execution and strict IP regex whitelisting. |
| `ctf-05-auth-bypass` | Challenge 05: Missing Access Control on Backup Endpoint<br>غياب التحكم بالوصول على مسار النسخ الاحتياطية | Access Control | Advanced | `10.10.10.50` | Enforce uniform Role-Based Access Control (RBAC) middleware across all administrative API routes. |

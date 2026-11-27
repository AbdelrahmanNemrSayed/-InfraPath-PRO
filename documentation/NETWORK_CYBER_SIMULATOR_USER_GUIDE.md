# InfraPath Pro 2.0 — Network & Cyber Security Simulator User Guide

> **User Guide Version:** 1.0.0  
> **Target Audience:** Learners, Network Engineers, SOC Analysts, Students  
> **Platform Support:** Desktop (Chrome, Edge, Firefox), Mobile PWA (iOS, Android)  
> **Language Support:** English & Arabic (العربية مع دعم كامل لاتجاه اليمين إلى اليسار RTL)  

---

## 1. Introduction & Overview

Welcome to the **Network & Cyber Security Simulator** in **InfraPath Pro 2.0**!

The simulator is a professional, hands-on virtual engineering lab designed to build real-world networking, firewall security, server administration, and cybersecurity defense skills directly in your browser. Whether you are studying for Cisco CCNA, Fortinet NSE, CompTIA Security+, or advancing your infrastructure career, this simulator provides a safe, realistic sandbox with zero installation requirements.

### Key Highlights
- **13 Specialized Views:** From real-time network topology design to SOC incident triage and CTF challenges.
- **Realistic CLI Terminals:** Authentic Cisco IOS, FortiOS, Ubuntu Linux, and Windows Command Prompt environments.
- **20 Guided Missions:** Scenario-based troubleshooting labs with automatic objective checking and instant feedback.
- **Visual Packet Tracer:** Multi-hop packet journey visualization showing TTL decrements, routing hops, and firewall filtering reasons.
- **RPG-Style Career Progression:** Level up from *Junior NOC Technician* to *Principal Security Architect* by earning XP, coins, and badges.

---

## 2. Accessing & Navigating the Simulator

### 2.1 Entering the Simulator
- Click **Simulator** (or **المحاكي**) in the main sidebar.
- On mobile devices, tap **Simulator** in the bottom navigation bar.
- Direct URL hash: `http://127.0.0.1:4173/#simulator`

### 2.2 Simulator Navigation Bar
At the top of every simulator screen, a sub-navigation bar provides one-click access to all 13 specialized modules:
```
[ Dashboard ] [ Missions ] [ Free Lab ] [ Network ] [ Firewall ] [ Server ] [ SOC Desk ] [ Cyber Lab ] [ CTF Arena ] [ Career ] [ Profile ] [ Badges ] [ History ]
```

### 2.3 Bilingual (English & Arabic) Support
Toggle between English and Arabic at any time using the language selector in the top bar. The simulator immediately mirrors its layout with complete RTL (Right-to-Left) typography, preserved terminal readability, and localized technical guidance.

---

## 3. Detailed Walkthrough of the 13 Simulator Views

### 3.1 Simulator Dashboard (`#simulator-dashboard`)
The central command desk summarizing your operational readiness:
- **KPI Metrics Cards:** Track current Level, Total XP, Virtual Coins, Completed Missions, and Active Incident status.
- **Quick Launch Bar:** Jump directly into Guided Missions, open the Free Lab sandbox, or investigate SOC alerts.
- **Active Mission Card:** Displays your in-progress lab scenario with direct resume capabilities.
- **Recent Activity Feed:** Real-time log of executed commands, completed lab tasks, and unlocked achievements.

---

### 3.2 Guided Missions (`#simulator-missions`)
Structured, scenario-based labs spanning 4 progressive categories:
1. **Network Fundamentals:** IPv4 addressing, default gateways, subnet repairs, and VLAN segmentation.
2. **Enterprise Routing & Switching:** Inter-VLAN routing, trunking, OSPF single-area configuration, and static routes.
3. **Firewall & Security Engineering:** Ingress/egress ACL policies, DMZ server publishing, and port restriction.
4. **Systems & Incident Remediation:** Linux web server recovery, SSH hardening, and malware containment.

#### Mission Interface Layout
```
┌────────────────────────────────────────┬────────────────────────────────────────┐
│ MISSION BRIEFING & OBJECTIVES          │ INTERACTIVE TOPOLOGY & TERMINAL        │
│ • Scenario narrative & problem report  │ • SVG Network diagram with link state  │
│ • Step-by-step verifiable checklist   │ • Integrated Virtual CLI               │
│ • Difficulty tier & XP/Coin bounty     │ • [ Validate Mission ] Action Button   │
└────────────────────────────────────────┴────────────────────────────────────────┘
```

#### How to Solve a Mission:
1. Click **Start Mission** on any available mission card.
2. Review the **Problem Description** and **Target Objectives**.
3. Select the target device from the device dropdown or by clicking its icon on the topology map.
4. Use the **Virtual Terminal** to diagnose and correct the misconfiguration.
5. Click **Validate Mission** (or **تحقق من المهمة**). The engine evaluates live device states against criteria.
6. Upon passing, celebrate with XP, Coins, and unlock progress for the next scenario!

---

### 3.3 Free Lab Sandbox (`#simulator-freelab`)
An unconstrained network playground where you can build custom architectures:
- **Add Devices:** Drag or click to deploy Routers, Switches, Firewalls, Linux Servers, and Windows PCs.
- **Interface Cabling:** Connect ports between devices (e.g., `Router-1 Gig0/0` to `Switch-1 Fast0/1`).
- **Live Terminal Access:** Configure every deployed device via CLI.
- **Connectivity Testing:** Issue pings between nodes and view step-by-step packet traversal in the Trace HUD.
- **Save & Load Topologies:** Store custom topologies to local storage for future study sessions.

---

### 3.4 Network Lab (`#simulator-network-lab`)
Specialized workspace focusing on Enterprise Routing and Switching:
- Multi-device console tabs for simultaneous router and switch management.
- Dynamic routing protocol visualizer (OSPF neighbor adjacency states and cost metrics).
- Spanning Tree Protocol (STP) root bridge and blocked port indicators.
- ARP and MAC address table inspection panels.

---

### 3.5 Firewall Lab (`#simulator-firewall-lab`)
Hands-on stateful packet filtering and policy administration:
- **Interactive Policy Table:** Sequence, source zone, destination zone, protocol, port, and action (`ALLOW` / `DENY` / `DROP`).
- **Traffic Test Generator:** Simulate synthetic packets by defining source IP, destination IP, port, and protocol.
- **Live Rule Matching:** Real-time evaluation highlights the exact policy rule that permitted or dropped the traffic.

---

### 3.6 Server Lab (`#simulator-server-lab`)
System administration console for Linux and Windows infrastructure nodes:
- Service daemon controller (`systemctl start/stop/restart nginx, ssh, bind9`).
- Active listening port viewer (`netstat -tuln` / `ss -tulpn`).
- System log viewer (`/var/log/auth.log`, `/var/log/syslog`, Event Viewer).

---

### 3.7 SOC Operations Desk (`#simulator-soc`)
Simulated Security Operations Center environment:
- **SIEM Alert Queue:** Prioritized list of security alerts (Brute Force SSH, Port Scanning, Lateral Movement, Data Exfiltration).
- **Incident Investigation Window:** Inspect raw log evidence, source IP threat intelligence, and affected assets.
- **Remediation Playbooks:** Execute containment actions (isolate host, ban malicious IP at firewall, terminate compromised process).
- **Incident Closure:** Submit root-cause analysis and earn Cyber Analyst XP.

---

### 3.8 Cybersecurity Lab (`#simulator-cyber-lab`)
Proactive defense and vulnerability management workstation:
- **CIS Benchmark Audit Checklists:** Benchmark Linux and Windows hosts against industry security guidelines.
- **Vulnerability Scanner Simulation:** Run credentialed and uncredentialed scans to uncover weak ciphers, open telnet ports, and default credentials.
- **Remediation Tracker:** Track compliance percentages as you harden device configurations.

---

### 3.9 Ethical Hacking Arena (CTF) (`#simulator-ctf`)
Capture-The-Flag challenges designed to teach offensive security concepts defensively:
- **Challenges:** Web vulnerability exploitation, network packet analysis, password cracking, and privilege escalation.
- **Flag Submission Form:** Submit discovered flags (`FLAG{...}`) for instant validation and leaderboard points.
- **Progressive Hints:** Spend virtual coins to unlock hints if you get stuck on a difficult challenge.

---

### 3.10 My Profile (`#simulator-profile`)
Your professional engineering dossier:
- **Career Level & Title:** Visual progress bar toward your next promotion.
- **Skill Radar Breakdown:** Granular scorecards in Routing, Switching, Firewalls, Linux, and SOC Defense.
- **Inventory & Perks:** Virtual coins balance and unlocked lab tools.
- **Milestone Showcase:** Display your top completed achievements and certifications.

---

### 3.11 Career Path (`#simulator-career`)
A 6-stage infrastructure and cybersecurity career progression ladder:
1. **Level 1 — Junior NOC Technician:** Fundamentals of cabling, IP configuration, and interface status.
2. **Level 2 — Network Support Specialist:** Switching VLANs, trunks, and basic static routing.
3. **Level 3 — Security Analyst Tier I:** SOC alert triage, firewall policy auditing, and syslog analysis.
4. **Level 4 — Infrastructure Engineer:** OSPF dynamic routing, VPN tunnels, and enterprise server services.
5. **Level 5 — Senior Cyber Defense Lead:** Incident response orchestration, advanced threat hunting, and hardening.
6. **Level 6 — Principal Security Architect:** Complex multi-zone design, zero-trust enforcement, and forensic mastery.

---

### 3.12 Achievements & Badges (`#simulator-achievements`)
16 collectible achievements celebrating mastery milestones:
- *First Packet Sent:* Successfully deliver your first ping in Free Lab.
- *Subnet Master:* Fix 5 IP address misconfigurations without hints.
- *Firewall Guardian:* Successfully block 10 simulated attacks in Firewall Lab.
- *Incident Responder:* Remediate all Tier 1 SOC incidents.
- *Root Accessible:* Complete your first Linux server hardening mission.
- *Master Architect:* Reach Career Level 6.

---

### 3.13 Training History & Audit Log (`#simulator-history`)
Comprehensive ledger of all your practical work:
- Searchable log of every executed CLI command and returned output.
- History of packet traces and connectivity test verdicts.
- Timestamped mission submission records and validation results.

---

## 4. Virtual Terminal Reference & Command Cheat Sheet

The integrated Virtual Terminal adapts dynamically to the selected device OS.

### 4.1 Cisco IOS Commands
```cisco
! Navigation & Privilege Modes
Router> enable                         ! Enter privileged EXEC mode
Router# configure terminal             ! Enter global configuration mode
Router(config)# interface gig0/0       ! Enter interface configuration mode
Router(config-if)# exit                ! Return to previous configuration level
Router(config-if)# end                 ! Exit to privileged EXEC mode

! Interface IP Configuration
Router(config-if)# ip address 192.168.1.1 255.255.255.0
Router(config-if)# no shutdown        ! Bring interface up

! Static Routing
Router(config)# ip route 0.0.0.0 0.0.0.0 192.168.1.254

! Verification & Diagnostics
Router# show ip interface brief       ! List interface status and IP addresses
Router# show ip route                 ! Display routing table
Router# show running-config           ! Display active configuration
Router# ping 192.168.1.2              ! Test ICMP reachability
```

### 4.2 Linux Bash Commands
```bash
# IP & Interface Inspection
ip addr show                          # Display network interfaces and IP addresses
ifconfig                              # Legacy interface inspection
ip route show                         # Display kernel routing table

# Connectivity & Diagnostics
ping -c 4 192.168.1.1                 # Send 4 ICMP echo requests
traceroute 8.8.8.8                    # Trace path to destination
netstat -tuln                         # List listening TCP and UDP ports

# Firewall Administration (UFW & iptables)
ufw status                            # Check firewall status
ufw allow 22/tcp                      # Allow inbound SSH
iptables -L -v -n                     # List iptables filtering rules

# Service Management
systemctl status nginx                # Inspect web server daemon status
systemctl restart nginx               # Restart web server
```

### 4.3 Windows Command Prompt
```cmd
ipconfig /all                         :: Display full network adapter configuration
ping -n 4 192.168.1.1                 :: Send 4 echo requests to target host
tracert 10.0.0.1                      :: Trace route to target
route print                           :: Display Windows IPv4 routing table
arp -a                                :: Display ARP cache entries
netstat -ano                          :: Display active network connections
```

---

## 5. Frequently Asked Questions (FAQ) & Troubleshooting

**Q: Does the simulator use real CPU or network sockets?**  
A: No. The simulator runs 100% inside your browser using a deterministic JavaScript engine. It does not spawn host processes, open native network ports, or risk host security.

**Q: Will my lab progress be saved if I close my browser?**  
A: Yes! All simulator states (player profile, mission completions, custom topologies, and terminal history) are persisted in local storage (`infraPathPro.v1`). You can also export a complete JSON backup at any time from the Settings view.

**Q: Can I use the simulator on my phone or tablet?**  
A: Yes. The simulator is fully responsive and supports touch-friendly controls and on-screen terminal input on mobile PWA environments.

**Q: My ping is failing in Mission 01. What should I check?**  
A: Check three things on the workstation:
1. Is the IP address in the same subnet as the gateway (`192.168.1.x`)?
2. Is the subnet mask correct (`255.255.255.0`)?
3. Is the connected switch port in the `up` state?

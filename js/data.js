window.InfraData = {
  roadmap: [
    {month:1,title:"Networking Fundamentals",titleAr:"أساسيات الشبكات",hours:32,objectives:["Understand LAN, WAN and WLAN","Learn the OSI and TCP/IP models","Master basic IPv4 addressing"],topics:["OSI/TCP-IP","Ethernet","MAC and IP","DNS/DHCP/ARP","Ping and ICMP","Packet analysis"],practical:["Build a small LAN in Packet Tracer","Capture ARP and DNS traffic","Configure and test IPv4 hosts"],project:"Small office network",assessment:["Explain OSI layers","Configure a working LAN","Troubleshoot one connectivity issue"]},
    {month:2,title:"CCNA Switching & Routing",titleAr:"التبديل والتوجيه CCNA",hours:40,objectives:["Design IPv4 addressing","Configure VLAN and trunk links","Implement inter-VLAN routing"],topics:["Subnetting/VLSM","VLAN and trunking","STP and EtherChannel","Static routes","OSPF basics","ACL and NAT"],practical:["Create multiple VLANs","Configure router-on-a-stick","Configure OSPF and ACLs"],project:"Segmented enterprise network",assessment:["Pass subnetting exercises","Deliver a redundant routed topology","Document routing tables"]},
    {month:3,title:"Enterprise Networking",titleAr:"شبكات المؤسسات",hours:40,objectives:["Apply enterprise network architecture","Design resilient core and access layers","Plan QoS and redundant gateways"],topics:["Core/Distribution/Access","Redundancy","HSRP/VRRP","LACP","Advanced STP","OSPF","Wireless design","QoS"],practical:["Configure HSRP","Implement EtherChannel","Build a three-tier topology"],project:"Hotel enterprise network",assessment:["Draw a production-style topology","Explain failure domains","Present the design"]},
    {month:4,title:"Wireless & Network Administration",titleAr:"الشبكات اللاسلكية وإدارة الشبكات",hours:40,objectives:["Configure enterprise wireless","Separate staff and guest networks","Improve troubleshooting documentation"],topics:["802.11 standards","2.4/5/6 GHz","SSID and security","WPA2/WPA3","UniFi","MikroTik","Guest isolation","Documentation"],practical:["Configure a UniFi SSID","Test guest isolation","Tune channel planning"],project:"Hotel staff and guest wireless networks",assessment:["Deliver an RF plan","Configure secure authentication","Document the wireless environment"]},
    {month:5,title:"Network Security & Firewalls",titleAr:"أمن الشبكات والجدران النارية",hours:40,objectives:["Understand stateful firewall concepts","Segment network zones","Configure secure remote access"],topics:["Policies and NAT","Segmentation","DMZ","IDS/IPS","VPN fundamentals","IPsec","Remote access","Security monitoring"],practical:["Build an isolated firewall lab","Test allow and deny policies","Review firewall logs"],project:"Segmented network security lab",assessment:["Create least-privilege policies","Prove zone isolation","Explain firewall logs"]},
    {month:6,title:"FortiGate & Sophos",titleAr:"جدران الحماية FortiGate و Sophos",hours:40,objectives:["Configure FortiGate interfaces","Build Sophos security policies","Troubleshoot firewall and VPN traffic"],topics:["FortiGate interfaces","Static routes","Address/service objects","Policies and NAT","FortiGate VPN","Sophos policies","Logging"],practical:["Configure FortiGate policy routes","Create NAT rules","Troubleshoot blocked traffic"],project:"Small enterprise firewall environment",assessment:["Implement NAT and policy rules","Capture and explain denied traffic","Produce an operations runbook"]},
    {month:7,title:"Windows Server & Active Directory",titleAr:"خوادم ويندوز والدليل النشط Active Directory",hours:40,objectives:["Build a Windows domain","Manage users and group policy","Provide reliable DNS and DHCP"],topics:["Windows Server roles","Active Directory","OU and groups","Group Policy","DNS","DHCP","Permissions","File services"],practical:["Install a domain controller","Create users and OUs","Configure DHCP and GPO"],project:"Windows Server domain lab",assessment:["Join clients to the domain","Test policy inheritance","Document permissions"]},
    {month:8,title:"Virtualization & Infrastructure",titleAr:"المحاكاة الافتراضية والبنية التحتية",hours:40,objectives:["Deploy VMware and Hyper-V hosts","Plan VM capacity safely","Understand backup and recovery"],topics:["Hypervisors","VMware","Hyper-V","Virtual switches","VM storage","Snapshots","Backup","Disaster recovery","HA"],practical:["Create nested-style lab VMs","Configure virtual switches","Test backup restore"],project:"Virtual IT infrastructure environment",assessment:["Allocate resources within host limits","Restore a VM","Explain snapshot limitations"]},
    {month:9,title:"PowerShell, Python & Automation",titleAr:"الأتمتة باستخدام PowerShell و Python",hours:40,objectives:["Automate Windows administration","Create network inventory tools","Use APIs and source control"],topics:["PowerShell","Variables and loops","Functions","AD automation","Python","SSH","REST APIs","Git","Ansible"],practical:["Write an AD user script","Create a server health script","Build a device inventory"],project:"Infrastructure automation mini-project",assessment:["Run scripts safely","Handle errors","Publish documented code"]},
    {month:10,title:"Monitoring & Troubleshooting",titleAr:"المراقبة واستكشاف الأخطاء وإصلاحها",hours:40,objectives:["Collect network and server telemetry","Use packet captures effectively","Apply structured RCA"],topics:["SNMP","Syslog","Zabbix","PRTG","Wireshark","Performance","Log analysis","RCA","Alerting"],practical:["Deploy Zabbix or PRTG","Create alerts","Investigate a packet capture"],project:"Network monitoring system",assessment:["Create meaningful dashboards","Document alerts","Complete one RCA"]},
    {month:11,title:"Cloud & Hybrid Infrastructure",titleAr:"السحابة والبنية الهجينة",hours:40,objectives:["Understand Azure networking","Design secure VNets","Plan hybrid identity"],topics:["Cloud fundamentals","Azure VNet","Subnets","NSGs","Azure VMs","Entra ID","Hybrid identity","VPN Gateway","Backup"],practical:["Create a VNet","Configure NSGs","Design a hybrid identity flow"],project:"Small hybrid infrastructure",assessment:["Document cloud topology","Explain shared responsibility","Plan recovery"]},
    {month:12,title:"Professional Integration Project",titleAr:"مشروع التكامل الاحترافي الشامل",hours:48,objectives:["Combine infrastructure disciplines","Produce portfolio-grade documentation","Practice professional troubleshooting"],topics:["Topology design","VLAN and IP plan","Routing and wireless","Firewall","AD/DNS/DHCP","Virtualization","Monitoring","Backup","Automation"],practical:["Design the complete hotel infrastructure","Configure representative services","Prepare the final report"],project:"Complete Hotel Infrastructure Design",assessment:["Technical diagram","IP and VLAN tables","Firewall policy","Server inventory","Monitoring and recovery plan","Portfolio presentation"]}
  ],
  projects: [
    {id:"p1",name:"Hotel Network Infrastructure Design",description:"Design a resilient network for guest, staff, operations and management zones.",technologies:["Cisco","FortiGate","UniFi","Windows Server"],status:"Not started",progress:0,start:"",target:"",steps:["Inventory requirements","Design VLANs and addressing","Create topology","Document policies"],notes:""},
    {id:"p2",name:"VLAN Segmentation Lab",description:"Build isolated VLANs with trunking and controlled inter-VLAN routing.",technologies:["Packet Tracer","Cisco Switch","Router"],status:"Not started",progress:0,start:"",target:"",steps:["Create addressing plan","Configure VLANs","Configure trunks","Test ACL behavior"],notes:""},
    {id:"p3",name:"Windows Server and Active Directory Lab",description:"Deploy a domain, DNS, DHCP and basic Group Policy.",technologies:["Windows Server","AD DS","DNS","DHCP"],status:"Not started",progress:0,start:"",target:"",steps:["Install server","Promote domain controller","Configure DNS/DHCP","Join clients"],notes:""},
    {id:"p4",name:"Firewall Configuration Lab",description:"Create zones and least-privilege firewall policy rules.",technologies:["FortiGate","Sophos","Packet Tracer"],status:"Not started",progress:0,start:"",target:"",steps:["Define zones","Configure NAT","Create policies","Test and log"],notes:""},
    {id:"p5",name:"Site-to-Site VPN Lab",description:"Establish encrypted connectivity between two branch networks.",technologies:["IPsec","FortiGate","Router"],status:"Not started",progress:0,start:"",target:"",steps:["Plan subnets","Configure gateways","Create phase settings","Test routing"],notes:""},
    {id:"p6",name:"Network Monitoring System",description:"Monitor hosts, switches and firewall health with alerts.",technologies:["Zabbix","SNMP","PRTG","Wireshark"],status:"Not started",progress:0,start:"",target:"",steps:["Deploy monitoring","Add devices","Create dashboards","Configure alerts"],notes:""},
    {id:"p7",name:"Infrastructure Automation",description:"Automate repeatable server and network inventory operations.",technologies:["PowerShell","Python","Git","Ansible"],status:"Not started",progress:0,start:"",target:"",steps:["Define inventory","Build scripts","Add validation","Document usage"],notes:""},
    {id:"p8",name:"Complete Enterprise Infrastructure Project",description:"Integrate networking, security, servers, virtualization and monitoring.",technologies:["Cisco","FortiGate","AD DS","VMware","Zabbix"],status:"Not started",progress:0,start:"",target:"",steps:["Create architecture","Implement core services","Build monitoring","Run acceptance tests"],notes:""}
  ],
  labs: [
    {
      id:"l1",title:"Build a Small LAN",
      objective:"Configure hosts and a switch, then verify end-to-end connectivity.",
      software:["Cisco Packet Tracer"],difficulty:"Beginner",
      topology:"Three PCs connected to one access switch.",
      addressing:"192.168.10.0/24; gateway 192.168.10.1",
      steps:["Install Packet Tracer","Add PCs and switch","Configure IP addresses","Ping all hosts","Capture an ARP exchange"],
      checklist:["Topology is saved","All PCs have IP settings","Ping succeeds","ARP is explained"],
      checkedItems:[],
      expected:"All three hosts reply to ICMP echo requests with 0% packet loss and populate their ARP tables with peer MAC addresses.",
      troubleshooting:"Verify subnet masks match (/24), switch ports are administratively up (green link lights), and cable types are copper straight-through.",
      notes:""
    },
    {
      id:"l2",title:"VLAN and Trunk Configuration",
      objective:"Create separate VLANs and carry them over a trunk.",
      software:["Cisco Packet Tracer","Cisco IOS"],difficulty:"Intermediate",
      topology:"Two access switches and a router or layer 3 gateway.",
      addressing:"VLAN 10: 10.10.10.0/24; VLAN 20: 10.10.20.0/24",
      steps:["Create VLAN 10 and 20","Assign access ports","Configure trunk encapsulation","Configure gateway","Test isolation"],
      checklist:["Ports are in correct VLANs","Trunk allows required VLANs","Inter-VLAN routing works","Wrong traffic is blocked"],
      checkedItems:[],
      expected:"Hosts in the same VLAN communicate across both switches; hosts in VLAN 10 and VLAN 20 communicate only through the router-on-a-stick gateway.",
      troubleshooting:"Run 'show vlan brief' and 'show interfaces trunk' to check native VLAN mismatches, missing allowed VLANs, or unconfigured dot1Q subinterfaces.",
      notes:""
    },
    {
      id:"l3",title:"Windows Server Domain",
      objective:"Deploy AD DS, DNS and DHCP in an isolated lab.",
      software:["Hyper-V","Windows Server"],difficulty:"Intermediate",
      topology:"Domain controller, Windows client and internal virtual switch.",
      addressing:"Server 192.168.50.10/24; DHCP range 192.168.50.100-200",
      steps:["Create internal virtual switch","Install Windows Server","Promote a domain controller","Configure DNS","Configure DHCP","Join a client"],
      checklist:["DC is promoted","DNS resolves domain names","Client receives DHCP lease","Client joins the domain"],
      checkedItems:[],
      expected:"Client obtains an IPv4 lease and DNS server address (192.168.50.10) automatically, resolves the domain FQDN, and joins Active Directory cleanly.",
      troubleshooting:"Check that the client points exclusively to the DC for DNS, verify DHCP scope is activated and authorized, and confirm both VMs share the same internal vSwitch.",
      notes:""
    },
    {
      id:"l4",title:"FortiGate Policy and NAT",
      objective:"Create segmented policies and test controlled internet access.",
      software:["FortiGate VM","Virtualization platform"],difficulty:"Advanced",
      topology:"Inside, DMZ and WAN zones.",
      addressing:"Inside 10.20.0.0/24; DMZ 10.20.30.0/24",
      steps:["Configure interfaces","Add address objects","Create outbound NAT","Create allowed policies","Test denied traffic","Review logs"],
      checklist:["Correct zones","Least-privilege policy","NAT works","Denied traffic is logged"],
      checkedItems:[],
      expected:"Inside hosts reach allowed outbound services via SNAT while unauthorized Inside-to-DMZ traffic is dropped and recorded in Forward Traffic logs.",
      troubleshooting:"Inspect 'diagnose debug flow' and policy hit counts; ensure default route exists toward WAN and implicit deny logging is enabled.",
      notes:""
    },
    {
      id:"l5",title:"OSPF & HSRP Gateway Redundancy",
      objective:"Implement dynamic routing with OSPF and high-availability default gateways using HSRP.",
      software:["Cisco Packet Tracer","Cisco IOS"],difficulty:"Intermediate",
      topology:"Two distribution routers running HSRP connected to an access switch and an upstream core router via OSPF.",
      addressing:"LAN 10.30.10.0/24 (VIP 10.30.10.1); Transit 10.30.255.0/30 & .4/30",
      steps:["Configure router interfaces and IP addresses","Configure HSRP group 10 with priority and preempt","Enable OSPF area 0 across transit links","Simulate active router failure","Verify failover convergence"],
      checklist:["Virtual IP responds to ping","Primary router is HSRP Active","OSPF neighbors reach FULL state","Failover completes with minimal packet drop"],
      checkedItems:[],
      expected:"Traffic seamlessly shifts to the standby router when the active gateway link shuts down, maintaining end-to-end reachability.",
      troubleshooting:"Verify 'show standby brief' and 'show ip ospf neighbor'; confirm HSRP group IDs, subnet masks, and OSPF area numbers match.",
      notes:""
    },
    {
      id:"l6",title:"PowerShell AD & Health Automation",
      objective:"Write reusable PowerShell scripts to provision Active Directory users and collect host health telemetry.",
      software:["Windows Server","PowerShell","VS Code"],difficulty:"Intermediate",
      topology:"Domain controller running PowerShell scripts against local AD DS and test endpoints.",
      addressing:"192.168.50.10/24 lab domain network",
      steps:["Create a sample CSV of new users","Write a script using Import-Csv and New-ADUser","Add Try/Catch error handling and logging","Write a disk/RAM/service health check script","Export results to CSV"],
      checklist:["CSV import validates inputs","Users created in target OU","Errors logged cleanly","Health report generated"],
      checkedItems:[],
      expected:"Running the script creates all valid test accounts without duplicates and generates a timestamped CSV server health report.",
      troubleshooting:"Check PowerShell execution policy, verify the ActiveDirectory module is loaded, and test with -WhatIf before executing changes.",
      notes:""
    },
    {
      id:"l7",title:"Zabbix & Wireshark Network Monitoring",
      objective:"Deploy SNMP monitoring and analyze live traffic anomalies with Wireshark.",
      software:["Zabbix","Linux VM","Wireshark"],difficulty:"Intermediate",
      topology:"Linux monitoring server polling a switch/router and Windows Server host via SNMPv2c/v3.",
      addressing:"Monitoring server 192.168.50.20/24",
      steps:["Install Zabbix server and web frontend","Enable SNMP on target hosts","Add monitored hosts and templates","Create CPU and interface down triggers","Capture SNMP and ICMP traffic in Wireshark"],
      checklist:["Zabbix dashboard loads","SNMP metrics graph cleanly","Alert trigger fires on interface shutdown","Wireshark filter isolates SNMP packets"],
      checkedItems:[],
      expected:"Interface utilization and host availability appear in real time, and shutting a port triggers a visible problem alert.",
      troubleshooting:"Confirm UDP port 161 is open on host firewalls, verify SNMP community string or v3 credentials, and test using snmpwalk.",
      notes:""
    },
    {
      id:"l8",title:"Azure VNet & NSG Hybrid Design",
      objective:"Architect a segmented Azure Virtual Network with Network Security Groups and hybrid connectivity planning.",
      software:["Microsoft Azure","Draw.io / Architecture Diagram"],difficulty:"Advanced",
      topology:"Hub-and-spoke Azure VNet with Web, App and Gateway subnets linked conceptually to an on-premises firewall.",
      addressing:"Azure VNet 10.100.0.0/16 (Web .1.0/24, App .2.0/24, Gateway .255.0/27)",
      steps:["Define non-overlapping IP address spaces","Create VNet and tiered subnets","Author inbound/outbound NSG rules","Document VPN Gateway and Entra ID sync flow","Review shared responsibility controls"],
      checklist:["No subnet overlap with on-prem","NSGs enforce least privilege","Diagram documents traffic flows","Backup and recovery plan written"],
      checkedItems:[],
      expected:"Clean hub-and-spoke cloud design with documented NSG rule tables and hybrid identity integration ready for portfolio review.",
      troubleshooting:"Ensure on-premises RFC1918 ranges do not collide with Azure VNet prefixes and confirm GatewaySubnet uses at least /27.",
      notes:""
    }
  ],
  resources: [
    {id:"r1",name:"Cisco Networking Academy — Networking Basics",description:"Structured free networking fundamentals covering LAN/WAN, OSI, TCP/IP, and Packet Tracer labs.",category:"Networking",month:1,level:"Beginner",format:"Official Path",cost:"Free",duration:"22h",url:"https://www.netacad.com/",completed:false,notes:""},
    {id:"r16",name:"Professor Messer — CompTIA Network+ (N10-009)",description:"Complete free video course explaining Ethernet, IPv4/IPv6, DNS, DHCP, and troubleshooting basics.",category:"Networking",month:1,level:"Beginner",format:"Free Video",cost:"Free",duration:"18h",url:"https://www.professormesser.com/network-plus/n10-009/n10-009-video/n10-009-training-course/",completed:false,notes:""},
    {id:"r2",name:"Cisco Skills for All — Networking & Cybersecurity",description:"Free interactive Cisco courses with Packet Tracer labs and digital badges.",category:"Networking",month:2,level:"Beginner",format:"Interactive Lab",cost:"Free",duration:"25h",url:"https://skillsforall.com/",completed:false,notes:""},
    {id:"r3",name:"Jeremy's IT Lab — Complete CCNA 200-301",description:"Comprehensive free CCNA video course with Packet Tracer labs and Anki flashcards (VLANs, STP, OSPF, ACL, NAT).",category:"Networking",month:2,level:"Intermediate",format:"Free Video",cost:"Free",duration:"60h",url:"https://www.jeremyitlab.com/",completed:false,notes:""},
    {id:"r17",name:"Practical Networking — Subnetting, STP & Routing Mastery",description:"Crystal-clear free visual guides for VLSM subnetting, L2/L3 packet flow, HSRP, and enterprise routing.",category:"Networking",month:3,level:"Intermediate",format:"Free Video",cost:"Free",duration:"12h",url:"https://www.practicalnetworking.net/",completed:false,notes:""},
    {id:"r18",name:"Cisco Enterprise Campus Architecture Design Guide",description:"Official reference architecture for three-tier Core/Distribution/Access, redundancy, and QoS design.",category:"Networking",month:3,level:"Intermediate",format:"Docs",cost:"Free",duration:"8h",url:"https://www.cisco.com/c/en/us/td/docs/solutions/Enterprise/Campus/campover.html",completed:false,notes:""},
    {id:"r19",name:"Ubiquiti UniFi & Wireless Networking Guide",description:"Official UniFi Help Center covering SSID segmentation, guest isolation, WPA3, and RF channel planning.",category:"Wireless",month:4,level:"Intermediate",format:"Docs",cost:"Free",duration:"10h",url:"https://help.ui.com/",completed:false,notes:""},
    {id:"r20",name:"MikroTik Documentation & RouterOS Fundamentals",description:"Official RouterOS documentation for VLANs, CAPsMAN wireless, bridges, and firewall rules.",category:"Wireless",month:4,level:"Intermediate",format:"Docs",cost:"Free",duration:"10h",url:"https://help.mikrotik.com/docs/",completed:false,notes:""},
    {id:"r21",name:"Cisco Introduction to Cybersecurity & Network Defense",description:"Free official foundational course covering stateful firewalls, DMZ zones, IDS/IPS, and least privilege.",category:"Network Security",month:5,level:"Intermediate",format:"Official Path",cost:"Free",duration:"15h",url:"https://www.netacad.com/courses/introduction-to-cybersecurity",completed:false,notes:""},
    {id:"r4",name:"Fortinet Training Institute (FCF / FCA / FCP Self-Paced)",description:"Free official self-paced FortiGate firewall, NAT, IPsec VPN, and security policy training.",category:"Network Security",month:6,level:"Intermediate",format:"Official Path",cost:"Free",duration:"30h",url:"https://training.fortinet.com/",completed:false,notes:""},
    {id:"r5",name:"Sophos Training & Firewall Documentation",description:"Official Sophos Firewall policy, NAT, and VPN administration resources.",category:"Network Security",month:6,level:"Intermediate",format:"Official Path",cost:"Free",duration:"12h",url:"https://training.sophos.com/",completed:false,notes:""},
    {id:"r6",name:"Microsoft Learn — Windows Server Hybrid Admin (AZ-800)",description:"Free official Microsoft learning path for Active Directory DS, DNS, DHCP, Group Policy, and File Services.",category:"Windows Server",month:7,level:"Intermediate",format:"Official Path",cost:"Free",duration:"28h",url:"https://learn.microsoft.com/en-us/credentials/certifications/windows-server-hybrid-administrator/",completed:false,notes:""},
    {id:"r7",name:"Broadcom / VMware Hands-on Labs & Documentation",description:"Official VMware vSphere/Workstation docs and free browser-based Hands-on Labs (HOL).",category:"Virtualization",month:8,level:"Intermediate",format:"Interactive Lab",cost:"Free",duration:"16h",url:"https://techdocs.broadcom.com/",completed:false,notes:""},
    {id:"r8",name:"Microsoft Hyper-V Administration Documentation",description:"Official Hyper-V virtual switches, VM storage, checkpoints, and ThinkPad/Windows lab deployment guidance.",category:"Virtualization",month:8,level:"Intermediate",format:"Docs",cost:"Free",duration:"10h",url:"https://learn.microsoft.com/windows-server/virtualization/hyper-v/",completed:false,notes:""},
    {id:"r14",name:"Microsoft Learn — Automate Tasks with PowerShell",description:"Free hands-on PowerShell scripting modules for Windows Server & Active Directory automation.",category:"Automation",month:9,level:"Intermediate",format:"Official Path",cost:"Free",duration:"14h",url:"https://learn.microsoft.com/powershell/",completed:false,notes:""},
    {id:"r12",name:"Python Official Tutorial & Network Automation Basics",description:"Official Python 3 documentation for building device inventory scripts, SSH automation, and REST API tools.",category:"Automation",month:9,level:"Intermediate",format:"Docs",cost:"Free",duration:"16h",url:"https://docs.python.org/3/",completed:false,notes:""},
    {id:"r13",name:"Ansible Network Automation Documentation",description:"Official Ansible playbooks, inventories, and Cisco/Linux automation guides.",category:"Automation",month:9,level:"Advanced",format:"Docs",cost:"Free",duration:"12h",url:"https://docs.ansible.com/",completed:false,notes:""},
    {id:"r9",name:"Zabbix Official Documentation & Quickstart",description:"Official Zabbix server deployment, SNMP templates, triggers, and alerting dashboards.",category:"Monitoring",month:10,level:"Intermediate",format:"Docs",cost:"Free",duration:"14h",url:"https://www.zabbix.com/documentation/",completed:false,notes:""},
    {id:"r10",name:"Paessler PRTG Network Monitor Knowledge Base",description:"Official PRTG sensors, SNMP/WMI monitoring, and alert notification tutorials.",category:"Monitoring",month:10,level:"Intermediate",format:"Docs",cost:"Free",duration:"8h",url:"https://www.paessler.com/support",completed:false,notes:""},
    {id:"r11",name:"Wireshark User Guide & Packet Analysis Reference",description:"Official Wireshark display filters, TCP/ARP/DNS capture analysis, and RCA techniques.",category:"Monitoring",month:10,level:"Intermediate",format:"Docs",cost:"Free",duration:"10h",url:"https://www.wireshark.org/docs/",completed:false,notes:""},
    {id:"r15",name:"Microsoft Learn — AZ-104 Azure Administrator Path",description:"Free official Microsoft learning path for Azure VNets, Subnets, NSGs, Entra ID, Hybrid Identity, and VPN Gateway.",category:"Cloud",month:11,level:"Advanced",format:"Official Path",cost:"Free",duration:"35h",url:"https://learn.microsoft.com/en-us/credentials/certifications/azure-administrator/",completed:false,notes:""},
    {id:"r22",name:"Azure Architecture Center — Hybrid Network Topologies",description:"Official hub-and-spoke reference architectures, backup/DR patterns, and enterprise security baselines.",category:"Cloud",month:12,level:"Advanced",format:"Docs",cost:"Free",duration:"10h",url:"https://learn.microsoft.com/azure/architecture/",completed:false,notes:""},
    {id:"r23",name:"Diagrams.net (Draw.io) — Network Topology Diagramming",description:"Free offline-capable diagramming tool with Cisco/Azure/Fortinet icon libraries for Month 12 portfolio deliverables.",category:"Capstone",month:12,level:"Intermediate",format:"Interactive Lab",cost:"Free",duration:"4h",url:"https://app.diagrams.net/",completed:false,notes:""}
  ],
  certifications: [
    {id:"c1",name:"CCNA",provider:"Cisco",status:"Not started",readiness:0,target:"",resources:"Cisco Networking Academy\nCisco official documentation",topics:["Networking fundamentals","Switching","Routing","Security basics"],notes:""},
    {id:"c2",name:"CCNP Enterprise",provider:"Cisco",status:"Not started",readiness:0,target:"",resources:"Cisco Learning Network",topics:["Advanced routing","SDN concepts","Network assurance","VPN and security"],notes:""},
    {id:"c3",name:"Fortinet Certification",provider:"Fortinet",status:"Not started",readiness:0,target:"",resources:"Fortinet Training Institute",topics:["FortiGate fundamentals","Firewall policies","Routing","VPN"],notes:""},
    {id:"c4",name:"Microsoft Azure Administrator",provider:"Microsoft",status:"Not started",readiness:0,target:"",resources:"Microsoft Learn",topics:["Azure identity","Networking","Virtual machines","Monitoring"],notes:""},
    {id:"c5",name:"Virtualization Certification",provider:"Vendor-neutral",status:"Not started",readiness:0,target:"",resources:"Vendor documentation",topics:["Hypervisors","Storage","Networking","HA"],notes:""},
    {id:"c6",name:"Zabbix or PRTG Certification",provider:"Vendor-specific",status:"Not started",readiness:0,target:"",resources:"Official vendor training",topics:["Monitoring architecture","Discovery","Triggers","Dashboards"],notes:""}
  ],
  cliReference: [
    {id:"cli1",category:"Cisco IOS",title:"Inspect VLANs & Port Assignments",command:"show vlan brief",description:"Lists all configured VLANs, status, and assigned switch access ports."},
    {id:"cli2",category:"Cisco IOS",title:"Verify 802.1Q Trunks & Native VLAN",command:"show interfaces trunk",description:"Displays active trunk links, allowed VLANs, and native VLAN settings."},
    {id:"cli3",category:"Cisco IOS",title:"Configure Access Port in VLAN 10",command:"configure terminal\ninterface gi0/1\n switchport mode access\n switchport access vlan 10\n spanning-tree portfast\nend\nwrite memory",description:"Assigns a switch interface to an access VLAN and enables PortFast."},
    {id:"cli4",category:"Cisco IOS",title:"Check OSPF Neighbors & Routes",command:"show ip ospf neighbor\nshow ip route ospf",description:"Confirms OSPF FULL adjacencies and learned dynamic routes."},
    {id:"cli5",category:"Cisco IOS",title:"Verify HSRP Redundancy Status",command:"show standby brief",description:"Displays HSRP group state (Active/Standby), priority, and virtual IP."},
    {id:"cli6",category:"FortiGate",title:"Inspect Routing Table",command:"get router info routing-table all",description:"Displays active static, connected, OSPF, and default routes on FortiGate."},
    {id:"cli7",category:"FortiGate",title:"Trace Blocked Packet (Debug Flow)",command:"diagnose debug reset\ndiagnose debug flow filter addr 10.20.0.15\ndiagnose debug flow show function-name enable\ndiagnose debug flow trace start 20\ndiagnose debug enable",description:"Traces packet routing, NAT, and policy matching in real time."},
    {id:"cli8",category:"FortiGate",title:"Live Packet Sniffer",command:"diagnose sniffer packet any 'host 8.8.8.8 and icmp' 4 0 l",description:"Captures live packets across interfaces with timestamps and interface names."},
    {id:"cli9",category:"FortiGate",title:"Check IPsec VPN Tunnel State",command:"get vpn ipsec tunnel summary\ndiagnose vpn tunnel list",description:"Verifies Phase 1 / Phase 2 status, selectors, and traffic counters."},
    {id:"cli10",category:"PowerShell / AD",title:"Network Reachability & Port Test",command:"Test-NetConnection -ComputerName 192.168.50.10 -Port 389 -InformationLevel Detailed",description:"Tests TCP connectivity (e.g., LDAP 389) and prints route diagnostics."},
    {id:"cli11",category:"PowerShell / AD",title:"Query Locked-Out AD Accounts",command:"Search-ADAccount -LockedOut | Select-Object Name, SamAccountName, LastLogonDate",description:"Finds currently locked Active Directory accounts for rapid troubleshooting."},
    {id:"cli12",category:"PowerShell / AD",title:"Verify AD Replication & DC Health",command:"repadmin /replsummary\ndcdiag /q",description:"Checks Active Directory replication latency and domain controller health errors."},
    {id:"cli13",category:"PowerShell / AD",title:"Force Group Policy Update & Report",command:"gpupdate /force\ngpresult /r",description:"Refreshes GPOs immediately and displays applied Computer/User policies."},
    {id:"cli14",category:"Linux / Monitoring",title:"Inspect Listening Sockets & Ports",command:"ss -tulnp",description:"Lists active TCP/UDP listening ports alongside owning processes."},
    {id:"cli15",category:"Linux / Monitoring",title:"Test SNMP Polling with snmpwalk",command:"snmpwalk -v2c -c public 192.168.10.1 1.3.6.1.2.1.1",description:"Queries system MIB tree over UDP/161 to verify SNMP reachability for Zabbix/PRTG."},
    {id:"cli16",category:"Linux / Monitoring",title:"Capture Traffic with tcpdump",command:"sudo tcpdump -i any -nn host 192.168.10.50 and not port 22 -w capture.pcap",description:"Captures host packets into a Wireshark-ready PCAP while excluding SSH noise."}
  ],
  flashcards: [
    {id:"fc1",category:"Networking / CCNA",q:"What is the usable host count of a /26 IPv4 subnet?",a:"62 usable hosts (64 total addresses minus 1 network ID and 1 broadcast address). Subnet mask: 255.255.255.192."},
    {id:"fc2",category:"Networking / CCNA",q:"Which protocol prevents Layer 2 switching loops?",a:"Spanning Tree Protocol (STP / RSTP 802.1w) elects a Root Bridge and blocks redundant paths to prevent broadcast storms."},
    {id:"fc3",category:"Networking / CCNA",q:"What are the default Administrative Distances of Connected, Static, OSPF, and EIGRP?",a:"Connected: 0 · Static: 1 · EIGRP (internal): 90 · OSPF: 110."},
    {id:"fc4",category:"Networking / CCNA",q:"What is the purpose of an 802.1Q Native VLAN on a trunk link?",a:"Frames belonging to the Native VLAN are transmitted untagged across the 802.1Q trunk. Both ends must match to avoid mismatch warnings and security risks."},
    {id:"fc5",category:"Security / FortiGate",q:"What is the difference between SNAT and DNAT (VIP) on a firewall?",a:"SNAT translates outbound source IPs (e.g., private LAN to public WAN). DNAT / Virtual IP maps an external public IP/port to an internal server (such as in a DMZ)."},
    {id:"fc6",category:"Security / FortiGate",q:"How does a stateful firewall differ from a stateless ACL?",a:"A stateful firewall tracks active connection sessions (TCP handshake, UDP flows) in a state table and automatically allows legitimate return traffic."},
    {id:"fc7",category:"Security / FortiGate",q:"What are the two phases of an IPsec Site-to-Site VPN?",a:"Phase 1 (IKE) authenticates peers and builds a secure management tunnel; Phase 2 (IPsec) negotiates encryption/integrity parameters for actual user data traffic."},
    {id:"fc8",category:"Security / FortiGate",q:"Why do we place public-facing web servers in a DMZ zone?",a:"To isolate externally accessible servers from the internal LAN so that if a public server is compromised, lateral movement into internal networks is blocked by firewall policies."},
    {id:"fc9",category:"Windows Server / AD",q:"What is the LSDOU order of Group Policy (GPO) application?",a:"Local → Site → Domain → Organizational Unit (OU). Later policies overwrite earlier ones unless Enforced or Block Inheritance is configured."},
    {id:"fc10",category:"Windows Server / AD",q:"Why must domain-joined Windows clients use the Domain Controller as their primary DNS server?",a:"Active Directory relies heavily on internal DNS SRV records (such as _ldap._tcp and _kerberos._tcp) to locate Domain Controllers and authenticate users."},
    {id:"fc11",category:"Windows Server / AD",q:"What are the 4 steps of the DHCP lease process (DORA)?",a:"Discover (client broadcast) → Offer (server proposes IP) → Request (client accepts IP) → Acknowledge (server confirms lease)."},
    {id:"fc12",category:"Windows Server / AD",q:"What is the difference between Security Groups and Distribution Groups in AD?",a:"Security Groups can be assigned NTFS/share permissions and have a SID; Distribution Groups are used only for email distribution lists."},
    {id:"fc13",category:"Virtualization & Cloud",q:"Why is a VM snapshot NOT a backup?",a:"Snapshots store delta disk changes tied to the parent virtual disk on the same storage. If the host disk fails or corrupts, both the VM and all snapshots are lost."},
    {id:"fc14",category:"Virtualization & Cloud",q:"What is the role of an Azure Network Security Group (NSG)?",a:"An NSG filters inbound and outbound network traffic to Azure resources (subnets or NICs) using priority-ordered allow/deny security rules."},
    {id:"fc15",category:"Virtualization & Cloud",q:"Which UDP port does standard SNMP polling use, and which port receives SNMP Traps?",a:"SNMP polling (GET/WALK) uses UDP 161; asynchronous SNMP Traps from devices to the monitoring server use UDP 162."},
    {id:"fc16",category:"Virtualization & Cloud",q:"What is the minimum recommended CIDR size for an Azure GatewaySubnet?",a:"/27 (32 IP addresses) is recommended by Microsoft to ensure enough IPs for VPN/ExpressRoute Gateway maintenance and active-active setups."}
  ],
  quizQuestions: [
    {id:"q1",category:"Networking / CCNA",question:"Which subnet mask corresponds to a /27 CIDR prefix?",options:["255.255.255.192","255.255.255.224","255.255.255.240","255.255.255.248"],answer:1,explanation:"/27 borrows 3 bits in the 4th octet (128 + 64 + 32 = 224), giving 30 usable host addresses per subnet."},
    {id:"q2",category:"Networking / CCNA",question:"Which command verifies trunk encapsulation and allowed VLANs on a Cisco switch?",options:["show ip route","show arp","show interfaces trunk","show mac address-table"],answer:2,explanation:"'show interfaces trunk' displays active trunks, mode, encapsulation (802.1q), native VLAN, and allowed VLAN lists."},
    {id:"q3",category:"Networking / CCNA",question:"What happens if two routers in the same OSPF area have mismatched Hello/Dead timers?",options:["They form a 2-WAY adjacency only","They will NOT form an OSPF neighbor adjacency","OSPF automatically synchronizes the timers","They fall back to static routing"],answer:1,explanation:"OSPF Hello and Dead intervals must match exactly on a link for routers to form a neighbor relationship."},
    {id:"q4",category:"Security / FortiGate",question:"Which FortiGate CLI utility traces why a packet was dropped by a firewall policy?",options:["diagnose debug flow","show running-config","gpresult /r","tracert -d"],answer:0,explanation:"'diagnose debug flow' walks through routing lookup, NAT, and exact policy ID matching or implicit deny drops."},
    {id:"q5",category:"Security / FortiGate",question:"What is the primary security benefit of Least-Privilege firewall policies?",options:["Increases WAN bandwidth automatically","Eliminates the need for VLANs","Limits allowed traffic strictly to required hosts, ports, and services","Disables NAT logging"],answer:2,explanation:"Least-privilege rules block all unnecessary ports and lateral pathways by default, drastically reducing attack surface."},
    {id:"q6",category:"Security / FortiGate",question:"When publishing an internal web server in a DMZ to the Internet on FortiGate, which object maps the public IP to the internal IP?",options:["Static Route","Virtual IP (VIP / DNAT)","DHCP Relay","NTP Server"],answer:1,explanation:"A FortiGate Virtual IP (VIP) defines Destination NAT mapping external public addresses/ports to an internal DMZ server."},
    {id:"q7",category:"Windows Server / AD",question:"A new Windows workstation gets an IP from DHCP but fails to join the Active Directory domain. What is the FIRST thing to verify?",options:["Monitor refresh rate","Client DNS server points to the Domain Controller","BitLocker encryption status","Internet browser proxy"],answer:1,explanation:"Domain join requires resolving AD DNS SRV records hosted on the Domain Controller's internal DNS server."},
    {id:"q8",category:"Windows Server / AD",question:"In Group Policy processing (LSDOU), which GPO normally takes highest precedence when two policies conflict?",options:["Local GPO","Site GPO","Domain GPO","Organizational Unit (OU) GPO closest to the object"],answer:3,explanation:"Policies are applied in L-S-D-OU order, so the closest OU policy applies last and wins unless overridden by Enforcement."},
    {id:"q9",category:"Windows Server / AD",question:"Which PowerShell cmdlet tests whether TCP port 443 is reachable on a remote server?",options:["Test-NetConnection -Port 443","Get-Process -Port 443","Set-NetIPInterface","Restart-Service"],answer:0,explanation:"Test-NetConnection (tnc) verifies ICMP and specific TCP port reachability along with interface and route details."},
    {id:"q10",category:"Virtualization & Cloud",question:"You have a ThinkPad P50 lab host with 16 GB RAM. What is the safest maximum total RAM to allocate across concurrently running VMs?",options:["16 GB (100% of host RAM)","15.5 GB","~11–12 GB, leaving at least 4 GB free for the host OS","24 GB using dynamic memory"],answer:2,explanation:"Leaving at least 4 GB RAM for the host operating system prevents heavy SSD paging, host freezes, and VM instability."},
    {id:"q11",category:"Virtualization & Cloud",question:"Which protocol and port does Zabbix use to poll interface counters from a managed switch?",options:["HTTP on TCP 80","SNMP on UDP 161","RDP on TCP 3389","SMTP on TCP 25"],answer:1,explanation:"Standard SNMP GET/WALK queries communicate over UDP port 161 (while traps are sent to UDP port 162)."},
    {id:"q12",category:"Virtualization & Cloud",question:"Before connecting an on-premises network (192.168.10.0/24) to an Azure VNet via Site-to-Site VPN, what addressing rule MUST be satisfied?",options:["Both networks must share the exact same subnet","Address spaces must NOT overlap","Azure VNet must use public IPv4 space only","DHCP must be disabled on premises"],answer:1,explanation:"Non-overlapping RFC1918 CIDR blocks are mandatory for routing traffic cleanly across Site-to-Site VPN gateways."}
  ],
  automationScripts: [
    {
      id: "ps-ad-bulk-users",
      title: "Bulk Active Directory User Provisioning",
      language: "powershell",
      category: "Active Directory",
      description: "Imports employee records from CSV, constructs standard UPNs, assigns initial strong random passwords, and sets 'Must change password at next logon'.",
      code: `# Bulk Active Directory User Provisioning\nImport-Module ActiveDirectory\n\n$csvPath = "C:\\IT-Admin\\NewHires.csv"\n$users = Import-Csv -Path $csvPath\n\nforeach ($u in $users) {\n    $samAccount = ($u.FirstName.Substring(0,1) + $u.LastName).ToLower()\n    $upn = "$samAccount@corp.local"\n    $plainPass = "P@ssw0rd!" + (Get-Random -Minimum 1000 -Maximum 9999)\n    $securePass = ConvertTo-SecureString $plainPass -AsPlainText -Force\n\n    $userParams = @{\n        SamAccountName        = $samAccount\n        UserPrincipalName     = $upn\n        Name                  = "$($u.FirstName) $($u.LastName)"\n        GivenName             = $u.FirstName\n        Surname               = $u.LastName\n        Department            = $u.Department\n        Title                 = $u.Title\n        Path                  = "OU=Users,OU=$($u.Department),DC=corp,DC=local"\n        AccountPassword       = $securePass\n        Enabled               = $true\n        ChangePasswordAtLogon = $true\n    }\n\n    try {\n        New-ADUser @userParams\n        Write-Host "[+] Successfully created user: $upn" -ForegroundColor Green\n    } catch {\n        Write-Warning "[-] Failed creating user $upn : $_"\n    }\n}`
    },
    {
      id: "ps-ad-gpo-backup",
      title: "Automated GPO Backup & Replication Audit",
      language: "powershell",
      category: "Active Directory",
      description: "Backs up all Domain Group Policy Objects into timestamped folders and verifies domain controller replication health with repadmin.",
      code: `# Automated GPO Backup & Active Directory Replication Health Check\nImport-Module GroupPolicy\n\n$backupDate = Get-Date -Format "yyyy-MM-dd_HHmm"\n$backupRoot = "D:\\GPO_Backups\\$backupDate"\nNew-Item -ItemType Directory -Path $backupRoot -Force | Out-Null\n\nWrite-Host ">>> Starting full domain GPO backup to $backupRoot..." -ForegroundColor Cyan\nBackup-Gpo -All -Path $backupRoot -Comment "Scheduled automated backup $backupDate"\nWrite-Host ">>> GPO Backup completed successfully." -ForegroundColor Green\n\nWrite-Host ">>> Auditing Domain Controller replication summary..." -ForegroundColor Cyan\n$replSummary = repadmin /replsummary\nWrite-Host $replSummary`
    },
    {
      id: "py-netmiko-backup",
      title: "Multi-Device Cisco / FortiGate Config Backup",
      language: "python",
      category: "Network Automation",
      description: "Uses Netmiko and concurrent threads to securely connect via SSH to core switches, routers, and firewalls, pull running-configs, and save with timestamps.",
      code: `#!/usr/bin/env python3\n"""Multi-Device Network Configuration Backup with Netmiko."""\nfrom concurrent.futures import ThreadPoolExecutor\nfrom datetime import datetime\nimport os\nfrom netmiko import ConnectHandler\n\nDEVICES = [\n    {"device_type": "cisco_ios", "host": "192.168.10.1", "username": "admin", "password": "SecretPassword123", "secret": "SecretEnable123"},\n    {"device_type": "cisco_ios", "host": "192.168.10.2", "username": "admin", "password": "SecretPassword123", "secret": "SecretEnable123"},\n    {"device_type": "fortinet",   "host": "192.168.10.254", "username": "admin", "password": "SecretPassword123"}\n]\n\nBACKUP_DIR = "./backups/" + datetime.now().strftime("%Y-%m-%d")\nos.makedirs(BACKUP_DIR, exist_ok=True)\n\ndef backup_device(dev):\n    ip = dev["host"]\n    try:\n        print(f"[*] Connecting to {ip}...")\n        net_connect = ConnectHandler(**dev)\n        if "cisco" in dev["device_type"]:\n            net_connect.enable()\n            output = net_connect.send_command("show running-config")\n        elif "fortinet" in dev["device_type"]:\n            output = net_connect.send_command("show full-configuration")\n        \n        filepath = os.path.join(BACKUP_DIR, f"{ip}_backup.cfg")\n        with open(filepath, "w") as f:\n            f.write(output)\n        net_connect.disconnect()\n        print(f"[+] Backup saved: {filepath}")\n    except Exception as e:\n        print(f"[-] Failed {ip}: {e}")\n\nif __name__ == "__main__":\n    with ThreadPoolExecutor(max_workers=5) as executor:\n        executor.map(backup_device, DEVICES)`
    },
    {
      id: "sh-ubuntu-hardening",
      title: "Ubuntu Server Baseline Security Hardening",
      language: "bash",
      category: "Linux & Security",
      description: "Hardens Linux server baselines: configures UFW firewall rules, disables root SSH login, sets up fail2ban, and tunes kernel sysctl network parameters against SYN floods.",
      code: `#!/usr/bin/env bash\n# Baseline Linux Server Security Hardening\nset -euo pipefail\n\necho ">>> [1/4] Updating packages and installing security utilities..."\napt update && apt upgrade -y\napt install -y ufw fail2ban unattended-upgrades\n\necho ">>> [2/4] Hardening SSH Configuration..."\nsed -i 's/^#PermitRootLogin.*/PermitRootLogin no/' /etc/ssh/sshd_config\nsed -i 's/^#PasswordAuthentication.*/PasswordAuthentication no/' /etc/ssh/sshd_config\nsed -i 's/^#MaxAuthTries.*/MaxAuthTries 3/' /etc/ssh/sshd_config\nsystemctl restart sshd\n\necho ">>> [3/4] Configuring UFW Stateful Firewall..."\nufw default deny incoming\nufw default allow outgoing\nufw allow 22/tcp comment 'SSH Management'\nufw allow 443/tcp comment 'HTTPS Service'\nufw --force enable\n\necho ">>> [4/4] Hardening sysctl network parameters..."\ncat <<EOF > /etc/sysctl.d/99-security.conf\nnet.ipv4.conf.all.rp_filter = 1\nnet.ipv4.conf.default.rp_filter = 1\nnet.ipv4.tcp_syncookies = 1\nnet.ipv4.conf.all.accept_redirects = 0\nnet.ipv4.conf.all.send_redirects = 0\nEOF\nsysctl --system\necho ">>> Linux Server Hardening Complete!"`
    }
  ],
  engineeringRunbooks: [
    {
      id: "rb-01-core-sw-replace",
      title: "Core Switch Replacement & VLAN Trunking SOP",
      titleAr: "إجراء التشغيل القياسي لاستبدال المحول الرئيسي Core Switch",
      category: "Network Operations",
      severity: "P1 / Critical Change",
      estimatedMinutes: 90,
      targetSystems: "Cisco Catalyst / Layer 3 Switches",
      summary: "Standard operating procedure for zero-data-loss hardware replacement, VLAN migration, and OSPF/HSRP convergence verification.",
      summaryAr: "إجراء تشغيلي قياسي لاستبدال أجهزة المحولات الرئيسية بدون فقدان للبيانات، وترحيل شبكات VLAN، والتأكد من استقرار OSPF و HSRP.",
      steps: [
        {
          stepNum: 1,
          title: "Capture Pre-Cutover Diagnostic Baseline",
          titleAr: "أخذ لقطة تشخيصية مرجعية قبل البدء",
          command: "show running-config\nshow ip route\nshow ip ospf neighbor\nshow standby brief\nshow cdp neighbors",
          validation: "Verify all OSPF neighbors are in FULL state and active routes are documented."
        },
        {
          stepNum: 2,
          title: "Staged Hardware Preparation & Management Provisioning",
          titleAr: "تجهيز الجهاز البديل وبرمجة واجهة الإدارة",
          command: "hostname Core-SW01-New\ninterface vlan 10\n ip address 10.10.10.2 255.255.255.0\n no shutdown",
          validation: "Ensure SSH and console access are responsive before racking."
        },
        {
          stepNum: 3,
          title: "Push VLAN Database & 802.1Q Trunk Port Profiles",
          titleAr: "تثبيت قاعدة بيانات VLAN وإعداد منافذ Trunk",
          command: "vlan 10,20,30,40,50\ninterface range te1/1/1-4\n switchport mode trunk\n switchport trunk allowed vlan 10,20,30,40,50",
          validation: "Confirm 'show interfaces trunk' reports trunking on all inter-switch links."
        },
        {
          stepNum: 4,
          title: "Physical Cable Migration & Port Link Up Verification",
          titleAr: "نقل كابلات الألياف والشبكة والتأكد من صعود المنافذ",
          command: "show interfaces status",
          validation: "All uplink SFP+ transceivers show 'connected' with full duplex."
        },
        {
          stepNum: 5,
          title: "Verify Layer 3 Dynamic Routing & Redundancy Convergence",
          titleAr: "التحقق من تقارب التوجيه الديناميكي وبروتوكول HSRP",
          command: "show ip ospf neighbor\nshow standby brief\nping 10.10.30.10",
          validation: "OSPF forms FULL state within 40 seconds; HSRP Virtual IP 10.10.10.1 responds."
        }
      ]
    },
    {
      id: "rb-02-ransomware-ir",
      title: "Ransomware Containment & Incident Response Runbook",
      titleAr: "دليل الاستجابة لحوادث الفدية وعزل التهديد السيبراني",
      category: "Incident Response",
      severity: "P1 / Emergency",
      estimatedMinutes: 60,
      targetSystems: "Endpoints, File Servers, Active Directory",
      summary: "Immediate protocol for lateral movement containment, forensic preservation, credential isolation, and clean restoration.",
      summaryAr: "بروتوكول فوري لعزل الانتشار الجانبي للتهديد، والحفاظ على الأدلة الجنائية، وتجميد الحسابات المخترقة، والتعافي الآمن.",
      steps: [
        {
          stepNum: 1,
          title: "Network Segment Isolation (Do NOT Power Off)",
          titleAr: "عزل القطاع الشبكي المتضرر (يُحظر إيقاف التشغيل للحفاظ على الذاكرة)",
          command: "interface range gi1/0/1-48\n shutdown\n# On Firewall: quarantine source subnet at edge",
          validation: "Prevent lateral spread while preserving volatile memory (RAM) for forensic triage."
        },
        {
          stepNum: 2,
          title: "Block Command & Control (C2) at Perimeter Firewall",
          titleAr: "حظر اتصالات السيطرة والتحكم C2 على جدار الحماية",
          command: "diagnose debug flow filter addr <malicious_ip>\nconfig firewall policy\n edit <quarantine_policy>\n set action deny",
          validation: "Confirm zero outbound sessions toward identified threat actor IP addresses."
        },
        {
          stepNum: 3,
          title: "Active Directory Credential Freeze & Kerberos krbtgt Reset",
          titleAr: "تجميد الحسابات المشبوهة وإعادة تعيين مفتاح Kerberos krbtgt",
          command: "Disable-ADAccount -Identity SuspiciousUser\nReset-KrbTgtKeys.ps1",
          validation: "Invalidate all golden/silver tickets across the domain."
        },
        {
          stepNum: 4,
          title: "Verify Offline / Immutable Backup Integrity",
          titleAr: "التحقق من سلامة النسخ الاحتياطية غير القابلة للتعديل Immutable",
          command: "Test-VeeamBackupIntegrity -Repo ImmutableStore",
          validation: "Ensure target restore points are clean and unencrypted before starting recovery."
        }
      ]
    },
    {
      id: "rb-03-ssl-cert-renewal",
      title: "SSL/TLS Wildcard Certificate Renewal & Deployment SOP",
      titleAr: "إجراء تجديد شهادات SSL/TLS ونشرها على الخوادم",
      category: "Security & Infrastructure",
      severity: "P2 / Scheduled Maintenance",
      estimatedMinutes: 45,
      targetSystems: "Nginx, Apache, Windows IIS, Reverse Proxies",
      summary: "CSR generation with SAN extensions, Certificate Authority validation, bundle chaining, and automated reload.",
      summaryAr: "توليد ملف طلب الشهادة CSR، والتحقق عبر سجلات DNS، ودمج السلسلة الوسيطة، وإعادة تحميل الخوادم بأمان.",
      steps: [
        {
          stepNum: 1,
          title: "Generate 2048-bit Private Key & CSR with SANs",
          titleAr: "توليد المفتاح الخاص وملف الطلب CSR",
          command: "openssl req -new -newkey rsa:2048 -nodes -keyout wildcard_corp.key -out wildcard_corp.csr",
          validation: "Verify Common Name (*.corp.local) and Subject Alternative Names via 'openssl req -text -noout -in wildcard_corp.csr'."
        },
        {
          stepNum: 2,
          title: "Combine Intermediate CA Chain into Full Bundle",
          titleAr: "دمج شهادة الخادم مع سلسلة الشهادات الوسيطة Intermediate",
          command: "cat wildcard_corp.crt intermediate.crt root.crt > fullchain.pem",
          validation: "Confirm fullchain.pem contains server cert followed by CA certificates."
        },
        {
          stepNum: 3,
          title: "Test Configuration & Gracefully Reload Web Services",
          titleAr: "اختبار صحة التكوين وإعادة تحميل خدمات الويب",
          command: "nginx -t && systemctl reload nginx",
          validation: "nginx -t reports 'syntax is ok' and 'test is successful'."
        },
        {
          stepNum: 4,
          title: "Verify Live TLS Handshake & Expiry Date",
          titleAr: "التحقق من مصافحة TLS وتاريخ انتهاء الصلاحية المباشر",
          command: "openssl s_client -connect app.corp.local:443 -servername app.corp.local </dev/null | openssl x509 -noout -dates",
          validation: "Verify 'notAfter' date matches the new 365-day certificate validity period."
        }
      ]
    },
    {
      id: "rb-04-ad-forest-recovery",
      title: "AD Domain Controller Recovery & FSMO Role Seizure Runbook",
      titleAr: "دليل استعادة متحكم المجال والاستيلاء على أدوار FSMO",
      category: "Active Directory",
      severity: "P1 / Disaster Recovery",
      estimatedMinutes: 60,
      targetSystems: "Windows Server, AD DS, DNS",
      summary: "Emergency recovery from catastrophic DC failure, authoritative role seizure, and orphaned metadata cleanup.",
      summaryAr: "إجراء طارئ عند الانهيار الكامل لأحد أجهزة DC الرئيسية، والاستيلاء على أدوار FSMO، وتنظيف البيانات المعلقة.",
      steps: [
        {
          stepNum: 1,
          title: "Confirm Dead Domain Controller Unreachability",
          titleAr: "تأكيد تعذر الوصول لمتحكم المجال المنهار نهائياً",
          command: "Test-NetConnection -ComputerName DC01-Failed -Port 389",
          validation: "Confirm DC01 is permanently offline before forcing role seizures."
        },
        {
          stepNum: 2,
          title: "Force Seize All 5 FSMO Roles to Surviving DC",
          titleAr: "الاستيلاء القسري على أدوار FSMO الخمسة نحو المتحكم السليم",
          command: "Move-ADDirectoryServerOperationMasterRole -Identity DC02-Healthy -OperationMasterRole SchemaMaster,DomainNamingMaster,PDCEmulator,RIDMaster,InfrastructureMaster -Force",
          validation: "Run 'netdom query fsmo' and confirm DC02 owns all 5 roles."
        },
        {
          stepNum: 3,
          title: "Perform Metadata Cleanup to Purge Dead DC Object",
          titleAr: "تنظيف بيانات وسجلات متحكم المجال القديم من قاعدة بيانات AD",
          command: "ntdsutil\nmetadata cleanup\nremove selected server DC01-Failed",
          validation: "Verify DC01 is removed from Active Directory Sites and Services."
        },
        {
          stepNum: 4,
          title: "Purge Stale DNS SRV Records & Verify Replication Health",
          titleAr: "حذف سجلات DNS SRV القديمة والتحقق من صحة تكرار البيانات",
          command: "dcdiag /v /c /d /e",
          validation: "All dcdiag tests (Connectivity, Advertising, SysVolCheck) report PASSED."
        }
      ]
    },
    {
      id: "rb-05-vpn-tunnels-sop",
      title: "Branch Office IPsec VPN Tunnel Troubleshooting SOP",
      titleAr: "إجراء تشخيص وإصلاح أعطال أنفاق IPsec VPN للفروع",
      category: "Network & Security",
      severity: "P2 / Service Disruption",
      estimatedMinutes: 30,
      targetSystems: "FortiGate, Cisco ASA, Sophos",
      summary: "Systematic 5-step diagnostic procedure for resolving Phase 1/Phase 2 mismatches, NAT-T blocks, and routing drops.",
      summaryAr: "إجراء تشخيصي منظم لحل أخطاء عدم تطابق Phase 1/2، وحظر منافذ NAT-T، ومشاكل توجيه الأنفاق الافتراضية.",
      steps: [
        {
          stepNum: 1,
          title: "Verify Phase 1 IKE Security Association (SA)",
          titleAr: "التحقق من صعود مفاوضات Phase 1 IKE",
          command: "diagnose vpn ike gateway list name <tunnel_name>",
          validation: "State must show 'ESTABLISHED' with matching Pre-Shared Key and Diffie-Hellman Group."
        },
        {
          stepNum: 2,
          title: "Check Phase 2 Quick Mode & Traffic Selector Subnets",
          titleAr: "فحص مطابقة شبكات المرحلة الثانية Phase 2 Subnets",
          command: "diagnose vpn tunnel list name <tunnel_name>",
          validation: "Confirm local subnet and remote subnet proxy-IDs match identically on both firewall endpoints."
        },
        {
          stepNum: 3,
          title: "Verify UDP 500, UDP 4500 & ESP Port Traversal",
          titleAr: "التحقق من سماح مزود الخدمة بمنافذ IKE و NAT-T و ESP",
          command: "diagnose sniffer packet any 'udp port 500 or udp port 4500' 4",
          validation: "Confirm bidirectional packet exchange without ISP packet drops."
        },
        {
          stepNum: 4,
          title: "Verify Route Table & Clear Stuck Security Associations",
          titleAr: "التأكد من توجيه حركة المرور وإعادة تهيئة النفق",
          command: "get router info routing-table all\ndiagnose vpn ike gateway clear name <tunnel_name>",
          validation: "Remote branch subnets point to the virtual IPsec tunnel interface and ping passes."
        }
      ]
    }
  ]
};

/**
 * InfraPath Pro 2.0 — Network & Cyber Security Simulator
 * Static Seed Datasets: Guided Missions Catalog, Achievements, SOC Scenarios, CTF Challenges
 * 
 * Includes 20 Guided Missions (Levels 1-3), 16 Achievements, 5 SOC Events, 5 CTF Challenges
 * with 100% Bilingual (English & Arabic) Parity.
 */

(function (root) {
  "use strict";

  root.InfraApp = root.InfraApp || {};
  root.InfraApp.Simulator = root.InfraApp.Simulator || {};

  // ==================== ACHIEVEMENTS CATALOG ====================
  const ACHIEVEMENTS = [
    {
      id: "ach-first-ping",
      icon: "⚡",
      category: "networking",
      titleEn: "First Echo",
      titleAr: "الصدى الأول",
      descEn: "Successfully send an ICMP Echo Request and receive a valid reply in the simulator.",
      descAr: "إرسال طلب ICMP Echo واستلام رد بنجاح داخل المحاكي.",
      xpReward: 100,
      coinReward: 25
    },
    {
      id: "ach-subnet-master",
      icon: "📐",
      category: "networking",
      titleEn: "Subnet Surgeon",
      titleAr: "جراح الشبكات الفرعية",
      descEn: "Repair an invalid subnet mask or IP mismatch across two hosts.",
      descAr: "إصلاح قناع شبكة فرعية غير صحيح أو تعارض عناوين بين جهازين.",
      xpReward: 150,
      coinReward: 30
    },
    {
      id: "ach-default-gateway",
      icon: "🚪",
      category: "networking",
      titleEn: "Default Gateway Hero",
      titleAr: "بطل البوابة الافتراضية",
      descEn: "Restore external subnet reachability by correcting an erroneous gateway.",
      descAr: "استعادة الاتصال بالشبكات الخارجية عن طريق تصحيح عنوان البوابة الافتراضية.",
      xpReward: 150,
      coinReward: 30
    },
    {
      id: "ach-vlan-segmenter",
      icon: "🏷️",
      category: "switching",
      titleEn: "VLAN Architect",
      titleAr: "معمار شبكات VLAN",
      descEn: "Configure access ports and segment network broadcast domains into isolated VLANs.",
      descAr: "تهيئة منافذ الوصول وعزل مجالات البث في شبكات VLAN منفصلة.",
      xpReward: 200,
      coinReward: 40
    },
    {
      id: "ach-trunk-master",
      icon: "🔗",
      category: "switching",
      titleEn: "Trunk Highway",
      titleAr: "طريق Trunk السريع",
      descEn: "Establish an 802.1Q trunk link carrying multiple tagged VLANs between switches.",
      descAr: "إنشاء رابط Trunk بمعيار 802.1Q يمرر وسوم الـ VLAN المتعددة بين السويتشات.",
      xpReward: 250,
      coinReward: 50
    },
    {
      id: "ach-router-stick",
      icon: "🦯",
      category: "routing",
      titleEn: "Stick Navigator",
      titleAr: "ملاح التوجيه عبر المسار الواحد",
      descEn: "Successfully route traffic between two distinct VLANs via Router-on-a-Stick subinterfaces.",
      descAr: "توجيه حركة المرور بنجاح بين شبكتي VLAN مختلفتين عبر Router-on-a-Stick.",
      xpReward: 300,
      coinReward: 60
    },
    {
      id: "ach-static-route",
      icon: "🗺️",
      category: "routing",
      titleEn: "Pathfinder",
      titleAr: "محدد المسارات",
      descEn: "Configure a static route directing packets to a remote destination network.",
      descAr: "تهيئة مسار ثابت لتوجيه الحزم إلى شبكة وجهة بعيدة.",
      xpReward: 250,
      coinReward: 50
    },
    {
      id: "ach-acl-guardian",
      icon: "🛡️",
      category: "security",
      titleEn: "Traffic Sentry",
      titleAr: "حارس حركة المرور",
      descEn: "Deploy a standard or extended ACL filtering unauthorized host communication.",
      descAr: "تطبيق قائمة تحكم بالوصول ACL لمنع اتصالات الأجهزة غير المصرح بها.",
      xpReward: 300,
      coinReward: 60
    },
    {
      id: "ach-firewall-first-policy",
      icon: "🧱",
      category: "security",
      titleEn: "Stateful Sentinel",
      titleAr: "حارس الحالة الأمنية",
      descEn: "Create and order stateful firewall policies to permit legitimate web traffic and block attacks.",
      descAr: "إنشاء وترتيب سياسات جدار الحماية للسماح بحركة الويب المعتمدة وحظر الهجمات.",
      xpReward: 350,
      coinReward: 75
    },
    {
      id: "ach-nat-masquerade",
      icon: "🎭",
      category: "security",
      titleEn: "Masquerade Master",
      titleAr: "خبير ترجمة العناوين NAT",
      descEn: "Configure Source NAT (PAT) allowing private RFC 1918 hosts to reach simulated Internet.",
      descAr: "تهيئة NAT المصدر لتمكين أجهزة الشبكة الداخلية من تصفح الإنترنت الافتراضي.",
      xpReward: 350,
      coinReward: 75
    },
    {
      id: "ach-soc-first-triage",
      icon: "🔍",
      category: "soc",
      titleEn: "SOC Detective",
      titleAr: "محقق العمليات الأمنية SOC",
      descEn: "Triage a critical security alert, isolate the compromised host, and close the incident.",
      descAr: "فرز تنبيه أمني حرج، عزل الجهاز المصاب، وإغلاق الحادثة بنجاح.",
      xpReward: 400,
      coinReward: 80
    },
    {
      id: "ach-brute-force-hunter",
      icon: "🚨",
      category: "soc",
      titleEn: "Brute-force Hunter",
      titleAr: "صائد هجمات التخمين",
      descEn: "Identify repeated authentication failures and block the offending source IP.",
      descAr: "التعرف على محاولات المصادقة الفاشلة المتكررة وحظر عنوان الـ IP المهاجم.",
      xpReward: 400,
      coinReward: 80
    },
    {
      id: "ach-first-flag",
      icon: "🚩",
      category: "ctf",
      titleEn: "First Blood",
      titleAr: "الراية الأولى",
      descEn: "Capture your first educational CTF flag in the Ethical Hacking Lab.",
      descAr: "الحصول على أول راية تعليمية CTF في مختبر الاختراق الأخلاقي.",
      xpReward: 450,
      coinReward: 90
    },
    {
      id: "ach-remediation-pro",
      icon: "🩹",
      category: "ctf",
      titleEn: "Remediation Pro",
      titleAr: "خبير المعالجة الأمنية",
      descEn: "Patch a discovered vulnerability and verify security resilience.",
      descAr: "سد ثغرة أمنية مكتشفة والتحقق من صمود النظام واختفاء التهديد.",
      xpReward: 500,
      coinReward: 100
    },
    {
      id: "ach-streak-three",
      icon: "🔥",
      category: "progression",
      titleEn: "Dedicated Defender",
      titleAr: "المدافع المثابر",
      descEn: "Maintain a 3-mission completion streak in the simulator.",
      descAr: "الحفاظ على سلسلة إنجاز 3 مهمات تدريبية متتالية في المحاكي.",
      xpReward: 300,
      coinReward: 50
    },
    {
      id: "ach-zero-trust-architect",
      icon: "🏰",
      category: "progression",
      titleEn: "Zero Trust Architect",
      titleAr: "معمار انعدام الثقة الكامل",
      descEn: "Complete all Level 3 Security missions with zero packet leakage.",
      descAr: "إكمال جميع مهمات المستوى الثالث الأمني مع تحقيق عزل شبكي كامل.",
      xpReward: 1000,
      coinReward: 200
    }
  ];

  // ==================== GUIDED MISSIONS CATALOG (20 MISSIONS) ====================
  const MISSIONS = [
    // -------------------------------------------------------------------------
    // LEVEL 1: IT SUPPORT TRAINEE (MISSIONS 1 - 8)
    // -------------------------------------------------------------------------
    {
      id: "m-01-ip-repair",
      level: 1,
      category: "networking",
      difficulty: "Beginner",
      durationMins: 10,
      xpReward: 150,
      coinReward: 30,
      titleEn: "Mission 01: Host IP & Subnet Mask Mismatch",
      titleAr: "المهمة 01: إصلاح تعارض عنوان IP وقناع الشبكة",
      briefingEn: "User PC-2 cannot communicate with PC-1 on the same local switch. Diagnostic tickets suggest PC-2 was manually misconfigured into a /26 subnet instead of the company's /24 subnet.",
      briefingAr: "المستخدم على الجهاز PC-2 لا يستطيع التواصل مع PC-1 على نفس السويتش. تشير بلاغات الدعم إلى أنه تم تعيين قناع /26 بالخطأ بدلاً من قناع الشركة /24.",
      objectivesEn: [
        "Inspect the current IP configuration of PC-2 using `ipconfig`.",
        "Change PC-2's subnet mask to 255.255.255.0 (/24).",
        "Verify connectivity by pinging PC-1 (192.168.10.10) from PC-2."
      ],
      objectivesAr: [
        "فحص إعدادات الـ IP الحالية على PC-2 باستخدام الأمر `ipconfig`.",
        "تغيير قناع الشبكة الفرعية على PC-2 ليصبح 255.255.255.0 (/24).",
        "التحقق من الاتصال بإرسال ping إلى PC-1 (192.168.10.10) من PC-2."
      ],
      initialTopology: {
        devices: [
          { id: "pc-1", name: "PC-1", type: "workstation_win", ip: "192.168.10.10", mask: "255.255.255.0", gateway: "192.168.10.1", x: 150, y: 180 },
          { id: "sw-1", name: "SW-Floor1", type: "switch_l2", x: 350, y: 180 },
          { id: "pc-2", name: "PC-2", type: "workstation_win", ip: "192.168.10.200", mask: "255.255.255.192", gateway: "192.168.10.1", x: 550, y: 180 }
        ],
        links: [
          { source: "pc-1", target: "sw-1", sourceInterface: "eth0", targetInterface: "Fa0/1" },
          { source: "pc-2", target: "sw-1", sourceInterface: "eth0", targetInterface: "Fa0/2" }
        ]
      },
      tasks: [
        { id: "t1", textEn: "Check IP configuration on PC-2", textAr: "فحص إعدادات IP على PC-2", checkType: "command_executed", expectedCommand: "ipconfig" },
        { id: "t2", textEn: "Fix subnet mask on PC-2 to 255.255.255.0", textAr: "تصحيح قناع الشبكة على PC-2 إلى 255.255.255.0", checkType: "device_property", targetDevice: "pc-2", property: "mask", expectedValue: "255.255.255.0" },
        { id: "t3", textEn: "Ping PC-1 (192.168.10.10) successfully", textAr: "إرسال ping بنجاح إلى PC-1 (192.168.10.10)", checkType: "ping_success", sourceDevice: "pc-2", targetIp: "192.168.10.10" }
      ],
      hintsEn: ["Run `ipconfig` on PC-2 to observe its current mask.", "Use `ipconfig /set 192.168.10.200 255.255.255.0 192.168.10.1` or the GUI config panel."],
      hintsAr: ["نفّذ `ipconfig` على PC-2 لملاحظة القناع الحالي.", "استخدم أمر التعيين أو لوحة الخصائص لتعديل القناع إلى 255.255.255.0."],
      explanationEn: "With 255.255.255.192 (/26), IP 192.168.10.200 falls into the 192.168.10.192/26 block, making 192.168.10.10 appear remote. Realigning both hosts to /24 restores local L2 ARP resolution.",
      explanationAr: "مع قناع /26، يقع العنوان 192.168.10.200 في نطاق فرعي منفصل عن 192.168.10.10، مما يدفع الجهاز للبحث عن بوابة. توحيد القناع /24 أعاد الاتصال المباشر على الطبقة الثانية."
    },
    {
      id: "m-02-default-gateway",
      level: 1,
      category: "networking",
      difficulty: "Beginner",
      durationMins: 10,
      xpReward: 150,
      coinReward: 30,
      titleEn: "Mission 02: Broken Default Gateway Configuration",
      titleAr: "المهمة 02: تصحيح إعدادات البوابة الافتراضية",
      briefingEn: "Workstation WS-Marketing can ping local devices but cannot reach the Server Farm (10.10.20.50). The default gateway address is misconfigured.",
      briefingAr: "محطة عمل WS-Marketing تستطيع الاتصال بالأجهزة المحلية لكنها تعجز عن الوصول إلى الخوادم (10.10.20.50) بسبب خطأ في عنوان البوابة الافتراضية.",
      objectivesEn: [
        "Inspect WS-Marketing default gateway.",
        "Change the gateway to the Router's LAN IP (192.168.1.1).",
        "Ping Server-1 (10.10.20.50) to confirm inter-network routing."
      ],
      objectivesAr: [
        "فحص البوابة الافتراضية على WS-Marketing.",
        "تعديل عنوان البوابة إلى عنوان الراوتر المحلي (192.168.1.1).",
        "إرسال ping إلى الخادم (10.10.20.50) لتأكيد التوجيه."
      ],
      initialTopology: {
        devices: [
          { id: "ws-mkt", name: "WS-Marketing", type: "workstation_win", ip: "192.168.1.15", mask: "255.255.255.0", gateway: "192.168.1.254", x: 150, y: 180 },
          { id: "r-edge", name: "R-Edge", type: "router", ip: "192.168.1.1", mask: "255.255.255.0", x: 350, y: 180 },
          { id: "srv-farm", name: "Server-1", type: "server_win", ip: "10.10.20.50", mask: "255.255.255.0", gateway: "10.10.20.1", x: 550, y: 180 }
        ],
        links: [
          { source: "ws-mkt", target: "r-edge", sourceInterface: "eth0", targetInterface: "Gi0/1" },
          { source: "r-edge", target: "srv-farm", sourceInterface: "Gi0/2", targetInterface: "eth0" }
        ]
      },
      tasks: [
        { id: "t1", textEn: "Correct WS-Marketing gateway to 192.168.1.1", textAr: "تصحيح بوابة WS-Marketing لتصبح 192.168.1.1", checkType: "device_property", targetDevice: "ws-mkt", property: "gateway", expectedValue: "192.168.1.1" },
        { id: "t2", textEn: "Ping Server-1 (10.10.20.50) successfully", textAr: "إرسال ping بنجاح إلى Server-1", checkType: "ping_success", sourceDevice: "ws-mkt", targetIp: "10.10.20.50" }
      ],
      hintsEn: ["The router's interface connected to the LAN has IP 192.168.1.1.", "The workstation had 192.168.1.254 set, which does not exist."],
      hintsAr: ["واجهة الراوتر المتصلة بالشبكة المحلية تحمل IP 192.168.1.1.", "كان الجهاز مضبوطاً على 192.168.1.254 وهو عنوان غير موجود."],
      explanationEn: "Packets destined for foreign subnets are forwarded to the Default Gateway's MAC address. An invalid gateway causes ARP resolution failure.",
      explanationAr: "يتم إرسال حزم الشبكات الخارجية إلى عنوان MAC الخاص بالبوابة الافتراضية. تعيين عنوان خاطئ يؤدي لفشل ARP وتعذر الإرسال."
    },
    {
      id: "m-03-dns-resolution",
      level: 1,
      category: "networking",
      difficulty: "Beginner",
      durationMins: 10,
      xpReward: 150,
      coinReward: 30,
      titleEn: "Mission 03: Resolving DNS Lookup Failures",
      titleAr: "المهمة 03: معالجة فشل الاستعلام عبر خادم DNS",
      briefingEn: "Employees report they can access IP addresses directly, but web domain names fail to open. Diagnose and assign the enterprise DNS server.",
      briefingAr: "يشتكي الموظفون من قدرتهم على تصفح المواقع عبر عناوين IP فقط بينما تفشل أسماء النطاقات. قم بتشخيص المشكلة وتعيين خادم DNS المؤسسي.",
      objectivesEn: [
        "Run `nslookup portal.corp.local` from Client-1.",
        "Identify that DNS server is currently empty or pointing to an invalid IP.",
        "Configure DNS server to 192.168.1.53 and test resolution."
      ],
      objectivesAr: [
        "تشغيل أمر `nslookup portal.corp.local` من Client-1.",
        "ملاحظة عدم تعيين خادم DNS أو تعيين عنوان غير متاح.",
        "ضبط خادم DNS على 192.168.1.53 والتحقق من حل الاسم."
      ],
      initialTopology: {
        devices: [
          { id: "cli-1", name: "Client-1", type: "workstation_win", ip: "192.168.1.50", mask: "255.255.255.0", gateway: "192.168.1.1", dns: "", x: 150, y: 180 },
          { id: "sw-core", name: "SW-Core", type: "switch_l2", x: 350, y: 180 },
          { id: "dns-srv", name: "DNS-Corp", type: "server_linux", ip: "192.168.1.53", mask: "255.255.255.0", gateway: "192.168.1.1", services: ["dns"], x: 550, y: 180 }
        ],
        links: [
          { source: "cli-1", target: "sw-core", sourceInterface: "eth0", targetInterface: "Gi0/1" },
          { source: "dns-srv", target: "sw-core", sourceInterface: "eth0", targetInterface: "Gi0/2" }
        ]
      },
      tasks: [
        { id: "t1", textEn: "Configure primary DNS on Client-1 to 192.168.1.53", textAr: "ضبط DNS الأساسي على Client-1 إلى 192.168.1.53", checkType: "device_property", targetDevice: "cli-1", property: "dns", expectedValue: "192.168.1.53" },
        { id: "t2", textEn: "Execute nslookup portal.corp.local successfully", textAr: "تنفيذ nslookup portal.corp.local بنجاح", checkType: "command_executed", expectedCommand: "nslookup" }
      ],
      hintsEn: ["Use `ipconfig /all` to see the empty DNS field.", "Set the DNS server to the local DNS-Corp server at 192.168.1.53."],
      hintsAr: ["استخدم `ipconfig /all` لملاحظة حقل خادم DNS الفارغ.", "اضبط خادم DNS على 192.168.1.53."],
      explanationEn: "Domain Name System translates human-readable hostnames to IP addresses. Without a working DNS resolver, FQDN queries time out.",
      explanationAr: "يقوم نظام أسماء النطاقات بتعريب وتحويل الأسماء إلى عناوين IP رقمية. بدون خادم DNS نشط تفشل جميع استعلامات الويب."
    },
    {
      id: "m-04-dhcp-scope",
      level: 1,
      category: "networking",
      difficulty: "Intermediate",
      durationMins: 12,
      xpReward: 180,
      coinReward: 35,
      titleEn: "Mission 04: DHCP Lease & Auto-Configuration",
      titleAr: "المهمة 04: استئجار وتوزيع العناوين التلقائي عبر DHCP",
      briefingEn: "A newly attached laptop has an APIPA address (169.254.x.x) and cannot communicate. Release and renew the DHCP lease to obtain a valid address.",
      briefingAr: "جهاز محمول جديد حصل على عنوان APIPA تلقائي (169.254.x.x) ويعجز عن الاتصال. قم بتحرير وتجديد عقد DHCP للحصول على عنوان صالح.",
      objectivesEn: [
        "Inspect the 169.254.x.x link-local APIPA state on Laptop-A.",
        "Execute `ipconfig /renew` to request a lease from DHCP-Server.",
        "Confirm obtained IP is in the 192.168.50.0/24 scope."
      ],
      objectivesAr: [
        "فحص حالة عنوان APIPA على Laptop-A.",
        "تنفيذ `ipconfig /renew` لطلب عنوان من خادم DHCP.",
        "تأكيد استلام عنوان صحيح ضمن نطاق 192.168.50.0/24."
      ],
      initialTopology: {
        devices: [
          { id: "lap-a", name: "Laptop-A", type: "workstation_win", ip: "169.254.12.88", mask: "255.255.0.0", gateway: "", x: 150, y: 180 },
          { id: "sw-access", name: "SW-Access", type: "switch_l2", x: 350, y: 180 },
          { id: "dhcp-srv", name: "DHCP-Server", type: "server_linux", ip: "192.168.50.1", mask: "255.255.255.0", services: ["dhcp"], x: 550, y: 180 }
        ],
        links: [
          { source: "lap-a", target: "sw-access", sourceInterface: "eth0", targetInterface: "Fa0/10" },
          { source: "dhcp-srv", target: "sw-access", sourceInterface: "eth0", targetInterface: "Fa0/24" }
        ]
      },
      tasks: [
        { id: "t1", textEn: "Execute ipconfig /renew on Laptop-A", textAr: "تنفيذ أمر ipconfig /renew على Laptop-A", checkType: "command_executed", expectedCommand: "ipconfig /renew" },
        { id: "t2", textEn: "Obtain valid 192.168.50.x lease", textAr: "الحصول على عنوان صالح في نطاق 192.168.50.x", checkType: "device_property_prefix", targetDevice: "lap-a", property: "ip", expectedPrefix: "192.168.50." }
      ],
      hintsEn: ["Run `ipconfig /renew` in the terminal.", "The DHCP DORA process (Discover, Offer, Request, Acknowledge) will assign a lease."],
      hintsAr: ["نفّذ `ipconfig /renew` في الطرفية.", "ستقوم عملية DORA بتخصيص عنوان صحيح من الخادم."],
      explanationEn: "When a Windows client fails to receive a DHCP Offer, it auto-assigns an APIPA address (169.254.0.0/16). Renewing forces a new DHCP Discover broadcast.",
      explanationAr: "عندما يعجز نظام ويندوز عن التواصل مع خادم DHCP، يقوم بتوليد عنوان APIPA تلقائي. التجديد يجبر النظام على إعادة بث طلب استئجار جديد."
    },
    {
      id: "m-05-arp-table",
      level: 1,
      category: "networking",
      difficulty: "Beginner",
      durationMins: 10,
      xpReward: 150,
      coinReward: 30,
      titleEn: "Mission 05: ARP Table & Layer 2 Resolution",
      titleAr: "المهمة 05: جدول ARP واستكشاف عناوين الطبقة الثانية",
      briefingEn: "Inspect how Address Resolution Protocol resolves IPv4 addresses into physical MAC addresses for Ethernet frame delivery.",
      briefingAr: "تعرّف على كيفية قيام بروتوكول ARP بتحويل عناوين IP إلى عناوين MAC الفيزيائية لتسليم إطارات الإيثرنت.",
      objectivesEn: [
        "Display the ARP table on Admin-PC using `arp -a`.",
        "Ping the Core Switch (192.168.1.2) to trigger an ARP request.",
        "Verify the new dynamic ARP entry appears."
      ],
      objectivesAr: [
        "عرض جدول ARP على Admin-PC باستخدام `arp -a`.",
        "إرسال ping إلى السويتش (192.168.1.2) لبث طلب ARP.",
        "التحقق من ظهور مدخلة ARP الديناميكية الجديدة."
      ],
      initialTopology: {
        devices: [
          { id: "admin-pc", name: "Admin-PC", type: "workstation_win", ip: "192.168.1.100", mask: "255.255.255.0", gateway: "192.168.1.1", arpTable: {}, x: 180, y: 180 },
          { id: "sw-core", name: "SW-Core", type: "switch_l2", ip: "192.168.1.2", mask: "255.255.255.0", x: 420, y: 180 }
        ],
        links: [
          { source: "admin-pc", target: "sw-core", sourceInterface: "eth0", targetInterface: "Gi0/1" }
        ]
      },
      tasks: [
        { id: "t1", textEn: "View ARP table with arp -a", textAr: "عرض جدول ARP بالأمر arp -a", checkType: "command_executed", expectedCommand: "arp -a" },
        { id: "t2", textEn: "Ping 192.168.1.2 to populate ARP", textAr: "إرسال ping إلى 192.168.1.2 لتعبئة جدول ARP", checkType: "ping_success", sourceDevice: "admin-pc", targetIp: "192.168.1.2" }
      ],
      hintsEn: ["Execute `arp -a` first to see an empty cache, then ping 192.168.1.2."],
      hintsAr: ["نفّذ `arp -a` لمشاهدة الذاكرة المؤقتة، ثم أرسل ping لتعبئة العنوان."],
      explanationEn: "Ethernet networks cannot deliver frames using IP alone. ARP broadcasts 'Who has 192.168.1.2? Tell 192.168.1.100' to learn the destination MAC.",
      explanationAr: "لا يمكن لشبكات الإيثرنت إرسال الإطارات بعنوان IP فقط، حيث يقوم بروتوكول ARP بالبث لمعرفة عنوان MAC المرتبط بعنوان IP المستهدف."
    },
    {
      id: "m-06-tcp-udp-diagnostics",
      level: 1,
      category: "networking",
      difficulty: "Intermediate",
      durationMins: 12,
      xpReward: 180,
      coinReward: 35,
      titleEn: "Mission 06: TCP Port Reachability & Socket Triage",
      titleAr: "المهمة 06: فحص جاهزية منافذ بروتوكول TCP للمنافذ الشائعة",
      briefingEn: "Verify whether Web Server port 80 and SSH port 22 are listening and accepting connections across the local network.",
      briefingAr: "التحقق من جاهزية واستماع منفذ الويب 80 ومنفذ SSH 22 على الخادم واستقبال الاتصالات عبر الشبكة.",
      objectivesEn: [
        "Test web port 80 connectivity using simulated diagnostic commands.",
        "Identify blocked or closed ports.",
        "Document open socket states."
      ],
      objectivesAr: [
        "اختبار الاتصال بمنفذ الويب 80 عبر أوامر التشخيص.",
        "تحديد المنافذ المفتوحة والمغلقة.",
        "توثيق حالة منافذ الاتصال النشطة."
      ],
      initialTopology: {
        devices: [
          { id: "diag-pc", name: "Diag-PC", type: "workstation_linux", ip: "10.0.0.10", mask: "255.255.255.0", gateway: "10.0.0.1", x: 180, y: 180 },
          { id: "web-srv", name: "Web-App-01", type: "server_linux", ip: "10.0.0.80", mask: "255.255.255.0", gateway: "10.0.0.1", services: ["http", "ssh"], x: 450, y: 180 }
        ],
        links: [
          { source: "diag-pc", target: "web-srv", sourceInterface: "eth0", targetInterface: "eth0" }
        ]
      },
      tasks: [
        { id: "t1", textEn: "Ping Web-App-01 (10.0.0.80)", textAr: "إرسال ping إلى Web-App-01", checkType: "ping_success", sourceDevice: "diag-pc", targetIp: "10.0.0.80" },
        { id: "t2", textEn: "Verify HTTP service is running on Web-App-01", textAr: "تأكيد تشغيل خدمة HTTP على الخادم", checkType: "service_running", targetDevice: "web-srv", expectedService: "http" }
      ],
      hintsEn: ["Ping 10.0.0.80 to ensure network connectivity first."],
      hintsAr: ["أرسل ping إلى 10.0.0.80 للتأكد من الاتصال أولاً."],
      explanationEn: "Layer 3 reachability (ping) does not guarantee Layer 4 application availability. If the daemon is halted, TCP SYN requests receive RST/ACK.",
      explanationAr: "الاتصال على الطبقة الثالثة (ping) لا يعني بالضرورة عمل تطبيق الويب. إذا كانت الخدمة متوقفة، يتم رفض طلب المصافحة الثلاثية TCP."
    },
    {
      id: "m-07-win-cli-triage",
      level: 1,
      category: "networking",
      difficulty: "Beginner",
      durationMins: 10,
      xpReward: 150,
      coinReward: 30,
      titleEn: "Mission 07: Windows Network Diagnostic Suite",
      titleAr: "المهمة 07: حزمة أوامر تشخيص الشبكات في نظام ويندوز",
      briefingEn: "Execute core Windows CLI commands (`ipconfig /all`, `ping`, `tracert`) to build a comprehensive baseline network report for a workstation.",
      briefingAr: "تنفيذ الأوامر الأساسية في سطر أوامر ويندوز لتكوين تقرير تشخيصي شامل عن حالة الشبكة.",
      objectivesEn: [
        "Run `ipconfig /all` on Support-PC.",
        "Trace path to remote gateway with `tracert 10.0.100.1`.",
        "Confirm all hops respond without packet loss."
      ],
      objectivesAr: [
        "تشغيل `ipconfig /all` على Support-PC.",
        "تتبع المسار إلى البوابة البعيدة عبر `tracert 10.0.100.1`.",
        "تأكيد استجابة جميع القفزات دون فقدان للحزم."
      ],
      initialTopology: {
        devices: [
          { id: "supp-pc", name: "Support-PC", type: "workstation_win", ip: "192.168.1.25", mask: "255.255.255.0", gateway: "192.168.1.1", x: 150, y: 180 },
          { id: "r1-hq", name: "R1-HQ", type: "router", ip: "192.168.1.1", mask: "255.255.255.0", x: 350, y: 180 },
          { id: "r2-branch", name: "R2-Branch", type: "router", ip: "10.0.100.1", mask: "255.255.255.0", x: 550, y: 180 }
        ],
        links: [
          { source: "supp-pc", target: "r1-hq", sourceInterface: "eth0", targetInterface: "Gi0/0" },
          { source: "r1-hq", target: "r2-branch", sourceInterface: "Gi0/1", targetInterface: "Gi0/1" }
        ]
      },
      tasks: [
        { id: "t1", textEn: "Run ipconfig /all on Support-PC", textAr: "تشغيل ipconfig /all على Support-PC", checkType: "command_executed", expectedCommand: "ipconfig /all" },
        { id: "t2", textEn: "Trace route to 10.0.100.1", textAr: "تتبع المسار إلى 10.0.100.1", checkType: "command_executed", expectedCommand: "tracert" }
      ],
      hintsEn: ["Run `ipconfig /all` then `tracert 10.0.100.1`."],
      hintsAr: ["نفّذ `ipconfig /all` ثم `tracert 10.0.100.1`."],
      explanationEn: "Tracert uses ICMP TTL expiration to discover intermediate Layer 3 router hops.",
      explanationAr: "يعتمد أمر tracert على نفاد قيمة TTL لحزم ICMP لاكتشاف مسار القفزات بين الموجهات."
    },
    {
      id: "m-08-lan-connectivity",
      level: 1,
      category: "networking",
      difficulty: "Beginner",
      durationMins: 10,
      xpReward: 150,
      coinReward: 30,
      titleEn: "Mission 08: End-to-End Layer 2 LAN Verification",
      titleAr: "المهمة 08: التحقق من اتصال الشبكة المحلية على الطبقة الثانية",
      briefingEn: "Verify that all 3 departmental workstations connected to SW-Floor2 can communicate with each other over the flat Layer 2 network.",
      briefingAr: "التحقق من قدرة 3 أجهزة مكتبية متصلة بسويتش الطابق على التواصل عبر شبكة الطبقة الثانية المحلية.",
      objectivesEn: [
        "Ping PC-B (192.168.1.11) from PC-A (192.168.1.10).",
        "Ping PC-C (192.168.1.12) from PC-A.",
        "Ensure 0% packet loss across all devices."
      ],
      objectivesAr: [
        "إرسال ping من PC-A إلى PC-B (192.168.1.11).",
        "إرسال ping من PC-A إلى PC-C (192.168.1.12).",
        "تأكيد انعدام فقدان الحزم بين الأجهزة."
      ],
      initialTopology: {
        devices: [
          { id: "pc-a", name: "PC-A", type: "workstation_win", ip: "192.168.1.10", mask: "255.255.255.0", gateway: "192.168.1.1", x: 150, y: 140 },
          { id: "pc-b", name: "PC-B", type: "workstation_win", ip: "192.168.1.11", mask: "255.255.255.0", gateway: "192.168.1.1", x: 150, y: 240 },
          { id: "sw-floor2", name: "SW-Floor2", type: "switch_l2", x: 380, y: 190 },
          { id: "pc-c", name: "PC-C", type: "workstation_win", ip: "192.168.1.12", mask: "255.255.255.0", gateway: "192.168.1.1", x: 580, y: 190 }
        ],
        links: [
          { source: "pc-a", target: "sw-floor2", sourceInterface: "eth0", targetInterface: "Fa0/1" },
          { source: "pc-b", target: "sw-floor2", sourceInterface: "eth0", targetInterface: "Fa0/2" },
          { source: "pc-c", target: "sw-floor2", sourceInterface: "eth0", targetInterface: "Fa0/3" }
        ]
      },
      tasks: [
        { id: "t1", textEn: "Ping PC-B (192.168.1.11) from PC-A", textAr: "إرسال ping من PC-A إلى PC-B", checkType: "ping_success", sourceDevice: "pc-a", targetIp: "192.168.1.11" },
        { id: "t2", textEn: "Ping PC-C (192.168.1.12) from PC-A", textAr: "إرسال ping من PC-A إلى PC-C", checkType: "ping_success", sourceDevice: "pc-a", targetIp: "192.168.1.12" }
      ],
      hintsEn: ["Select PC-A and run `ping 192.168.1.11` then `ping 192.168.1.12`."],
      hintsAr: ["اختر جهاز PC-A ونفّذ أمر ping للعناوين المستهدفة."],
      explanationEn: "Layer 2 switches forward Ethernet frames based on destination MAC addresses stored in the CAM table.",
      explanationAr: "تقوم سويتشات الطبقة الثانية بتمرير إطارات الإيثرنت بناءً على عناوين MAC المخزنة في جدول CAM."
    },

    // -------------------------------------------------------------------------
    // LEVEL 2: NETWORK ENGINEER (MISSIONS 9 - 15)
    // -------------------------------------------------------------------------
    {
      id: "m-09-vlan-segmentation",
      level: 2,
      category: "switching",
      difficulty: "Intermediate",
      durationMins: 15,
      xpReward: 250,
      coinReward: 50,
      titleEn: "Mission 09: Departmental VLAN Segmentation",
      titleAr: "المهمة 09: تقسيم الشبكة إلى شبكات VLAN للأقسام",
      briefingEn: "Finance (VLAN 10) and Engineering (VLAN 20) are currently sharing a single broadcast domain. Configure access ports on SW-1 to isolate the departments.",
      briefingAr: "قسم المالية (VLAN 10) وقسم الهندسة (VLAN 20) يتشاركان نفس نطاق البث حالياً. قم بتهيئة منافذ الوصول على السويتش لعزل القسمين.",
      objectivesEn: [
        "Create VLAN 10 (Finance) and VLAN 20 (Engineering) on SW-1.",
        "Assign Fa0/1 to VLAN 10 and Fa0/2 to VLAN 20.",
        "Verify PC-Finance cannot directly ping PC-Eng on Layer 2."
      ],
      objectivesAr: [
        "إنشاء VLAN 10 (المالية) و VLAN 20 (الهندسة) على SW-1.",
        "تعيين المنفذ Fa0/1 للـ VLAN 10 والمنفذ Fa0/2 للـ VLAN 20.",
        "التأكد من عزل البث وعدم إمكانية الـ ping المباشر بينهما."
      ],
      initialTopology: {
        devices: [
          { id: "pc-fin", name: "PC-Finance", type: "workstation_win", ip: "192.168.10.5", mask: "255.255.255.0", gateway: "192.168.10.1", vlanId: 10, x: 150, y: 150 },
          { id: "sw-dept", name: "SW-Dept", type: "switch_l2", vlans: [{ id: 1, name: "default" }], x: 380, y: 190 },
          { id: "pc-eng", name: "PC-Eng", type: "workstation_win", ip: "192.168.20.5", mask: "255.255.255.0", gateway: "192.168.20.1", vlanId: 20, x: 580, y: 230 }
        ],
        links: [
          { source: "pc-fin", target: "sw-dept", sourceInterface: "eth0", targetInterface: "Fa0/1", vlan: "1" },
          { source: "pc-eng", target: "sw-dept", sourceInterface: "eth0", targetInterface: "Fa0/2", vlan: "1" }
        ]
      },
      tasks: [
        { id: "t1", textEn: "Assign Fa0/1 on SW-Dept to VLAN 10", textAr: "تعيين منفذ Fa0/1 على السويتش إلى VLAN 10", checkType: "interface_vlan", targetDevice: "sw-dept", interfaceName: "Fa0/1", expectedVlan: 10 },
        { id: "t2", textEn: "Assign Fa0/2 on SW-Dept to VLAN 20", textAr: "تعيين منفذ Fa0/2 على السويتش إلى VLAN 20", checkType: "interface_vlan", targetDevice: "sw-dept", interfaceName: "Fa0/2", expectedVlan: 20 }
      ],
      hintsEn: ["On SW-Dept run `configure terminal`, `interface Fa0/1`, `switchport access vlan 10`.", "Repeat for Fa0/2 with `switchport access vlan 20`."],
      hintsAr: ["على السويتش، ادخل وضع التهيئة وعيّن المنفذ: `switchport access vlan 10`.", "كرر الخطوة للمنفذ الثاني مع vlan 20."],
      explanationEn: "VLANs divide a single physical switch into multiple isolated logical broadcast domains. Communication between different VLANs requires a Layer 3 router.",
      explanationAr: "تقوم شبكات VLAN بتقسيم السويتش الفيزيائي إلى مجالات بث منطقية مستقلة، ويتطلب التواصل بينها وجود موجه راوتر."
    },
    {
      id: "m-10-trunking-8021q",
      level: 2,
      category: "switching",
      difficulty: "Intermediate",
      durationMins: 15,
      xpReward: 250,
      coinReward: 50,
      titleEn: "Mission 10: 802.1Q Multi-VLAN Trunking",
      titleAr: "المهمة 10: ربط السويتشات عبر وصلة Trunk بمعيار 802.1Q",
      briefingEn: "Configure a trunk port between SW-Floor1 and SW-Floor2 to allow VLAN 10 and VLAN 20 traffic to traverse the inter-switch link with 802.1Q tags.",
      briefingAr: "تهيئة منفذ Trunk بين سويتشين لتمرير بيانات VLAN 10 و VLAN 20 عبر الوصلة المشتركة باستخدام وسوم 802.1Q.",
      objectivesEn: [
        "Configure Gi0/1 on SW-1 and SW-2 as trunk ports.",
        "Allow VLAN 10 and 20 on the trunk link.",
        "Ping PC-Finance-2 from PC-Finance-1 across the switches."
      ],
      objectivesAr: [
        "ضبط المنفذ Gi0/1 على السويتشين ليعمل كمنفذ Trunk.",
        "السماح للـ VLAN 10 و 20 بالمرور عبر الرابط.",
        "إرسال ping بنجاح بين جهازي المالية عبر السويتشين."
      ],
      initialTopology: {
        devices: [
          { id: "pc-fin1", name: "PC-Fin-1", type: "workstation_win", ip: "192.168.10.11", mask: "255.255.255.0", vlanId: 10, x: 120, y: 150 },
          { id: "sw-1", name: "SW-1", type: "switch_l2", x: 300, y: 150 },
          { id: "sw-2", name: "SW-2", type: "switch_l2", x: 500, y: 150 },
          { id: "pc-fin2", name: "PC-Fin-2", type: "workstation_win", ip: "192.168.10.12", mask: "255.255.255.0", vlanId: 10, x: 680, y: 150 }
        ],
        links: [
          { source: "pc-fin1", target: "sw-1", sourceInterface: "eth0", targetInterface: "Fa0/1", vlan: "10" },
          { source: "sw-1", target: "sw-2", sourceInterface: "Gi0/1", targetInterface: "Gi0/1", vlan: "1" },
          { source: "pc-fin2", target: "sw-2", sourceInterface: "eth0", targetInterface: "Fa0/1", vlan: "10" }
        ]
      },
      tasks: [
        { id: "t1", textEn: "Set SW-1 Gi0/1 mode to trunk", textAr: "ضبط منفذ Gi0/1 على SW-1 كـ trunk", checkType: "interface_mode", targetDevice: "sw-1", interfaceName: "Gi0/1", expectedMode: "trunk" },
        { id: "t2", textEn: "Set SW-2 Gi0/1 mode to trunk", textAr: "ضبط منفذ Gi0/1 على SW-2 كـ trunk", checkType: "interface_mode", targetDevice: "sw-2", interfaceName: "Gi0/1", expectedMode: "trunk" },
        { id: "t3", textEn: "Ping PC-Fin-2 (192.168.10.12) from PC-Fin-1", textAr: "إرسال ping من PC-Fin-1 إلى PC-Fin-2", checkType: "ping_success", sourceDevice: "pc-fin1", targetIp: "192.168.10.12" }
      ],
      hintsEn: ["Run `interface Gi0/1`, `switchport mode trunk` on both switches."],
      hintsAr: ["ادخل المنفذ Gi0/1 ونفّذ أمر: `switchport mode trunk` على كلا السويتشين."],
      explanationEn: "Trunk ports insert a 4-byte 802.1Q header into Ethernet frames containing the 12-bit VLAN ID (VID) so receiving switches know which VLAN the frame belongs to.",
      explanationAr: "تضيف منافذ الـ Trunk وسم 802.1Q بحجم 4 بايت يحتوي على رقم الـ VLAN لتمكين السويتش الآخر من فرز الحزم."
    },
    {
      id: "m-11-router-on-stick",
      level: 2,
      category: "routing",
      difficulty: "Advanced",
      durationMins: 20,
      xpReward: 300,
      coinReward: 60,
      titleEn: "Mission 11: Inter-VLAN Router-on-a-Stick",
      titleAr: "المهمة 11: التوجيه بين شبكات VLAN عبر راوتر بمسار واحد",
      briefingEn: "Configure subinterfaces Gi0/0.10 and Gi0/0.20 on Router-1 with 802.1Q encapsulation to route traffic between Finance and Engineering.",
      briefingAr: "تهيئة واجهات فرعية على راوتر Gi0/0.10 و Gi0/0.20 مع تغليف 802.1Q لتوجيه البيانات بين قسمي المالية والهندسة.",
      objectivesEn: [
        "Configure subinterface Gi0/0.10 (IP 192.168.10.1/24, encapsulation dot1Q 10).",
        "Configure subinterface Gi0/0.20 (IP 192.168.20.1/24, encapsulation dot1Q 20).",
        "Verify ping reachability from PC-Finance (192.168.10.5) to PC-Eng (192.168.20.5)."
      ],
      objectivesAr: [
        "تهيئة الواجهة الفرعية Gi0/0.10 (عنوان 192.168.10.1/24 مع تغليف dot1Q 10).",
        "تهيئة الواجهة الفرعية Gi0/0.20 (عنوان 192.168.20.1/24 مع تغليف dot1Q 20).",
        "التحقق من نجاح الـ ping بين جهازي المالية والهندسة."
      ],
      initialTopology: {
        devices: [
          { id: "r-stick", name: "R-Stick", type: "router", x: 380, y: 100 },
          { id: "sw-core", name: "SW-Core", type: "switch_l2", x: 380, y: 220 },
          { id: "pc-fin", name: "PC-Fin", type: "workstation_win", ip: "192.168.10.5", mask: "255.255.255.0", gateway: "192.168.10.1", vlanId: 10, x: 180, y: 220 },
          { id: "pc-eng", name: "PC-Eng", type: "workstation_win", ip: "192.168.20.5", mask: "255.255.255.0", gateway: "192.168.20.1", vlanId: 20, x: 580, y: 220 }
        ],
        links: [
          { source: "r-stick", target: "sw-core", sourceInterface: "Gi0/0", targetInterface: "Gi0/1", status: "up" },
          { source: "pc-fin", target: "sw-core", sourceInterface: "eth0", targetInterface: "Fa0/1", vlan: "10" },
          { source: "pc-eng", target: "sw-core", sourceInterface: "eth0", targetInterface: "Fa0/2", vlan: "20" }
        ]
      },
      tasks: [
        { id: "t1", textEn: "Configure R-Stick Gi0/0.10 with IP 192.168.10.1", textAr: "تهيئة Gi0/0.10 على الراوتر بالعنوان 192.168.10.1", checkType: "subinterface_configured", targetDevice: "r-stick", subifName: "Gi0/0.10", expectedIp: "192.168.10.1" },
        { id: "t2", textEn: "Configure R-Stick Gi0/0.20 with IP 192.168.20.1", textAr: "تهيئة Gi0/0.20 على الراوتر بالعنوان 192.168.20.1", checkType: "subinterface_configured", targetDevice: "r-stick", subifName: "Gi0/0.20", expectedIp: "192.168.20.1" },
        { id: "t3", textEn: "Ping PC-Eng (192.168.20.5) from PC-Fin", textAr: "إرسال ping بنجاح من جهاز المالية إلى جهاز الهندسة", checkType: "ping_success", sourceDevice: "pc-fin", targetIp: "192.168.20.5" }
      ],
      hintsEn: ["On R-Stick run: `interface Gi0/0.10`, `encapsulation dot1Q 10`, `ip address 192.168.10.1 255.255.255.0`."],
      hintsAr: ["على الراوتر، ادخل الواجهة الفرعية: `interface Gi0/0.10` ثم `encapsulation dot1Q 10` ثم عيّن عنوان IP."],
      explanationEn: "Router-on-a-Stick multiplexes multiple logical IP gateways over a single physical Ethernet link connected to a switch trunk port.",
      explanationAr: "تتيح طريقة Router-on-a-Stick استخدام كابل فيزيائي واحد للربط مع سويتش وتمرير كافة البوابات الافتراضية للـ VLANs المتعددة."
    },
    {
      id: "m-12-static-route",
      level: 2,
      category: "routing",
      difficulty: "Intermediate",
      durationMins: 15,
      xpReward: 250,
      coinReward: 50,
      titleEn: "Mission 12: Next-Hop Static Routing",
      titleAr: "المهمة 12: تهيئة المسارات الثابتة عبر القفزة التالية",
      briefingEn: "Branch Office router R-Branch lacks a route to the HQ data center subnet (172.16.1.0/24). Add the static route pointing to next-hop 10.0.0.1.",
      briefingAr: "راوتر الفرع R-Branch لا يملك مساراً نحو شبكة مركز البيانات الرئيسي (172.16.1.0/24). قم بإضافة مسار ثابت يشير إلى القفزة التالية 10.0.0.1.",
      objectivesEn: [
        "Inspect R-Branch routing table using `show ip route`.",
        "Add static route: `ip route 172.16.1.0 255.255.255.0 10.0.0.1`.",
        "Ping DataCenter-Server (172.16.1.50) from Branch-PC."
      ],
      objectivesAr: [
        "فحص جدول التوجيه على R-Branch باستخدام `show ip route`.",
        "إضافة المسار الثابت: `ip route 172.16.1.0 255.255.255.0 10.0.0.1`.",
        "إرسال ping إلى خادم مركز البيانات (172.16.1.50) من جهاز الفرع."
      ],
      initialTopology: {
        devices: [
          { id: "branch-pc", name: "Branch-PC", type: "workstation_win", ip: "192.168.100.10", mask: "255.255.255.0", gateway: "192.168.100.1", x: 120, y: 180 },
          { id: "r-branch", name: "R-Branch", type: "router", ip: "192.168.100.1", mask: "255.255.255.0", routes: [], x: 300, y: 180 },
          { id: "r-hq", name: "R-HQ", type: "router", ip: "10.0.0.1", mask: "255.255.255.252", x: 500, y: 180 },
          { id: "dc-srv", name: "DC-Server", type: "server_win", ip: "172.16.1.50", mask: "255.255.255.0", gateway: "172.16.1.1", x: 680, y: 180 }
        ],
        links: [
          { source: "branch-pc", target: "r-branch", sourceInterface: "eth0", targetInterface: "Gi0/0" },
          { source: "r-branch", target: "r-hq", sourceInterface: "Gi0/1", targetInterface: "Gi0/1" },
          { source: "r-hq", target: "dc-srv", sourceInterface: "Gi0/0", targetInterface: "eth0" }
        ]
      },
      tasks: [
        { id: "t1", textEn: "Add static route for 172.16.1.0/24 on R-Branch", textAr: "إضافة مسار ثابت للشبكة 172.16.1.0/24 على R-Branch", checkType: "route_exists", targetDevice: "r-branch", destination: "172.16.1.0", nextHop: "10.0.0.1" },
        { id: "t2", textEn: "Ping DC-Server (172.16.1.50) from Branch-PC", textAr: "إرسال ping بنجاح إلى DC-Server", checkType: "ping_success", sourceDevice: "branch-pc", targetIp: "172.16.1.50" }
      ],
      hintsEn: ["Command syntax: `ip route 172.16.1.0 255.255.255.0 10.0.0.1`."],
      hintsAr: ["صيغة الأمر: `ip route 172.16.1.0 255.255.255.0 10.0.0.1`."],
      explanationEn: "Routers drop packets with 'Destination network unreachable' unless an explicit route or default route matches the destination prefix.",
      explanationAr: "يقوم الراوتر بإسقاط الحزم في حال عدم وجود مسار صريح أو مسار افتراضي يطابق عنوان الشبكة المستهدفة."
    },
    {
      id: "m-13-ospf-single-area",
      level: 2,
      category: "routing",
      difficulty: "Advanced",
      durationMins: 20,
      xpReward: 300,
      coinReward: 60,
      titleEn: "Mission 13: OSPF Single-Area Neighbor Adjacency",
      titleAr: "المهمة 13: تشغيل بروتوكول التوجيه الديناميكي OSPF في منطقة واحدة",
      briefingEn: "Enable OSPF Process 1 in Area 0 between R1 and R2 so subnets are dynamically advertised without static routes.",
      briefingAr: "تفعيل بروتوكول OSPF 1 في المنطقة Area 0 بين الموجهين R1 و R2 للإعلان الديناميكي عن الشبكات دون مسارات ثابتة.",
      objectivesEn: [
        "Enable `router ospf 1` on R1 and R2.",
        "Advertise participating networks into `area 0`.",
        "Verify OSPF neighbor state reaches FULL/2-WAY and route exchange succeeds."
      ],
      objectivesAr: [
        "تفعيل `router ospf 1` على R1 و R2.",
        "الإعلان عن الشبكات المشاركة في `area 0`.",
        "التحقق من وصول الجوار إلى حالة FULL وتبادل المسارات."
      ],
      initialTopology: {
        devices: [
          { id: "r1", name: "R1-East", type: "router", ip: "10.0.0.1", mask: "255.255.255.252", x: 250, y: 180 },
          { id: "r2", name: "R2-West", type: "router", ip: "10.0.0.2", mask: "255.255.255.252", x: 500, y: 180 }
        ],
        links: [
          { source: "r1", target: "r2", sourceInterface: "Gi0/0", targetInterface: "Gi0/0" }
        ]
      },
      tasks: [
        { id: "t1", textEn: "Activate OSPF on R1", textAr: "تفعيل OSPF على R1", checkType: "ospf_active", targetDevice: "r1" },
        { id: "t2", textEn: "Activate OSPF on R2", textAr: "تفعيل OSPF على R2", checkType: "ospf_active", targetDevice: "r2" },
        { id: "t3", textEn: "Verify OSPF neighbor adjacency", textAr: "التحقق من اكتمال جوار OSPF", checkType: "ospf_neighbor_full", targetDevice: "r1" }
      ],
      hintsEn: ["Use `router ospf 1` followed by `network 10.0.0.0 0.0.0.3 area 0`."],
      hintsAr: ["استخدم الأمر `router ospf 1` ثم أعلن عن الشبكة `network 10.0.0.0 0.0.0.3 area 0`."],
      explanationEn: "OSPF uses Dijkstra's Shortest Path First algorithm to calculate loop-free topologies based on link cost metric.",
      explanationAr: "يعتمد OSPF على خوارزمية ديكسترا SPF لحساب أقصر المسارات وتفادي الحلقات بناءً على تكلفة سرعة الروابط."
    },
    {
      id: "m-14-stp-loop-prevention",
      level: 2,
      category: "switching",
      difficulty: "Intermediate",
      durationMins: 15,
      xpReward: 250,
      coinReward: 50,
      titleEn: "Mission 14: Spanning Tree Protocol Loop Prevention",
      titleAr: "المهمة 14: منع الحلقات عبر بروتوكول Spanning Tree",
      briefingEn: "A redundant triangular triangle of switches is prone to broadcast storms. Verify STP blocks redundant ports to keep the network stable.",
      briefingAr: "شبكة ثلاثية من السويتشات معرضة لعواصف البث. تحقق من قيام بروتوكول STP بحظر المنفذ الاحتياطي لحماية استقرار الشبكة.",
      objectivesEn: [
        "Check STP port states using `show spanning-tree`.",
        "Identify the Root Bridge and Alternate/Blocked port.",
        "Confirm no broadcast loop occurs during ping tests."
      ],
      objectivesAr: [
        "فحص حالة منافذ STP عبر الأمر `show spanning-tree`.",
        "تحديد الجسر الجذري والمنفذ المحظور احتياطياً.",
        "تأكيد عدم حدوث حلقة بث أثناء فحص الاتصال."
      ],
      initialTopology: {
        devices: [
          { id: "sw-root", name: "SW-Root", type: "switch_l2", x: 380, y: 100 },
          { id: "sw-b", name: "SW-B", type: "switch_l2", x: 220, y: 260 },
          { id: "sw-c", name: "SW-C", type: "switch_l2", x: 540, y: 260 }
        ],
        links: [
          { source: "sw-root", target: "sw-b", sourceInterface: "Gi0/1", targetInterface: "Gi0/1" },
          { source: "sw-root", target: "sw-c", sourceInterface: "Gi0/2", targetInterface: "Gi0/1" },
          { source: "sw-b", target: "sw-c", sourceInterface: "Gi0/2", targetInterface: "Gi0/2", status: "blocked" }
        ]
      },
      tasks: [
        { id: "t1", textEn: "View spanning tree status on SW-B", textAr: "عرض حالة Spanning Tree على SW-B", checkType: "command_executed", expectedCommand: "show spanning-tree" },
        { id: "t2", textEn: "Confirm blocked redundant port", textAr: "تأكيد حظر المنفذ الاحتياطي لمنع الحلقات", checkType: "stp_loop_free" }
      ],
      hintsEn: ["Run `show spanning-tree` on SW-B to view the Alternate BLK port."],
      hintsAr: ["نفّذ `show spanning-tree` على SW-B لملاحظة المنفذ المحظور BLK."],
      explanationEn: "Without Spanning Tree, broadcast frames circulate endlessly in redundant physical loops, consuming 100% switch CPU within seconds.",
      explanationAr: "بدون بروتوكول STP، تدور إطارات البث بشكل لا نهائي في الحلقات الفيزيائية مسببة عاصفة بث تشل السويتش بالكامل."
    },
    {
      id: "m-15-standard-acl",
      level: 2,
      category: "security",
      difficulty: "Intermediate",
      durationMins: 15,
      xpReward: 250,
      coinReward: 50,
      titleEn: "Mission 15: Standard IPv4 Access Control List (ACL)",
      titleAr: "المهمة 15: تطبيق قائمة التحكم بالوصول القياسية ACL",
      briefingEn: "Guest Workstation (192.168.1.50) must be blocked from reaching Corporate Server (10.0.0.100), while Employee Workstation (192.168.1.10) must remain allowed.",
      briefingAr: "يجب حظر جهاز الضيوف (192.168.1.50) من الوصول إلى خادم الشركة (10.0.0.100)، مع الإبقاء على سماح الوصول لموظفي الشركة (192.168.1.10).",
      objectivesEn: [
        "Create standard ACL 10 on R-Filter: `deny host 192.168.1.50` and `permit any`.",
        "Apply ACL 10 outbound on interface Gi0/1 toward the server.",
        "Verify Guest is blocked while Employee is permitted."
      ],
      objectivesAr: [
        "إنشاء قائمة ACL 10 على الراوتر لحظر جهاز الضيف والسماح للباقي.",
        "تطبيق القائمة في اتجاه الخروج على المنفذ Gi0/1 نحو الخادم.",
        "تأكيد حظر جهاز الضيف ونجاح اتصال جهاز الموظف."
      ],
      initialTopology: {
        devices: [
          { id: "pc-emp", name: "PC-Employee", type: "workstation_win", ip: "192.168.1.10", mask: "255.255.255.0", gateway: "192.168.1.1", x: 120, y: 120 },
          { id: "pc-guest", name: "PC-Guest", type: "workstation_win", ip: "192.168.1.50", mask: "255.255.255.0", gateway: "192.168.1.1", x: 120, y: 240 },
          { id: "r-filter", name: "R-Filter", type: "router", ip: "192.168.1.1", mask: "255.255.255.0", x: 380, y: 180 },
          { id: "corp-srv", name: "Corp-Server", type: "server_win", ip: "10.0.0.100", mask: "255.255.255.0", gateway: "10.0.0.1", x: 620, y: 180 }
        ],
        links: [
          { source: "pc-emp", target: "r-filter", sourceInterface: "eth0", targetInterface: "Gi0/0" },
          { source: "pc-guest", target: "r-filter", sourceInterface: "eth0", targetInterface: "Gi0/0" },
          { source: "r-filter", target: "corp-srv", sourceInterface: "Gi0/1", targetInterface: "eth0" }
        ]
      },
      tasks: [
        { id: "t1", textEn: "Apply ACL 10 on R-Filter blocking 192.168.1.50", textAr: "تطبيق ACL 10 لحظر 192.168.1.50", checkType: "acl_configured", targetDevice: "r-filter", aclNumber: 10, deniedHost: "192.168.1.50" },
        { id: "t2", textEn: "Verify PC-Guest ping is rejected", textAr: "التأكد من حظر ping جهاز الضيف", checkType: "ping_failed", sourceDevice: "pc-guest", targetIp: "10.0.0.100" },
        { id: "t3", textEn: "Verify PC-Employee ping succeeds", textAr: "التأكد من نجاح ping جهاز الموظف", checkType: "ping_success", sourceDevice: "pc-emp", targetIp: "10.0.0.100" }
      ],
      hintsEn: ["Remember standard ACLs filter based on source IP address only and should be placed close to the destination."],
      hintsAr: ["تذكر أن القوائم القياسية تفحص عنوان المصدر فقط ويُفضل وضعها بالقرب من الوجهة."],
      explanationEn: "Standard ACLs evaluate source IP addresses sequentially. The implicit 'deny any' at the end will drop all traffic unless an explicit 'permit any' is present.",
      explanationAr: "تقوم قوائم ACL القياسية بفحص عنوان المصدر بالتسلسل. وجود حظر ضمني implicit deny يتطلب وضع permit any صريح لما بعد الحظر."
    },

    // -------------------------------------------------------------------------
    // LEVEL 3: NETWORK SECURITY ANALYST (MISSIONS 16 - 20)
    // -------------------------------------------------------------------------
    {
      id: "m-16-fw-policy-order",
      level: 3,
      category: "security",
      difficulty: "Intermediate",
      durationMins: 15,
      xpReward: 300,
      coinReward: 60,
      titleEn: "Mission 16: Stateful Firewall Policy Ordering",
      titleAr: "المهمة 16: ترتيب وفحص سياسات جدار الحماية التتابعية",
      briefingEn: "A general 'Deny All' rule was placed above the 'Allow Web Traffic' rule, blocking all corporate HTTPS access. Correct rule priority so traffic matches the allow rule first.",
      briefingAr: "تم وضع قاعدة حظر شامل Deny All أعلى قاعدة السماح بتصفح الويب، مما عطل اتصال الإنترنت. قم بتصحيح ترتيب أولوية القواعد.",
      objectivesEn: [
        "Inspect firewall policy sequence.",
        "Reorder the rules so Specific Allow (HTTPS/HTTP) precedes General Deny.",
        "Verify web traffic succeeds through the firewall."
      ],
      objectivesAr: [
        "فحص تسلسل وترتيب سياسات جدار الحماية.",
        "إعادة ترتيب القواعد لتسبق قاعدة السماح المحددة قاعدة الحظر العام.",
        "تأكيد نجاح عبور حركة الويب عبر جدار الحماية."
      ],
      initialTopology: {
        devices: [
          { id: "lan-host", name: "LAN-Client", type: "workstation_win", ip: "192.168.1.20", mask: "255.255.255.0", gateway: "192.168.1.1", x: 150, y: 180 },
          {
            id: "fw-edge",
            name: "FW-FortiGate",
            type: "firewall",
            ip: "192.168.1.1",
            mask: "255.255.255.0",
            firewallRules: [
              { id: "r1", name: "BLOCK_ALL", action: "deny", protocol: "any", srcIp: "0.0.0.0/0", dstIp: "0.0.0.0/0", dstPort: "any", enabled: true },
              { id: "r2", name: "ALLOW_WEB", action: "accept", protocol: "tcp", srcIp: "192.168.1.0/24", dstIp: "0.0.0.0/0", dstPort: "80,443", enabled: true }
            ],
            x: 380,
            y: 180
          },
          { id: "cloud-web", name: "Cloud-Web", type: "server_linux", ip: "203.0.113.80", mask: "255.255.255.0", gateway: "203.0.113.1", services: ["http"], x: 620, y: 180 }
        ],
        links: [
          { source: "lan-host", target: "fw-edge", sourceInterface: "eth0", targetInterface: "port2" },
          { source: "fw-edge", target: "cloud-web", sourceInterface: "port1", targetInterface: "eth0" }
        ]
      },
      tasks: [
        { id: "t1", textEn: "Move ALLOW_WEB rule before BLOCK_ALL", textAr: "تقديم قاعدة ALLOW_WEB قبل قاعدة BLOCK_ALL", checkType: "firewall_rule_order", targetDevice: "fw-edge", topRuleId: "r2" },
        { id: "t2", textEn: "Verify LAN-Client can connect to Cloud-Web (203.0.113.80)", textAr: "التحقق من قدرة العميل على الاتصال بخادم الويب", checkType: "ping_success", sourceDevice: "lan-host", targetIp: "203.0.113.80" }
      ],
      hintsEn: ["Firewalls evaluate rules top-down on first match. Move the allow policy above the deny policy."],
      hintsAr: ["تطبق جدران الحماية القواعد من الأعلى للأسفل عند أول تطابق. ضع قاعدة السماح في المقدمة."],
      explanationEn: "Firewall rules process in strict first-match order. Placing a broad deny rule at the top shadows all subsequent allow rules.",
      explanationAr: "تعمل جدران الحماية بمنطق أول قاعدة متطابقة First-Match. وضع الحظر الشامل في البداية يحجب كافة القواعد اللاحقة."
    },
    {
      id: "m-17-nat-pat",
      level: 3,
      category: "security",
      difficulty: "Intermediate",
      durationMins: 15,
      xpReward: 300,
      coinReward: 60,
      titleEn: "Mission 17: Source NAT / PAT Masquerade",
      titleAr: "المهمة 17: ترجمة العناوين المتعددة عبر منفذ واحد PAT",
      briefingEn: "Private LAN hosts (192.168.1.0/24) cannot traverse public Internet routers due to non-routable RFC 1918 addresses. Enable Source NAT (Overload/Masquerade) on the egress firewall.",
      briefingAr: "أجهزة الشبكة الداخلية تعجز عن تصفح الإنترنت العام لكون عناوينها خاصة RFC 1918 غير قابلة للتوجيه العام. قم بتفعيل ترجمة عناوين المصدر NAT على جدار الحماية.",
      objectivesEn: [
        "Enable NAT on the outbound LAN-to-WAN policy.",
        "Translate source IPs to the firewall public egress IP (198.51.100.1).",
        "Test web connectivity from Internal-PC to Public-DNS (8.8.8.8)."
      ],
      objectivesAr: [
        "تفعيل NAT على سياسة الخروج من الشبكة الداخلية للإنترنت.",
        "ترجمة العناوين الخاصة إلى عنوان الجدار الحماية العام.",
        "فحص الاتصال من الجهاز الداخلي إلى خادم DNS العام (8.8.8.8)."
      ],
      initialTopology: {
        devices: [
          { id: "int-pc", name: "Internal-PC", type: "workstation_win", ip: "192.168.1.50", mask: "255.255.255.0", gateway: "192.168.1.1", x: 150, y: 180 },
          {
            id: "fw-nat",
            name: "FW-NAT",
            type: "firewall",
            ip: "192.168.1.1",
            mask: "255.255.255.0",
            firewallRules: [
              { id: "r-out", name: "LAN_TO_WAN", action: "accept", protocol: "any", srcIp: "192.168.1.0/24", dstIp: "0.0.0.0/0", nat: false, enabled: true }
            ],
            x: 380,
            y: 180
          },
          { id: "pub-dns", name: "Public-DNS", type: "server_linux", ip: "8.8.8.8", mask: "255.255.255.0", gateway: "8.8.8.1", x: 620, y: 180 }
        ],
        links: [
          { source: "int-pc", target: "fw-nat", sourceInterface: "eth0", targetInterface: "port2" },
          { source: "fw-nat", target: "pub-dns", sourceInterface: "port1", targetInterface: "eth0" }
        ]
      },
      tasks: [
        { id: "t1", textEn: "Enable NAT on policy LAN_TO_WAN", textAr: "تفعيل خيار NAT على سياسة LAN_TO_WAN", checkType: "firewall_nat_enabled", targetDevice: "fw-nat", ruleId: "r-out" },
        { id: "t2", textEn: "Ping Public-DNS (8.8.8.8) successfully", textAr: "إرسال ping بنجاح إلى 8.8.8.8", checkType: "ping_success", sourceDevice: "int-pc", targetIp: "8.8.8.8" }
      ],
      hintsEn: ["Edit the LAN_TO_WAN firewall policy and toggle NAT to enabled."],
      hintsAr: ["قم بتعديل سياسة جدار الحماية وتفعيل خيار NAT."],
      explanationEn: "Port Address Translation (PAT) replaces private source IPs and source ports with the single public firewall egress IP, tracking sessions in a state table.",
      explanationAr: "تقوم ترجمة العناوين والمنافذ PAT بتبديل عنوان المصدر الخاص بالعنوان العام لجدار الحماية مع تعقب الجلسات في جدول الحالات."
    },
    {
      id: "m-18-dmz-segmentation",
      level: 3,
      category: "security",
      difficulty: "Advanced",
      durationMins: 20,
      xpReward: 350,
      coinReward: 70,
      titleEn: "Mission 18: DMZ Isolation & Inbound Web Publishing",
      titleAr: "المهمة 18: عزل منطقة الخدمات المعزولة DMZ ونشر الويب",
      briefingEn: "A public web server must reside in an isolated Demilitarized Zone (DMZ). Internet users may access HTTP (port 80), but any inbound traffic from DMZ to the internal LAN must be blocked.",
      briefingAr: "يجب وضع خادم الويب في منطقة معزولة DMZ. يُسمح لزوار الإنترنت بتصفح الويب، ويُحظر تماماً أي اتصال قادم من الـ DMZ نحو الشبكة الداخلية.",
      objectivesEn: [
        "Create rule permitting WAN $\\rightarrow$ DMZ on TCP port 80.",
        "Ensure DMZ $\\rightarrow$ LAN traffic is strictly denied.",
        "Verify web publishing functions without exposing internal databases."
      ],
      objectivesAr: [
        "إنشاء سياسة تسمح بمرور الويب من الإنترنت للـ DMZ على منفذ 80.",
        "التأكد من الحظر التام لأي اتصال من الـ DMZ إلى الشبكة الداخلية.",
        "التحقق من عمل الخادم مع حماية قواعد البيانات الداخلية."
      ],
      initialTopology: {
        devices: [
          { id: "lan-db", name: "Internal-DB", type: "server_win", ip: "192.168.10.100", mask: "255.255.255.0", gateway: "192.168.10.1", x: 120, y: 120 },
          { id: "fw-dmz", name: "FW-Enterprise", type: "firewall", ip: "192.168.10.1", mask: "255.255.255.0", firewallRules: [], x: 380, y: 180 },
          { id: "dmz-web", name: "DMZ-Web", type: "server_linux", ip: "172.16.50.10", mask: "255.255.255.0", gateway: "172.16.50.1", services: ["http"], x: 380, y: 320 },
          { id: "ext-client", name: "Internet-User", type: "workstation_win", ip: "203.0.113.15", mask: "255.255.255.0", gateway: "203.0.113.1", x: 650, y: 180 }
        ],
        links: [
          { source: "lan-db", target: "fw-dmz", sourceInterface: "eth0", targetInterface: "port3" },
          { source: "dmz-web", target: "fw-dmz", sourceInterface: "eth0", targetInterface: "port2" },
          { source: "ext-client", target: "fw-dmz", sourceInterface: "eth0", targetInterface: "port1" }
        ]
      },
      tasks: [
        { id: "t1", textEn: "Create WAN to DMZ HTTP allow policy", textAr: "إنشاء سياسة سماح بحركة الويب من الإنترنت للـ DMZ", checkType: "firewall_rule_exists", targetDevice: "fw-dmz", action: "accept", dstPort: "80" },
        { id: "t2", textEn: "Verify DMZ cannot ping Internal-DB", textAr: "التأكد من عجز خادم الـ DMZ عن الوصول لقاعدة البيانات", checkType: "ping_failed", sourceDevice: "dmz-web", targetIp: "192.168.10.100" }
      ],
      hintsEn: ["Permit port 80 to 172.16.50.10, and ensure no allow rule exists from DMZ to 192.168.10.0/24."],
      hintsAr: ["اسمح بمنفذ 80 للـ DMZ وتأكد من عدم وجود سماح من الـ DMZ إلى الشبكة الداخلية."],
      explanationEn: "DMZ architecture ensures that even if an internet-facing web server is compromised, the attacker cannot pivot into internal corporate assets.",
      explanationAr: "تضمن بنية DMZ أنه في حال تم اختراق خادم الويب، فلن يتمكن المهاجم من الانتقال للشبكة الداخلية وقواعد البيانات."
    },
    {
      id: "m-19-ipsec-vpn",
      level: 3,
      category: "security",
      difficulty: "Advanced",
      durationMins: 20,
      xpReward: 350,
      coinReward: 70,
      titleEn: "Mission 19: Site-to-Site IPsec VPN Gateway",
      titleAr: "المهمة 19: نفق أمني مشفر للربط بين الفروع عبر IPsec VPN",
      briefingEn: "Branch office traffic to HQ currently traverses the unencrypted simulated WAN. Establish an encrypted IPsec tunnel Phase 1 and Phase 2 security association.",
      briefingAr: "تمر بيانات الفرع إلى المقر الرئيسي حالياً عبر شبكة غير مشفرة. قم بإنشاء نفق IPsec مشفر للمرحلتين 1 و 2 لتأمين الاتصال بين الموقعين.",
      objectivesEn: [
        "Configure IPsec tunnel on FW-HQ and FW-Branch.",
        "Define matching IKE pre-shared key and encryption proposals.",
        "Verify secure encrypted traffic flows between branch and HQ."
      ],
      objectivesAr: [
        "تهيئة نفق IPsec على جداري الحماية في المقر والفرع.",
        "تعيين المفتاح المشترك IKE PSK وخوارزميات التشفير المتطابقة.",
        "التحقق من انتقال البيانات المشفرة بين الموقعين."
      ],
      initialTopology: {
        devices: [
          { id: "pc-branch", name: "Branch-PC", type: "workstation_win", ip: "192.168.30.10", mask: "255.255.255.0", gateway: "192.168.30.1", x: 120, y: 180 },
          { id: "fw-branch", name: "FW-Branch", type: "firewall", ip: "192.168.30.1", mask: "255.255.255.0", x: 300, y: 180 },
          { id: "fw-hq", name: "FW-HQ", type: "firewall", ip: "10.100.1.1", mask: "255.255.255.0", x: 500, y: 180 },
          { id: "srv-hq", name: "HQ-Files", type: "server_win", ip: "10.100.1.50", mask: "255.255.255.0", gateway: "10.100.1.1", x: 680, y: 180 }
        ],
        links: [
          { source: "pc-branch", target: "fw-branch", sourceInterface: "eth0", targetInterface: "port2" },
          { source: "fw-branch", target: "fw-hq", sourceInterface: "port1", targetInterface: "port1" },
          { source: "fw-hq", target: "srv-hq", sourceInterface: "port2", targetInterface: "eth0" }
        ]
      },
      tasks: [
        { id: "t1", textEn: "Establish IPsec tunnel between firewalls", textAr: "إنشاء نفق IPsec بين جداري الحماية", checkType: "vpn_tunnel_up", targetDevice: "fw-branch", peerDevice: "fw-hq" },
        { id: "t2", textEn: "Ping HQ-Files (10.100.1.50) from Branch-PC", textAr: "إرسال ping بنجاح إلى ملفات المقر", checkType: "ping_success", sourceDevice: "pc-branch", targetIp: "10.100.1.50" }
      ],
      hintsEn: ["Enable the site-to-site VPN link with identical pre-shared keys and matching phase parameters."],
      hintsAr: ["قم بتفعيل النفق مع تطابق المفتاح المشترك ومعايير التشفير بين الطرفين."],
      explanationEn: "IPsec Encapsulating Security Payload (ESP) encrypts Layer 3 packets using AES-256 and validates integrity via SHA-256 HMAC.",
      explanationAr: "يقوم بروتوكول IPsec ESP بتشفير الحزم بخوارزمية AES والتحقق من سلامتها عبر HMAC لحمايتها أثناء عبور الإنترنت."
    },
    {
      id: "m-20-ids-alert-triage",
      level: 3,
      category: "security",
      difficulty: "Advanced",
      durationMins: 20,
      xpReward: 350,
      coinReward: 70,
      titleEn: "Mission 20: Intrusion Detection & Malicious Packet Drop",
      titleAr: "المهمة 20: كشف التسلل وحظر حزم الاختراق المشبوهة",
      briefingEn: "An intrusion sensor detects an external host sending suspicious port scans and exploit payloads against the corporate gateway. Deploy a drop signature rule.",
      briefingAr: "رصد مستشعر كشف التسلل محاولات فحص منافذ وحزم استغلال مشبوهة من عنوان خارجي. قم بتطبيق قاعدة حظر فوري للمصدر المهاجم.",
      objectivesEn: [
        "Analyze the IDS packet log to identify the attacking IP (198.51.100.77).",
        "Add a drop policy targeting the attacker on the perimeter firewall.",
        "Confirm the malicious traffic is rejected while legitimate traffic flows."
      ],
      objectivesAr: [
        "تحليل سجلات مستشعر التسلل وتحديد عنوان المهاجم (198.51.100.77).",
        "إضافة قاعدة حظر على الجدار الناري للعنوان المهاجم.",
        "تأكيد إيقاف الهجوم مع استمرار تدفق حركة المرور الطبيعية."
      ],
      initialTopology: {
        devices: [
          { id: "attacker", name: "Attacker-Node", type: "workstation_linux", ip: "198.51.100.77", mask: "255.255.255.0", gateway: "198.51.100.1", x: 120, y: 180 },
          {
            id: "fw-perimeter",
            name: "FW-Perimeter",
            type: "firewall",
            ip: "198.51.100.1",
            mask: "255.255.255.0",
            firewallRules: [],
            x: 380,
            y: 180
          },
          { id: "web-internal", name: "Corp-Web", type: "server_linux", ip: "10.0.1.10", mask: "255.255.255.0", gateway: "10.0.1.1", services: ["http"], x: 650, y: 180 }
        ],
        links: [
          { source: "attacker", target: "fw-perimeter", sourceInterface: "eth0", targetInterface: "port1" },
          { source: "fw-perimeter", target: "web-internal", sourceInterface: "port2", targetInterface: "eth0" }
        ]
      },
      tasks: [
        { id: "t1", textEn: "Deploy drop policy for 198.51.100.77 on FW-Perimeter", textAr: "تطبيق قاعدة حظر لـ 198.51.100.77 على جدار الحماية", checkType: "firewall_rule_exists", targetDevice: "fw-perimeter", action: "deny", srcIp: "198.51.100.77" },
        { id: "t2", textEn: "Verify Attacker-Node traffic is blocked", textAr: "التأكد من حظر حزم المهاجم", checkType: "ping_failed", sourceDevice: "attacker", targetIp: "10.0.1.10" }
      ],
      hintsEn: ["Add a policy with Action: Deny, Source: 198.51.100.77."],
      hintsAr: ["أضف سياسة جديدة بإجراء Deny ومصدر 198.51.100.77."],
      explanationEn: "Intrusion Prevention Systems (IPS) actively enforce drop actions at the perimeter as soon as malicious behavioral signatures match.",
      explanationAr: "تقوم أنظمة منع التسلل IPS بالتدخل الفوري وإسقاط الحزم المشبوهة عند تطابق بصمات الهجوم لحماية الخوادم الداخلية."
    }
  ];

  // ==================== SYNTHETIC SOC SCENARIOS (5 SCENARIOS) ====================
  const SOC_SCENARIOS = [
    {
      id: "soc-01-bruteforce",
      titleEn: "Incident 101: RDP Brute-Force Alert",
      titleAr: "حادثة 101: تنبيه هجوم تخمين على منفذ RDP",
      severity: "High",
      category: "Authentication",
      status: "New",
      detectedAt: "2026-11-23T08:14:22Z",
      sourceIp: "185.220.101.5",
      destIp: "192.168.1.105",
      destPort: 3389,
      eventCount: 420,
      descriptionEn: "420 failed RDP authentication attempts detected within 3 minutes targeting user Administrator.",
      descriptionAr: "رصد 420 محاولة دخول فاشلة على منفذ RDP خلال 3 دقائق تستهدف حساب Administrator.",
      evidenceLogs: [
        "08:14:01 EventID 4625: An account failed to log on. User: Administrator, Source: 185.220.101.5:49152",
        "08:14:02 EventID 4625: An account failed to log on. User: Administrator, Source: 185.220.101.5:49153",
        "08:14:03 EventID 4625: An account failed to log on. User: Administrator, Source: 185.220.101.5:49154",
        "08:14:15 EventID 4625: An account failed to log on. User: Administrator, Source: 185.220.101.5:49155",
        "08:14:20 EventID 4740: A user account was locked out. Target: Administrator"
      ],
      triageQuestionEn: "What immediate action should the SOC Analyst take?",
      triageQuestionAr: "ما هو الإجراء الفوري الواجب اتخاذه من قبل محلل مركز العمليات؟",
      optionsEn: [
        "Block source IP 185.220.101.5 on the perimeter firewall and disable external RDP exposure.",
        "Increase the lockout threshold to 1000 attempts.",
        "Delete the Administrator account.",
        "Ignore the alert as normal internet background noise."
      ],
      optionsAr: [
        "حظر عنوان الـ IP المهاجم 185.220.101.5 على جدار الحماية الخارجي ومنع تعريض RDP للإنترنت.",
        "زيادة حد قفل الحساب إلى 1000 محاولة.",
        "حذف حساب المسؤول Administrator.",
        "تجاهل التنبيه باعتباره حركة مرور عادية."
      ],
      correctOptionIndex: 0,
      remediationEn: "Never expose port 3389 directly to the public internet. Enforce VPN gateway access with Multi-Factor Authentication (MFA).",
      remediationAr: "لا تقم أبداً بتعريض منفذ RDP 3389 للإنترنت المباشر، واعتمد على شبكات VPN مع التحقق الثنائي MFA."
    },
    {
      id: "soc-02-dns-tunneling",
      titleEn: "Incident 102: Anomalous High-Entropy DNS Exfiltration",
      titleAr: "حادثة 102: اشتباه تهريب بيانات مشفرة عبر استعلامات DNS",
      severity: "Critical",
      category: "Exfiltration",
      status: "New",
      detectedAt: "2026-11-23T09:22:10Z",
      sourceIp: "192.168.10.45",
      destIp: "8.8.8.8",
      destPort: 53,
      eventCount: 1540,
      descriptionEn: "Workstation sending bursts of long base64-encoded subdomains (e.g., a8f9c1e2b4.data.attacker-c2.net) indicating DNS tunneling.",
      descriptionAr: "محطة عمل ترسل استعلامات DNS مريبة بأطوال غير عادية ونصوص مشفرة تشير إلى تهريب بيانات.",
      evidenceLogs: [
        "09:22:01 DNS Query: 7a8b9c0d1e2f3a4b.c2.attacker-domain.xyz Type: TXT Length: 120",
        "09:22:02 DNS Query: 8f7e6d5c4b3a2f1e.c2.attacker-domain.xyz Type: TXT Length: 135",
        "09:22:03 DNS Query: 1122334455667788.c2.attacker-domain.xyz Type: TXT Length: 140"
      ],
      triageQuestionEn: "How do you contain this endpoint immediately?",
      triageQuestionAr: "كيف يتم عزل هذا الجهاز فوراً؟",
      optionsEn: [
        "Isolate host 192.168.10.45 from the network and sinkhole attacker-domain.xyz.",
        "Reboot the workstation immediately.",
        "Disable DNS service on the domain controller.",
        "Send an email to the user asking if they are testing."
      ],
      optionsAr: [
        "عزل الجهاز 192.168.10.45 عن الشبكة وتحويل النطاق المهاجم إلى مسار مسدود Sinkhole.",
        "إعادة تشغيل محطة العمل فوراً.",
        "إيقاف خدمة DNS على خادم النطاق بالكامل.",
        "إرسال بريد إلكتروني للمستخدم لسؤاله عما يفعله."
      ],
      correctOptionIndex: 0,
      remediationEn: "Implement DNS inspection and category filtering to block dynamic high-entropy domains and restrict internal clients to corporate DNS servers.",
      remediationAr: "تفعيل فحص استعلامات DNS وحظر النطاقات العشوائية عالية التشفير واقتصار استعلام الأجهزة على الخوادم المعتمدة."
    },
    {
      id: "soc-03-phishing-cred",
      titleEn: "Incident 103: Suspicious Credential Harvest Alert",
      titleAr: "حادثة 103: تنبيه هجوم تصيد لسرقة بيانات الاعتماد",
      severity: "Medium",
      category: "Phishing",
      status: "New",
      detectedAt: "2026-11-23T10:05:00Z",
      sourceIp: "192.168.1.80",
      destIp: "198.51.100.99",
      destPort: 443,
      eventCount: 1,
      descriptionEn: "User clicked link in spoofed 'IT Password Expiry' email leading to a cloned portal.",
      descriptionAr: "قام موظف بالنقر على رابط بريد احتيالي ينتحل هوية الدعم الفني يطلب تحديث كلمة المرور.",
      evidenceLogs: [
        "10:04:12 Email received from: support@corp-update-notice.com -> user@company.com",
        "10:04:55 User clicked URL: https://login.microsoft.corp-update-notice.com/auth",
        "10:05:00 HTTP POST payload containing username and hashed credentials transmitted."
      ],
      triageQuestionEn: "What is the primary remediation step for this compromised user?",
      triageQuestionAr: "ما هي الخطوة العلاجية الأساسية لهذا المستخدم المتأثر؟",
      optionsEn: [
        "Revoke all active sessions, force immediate password reset, and verify MFA tokens.",
        "Delete the user's mailbox.",
        "Block Microsoft login portal.",
        "Notify the user to change their password tomorrow."
      ],
      optionsAr: [
        "إلغاء جميع الجلسات النشطة، فرض تغيير كلمة المرور فوراً، ومراجعة أجهزة التحقق الثنائي MFA.",
        "حذف صندوق بريد المستخدم بالكامل.",
        "حظر موقع مايكروسوفت الرسمي.",
        "إبلاغ المستخدم بتغيير كلمة المرور في يوم الغد."
      ],
      correctOptionIndex: 0,
      remediationEn: "Deploy FIDO2 WebAuthn phishing-resistant hardware keys and email security gateway domain impersonation defenses.",
      remediationAr: "اعتماد مفاتيح الأمان الفيزيائية FIDO2 المقاومة للتصيد وتفعيل بوابات البريد الذكية لرصد النطاقات المستنسخة."
    },
    {
      id: "soc-04-malware-canary",
      titleEn: "Incident 104: Canary File Tamper & Ransomware Indicator",
      titleAr: "حادثة 104: رصد تعديل ملفات الفخ ومؤشر برمجيات فدية",
      severity: "Critical",
      category: "Malware",
      status: "New",
      detectedAt: "2026-11-23T10:45:12Z",
      sourceIp: "192.168.20.15",
      destIp: "192.168.20.200",
      destPort: 445,
      eventCount: 85,
      descriptionEn: "Rapid modification and renaming of canary decoy files on the corporate file share with high entropy extensions.",
      descriptionAr: "تعديل وإعادة تسمية متسارعة لملفات الفخ في المجلد المشترك بامتدادات مشفرة غير معتادة.",
      evidenceLogs: [
        "10:45:01 File modified: \\\\Share\\Finance\\Budget_2026.xlsx.locked by user JSmith",
        "10:45:02 File modified: \\\\Share\\Finance\\Payroll_Nov.xlsx.locked by user JSmith",
        "10:45:03 File created: \\\\Share\\Finance\\README_RECOVER_FILES.txt"
      ],
      triageQuestionEn: "What is the critical first containment response?",
      triageQuestionAr: "ما هو الإجراء الحاسم الأول لاحتواء هذا الهجوم؟",
      optionsEn: [
        "Disconnect infected host 192.168.20.15 from the network immediately and snapshot file share.",
        "Pay the requested cryptocurrency ransom.",
        "Run an antivirus scan on the file server while keeping clients connected.",
        "Rename the files back to .xlsx."
      ],
      optionsAr: [
        "فصل الجهاز المصاب 192.168.20.15 عن الشبكة فوراً وأخذ لقطة سريعة لنسخ المشاركة الاحتياطية.",
        "دفع الفدية المطلوبة.",
        "إجراء فحص فيروسات روتيني مع إبقاء الأجهزة متصلة.",
        "إعادة تسمية الملفات يدوياً."
      ],
      correctOptionIndex: 0,
      remediationEn: "Immediate network isolation stops lateral encryption. Restore uncompromised files from immutable offline or air-gapped backups.",
      remediationAr: "عزل الجهاز فوراً يمنع انتشار التشفير، واستعادة الملفات تتم عبر النسخ الاحتياطية المعزولة غير القابلة للتعديل."
    },
    {
      id: "soc-05-smb-lateral",
      titleEn: "Incident 105: Lateral Movement via PsExec / SMB",
      titleAr: "حادثة 105: رصد تحرك جانبي في الشبكة عبر بروتوكول SMB",
      severity: "High",
      category: "Lateral Movement",
      status: "New",
      detectedAt: "2026-11-23T11:15:30Z",
      sourceIp: "192.168.10.12",
      destIp: "192.168.10.88",
      destPort: 445,
      eventCount: 12,
      descriptionEn: "Workstation establishing remote service creation and named pipe execution against an adjacent peer workstation.",
      descriptionAr: "محطة عمل تقوم بإنشاء خدمات عن بعد وتنفيذ أوامر على جهاز مجاور عبر بروتوكول SMB.",
      evidenceLogs: [
        "11:15:20 EventID 7045: A service was installed in the system. Service Name: PSEXESVC",
        "11:15:22 EventID 4624: An account was successfully logged on. Logon Type: 3 (Network), User: admin_temp",
        "11:15:25 Named pipe connected: \\\\192.168.10.88\\pipe\\psexec"
      ],
      triageQuestionEn: "How do you stop workstation-to-workstation lateral traversal?",
      triageQuestionAr: "كيف تمنع انتشار الهجوم بين أجهزة الموظفين في نفس الشبكة؟",
      optionsEn: [
        "Enforce host-based firewall rules blocking inbound port 445 between workstation subnets.",
        "Disable all user accounts in Active Directory.",
        "Shut down the domain controller.",
        "Allow the execution to see what the attacker wants."
      ],
      optionsAr: [
        "تطبيق سياسة جدار حماية تمنع الاتصال المباشر على المنفذ 445 بين أجهزة الموظفين.",
        "تعطيل جميع حسابات المستخدمين في النطاق.",
        "إيقاف تشغيل خادم الدومين كلياً.",
        "السماح بتنفيذ الأوامر لمراقبة ما يفعله المهاجم."
      ],
      correctOptionIndex: 0,
      remediationEn: "Enable Client-to-Client isolation and restrict local administrator credential reuse across multiple endpoints using LAPS.",
      remediationAr: "عزل اتصال الأجهزة البينية وتفعيل نظام LAPS لإدارة وتغيير كلمات مرور المسؤولين المحليين دورياً."
    }
  ];

  // ==================== EDUCATIONAL CTF CHALLENGES (5 LABS) ====================
  const CTF_CHALLENGES = [
    {
      id: "ctf-01-weak-credentials",
      level: 5,
      category: "Recon & Auth",
      difficulty: "Beginner",
      titleEn: "Challenge 01: Default Equipment Credentials",
      titleAr: "التحدي 01: بيانات الاعتماد الافتراضية للمعدات",
      descEn: "An unconfigured access point was left with factory credentials on 192.168.1.250. Access the terminal and extract the configuration flag.",
      descAr: "تم ترك نقطة وصول لاسلكية بإعدادات المصنع الافتراضية على 192.168.1.250. ادخل للجهاز واستخرج راية التحقق.",
      targetHost: "192.168.1.250",
      flag: "FLAG{DEFAULT_ADMIN_CREDENTIALS_REPLACED}",
      remediationEn: "Always mandate a complex password change upon first device boot and disable cleartext Telnet/HTTP interfaces.",
      remediationAr: "فرض تغيير كلمات المرور الافتراضية فور التشغيل الأول وتعطيل بروتوكولات الاتصال غير المشفرة."
    },
    {
      id: "ctf-02-idor-parameter",
      level: 5,
      category: "Web & API Security",
      difficulty: "Intermediate",
      titleEn: "Challenge 02: Insecure Direct Object Reference (IDOR)",
      titleAr: "التحدي 02: الإسناد المباشر غير الآمن للكائنات IDOR",
      descEn: "The employee profile portal queries `/api/users/profile?id=101`. Manipulate the object ID to access the restricted administrative flag.",
      descAr: "يقوم نظام الملف الشخصي بالاستعلام عبر المعرف `id=101`. قم بتعديل المعرف لاكتشاف راية حساب المدير.",
      targetHost: "10.0.5.20",
      flag: "FLAG{IDOR_SERVER_SIDE_AUTHORIZATION_ENFORCED}",
      remediationEn: "Validate user session authorization on every resource request server-side rather than trusting client-provided identifiers.",
      remediationAr: "التحقق من صلاحية المستخدم على مستوى الخادم لكل مورد وتجنب الاعتماد على المعرفات المرسلة من العميل."
    },
    {
      id: "ctf-03-cleartext-sniffing",
      level: 5,
      category: "Network Protocol",
      difficulty: "Intermediate",
      titleEn: "Challenge 03: Legacy Cleartext Protocol Exposure",
      titleAr: "التحدي 03: اعتراض بروتوكول غير مشفر على الشبكة",
      descEn: "An outdated server uses cleartext FTP (port 21). Inspect simulated network captures to retrieve the transmitted authentication token.",
      descAr: "خادم قديم يستخدم بروتوكول FTP غير المشفر. افحص حركة المرور المسجلة لاستخراج رمز المصادقة.",
      targetHost: "192.168.10.15",
      flag: "FLAG{UPGRADE_CLEARTEXT_FTP_TO_SFTP_SSH}",
      remediationEn: "Decommission legacy unencrypted protocols (Telnet, FTP, HTTP) in favor of encrypted standards (SSH, SFTP, HTTPS).",
      remediationAr: "إيقاف البرتوكولات القديمة غير المشفرة والاعتماد الحصري على البدائل المشفرة مثل SFTP و HTTPS."
    },
    {
      id: "ctf-04-input-sanitization",
      level: 5,
      category: "Web Security",
      difficulty: "Advanced",
      titleEn: "Challenge 04: Command Injection via Network Diagnostic Form",
      titleAr: "التحدي 04: حقن الأوامر في نموذج فحص الشبكة",
      descEn: "A legacy web admin form passes user input directly into a system ping call without input sanitization. Discover the security flag.",
      descAr: "نموذج فحص ping على خادم الويب يمرر المدخلات مباشرة دون تعقيم. استخرج راية الأمان.",
      targetHost: "172.16.1.100",
      flag: "FLAG{STRICT_INPUT_VALIDATION_SHELL_AVOIDED}",
      remediationEn: "Never concatenate user input directly into system shells. Use parameter lists and strict regex whitelists.",
      remediationAr: "تجنب دمج مدخلات المستخدم مع أوامر النظام واعتماد التمرير المنفصل للمتغيرات مع قوائم السماح الصارمة."
    },
    {
      id: "ctf-05-auth-bypass",
      level: 5,
      category: "Authentication",
      difficulty: "Advanced",
      titleEn: "Challenge 05: Missing Access Control on Backup Endpoint",
      titleAr: "التحدي 05: غياب التحكم بالوصول على مسار النسخ الاحتياطية",
      descEn: "The web application exposes `/admin/export.json` without verifying user role. Retrieve the configuration flag.",
      descAr: "تطبيق الويب يتيح الوصول للمسار `/admin/export.json` دون التحقق من رتبة المستخدم. احصل على الراية.",
      targetHost: "10.10.10.50",
      flag: "FLAG{ROLE_BASED_ACCESS_CONTROL_ON_ALL_ENDPOINTS}",
      remediationEn: "Enforce uniform role-based access control (RBAC) middleware across all administrative endpoints and export functions.",
      remediationAr: "تطبيق فحص الصلاحيات الإلزامي RBAC على كافة المسارات الإدارية ووظائف تصدير البيانات."
    }
  ];

  const MITRE_ATTACK_TACTICS = [
    {
      id: "TA0001",
      nameEn: "Initial Access",
      nameAr: "الوصول الأولي",
      descriptionEn: "Techniques used to gain an initial foothold within a network.",
      descriptionAr: "التقنيات المستخدمة للحصول على موطئ قدم أولي داخل الشبكة المستهدفة.",
      techniques: [
        {
          id: "T1190",
          nameEn: "Exploit Public-Facing Application",
          nameAr: "استغلال التطبيقات المعرضة للإنترنت",
          descriptionEn: "Adversaries take advantage of software vulnerabilities in Internet-connected servers.",
          descriptionAr: "استغلال ثغرات أمنية في خوادم الويب أو الخدمات المعرضة للإنترنت العام.",
          detection: "Inspect reverse proxy logs, WAF 4xx/5xx spikes, and unusual inbound URI patterns.",
          mitigation: "Strict DMZ segmentation, regular patch management, and WAF rate limiting.",
          missionId: "m-08-perimeter-firewall"
        },
        {
          id: "T1566",
          nameEn: "Phishing",
          nameAr: "التصيد الاحتيالي",
          descriptionEn: "Sending deceptive messages to trick users into executing malicious attachments or links.",
          descriptionAr: "إرسال رسائل مخادعة لدفع المستخدمين لفتح مرفقات أو روابط خبيثة.",
          detection: "Email security gateway telemetry, SPF/DKIM/DMARC failures, and unusual sender domains.",
          mitigation: "User awareness training, attachment sandboxing, and DNS sinkholing.",
          missionId: "soc-03-phishing-cred"
        }
      ]
    },
    {
      id: "TA0002",
      nameEn: "Execution",
      nameAr: "التنفيذ",
      descriptionEn: "Techniques that result in adversary-controlled code running on a local or remote system.",
      descriptionAr: "التقنيات التي تؤدي إلى تشغيل أكواد أو أوامر يتحكم بها المهاجم داخل النظام.",
      techniques: [
        {
          id: "T1059",
          nameEn: "Command & Scripting Interpreter",
          nameAr: "مفسرات الأوامر والبرمجة النصية",
          descriptionEn: "Abusing PowerShell, Bash, or Windows CMD to execute commands and interact with systems.",
          descriptionAr: "استغلال بيئات الأوامر مثل PowerShell أو Bash لتنفيذ تعليمات برمجية خبيثة.",
          detection: "Sysmon EventID 1 (Process Creation), PowerShell Script Block Logging (EventID 4104).",
          mitigation: "PowerShell Constrained Language Mode, AppLocker, and script execution policies.",
          missionId: "m-19-command-injection"
        }
      ]
    },
    {
      id: "TA0003",
      nameEn: "Persistence",
      nameAr: "الثبات والاستمرارية",
      descriptionEn: "Techniques used to maintain access across restarts and credential changes.",
      descriptionAr: "التقنيات المستخدمة للحفاظ على استمرار الوصول رغم إعادة تشغيل الأجهزة أو تغيير كلمات المرور.",
      techniques: [
        {
          id: "T1136",
          nameEn: "Create Account",
          nameAr: "إنشاء حسابات مستخدمين غير مصرحة",
          descriptionEn: "Creating local or domain user accounts to maintain access to victim systems.",
          descriptionAr: "إنشاء حسابات محلية أو حسابات نطاق سرية لضمان الدخول الدائم للأنظمة.",
          detection: "Windows Security Log EventID 4720 (A user account was created).",
          mitigation: "Restricted administrative privileges and continuous SIEM alerting on account provisioning.",
          missionId: "m-20-priv-esc"
        },
        {
          id: "T1053",
          nameEn: "Scheduled Task / Job",
          nameAr: "المهام والجدولة الدورية",
          descriptionEn: "Abusing Task Scheduler or cron jobs for initial or recurring code execution.",
          descriptionAr: "استغلال جدولة المهام بنظام ويندوز أو وظائف cron بلينكس لتشغيل دوري للبرمجيات.",
          detection: "Windows EventID 4698 (A scheduled task was created), cron log audit.",
          mitigation: "Restrict access to schtasks.exe and monitor task registry keys.",
          missionId: "soc-01-bruteforce"
        }
      ]
    },
    {
      id: "TA0005",
      nameEn: "Defense Evasion",
      nameAr: "التهرب من أنظمة الدفاع",
      descriptionEn: "Techniques used to avoid detection by security analysts and monitoring tools.",
      descriptionAr: "التقنيات المستخدمة لتفادي كشف الهجوم من قبل المحللين وأدوات المراقبة.",
      techniques: [
        {
          id: "T1562",
          nameEn: "Impair Defenses",
          nameAr: "تعطيل أو تخريب الدفاعات الأمنية",
          descriptionEn: "Disabling security tools, terminating endpoint agents, or modifying firewall rules.",
          descriptionAr: "إيقاف برامج الحماية أو تعديل قواعد الجدار الناري لتمرير حركة المرور الخبيثة.",
          detection: "Windows EventID 7036 (Service Stopped), Firewall policy change audits.",
          mitigation: "Tamper protection on endpoint agents, administrative separation of duties.",
          missionId: "m-16-perimeter-firewall"
        }
      ]
    },
    {
      id: "TA0006",
      nameEn: "Credential Access",
      nameAr: "الوصول لبيانات الاعتماد",
      descriptionEn: "Techniques for stealing credentials such as account names and passwords.",
      descriptionAr: "التقنيات المستخدمة لسرقة بيانات الدخول وكلمات المرور وتجزئات التوثيق.",
      techniques: [
        {
          id: "T1110",
          nameEn: "Brute Force",
          nameAr: "هجمات القوة الغاشمة والتخمين",
          descriptionEn: "Iteratively attempting multiple passwords against targeted accounts or services (SSH/RDP/SMB).",
          descriptionAr: "محاولة تجربة مئات أو آلاف كلمات المرور بشكل متكرر لاختراق الحسابات.",
          detection: "EventID 4625 bursts (>5 in 60s), repeated Linux SSH 'Failed password' syslog lines.",
          mitigation: "Account lockout thresholds, multi-factor authentication (MFA), fail2ban.",
          missionId: "soc-01-bruteforce"
        }
      ]
    },
    {
      id: "TA0008",
      nameEn: "Lateral Movement",
      nameAr: "التحرك الأفقي داخل الشبكة",
      descriptionEn: "Techniques used to extend access to other systems on the internal network.",
      descriptionAr: "التقنيات المستخدمة للانتقال من الجهاز المخترق إلى أجهزة وخوادم أخرى داخل الشبكة.",
      techniques: [
        {
          id: "T1021",
          nameEn: "Remote Services (RDP / SSH / WinRM)",
          nameAr: "الخدمات والاتصالات البعيدة",
          descriptionEn: "Using valid credentials to log into remote workstations and servers via RDP or SSH.",
          descriptionAr: "استخدام بيانات دخول مسروقة لتسجيل الدخول إلى أجهزة الشبكة الداخلية عبر RDP أو SSH.",
          detection: "EventID 4624 (Logon Type 10 - RemoteInteractive, Type 3 - Network).",
          mitigation: "Internal network micro-segmentation, jump boxes, and restricting lateral RDP.",
          missionId: "m-04-vlan-segmentation"
        }
      ]
    },
    {
      id: "TA0010",
      nameEn: "Exfiltration",
      nameAr: "تهريب وتسريب البيانات",
      descriptionEn: "Techniques used to steal data and transfer it outside the enterprise boundary.",
      descriptionAr: "التقنيات المستخدمة لسرقة البيانات ونقلها إلى خارج حدود المؤسسة.",
      techniques: [
        {
          id: "T1048",
          nameEn: "Exfiltration Over Alternative Protocol",
          nameAr: "تهريب البيانات عبر بروتوكولات بديلة (DNS / ICMP)",
          descriptionEn: "Tunneling sensitive data out of the network inside innocuous DNS TXT queries or ICMP payloads.",
          descriptionAr: "تهريب البيانات الحساسة عبر إخفائها داخل استعلامات DNS أو حزم ICMP لتفادي الفحص.",
          detection: "DNS query volume spikes, unusually long subdomains (>50 chars), high Shannon entropy.",
          mitigation: "DNS query inspection, deep packet inspection (DPI), egress firewall restrictions.",
          missionId: "soc-02-dns-tunneling"
        }
      ]
    }
  ];

  // ==================== ENTERPRISE LAB BLUEPRINTS ====================
  const PRESET_TOPOLOGIES = {
    "vlan-trunk": {
      name: "VLAN Segmentation & 802.1Q Trunking",
      nameAr: "تقسيم شبكات VLAN وربط جذوع 802.1Q",
      description: "Dual Catalyst switches linked via 802.1Q trunk carrying VLAN 10 (Sales) and VLAN 20 (Engineering).",
      devices: [
        {
          id: "sw-dist-01",
          name: "SW-DIST-01",
          hostname: "SW-DIST-01",
          type: "switch_l2",
          x: 250,
          y: 180,
          interfaces: [
            { name: "Gi0/1", status: "up", mode: "trunk", allowedVlans: "10,20", nativeVlan: 1 },
            { name: "FastEthernet0/1", status: "up", mode: "access", vlan: 10 },
            { name: "FastEthernet0/2", status: "up", mode: "access", vlan: 20 }
          ],
          vlans: [{ id: 1, name: "default" }, { id: 10, name: "Sales" }, { id: 20, name: "Engineering" }]
        },
        {
          id: "sw-access-02",
          name: "SW-ACCESS-02",
          hostname: "SW-ACCESS-02",
          type: "switch_l2",
          x: 550,
          y: 180,
          interfaces: [
            { name: "Gi0/1", status: "up", mode: "trunk", allowedVlans: "10,20", nativeVlan: 1 },
            { name: "FastEthernet0/1", status: "up", mode: "access", vlan: 10 },
            { name: "FastEthernet0/2", status: "up", mode: "access", vlan: 20 }
          ],
          vlans: [{ id: 1, name: "default" }, { id: 10, name: "Sales" }, { id: 20, name: "Engineering" }]
        },
        {
          id: "pc-sales-01",
          name: "PC-Sales-01",
          hostname: "pc-sales-01",
          type: "workstation_win",
          x: 150,
          y: 340,
          gateway: "10.0.10.1",
          dns: "10.0.10.10",
          interfaces: [{ name: "eth0", ip: "10.0.10.11", mask: "255.255.255.0", status: "up" }]
        },
        {
          id: "pc-eng-01",
          name: "PC-Eng-01",
          hostname: "pc-eng-01",
          type: "workstation_linux",
          x: 350,
          y: 340,
          gateway: "10.0.20.1",
          dns: "10.0.20.10",
          interfaces: [{ name: "eth0", ip: "10.0.20.21", mask: "255.255.255.0", status: "up" }]
        },
        {
          id: "pc-sales-02",
          name: "PC-Sales-02",
          hostname: "pc-sales-02",
          type: "workstation_win",
          x: 650,
          y: 340,
          gateway: "10.0.10.1",
          dns: "10.0.10.10",
          interfaces: [{ name: "eth0", ip: "10.0.10.12", mask: "255.255.255.0", status: "up" }]
        }
      ],
      links: [
        { id: "link-sw1-sw2", source: "sw-dist-01", target: "sw-access-02", sourceInterface: "Gi0/1", targetInterface: "Gi0/1", cableType: "fiber" },
        { id: "link-sw1-pc1", source: "sw-dist-01", target: "pc-sales-01", sourceInterface: "FastEthernet0/1", targetInterface: "eth0", cableType: "straight" },
        { id: "link-sw1-pc2", source: "sw-dist-01", target: "pc-eng-01", sourceInterface: "FastEthernet0/2", targetInterface: "eth0", cableType: "straight" },
        { id: "link-sw2-pc3", source: "sw-access-02", target: "pc-sales-02", sourceInterface: "FastEthernet0/1", targetInterface: "eth0", cableType: "straight" }
      ]
    },
    "roas": {
      name: "Router-on-a-Stick (ROAS) Inter-VLAN Routing",
      nameAr: "التوجيه بين شبكات VLAN عبر الراوتر ذو العصا (ROAS)",
      description: "Cisco Router with subinterfaces 802.1Q dot1Q encapsulation routing between VLAN 10 and VLAN 20.",
      devices: [
        {
          id: "rtr-core-01",
          name: "RTR-CORE-01",
          hostname: "RTR-CORE-01",
          type: "router",
          x: 400,
          y: 100,
          interfaces: [
            { name: "Gi0/0", status: "up" },
            { name: "Gi0/0.10", ip: "192.168.10.1", mask: "255.255.255.0", vlan: 10, status: "up" },
            { name: "Gi0/0.20", ip: "192.168.20.1", mask: "255.255.255.0", vlan: 20, status: "up" }
          ],
          routes: [
            { prefix: "192.168.10.0", mask: "255.255.255.0", nextHop: "Directly Connected", interface: "Gi0/0.10", metric: 0 },
            { prefix: "192.168.20.0", mask: "255.255.255.0", nextHop: "Directly Connected", interface: "Gi0/0.20", metric: 0 }
          ]
        },
        {
          id: "sw-core-01",
          name: "SW-CORE-01",
          hostname: "SW-CORE-01",
          type: "switch_l2",
          x: 400,
          y: 220,
          interfaces: [
            { name: "Gi0/0", status: "up", mode: "trunk", allowedVlans: "10,20", nativeVlan: 1 },
            { name: "FastEthernet0/1", status: "up", mode: "access", vlan: 10 },
            { name: "FastEthernet0/2", status: "up", mode: "access", vlan: 20 }
          ],
          vlans: [{ id: 1, name: "default" }, { id: 10, name: "HR" }, { id: 20, name: "Finance" }]
        },
        {
          id: "pc-hr",
          name: "PC-HR",
          hostname: "pc-hr",
          type: "workstation_win",
          x: 240,
          y: 350,
          gateway: "192.168.10.1",
          interfaces: [{ name: "eth0", ip: "192.168.10.50", mask: "255.255.255.0", status: "up" }]
        },
        {
          id: "pc-finance",
          name: "PC-FINANCE",
          hostname: "pc-finance",
          type: "workstation_win",
          x: 560,
          y: 350,
          gateway: "192.168.20.1",
          interfaces: [{ name: "eth0", ip: "192.168.20.50", mask: "255.255.255.0", status: "up" }]
        }
      ],
      links: [
        { id: "link-rtr-sw", source: "rtr-core-01", target: "sw-core-01", sourceInterface: "Gi0/0", targetInterface: "Gi0/0", cableType: "straight" },
        { id: "link-sw-hr", source: "sw-core-01", target: "pc-hr", sourceInterface: "FastEthernet0/1", targetInterface: "eth0", cableType: "straight" },
        { id: "link-sw-fin", source: "sw-core-01", target: "pc-finance", sourceInterface: "FastEthernet0/2", targetInterface: "eth0", cableType: "straight" }
      ]
    },
    "ospf": {
      name: "Enterprise Multi-Router OSPF Backbone",
      nameAr: "عمود فقري لمؤسسة عبر بروتوكول OSPF متعدد الراوترات",
      description: "Dual enterprise routers forming OSPF Area 0 Full adjacency across point-to-point /30 subnet.",
      devices: [
        {
          id: "rtr-hq",
          name: "RTR-HQ",
          hostname: "RTR-HQ",
          type: "router",
          x: 260,
          y: 180,
          interfaces: [
            { name: "Gi0/0", ip: "10.0.0.1", mask: "255.255.255.252", status: "up", ospfCost: 1 },
            { name: "Gi0/1", ip: "172.16.1.1", mask: "255.255.255.0", status: "up", ospfCost: 10 }
          ],
          ospfConfig: {
            enabled: true,
            processId: 1,
            routerId: "1.1.1.1",
            areas: { 0: { networks: ["10.0.0.0/30", "172.16.1.0/24"] } },
            neighbors: [{ routerId: "2.2.2.2", ip: "10.0.0.2", state: "FULL" }]
          },
          routes: [
            { prefix: "10.0.0.0", mask: "255.255.255.252", nextHop: "Directly Connected", interface: "Gi0/0", metric: 0 },
            { prefix: "172.16.1.0", mask: "255.255.255.0", nextHop: "Directly Connected", interface: "Gi0/1", metric: 0 },
            { prefix: "172.16.2.0", mask: "255.255.255.0", nextHop: "10.0.0.2", interface: "Gi0/0", metric: 11, protocol: "O" }
          ]
        },
        {
          id: "rtr-branch",
          name: "RTR-BRANCH",
          hostname: "RTR-BRANCH",
          type: "router",
          x: 540,
          y: 180,
          interfaces: [
            { name: "Gi0/0", ip: "10.0.0.2", mask: "255.255.255.252", status: "up", ospfCost: 1 },
            { name: "Gi0/1", ip: "172.16.2.1", mask: "255.255.255.0", status: "up", ospfCost: 10 }
          ],
          ospfConfig: {
            enabled: true,
            processId: 1,
            routerId: "2.2.2.2",
            areas: { 0: { networks: ["10.0.0.0/30", "172.16.2.0/24"] } },
            neighbors: [{ routerId: "1.1.1.1", ip: "10.0.0.1", state: "FULL" }]
          },
          routes: [
            { prefix: "10.0.0.0", mask: "255.255.255.252", nextHop: "Directly Connected", interface: "Gi0/0", metric: 0 },
            { prefix: "172.16.2.0", mask: "255.255.255.0", nextHop: "Directly Connected", interface: "Gi0/1", metric: 0 },
            { prefix: "172.16.1.0", mask: "255.255.255.0", nextHop: "10.0.0.1", interface: "Gi0/0", metric: 11, protocol: "O" }
          ]
        },
        {
          id: "pc-hq",
          name: "PC-HQ",
          hostname: "pc-hq",
          type: "workstation_win",
          x: 140,
          y: 330,
          gateway: "172.16.1.1",
          interfaces: [{ name: "eth0", ip: "172.16.1.100", mask: "255.255.255.0", status: "up" }]
        },
        {
          id: "srv-branch",
          name: "SRV-BRANCH",
          hostname: "srv-branch",
          type: "server_linux",
          x: 660,
          y: 330,
          gateway: "172.16.2.1",
          interfaces: [{ name: "eth0", ip: "172.16.2.200", mask: "255.255.255.0", status: "up" }]
        }
      ],
      links: [
        { id: "link-rtr-rtr", source: "rtr-hq", target: "rtr-branch", sourceInterface: "Gi0/0", targetInterface: "Gi0/0", cableType: "fiber" },
        { id: "link-hq-pc", source: "rtr-hq", target: "pc-hq", sourceInterface: "Gi0/1", targetInterface: "eth0", cableType: "straight" },
        { id: "link-branch-srv", source: "rtr-branch", target: "srv-branch", sourceInterface: "Gi0/1", targetInterface: "eth0", cableType: "straight" }
      ]
    },
    "hsrp": {
      name: "HSRP First-Hop Gateway Redundancy",
      nameAr: "تكرار البوابة الافتراضية الأولى عبر HSRP",
      description: "Active/Standby default gateway redundancy with virtual IP 10.0.0.1 and priority preemption.",
      devices: [
        {
          id: "sw-core-active",
          name: "SW-CORE-ACTIVE",
          hostname: "SW-CORE-ACTIVE",
          type: "switch_l3",
          x: 280,
          y: 140,
          interfaces: [{ name: "Vlan1", ip: "10.0.0.2", mask: "255.255.255.0", status: "up" }],
          metadata: { hsrpGroup: 1, hsrpVip: "10.0.0.1", priority: 110, state: "Active" }
        },
        {
          id: "sw-core-standby",
          name: "SW-CORE-STANDBY",
          hostname: "SW-CORE-STANDBY",
          type: "switch_l3",
          x: 520,
          y: 140,
          interfaces: [{ name: "Vlan1", ip: "10.0.0.3", mask: "255.255.255.0", status: "up" }],
          metadata: { hsrpGroup: 1, hsrpVip: "10.0.0.1", priority: 100, state: "Standby" }
        },
        {
          id: "sw-access-01",
          name: "SW-ACCESS-01",
          hostname: "SW-ACCESS-01",
          type: "switch_l2",
          x: 400,
          y: 260,
          interfaces: [
            { name: "Gi0/1", status: "up" },
            { name: "Gi0/2", status: "up" },
            { name: "FastEthernet0/1", status: "up" }
          ]
        },
        {
          id: "pc-client-01",
          name: "PC-CLIENT-01",
          hostname: "pc-client-01",
          type: "workstation_win",
          x: 400,
          y: 380,
          gateway: "10.0.0.1",
          interfaces: [{ name: "eth0", ip: "10.0.0.50", mask: "255.255.255.0", status: "up" }]
        }
      ],
      links: [
        { id: "link-act-standby", source: "sw-core-active", target: "sw-core-standby", sourceInterface: "Gi0/2", targetInterface: "Gi0/2", cableType: "fiber" },
        { id: "link-act-acc", source: "sw-core-active", target: "sw-access-01", sourceInterface: "Gi0/1", targetInterface: "Gi0/1", cableType: "straight" },
        { id: "link-stby-acc", source: "sw-core-standby", target: "sw-access-01", sourceInterface: "Gi0/1", targetInterface: "Gi0/2", cableType: "straight" },
        { id: "link-acc-pc", source: "sw-access-01", target: "pc-client-01", sourceInterface: "FastEthernet0/1", targetInterface: "eth0", cableType: "straight" }
      ]
    },
    "hybrid-vpn": {
      name: "Hybrid Cloud IPsec VPN Tunnel (FortiGate <-> Azure)",
      nameAr: "نفق IPsec VPN للسحابة الهجينة (فورتي جيت مع أزور)",
      description: "Secure perimeter IPsec site-to-site tunnel bridging On-Premise LAN to Azure Cloud VNet.",
      devices: [
        {
          id: "fw-fortigate",
          name: "FW-FORTIGATE",
          hostname: "FW-FORTIGATE",
          type: "firewall",
          x: 260,
          y: 200,
          interfaces: [
            { name: "port1", ip: "192.168.1.1", mask: "255.255.255.0", status: "up" },
            { name: "port2", ip: "203.0.113.2", mask: "255.255.255.0", status: "up" }
          ],
          routes: [
            { prefix: "0.0.0.0", mask: "0.0.0.0", nextHop: "203.0.113.1", interface: "port2", metric: 10 },
            { prefix: "10.100.0.0", mask: "255.255.0.0", nextHop: "IPsec-Tunnel", interface: "port2", metric: 5 }
          ]
        },
        {
          id: "rtr-internet",
          name: "ISP-WAN-GATEWAY",
          hostname: "ISP-WAN-GATEWAY",
          type: "router",
          x: 440,
          y: 120,
          interfaces: [
            { name: "Gi0/1", ip: "203.0.113.1", mask: "255.255.255.0", status: "up" },
            { name: "Gi0/2", ip: "198.51.100.1", mask: "255.255.255.0", status: "up" }
          ]
        },
        {
          id: "azure-vnet-gw",
          name: "AZURE-VNET-GW",
          hostname: "AZURE-VNET-GW",
          type: "router",
          x: 620,
          y: 200,
          interfaces: [
            { name: "wan0", ip: "198.51.100.2", mask: "255.255.255.0", status: "up" },
            { name: "vnet0", ip: "10.100.0.1", mask: "255.255.0.0", status: "up" }
          ],
          routes: [
            { prefix: "192.168.1.0", mask: "255.255.255.0", nextHop: "IPsec-Tunnel", interface: "wan0", metric: 5 }
          ]
        },
        {
          id: "pc-onprem",
          name: "PC-ONPREM-01",
          hostname: "pc-onprem-01",
          type: "workstation_win",
          x: 120,
          y: 330,
          gateway: "192.168.1.1",
          interfaces: [{ name: "eth0", ip: "192.168.1.50", mask: "255.255.255.0", status: "up" }]
        },
        {
          id: "srv-azure-vm",
          name: "VM-AZURE-PROD",
          hostname: "vm-azure-prod",
          type: "server_linux",
          x: 740,
          y: 330,
          gateway: "10.100.0.1",
          interfaces: [{ name: "eth0", ip: "10.100.2.10", mask: "255.255.0.0", status: "up" }]
        }
      ],
      links: [
        { id: "link-fw-isp", source: "fw-fortigate", target: "rtr-internet", sourceInterface: "port2", targetInterface: "Gi0/1", cableType: "fiber" },
        { id: "link-isp-az", source: "rtr-internet", target: "azure-vnet-gw", sourceInterface: "Gi0/2", targetInterface: "wan0", cableType: "fiber" },
        { id: "link-fw-pc", source: "fw-fortigate", target: "pc-onprem", sourceInterface: "port1", targetInterface: "eth0", cableType: "straight" },
        { id: "link-az-vm", source: "azure-vnet-gw", target: "srv-azure-vm", sourceInterface: "vnet0", targetInterface: "eth0", cableType: "straight" }
      ]
    },
    "soc-range": {
      name: "Cyber Defense SOC Incident Range",
      nameAr: "ميدان تدريب مركز العمليات الأمنية (SOC)",
      description: "Enterprise domain environment with AD DC, edge firewall, compromised client, and centralized SIEM log collector.",
      devices: [
        {
          id: "dc01",
          name: "CORP-DC01",
          hostname: "corp-dc01",
          type: "server_win",
          x: 260,
          y: 160,
          gateway: "192.168.1.1",
          dns: "127.0.0.1",
          interfaces: [{ name: "eth0", ip: "192.168.1.10", mask: "255.255.255.0", status: "up" }],
          services: ["dns", "dhcp", "activedirectory"]
        },
        {
          id: "siem-server",
          name: "SIEM-COLLECTOR-01",
          hostname: "siem-srv",
          type: "server_linux",
          x: 540,
          y: 160,
          gateway: "192.168.1.1",
          dns: "192.168.1.10",
          interfaces: [{ name: "eth0", ip: "192.168.1.200", mask: "255.255.255.0", status: "up" }],
          services: ["syslog", "siem", "ssh"]
        },
        {
          id: "sw-soc",
          name: "SW-SOC-CORE",
          hostname: "sw-soc-core",
          type: "switch_l2",
          x: 400,
          y: 260,
          interfaces: [
            { name: "Gi0/1", status: "up" },
            { name: "Gi0/2", status: "up" },
            { name: "FastEthernet0/1", status: "up" }
          ]
        },
        {
          id: "pc-target",
          name: "WORKSTATION-01",
          hostname: "workstation-01",
          type: "workstation_win",
          x: 400,
          y: 380,
          gateway: "192.168.1.1",
          dns: "192.168.1.10",
          interfaces: [{ name: "eth0", ip: "192.168.1.50", mask: "255.255.255.0", status: "up" }]
        }
      ],
      links: [
        { id: "link-sw-dc", source: "sw-soc", target: "dc01", sourceInterface: "Gi0/1", targetInterface: "eth0", cableType: "straight" },
        { id: "link-sw-siem", source: "sw-soc", target: "siem-server", sourceInterface: "Gi0/2", targetInterface: "eth0", cableType: "straight" },
        { id: "link-sw-pc", source: "sw-soc", target: "pc-target", sourceInterface: "FastEthernet0/1", targetInterface: "eth0", cableType: "straight" }
      ]
    }
  };

  // Export datasets to root namespace
  root.InfraApp.Simulator.ACHIEVEMENTS = ACHIEVEMENTS;
  root.InfraApp.Simulator.MISSIONS = MISSIONS;
  root.InfraApp.Simulator.SOC_SCENARIOS = SOC_SCENARIOS;
  root.InfraApp.Simulator.CTF_CHALLENGES = CTF_CHALLENGES;
  root.InfraApp.Simulator.MITRE_ATTACK_TACTICS = MITRE_ATTACK_TACTICS;
  root.InfraApp.Simulator.PRESET_TOPOLOGIES = PRESET_TOPOLOGIES;

})(typeof window !== "undefined" ? window : globalThis);

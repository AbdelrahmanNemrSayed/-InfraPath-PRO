/**
 * InfraPath Pro 2.0 — Curated Interactive Curriculum Dataset
 * Production-grade bilingual interactive lessons for Months 1–3
 * Extensible schema supporting Months 4–12.
 */

(function (root) {
  "use strict";

  root.InfraData = root.InfraData || {};

  const CURRICULUM = [
    // =========================================================================
    // MONTH 1: NETWORKING FUNDAMENTALS & IP ADDRESSING
    // =========================================================================
    {
      id: "lesson-1-1",
      month: 1,
      week: 1,
      titleEn: "The OSI & TCP/IP Reference Models",
      titleAr: "النموذج المرجعي للشبكات OSI و TCP/IP",
      domain: "Networking",
      estimatedMinutes: 35,
      summaryEn: "Explore the 7 layers of network communication, protocol data units (PDUs), and data encapsulation.",
      summaryAr: "استكشاف الطبقات السبع للاتصال الشبكي، وحدات بيانات البروتوكول (PDUs)، وآلية تغليف البيانات عبر المسار.",
      presetTopologyKey: "vlan-trunk",
      concepts: [
        {
          titleEn: "Layered Communication Architecture",
          titleAr: "معمارية الاتصال الطبقي",
          contentEn: "The OSI model standardizes network communication into 7 distinct layers (Physical, Data Link, Network, Transport, Session, Presentation, Application). As data travels down the stack, each layer prepends a header containing essential control information—a process called encapsulation. Moving up the stack, layers strip their respective headers in decapsulation.",
          contentAr: "يقسم نموذج OSI الاتصال الشبكي إلى 7 طبقات قياسية (الفيزيائية، ربط البيانات، الشبكة، النقل، الجلسة، العرض، والتطبيقات). مع نزول البيانات عبر المكدس، تضيف كل طبقة ترويسة (Header) خاصة بها تسمى عملية التغليف (Encapsulation)، وعند الاستقبال تُزال الترويسات بالتتابع في فك التغليف (Decapsulation).",
          keyTakeawayEn: "Routers operate at Layer 3 (IP Packets), Switches operate at Layer 2 (Ethernet Frames), and End-Hosts process all layers up to Layer 7."
        },
        {
          titleEn: "PDUs & Addressing Identifiers",
          titleAr: "وحدات البيانات ومعرفات العنونة",
          contentEn: "Each layer assigns a specific name to its payload: Layer 2 uses Frames with 48-bit MAC addresses; Layer 3 uses Packets with 32-bit IPv4 addresses; Layer 4 uses Segments with 16-bit TCP/UDP Port numbers. Understanding which layer an identifier belongs to is essential for NOC diagnostics.",
          contentAr: "تسمى وحدة البيانات في كل طبقة باسم محدد: الطبقة الثانية تتعامل مع الإطارات (Frames) وعناوين MAC، الطبقة الثالثة مع الحزم (Packets) وعناوين IP، والطبقة الرابعة مع المقاطع (Segments) وأرقام المنافذ (Ports).",
          keyTakeawayEn: "MAC address = Local Physical Delivery. IP address = Logical End-to-End Routing. Port = Application Process."
        }
      ],
      cliSteps: [
        {
          stepNum: 1,
          titleEn: "Inspect Local Physical and Logical Addresses",
          titleAr: "فحص العناوين الفيزيائية والمنطقية المحلية",
          targetDevice: "pc-sales-01",
          command: "ipconfig /all",
          explanationEn: "Examine the Network Interface Card (NIC) MAC address (Layer 2) and assigned IPv4 address (Layer 3).",
          explanationAr: "فحص العنوان الفيزيائي لبطاقة الشبكة MAC والعنوان المنطقي IPv4 وقناع الشبكة."
        },
        {
          stepNum: 2,
          titleEn: "Inspect Layer 2 Resolution Cache",
          titleAr: "فحص جدول مطابقة الطبقة الثانية (ARP)",
          targetDevice: "pc-sales-01",
          command: "arp -a",
          explanationEn: "View the Address Resolution Protocol (ARP) table mapping remote IP addresses to their local hardware MACs.",
          explanationAr: "معاينة جدول ARP الذي يربط بين عناوين IP وعناوين MAC المقابلة لها على الشبكة المحلية."
        }
      ],
      validationRules: [
        {
          id: "val-1-1-ip",
          descEn: "Workstation must have an active configured IPv4 address",
          descAr: "يجب أن تمتلك محطة العمل عنوان IPv4 نشط ومضبوط",
          checkType: "device_ip_configured",
          deviceId: "pc-sales-01"
        }
      ],
      knowledgeCheck: [
        {
          questionEn: "At which layer of the OSI model does an enterprise Layer 2 switch make forwarding decisions?",
          questionAr: "في أي طبقة من نموذج OSI يتخذ محول الشبكة (L2 Switch) قرارات التوجيه والتمرير؟",
          optionsEn: ["Layer 1 (Physical)", "Layer 2 (Data Link)", "Layer 3 (Network)", "Layer 4 (Transport)"],
          optionsAr: ["الطبقة 1 (الفيزيائية)", "الطبقة 2 (ربط البيانات)", "الطبقة 3 (الشبكة)", "الطبقة 4 (النقل)"],
          correctIndex: 1,
          explanationEn: "Layer 2 switches inspect Ethernet frame headers and make forwarding decisions based on destination MAC addresses.",
          explanationAr: "تفحص محولات الطبقة الثانية ترويسة إطار الإيثرنت وتتخذ قرارات التمرير بناءً على عنوان MAC الوجهة."
        },
        {
          questionEn: "What is the process of adding headers to data as it moves down the OSI layers called?",
          questionAr: "ماذا تسمى عملية إضافة الترويسات للبيانات أثناء انتقالها للأسفل عبر طبقات OSI؟",
          optionsEn: ["Segmentation", "Decapsulation", "Encapsulation", "De-multiplexing"],
          optionsAr: ["التقسيم (Segmentation)", "فك التغليف (Decapsulation)", "التغليف (Encapsulation)", "فصل القنوات (De-multiplexing)"],
          correctIndex: 2,
          explanationEn: "Encapsulation is the process where each layer wraps data received from the layer above with its own protocol header.",
          explanationAr: "التغليف (Encapsulation) هو قيام كل طبقة بإضافة ترويستها الخاصة للبيانات القادمة من الطبقة الأعلى."
        },
        {
          questionEn: "Which identifier is used by the Transport Layer (Layer 4) to target a specific service like HTTP or SSH?",
          questionAr: "ما هو المعرف الذي تستخدمه طبقة النقل (الطبقة 4) لاستهداف خدمة أو برنامج محدد مثل HTTP أو SSH؟",
          optionsEn: ["IP Address", "MAC Address", "Port Number", "VLAN Tag"],
          optionsAr: ["عنوان IP", "عنوان MAC", "رقم المنفذ (Port Number)", "وسم الشبكة الافتراضية (VLAN)"],
          correctIndex: 2,
          explanationEn: "Port numbers (e.g. 80 for HTTP, 22 for SSH) allow Layer 4 to demultiplex traffic to the correct application process.",
          explanationAr: "أرقام المنافذ مثل 80 للويب و 22 للاتصال الآمن تُمكن طبقة النقل من توجيه البيانات للتطبيق الصحيح على الجهاز."
        }
      ]
    },

    {
      id: "lesson-1-2",
      month: 1,
      week: 2,
      titleEn: "IPv4 Addressing & Subnet Mask Mechanics",
      titleAr: "عنونة IPv4 وميكانيكا قناع الشبكة",
      domain: "Networking",
      estimatedMinutes: 40,
      summaryEn: "Master 32-bit dotted-decimal notation, network vs host boundaries, and RFC 1918 private scopes.",
      summaryAr: "إتقان الصيغة العشرية المنقطة، تمييز حدود الشبكة والمضيف، والتعامل مع النطاقات الخاصة RFC 1918.",
      presetTopologyKey: "vlan-trunk",
      concepts: [
        {
          titleEn: "Anatomy of an IPv4 Address",
          titleAr: "تشريح عنوان IPv4 وقناع الشبكة",
          contentEn: "An IPv4 address consists of 32 binary bits divided into four 8-bit octets. The subnet mask determines which bits represent the Network ID (bits set to 1) and which bits represent Host IDs (bits set to 0). Two addresses can communicate directly over Layer 2 only if their Network IDs are identical.",
          contentAr: "يتكون عنوان IPv4 من 32 بت ثنائي مقسمة إلى أربع خانات ثمانية (Octets). يحدد قناع الشبكة أي البتات تمثل عنوان الشبكة (البتات 1) وأيها تمثل عنوان المضيف (البتات 0). لا يمكن لجهازين التخاطب المباشر بدون راوتر إلا إذا تطابق عنوان شبكتهما.",
          keyTakeawayEn: "Formula: Usable Hosts per Subnet = 2^(Host Bits) - 2 (subtracting Network ID and Broadcast Address)."
        },
        {
          titleEn: "RFC 1918 Private Address Spaces",
          titleAr: "نطاقات العناوين الخاصة (RFC 1918)",
          contentEn: "To conserve public IPv4 addresses, IETF RFC 1918 designated three non-routable private address blocks: Class A 10.0.0.0/8 (16.7M hosts), Class B 172.16.0.0/12 (1M hosts), and Class C 192.168.0.0/16 (65K hosts). Private IPs require NAT to communicate over the public Internet.",
          contentAr: "للحفاظ على العناوين، خصصت وثيقة RFC 1918 ثلاث مساحات خاصة غير قابلة للتوجيه على الإنترنت: الفئة A (10.0.0.0/8)، الفئة B (172.16.0.0/12)، والفئة C (192.168.0.0/16).",
          keyTakeawayEn: "All internal enterprise LANs are built using RFC 1918 private spaces."
        }
      ],
      cliSteps: [
        {
          stepNum: 1,
          titleEn: "Verify IPv4 Configuration and Subnet Mask",
          titleAr: "التحقق من عنوان IPv4 وقناع الشبكة الحالي",
          targetDevice: "pc-sales-01",
          command: "ipconfig",
          explanationEn: "Confirm whether the workstation has an IPv4 address and subnet mask in the 10.0.10.0/24 subnet.",
          explanationAr: "التأكد من امتلاك الجهاز لعنوان ضمن النطاق 10.0.10.0/24 مع القناع 255.255.255.0."
        },
        {
          stepNum: 2,
          titleEn: "Test Intranet Gateway Reachability",
          titleAr: "اختبار الاتصال ببوابة العبور المحلية",
          targetDevice: "pc-sales-01",
          command: "ping 10.0.10.1",
          explanationEn: "Verify ICMP Layer 3 reachability to the default gateway address.",
          explanationAr: "إرسال حزم ICMP للتحقق من الاستجابة والوصول إلى بوابة العبور الافتراضية للشبكة."
        }
      ],
      validationRules: [
        {
          id: "val-1-2-gw",
          descEn: "Workstation must reach its default gateway",
          descAr: "يجب أن تتمكن محطة العمل من الوصول لبوابة العبور",
          checkType: "ping_reachability",
          srcDev: "pc-sales-01",
          targetIp: "10.0.10.1"
        }
      ],
      knowledgeCheck: [
        {
          questionEn: "How many usable host IP addresses are provided by a /24 subnet (mask 255.255.255.0)?",
          questionAr: "كم عدد عناوين المضيفين القابلة للاستخدام في شبكة فرعية بقناع /24 (255.255.255.0)؟",
          optionsEn: ["256", "254", "255", "128"],
          optionsAr: ["256", "254", "255", "128"],
          correctIndex: 1,
          explanationEn: "A /24 subnet has 8 host bits: 2^8 = 256 total addresses, minus 2 (network ID and broadcast) = 254 usable hosts.",
          explanationAr: "الشبكة /24 تملك 8 بتات للمضيفين: 2 أس 8 = 256، نطرح عنوان الشبكة والبث = 254 عنوان متاح للأجهزة."
        },
        {
          questionEn: "Which of the following is a valid RFC 1918 private IPv4 address?",
          questionAr: "أي من العناوين التالية يُعد عنوان IPv4 خاص وفق معيار RFC 1918؟",
          optionsEn: ["8.8.8.8", "172.20.15.4", "203.0.113.1", "1.1.1.1"],
          optionsAr: ["8.8.8.8", "172.20.15.4", "203.0.113.1", "1.1.1.1"],
          correctIndex: 1,
          explanationEn: "172.20.15.4 falls inside the RFC 1918 Class B range (172.16.0.0 through 172.31.255.255).",
          explanationAr: "العنوان 172.20.15.4 يقع ضمن نطاق الفئة B الخاصة الممتدة من 172.16.0.0 إلى 172.31.255.255."
        },
        {
          questionEn: "What happens if a host attempts to transmit a packet to an IP address outside its local subnet without a default gateway configured?",
          questionAr: "ماذا يحدث إذا حاول جهاز إرسال حزمة لعنوان خارج شبكته المحلية دون وجود بوابة عبور افتراضية (Default Gateway)؟",
          optionsEn: ["Packet is broadcast to all hosts", "Host drops the packet with Destination Host Unreachable", "Packet is sent directly to DNS", "Switch automatically converts it to public IP"],
          optionsAr: ["تُبث الحزمة لجميع الأجهزة", "يسقط الجهاز الحزمة ويعطي خطأ تعذر الوصول للوجهة", "تُرسل الحزمة مباشرة إلى خادم DNS", "يقوم المحول تلقائياً بتحويلها لعنوان عام"],
          correctIndex: 1,
          explanationEn: "Without a default gateway in the local routing table, the host has no next-hop forwarder for remote subnets and drops the traffic.",
          explanationAr: "بدون بوابة عبور، لا يملك الجهاز مساراً تالياً للشبكات البعيدة فيسقط الحزمة لتعذر تحديد الوجهة."
        }
      ]
    },

    {
      id: "lesson-1-3",
      month: 1,
      week: 3,
      titleEn: "VLSM & Practical CIDR Subnetting",
      titleAr: "تجزئة الشبكات المتقدمة (VLSM) وحسابات CIDR",
      domain: "Networking",
      estimatedMinutes: 45,
      summaryEn: "Learn Variable-Length Subnet Masking (VLSM) to allocate IP blocks efficiently without wasted addresses.",
      summaryAr: "تعلم تجزئة الشبكات ذات الطول المتغير (VLSM) لتقسيم العناوين بدقة واحترافية وتفادي إهدار العناوين.",
      presetTopologyKey: "ospf",
      concepts: [
        {
          titleEn: "Why Variable-Length Subnet Masking Matters",
          titleAr: "أهمية تجزئة الشبكات متغيرة الطول (VLSM)",
          contentEn: "Fixed-length subnetting wastes enormous numbers of IP addresses. In modern enterprise design, VLSM allows network engineers to customize subnet sizes according to requirement: /30 or /31 for point-to-point router links (2 hosts), /27 for server clusters (30 hosts), and /24 for floor workstations (254 hosts).",
          contentAr: "التجزئة الثابتة تهدر آلاف العناوين. في الشبكات المؤسسية الحديثة تتيح تقنية VLSM تخصيص حجم كل شبكة بدقة: شبكة /30 لروابط الراوترات (جهازين فقط)، شبكة /27 لخوادم القسم (30 خادم)، وشبكة /24 للمكاتب (254 جهاز).",
          keyTakeawayEn: "Always allocate the largest subnets first, working downward to the smallest point-to-point links."
        },
        {
          titleEn: "Point-to-Point Links (/30 and /31)",
          titleAr: "روابط الراوترات الثنائية (Point-to-Point)",
          contentEn: "A /30 prefix (mask 255.255.255.252) provides 4 total addresses: 1 network, 1 broadcast, and exactly 2 usable host addresses, making it the classic standard for inter-router links. RFC 3021 defines /31 for point-to-point links eliminating network and broadcast overhead entirely.",
          contentAr: "القناع /30 (255.255.255.252) يوفر 4 عناوين: عنوان شبكة، عنوان بث، وعنوانين فقط للأجهزة، وهو المعيار الكلاسيكي لربط الراوترات.",
          keyTakeawayEn: "Magic Number = 256 - Last Octet of Mask. For /30: 256 - 252 = 4 (block size)."
        }
      ],
      cliSteps: [
        {
          stepNum: 1,
          titleEn: "Inspect Point-to-Point /30 Router Interface",
          titleAr: "فحص واجهة راوتر بنطاق /30 ثنائي",
          targetDevice: "rtr-hq",
          command: "show ip interface brief",
          explanationEn: "Verify that interface Gi0/0 is configured with 10.0.0.1/30 (status up/up).",
          explanationAr: "التأكد من ضبط الواجهة Gi0/0 بالعنوان 10.0.0.1 وقناع /30 وتفعيلها بنجاح."
        },
        {
          stepNum: 2,
          titleEn: "Verify Point-to-Point Subnet Connectivity",
          titleAr: "اختبار الاتصال المباشر بنهاية الرابط المقابل",
          targetDevice: "rtr-hq",
          command: "ping 10.0.0.2",
          explanationEn: "Test bidirectional Layer 3 transit across the /30 point-to-point serial/fiber link to RTR-Branch.",
          explanationAr: "اختبار الاتصال المباشر مع راوتر الفرع عبر الرابط الثنائي 10.0.0.2."
        }
      ],
      validationRules: [
        {
          id: "val-1-3-ospf-p2p",
          descEn: "RTR-HQ must ping RTR-Branch across /30 link",
          descAr: "يجب أن يتمكن راوتر المقر الرئيسي من الوصول لراوتر الفرع عبر رابط /30",
          checkType: "ping_reachability",
          srcDev: "rtr-hq",
          targetIp: "10.0.0.2"
        }
      ],
      knowledgeCheck: [
        {
          questionEn: "What is the subnet mask for a /30 prefix in dotted-decimal notation?",
          questionAr: "ما هو قناع الشبكة الفرعية للبادئة /30 بالصيغة العشرية المنقطة؟",
          optionsEn: ["255.255.255.240", "255.255.255.248", "255.255.255.252", "255.255.255.254"],
          optionsAr: ["255.255.255.240", "255.255.255.248", "255.255.255.252", "255.255.255.254"],
          correctIndex: 2,
          explanationEn: "A /30 prefix leaves 2 host bits. 256 - 4 = 252, giving the subnet mask 255.255.255.252.",
          explanationAr: "البادئة /30 تبقي 2 بت للمضيف. 256 - 4 = 252، فيكون القناع 255.255.255.252."
        },
        {
          questionEn: "If an engineer needs to support exactly 28 host computers on a LAN, what is the smallest prefix length they should allocate?",
          questionAr: "إذا احتاج مهندس شبكات لتوصيل 28 جهاز كمبيوتر في قسم، ما أصغر بادئة (Prefix) تكفي بدقة دون هدر؟",
          optionsEn: ["/28 (14 hosts)", "/27 (30 hosts)", "/26 (62 hosts)", "/25 (126 hosts)"],
          optionsAr: ["/28 (14 جهاز)", "/27 (30 جهاز)", "/26 (62 جهاز)", "/25 (126 جهاز)"],
          correctIndex: 1,
          explanationEn: "/27 provides 5 host bits: 2^5 = 32 addresses, minus 2 = 30 usable hosts, perfectly fitting 28 computers with minimal waste.",
          explanationAr: "البادئة /27 توفر 5 بتات: 2 أس 5 = 32 عنواناً، نطرح 2 فيتبقى 30 عنواناً قابلاً للاستخدام وهو الأنسب لـ 28 جهازاً."
        },
        {
          questionEn: "What are the first and last usable host IP addresses in the subnet 192.168.1.64/26?",
          questionAr: "ما هما أول وآخر عنوان صالح للأجهزة في الشبكة الفرعية 192.168.1.64/26؟",
          optionsEn: [
            "192.168.1.64 and 192.168.1.127",
            "192.168.1.65 and 192.168.1.126",
            "192.168.1.65 and 192.168.1.127",
            "192.168.1.64 and 192.168.1.128"
          ],
          optionsAr: [
            "192.168.1.64 و 192.168.1.127",
            "192.168.1.65 و 192.168.1.126",
            "192.168.1.65 و 192.168.1.127",
            "192.168.1.64 و 192.168.1.128"
          ],
          correctIndex: 1,
          explanationEn: "Block size is 64. Network = .64, Broadcast = .127. First usable = .65, Last usable = .126.",
          explanationAr: "حجم الكتلة 64: عنوان الشبكة .64، البث .127، وأول عنوان متاح هو .65 وآخر عنوان متاح هو .126."
        }
      ]
    },

    {
      id: "lesson-1-4",
      month: 1,
      week: 4,
      titleEn: "Network Diagnostics & Layer 2/3 Discovery",
      titleAr: "تشخيص الأعطال واكتشاف الطبقتين الثانية والثالثة",
      domain: "Networking",
      estimatedMinutes: 35,
      summaryEn: "Troubleshoot reachability using ARP, ICMP echo, traceroute TTL expiration, and name resolution.",
      summaryAr: "استكشاف أعطال الشبكات عبر بروتوكولات ARP و ICMP والتتبع عبر انتهاء زمن الحياة TTL وتحليل DNS.",
      presetTopologyKey: "vlan-trunk",
      concepts: [
        {
          titleEn: "Address Resolution Protocol (ARP) Deep Dive",
          titleAr: "التعمق في بروتوكول استبيان العناوين (ARP)",
          contentEn: "Before sending an IP packet across an Ethernet segment, a host must know the destination's Layer 2 MAC address. If absent from its cache, it broadcasts an ARP Request (FF:FF:FF:FF:FF:FF) asking 'Who has this IP?'. The target unicasts back an ARP Reply with its MAC.",
          contentAr: "قبل إرسال حزمة IP عبر الإيثرنت، يحتاج الجهاز لمعرفة عنوان MAC المقابل. إن لم يكن مخزناً في الكاش، يرسل بثاً عاماً (ARP Request)، فيرد الجهاز المعني فقط بعنوانه الفيزيائي في (ARP Reply).",
          keyTakeawayEn: "ARP maps Layer 3 logical IPs to Layer 2 physical MACs."
        },
        {
          titleEn: "Traceroute & TTL Expiration",
          titleAr: "آلية عمل Traceroute وانتهاء زمن الحياة (TTL)",
          contentEn: "Every IP header contains a Time to Live (TTL) field decremented by 1 at every router hop. When TTL reaches 0, the router drops the packet and sends back an ICMP Type 11 (Time Exceeded) message to the sender, allowing traceroute to map each intermediate router hop.",
          contentAr: "تحتوي كل حزمة على حقل TTL ينقص بمقدار 1 عند كل راوتر. عندما يصل إلى 0 يسقط الراوتر الحزمة ويرسل تنبيه ICMP Time Exceeded، وهو المبدأ الذي تعتمد عليه أداة tracert لرسم مسار القفزات.",
          keyTakeawayEn: "Traceroute discovers Layer 3 network path hops sequentially."
        }
      ],
      cliSteps: [
        {
          stepNum: 1,
          titleEn: "Verify Dynamic ARP Resolution",
          titleAr: "التحقق من حل العناوين عبر جدول ARP",
          targetDevice: "pc-sales-01",
          command: "arp -a",
          explanationEn: "Inspect the dynamically resolved gateway and neighbor hardware MAC addresses.",
          explanationAr: "معاينة عناوين MAC التي تم اكتشافها وحفظها في الذاكرة المؤقتة."
        },
        {
          stepNum: 2,
          titleEn: "Trace Network Path Toward Remote Host",
          titleAr: "تتبع مسار القفزات نحو جهاز بعيد",
          targetDevice: "pc-sales-01",
          command: "tracert 10.0.10.12",
          explanationEn: "Trace the intermediate Layer 3 router hops and round-trip latency to PC-Sales-02.",
          explanationAr: "تتبع قفزات المسار وزمن الاستجابة للوصول إلى الجهاز الهدف على الشبكة."
        }
      ],
      validationRules: [
        {
          id: "val-1-4-ping",
          descEn: "PC-Sales-01 must reach PC-Sales-02 across the trunked switch segment",
          descAr: "يجب أن تتمكن محطة المبيعات 1 من الوصول لمحطة المبيعات 2",
          checkType: "ping_reachability",
          srcDev: "pc-sales-01",
          targetIp: "10.0.10.12"
        }
      ],
      knowledgeCheck: [
        {
          questionEn: "What is the destination MAC address of an ARP Request packet?",
          questionAr: "ما هو عنوان MAC الوجهة لحزمة طلب ARP Request؟",
          optionsEn: ["00:00:00:00:00:00", "FF:FF:FF:FF:FF:FF", "127.0.0.1", "01:00:5E:00:00:01"],
          optionsAr: ["00:00:00:00:00:00", "FF:FF:FF:FF:FF:FF", "127.0.0.1", "01:00:5E:00:00:01"],
          correctIndex: 1,
          explanationEn: "ARP requests are broadcast to all hosts on the local Layer 2 broadcast domain using FF:FF:FF:FF:FF:FF.",
          explanationAr: "تُرسل طلبات ARP كبث عام لجميع الأجهزة في النطاق المحلي باستخدام العنوان الشامل FF:FF:FF:FF:FF:FF."
        },
        {
          questionEn: "Which ICMP message is returned to the source when an IPv4 packet's TTL counter drops to zero at a router?",
          questionAr: "ما هي رسالة ICMP التي يعيدها الراوتر للمرسل عندما ينخفض عداد TTL للحزمة إلى الصفر؟",
          optionsEn: ["Echo Reply", "Destination Host Unreachable", "Time Exceeded", "Redirect"],
          optionsAr: ["رد الصدى (Echo Reply)", "تعذر الوصول للمضيف", "انتهاء الوقت (Time Exceeded)", "إعادة التوجيه (Redirect)"],
          correctIndex: 2,
          explanationEn: "Routers discard packets with TTL=0 and return an ICMP Type 11 Code 0 (Time-to-Live Exceeded in Transit) notification.",
          explanationAr: "يسقط الراوتر الحزمة ويعيد إشعار ICMP Type 11 (Time Exceeded) وهو ما تستند عليه أدوات traceroute."
        },
        {
          questionEn: "What CLI command allows an engineer to clear corrupted or poisoned ARP entries on Windows?",
          questionAr: "ما هو الأمر الذي يتيح لمهندس الشبكات مسح جدول ARP في نظام ويندوز لتجديد العناوين؟",
          optionsEn: ["ipconfig /renew", "arp -d *", "netstat -r", "route delete"],
          optionsAr: ["ipconfig /renew", "arp -d *", "netstat -r", "route delete"],
          correctIndex: 1,
          explanationEn: "The 'arp -d *' command deletes all cached dynamic entries from the ARP table.",
          explanationAr: "الأمر 'arp -d *' يقوم بحذف ومسح جميع العناوين المسجلة ديناميكياً في جدول ARP."
        }
      ]
    },

    // =========================================================================
    // MONTH 2: CCNA SWITCHING, VLANS & TRUNKING
    // =========================================================================
    {
      id: "lesson-2-1",
      month: 2,
      week: 1,
      titleEn: "Enterprise Switch Architecture & MAC Table",
      titleAr: "معمارية محولات المؤسسات وجدول عناوين MAC",
      domain: "Switching",
      estimatedMinutes: 35,
      summaryEn: "Explore how Cisco Catalyst switches populate the CAM table, forward frames, and segment collision domains.",
      summaryAr: "فهم كيفية بناء محولات سيسكو لجدول CAM، تمرير الإطارات، وعزل نطاقات التصادم (Collision Domains).",
      presetTopologyKey: "vlan-trunk",
      concepts: [
        {
          titleEn: "Dynamic MAC Address Learning",
          titleAr: "التعلم التلقائي لعناوين MAC",
          contentEn: "When an Ethernet frame arrives on a switch port, the switch inspects its SOURCE MAC address. If the MAC is not in its Content Addressable Memory (CAM) table, it creates a new entry mapping that MAC to the arrival port and VLAN ID with a 300-second aging timer.",
          contentAr: "عند وصول إطار إيثرنت لأي منفذ، يفحص المحول عنوان المصدر (Source MAC). إن لم يكن موجوداً في جدول CAM، ينشئ قيداً جديداً يربطه بالمنفذ ورقم الـ VLAN مع مؤقت زمني 300 ثانية.",
          keyTakeawayEn: "Switches learn on Source MAC, forward on Destination MAC."
        },
        {
          titleEn: "Frame Forwarding Decisions: Filter, Flood, Forward",
          titleAr: "قرارات تمرير الإطارات: التصفية، الإغراق، والتمرير",
          contentEn: "If the destination MAC is in the CAM table for another port, the frame is forwarded unicast. If destination is on the same port, it is filtered (dropped). If destination is unknown or broadcast, the frame is flooded out all other active ports in the same VLAN.",
          contentAr: "إذا كان عنوان الوجهة معروفاً، يُمرر الإطار مباشرة للمنفذ المطلوب. إذا كان على نفس المنفذ، يُهمل (Filter). وإذا كان مجهولاً أو بثاً عاماً، يُغرق (Flood) عبر كافة المنافذ في نفس الـ VLAN.",
          keyTakeawayEn: "Unknown Unicast Flooding ensures delivery even before the destination responds."
        }
      ],
      cliSteps: [
        {
          stepNum: 1,
          titleEn: "Examine Switch Dynamic CAM Table",
          titleAr: "معاينة جدول عناوين MAC في المحول",
          targetDevice: "sw-dist-01",
          command: "show mac address-table",
          explanationEn: "Inspect the learned MAC addresses mapped to their respective switchports and VLANs.",
          explanationAr: "عرض عناوين MAC المكتشفة وأرقام المنافذ والـ VLANs المرتبطة بها في ذاكرة المحول."
        },
        {
          stepNum: 2,
          titleEn: "Inspect Switch Interface Status",
          titleAr: "التحقق من حالة وسرعة منافذ المحول",
          targetDevice: "sw-dist-01",
          command: "show ip interface brief",
          explanationEn: "Verify that access ports FastEthernet0/1, 0/2 and trunk port Gi0/1 are in up/up status.",
          explanationAr: "التأكد من أن منافذ التوصيل والمنافذ الجذعية في حالة تشغيل كاملة Up/Up."
        }
      ],
      validationRules: [
        {
          id: "val-2-1-mac",
          descEn: "Switch must have populated MAC addresses in its table",
          descAr: "يجب أن يحتوي جدول المحول على عناوين MAC مكتشفة",
          checkType: "switch_mac_table_populated",
          deviceId: "sw-dist-01"
        }
      ],
      knowledgeCheck: [
        {
          questionEn: "What piece of information in an incoming Ethernet frame does a switch use to populate its MAC address table?",
          questionAr: "ما المعلومة الموجودة في إطار الإيثرنت الوارد التي يعتمد عليها المحول لبناء جدول MAC؟",
          optionsEn: ["Destination IP address", "Destination MAC address", "Source MAC address", "Source IP address"],
          optionsAr: ["عنوان IP الوجهة", "عنوان MAC الوجهة", "عنوان MAC المصدر (Source MAC)", "عنوان IP المصدر"],
          correctIndex: 2,
          explanationEn: "Switches dynamically learn the location of devices by recording the Source MAC address of incoming frames.",
          explanationAr: "يتعلم المحول مواقع الأجهزة بدقة من خلال تسجيل عنوان MAC المصدر للإطارات القادمة عبر منافذه."
        },
        {
          questionEn: "What action does a switch take when it receives a frame with an Unknown Unicast destination MAC?",
          questionAr: "ما الإجراء الذي يتخذه المحول عند استلام إطار يحتوي على عنوان MAC وجهة غير موجود في جدوله؟",
          optionsEn: ["Drops the frame immediately", "Floods the frame out all ports in the same VLAN except the ingress port", "Sends an ICMP Host Unreachable", "Forwards the frame to the default gateway"],
          optionsAr: ["يسقط الإطار فوراً", "يُغرق الإطار عبر كافة منافذ نفس الـ VLAN باستثناء منفذ الدخول", "يرسل إشعار ICMP بتعذر الوصول", "يمرره لبوابة العبور الافتراضية"],
          correctIndex: 1,
          explanationEn: "Unknown unicast frames are flooded out all active ports in the member VLAN except the port the frame arrived on.",
          explanationAr: "يقوم المحول بإغراق الإطار المجهول عبر كافة المنافذ المشتركة في نفس الـ VLAN عدا منفذ الدخول لضمان وصوله."
        },
        {
          questionEn: "What is the default aging timer for dynamic MAC address entries on Cisco Catalyst switches?",
          questionAr: "ما هو الوقت الافتراضي لصلاحية القيد في جدول MAC قبل حذفه تلقائياً (Aging Timer) في محولات سيسكو؟",
          optionsEn: ["60 seconds", "300 seconds (5 minutes)", "3600 seconds (1 hour)", "Infinite"],
          optionsAr: ["60 ثانية", "300 ثانية (5 دقائق)", "3600 ثانية (ساعة)", "بلا نهاية"],
          correctIndex: 1,
          explanationEn: "Cisco Catalyst switches keep dynamic MAC entries for 300 seconds (5 minutes) of inactivity before purging.",
          explanationAr: "تحتفظ محولات سيسكو بالقيود الديناميكية لمدة 300 ثانية (5 دقائق) من الخمول قبل حذفها من الذاكرة."
        }
      ]
    },

    {
      id: "lesson-2-2",
      month: 2,
      week: 2,
      titleEn: "802.1Q VLAN Segmentation & Access Ports",
      titleAr: "تقسيم شبكات VLAN الافتراضية ومنافذ الوصول",
      domain: "Switching",
      estimatedMinutes: 40,
      summaryEn: "Segment physical switches into isolated logical broadcast domains and assign access switchports.",
      summaryAr: "تقسيم المحول الفيزيائي إلى نطاقات بث منطقية معزولة وتعيين منافذ الوصول (Access Ports).",
      presetTopologyKey: "vlan-trunk",
      concepts: [
        {
          titleEn: "VLAN Broadcast Isolation",
          titleAr: "عزل نطاقات البث عبر VLANs",
          contentEn: "A Virtual Local Area Network (VLAN) creates isolated Layer 2 broadcast domains within a physical switch. Devices in different VLANs cannot communicate at Layer 2 even if connected to the same switch—they require an intermediary Layer 3 router or multilayer switch.",
          contentAr: "تنشئ شبكات الـ VLAN نطاقات بث منطقية معزولة داخل نفس المحول. لا يمكن للأجهزة في شبكات VLAN مختلفة التواصل على الطبقة الثانية حتى لو كانت متصلة بنفس المحول، بل تتطلب وجود راوتر في الطبقة الثالثة.",
          keyTakeawayEn: "1 VLAN = 1 Logical Broadcast Domain = 1 Subnet."
        },
        {
          titleEn: "Switchport Access Mode Configuration",
          titleAr: "ضبط منافذ الوصول (Switchport Mode Access)",
          contentEn: "An access port belongs to exactly one untagged VLAN, typically connecting end-user workstations, printers, or servers. Access ports automatically strip the internal 802.1Q tag before transmitting frames to the end station.",
          contentAr: "ينتمي منفذ الوصول (Access Port) لشبكة VLAN واحدة فقط بدون وسوم، ويُستخدم لربط الأجهزة الطرفية كالكمبيوترات والطابعات مع تجريد وسم 802.1Q قبل إرسال الإطار للجهاز.",
          keyTakeawayEn: "End devices never see 802.1Q tags; the switch manages tags internally."
        }
      ],
      cliSteps: [
        {
          stepNum: 1,
          titleEn: "Inspect Existing VLAN Allocations",
          titleAr: "معاينة شبكات الـ VLAN الحالية على المحول",
          targetDevice: "sw-dist-01",
          command: "show vlan brief",
          explanationEn: "Verify that VLAN 10 (Sales) and VLAN 20 (Engineering) are active with ports assigned.",
          explanationAr: "التأكد من وجود وتفعيل VLAN 10 للمبيعات و VLAN 20 للهندسة والمنافذ المسندة إليهما."
        },
        {
          stepNum: 2,
          titleEn: "Test Cross-VLAN Isolation",
          titleAr: "اختبار العزل التام بين شبكات VLAN المختلفة",
          targetDevice: "pc-sales-01",
          command: "ping 10.0.20.21",
          explanationEn: "Confirm that PC-Sales-01 (VLAN 10) cannot reach PC-Eng-01 (VLAN 20) over pure Layer 2 without routing.",
          explanationAr: "التأكد من فشل الاتصال المباشر بين جهاز المبيعات وجهاز الهندسة لكونهما في نطاقي VLAN معزولين."
        }
      ],
      validationRules: [
        {
          id: "val-2-2-vlans",
          descEn: "Switch must have VLAN 10 and VLAN 20 configured",
          descAr: "يجب أن يحتوي المحول على VLAN 10 و VLAN 20",
          checkType: "switch_vlans_exist",
          deviceId: "sw-dist-01"
        }
      ],
      knowledgeCheck: [
        {
          questionEn: "Why is a Layer 3 routing device required for communication between two hosts on the same physical switch in different VLANs?",
          questionAr: "لماذا يلزم وجود جهاز توجيه L3 لتمكين التواصل بين جهازين متصلين بنفس المحول الفيزيائي لكن في VLANs مختلفة؟",
          optionsEn: ["Because switches disable ports automatically", "Because each VLAN represents an isolated Layer 2 broadcast domain", "Because cables cannot handle multiple frequencies", "Because end devices refuse packets without public IPs"],
          optionsAr: ["لأن المحولات تعطل المنافذ تلقائياً", "لأن كل VLAN تمثل نطاق بث L2 معزولاً ومستقلاً تماماً", "لأن الكابلات لا تحتمل ترددات متعددة", "لأن الأجهزة ترفض الحزم غير العامة"],
          correctIndex: 1,
          explanationEn: "Each VLAN creates an independent Layer 2 boundary. Traffic between different broadcast domains requires Layer 3 IP routing.",
          explanationAr: "كل VLAN تشكل نطاق بث مستقل على الطبقة الثانية، ولا يمكن العبور بين نطاقات البث إلا عبر التوجيه في الطبقة الثالثة."
        },
        {
          questionEn: "What is the standard command in Cisco IOS to assign an interface to VLAN 10?",
          questionAr: "ما هو الأمر القياسي في سيسكو لإسناد منفذ معين إلى VLAN 10؟",
          optionsEn: ["switchport vlan 10", "switchport access vlan 10", "vlan 10 enable", "ip vlan 10"],
          optionsAr: ["switchport vlan 10", "switchport access vlan 10", "vlan 10 enable", "ip vlan 10"],
          correctIndex: 1,
          explanationEn: "The command 'switchport access vlan 10' sets the port membership to VLAN 10 in access mode.",
          explanationAr: "الأمر 'switchport access vlan 10' يحدد انتماء المنفذ لـ VLAN 10 في وضعية الوصول."
        },
        {
          questionEn: "Which default VLAN exists on all Cisco Catalyst switches and cannot be deleted or renamed?",
          questionAr: "ما هي الـ VLAN الافتراضية الموجودة في كافة محولات سيسكو والتي لا يمكن حذفها أو إعادة تسميتها؟",
          optionsEn: ["VLAN 0", "VLAN 1", "VLAN 100", "VLAN 999"],
          optionsAr: ["VLAN 0", "VLAN 1", "VLAN 100", "VLAN 999"],
          correctIndex: 1,
          explanationEn: "VLAN 1 is the default management VLAN on all Cisco switches and cannot be removed.",
          explanationAr: "الـ VLAN 1 هي الشبكة الافتراضية لكافة المنافذ وإدارة المحول ولا يمكن حذفها نهائياً."
        }
      ]
    },

    {
      id: "lesson-2-3",
      month: 2,
      week: 3,
      titleEn: "Inter-Switch Trunking & 802.1Q Tagging",
      titleAr: "الروابط الجذعية (Trunks) ووسوم 802.1Q بين المحولات",
      domain: "Switching",
      estimatedMinutes: 40,
      summaryEn: "Transport multiple VLANs across a single physical inter-switch uplink using IEEE 802.1Q encapsulation.",
      summaryAr: "نقل شبكات VLAN متعددة عبر كابل فيزيائي واحد بين المحولات باستخدام بروتوكول الوسم IEEE 802.1Q.",
      presetTopologyKey: "vlan-trunk",
      concepts: [
        {
          titleEn: "IEEE 802.1Q Tag Structure",
          titleAr: "بنية وسم الإطار IEEE 802.1Q",
          contentEn: "When a frame traverses an inter-switch trunk, the switch inserts a 4-byte 802.1Q tag into the original Ethernet frame header. This tag contains a 12-bit VLAN Identifier (VID), allowing up to 4094 distinct VLANs to share one physical trunk link without cross-talk.",
          contentAr: "عند عبور الإطار لرابط جذعي، يضيف المحول وسماً من 4 بايتات يسمى وسم 802.1Q، يحتوي على معرف VLAN ID من 12 بت، مما يتيح نقل حتى 4094 شبكة VLAN مختلفة عبر نفس الكابل دون أي تداخل.",
          keyTakeawayEn: "Trunks multiplex multiple VLANs over a single physical link."
        },
        {
          titleEn: "The Native VLAN Concept",
          titleAr: "مفهوم الشبكة الأصلية (Native VLAN)",
          contentEn: "Frames belonging to the Native VLAN (default: VLAN 1) are transmitted across 802.1Q trunks UNTAGGED for backwards compatibility with legacy devices. Mismatched native VLANs across a trunk link trigger CDP warnings and cross-VLAN traffic leakage vulnerabilities.",
          contentAr: "الإطارات التابعة للـ Native VLAN (الافتراضية: VLAN 1) تُرسل عبر الجذع بدون وسم لتوافق الأجهزة القديمة. عدم تطابق الـ Native VLAN بين طرفي الجذع يؤدي لتسريب البيانات وظهور تحذيرات بروتوكول CDP.",
          keyTakeawayEn: "Security Best Practice: Change Native VLAN to an unused ID (e.g. VLAN 999) on all trunks."
        }
      ],
      cliSteps: [
        {
          stepNum: 1,
          titleEn: "Inspect Inter-Switch Trunk Link",
          titleAr: "فحص حالة الرابط الجذعي بين المحولين",
          targetDevice: "sw-dist-01",
          command: "show interfaces trunk",
          explanationEn: "Verify that port Gi0/1 is actively trunking 802.1Q with allowed VLANs 10 and 20.",
          explanationAr: "التأكد من تشغيل منفذ Gi0/1 ببروتوكول 802.1Q والسماح بمرور الـ VLANs 10 و 20."
        },
        {
          stepNum: 2,
          titleEn: "Verify End-to-End Inter-Switch Transit",
          titleAr: "اختبار انتقال البيانات عبر الرابط الجذعي",
          targetDevice: "pc-sales-01",
          command: "ping 10.0.10.12",
          explanationEn: "Verify that PC-Sales-01 on Switch 1 can successfully communicate with PC-Sales-02 on Switch 2 via the 802.1Q trunk.",
          explanationAr: "إرسال اختبار بينج بين جهازي المبيعات على محولين مختلفين للتحقق من عبور الحزم عبر الجذع."
        }
      ],
      validationRules: [
        {
          id: "val-2-3-trunk",
          descEn: "Trunk link between SW-DIST-01 and SW-ACCESS-02 must be operational",
          descAr: "يجب أن يعمل الرابط الجذعي بين المحولين بنجاح",
          checkType: "ping_reachability",
          srcDev: "pc-sales-01",
          targetIp: "10.0.10.12"
        }
      ],
      knowledgeCheck: [
        {
          questionEn: "What is the size of the IEEE 802.1Q tag inserted into an Ethernet frame header on a trunk link?",
          questionAr: "ما هو حجم وسم IEEE 802.1Q الذي يضاف لترويسة إطار الإيثرنت عند عبور الرابط الجذعي؟",
          optionsEn: ["2 bytes", "4 bytes", "8 bytes", "16 bytes"],
          optionsAr: ["2 بايت", "4 بايت", "8 بايت", "16 بايت"],
          correctIndex: 1,
          explanationEn: "An 802.1Q tag adds exactly 4 bytes (32 bits), including TPID 0x8100 and the 12-bit VLAN ID.",
          explanationAr: "يضيف وسم 802.1Q بالضبط 4 بايتات (32 بت) تحتوي على معرف النوع وحقل VLAN ID المكون من 12 بت."
        },
        {
          questionEn: "How are frames belonging to the configured Native VLAN transmitted across an 802.1Q trunk link?",
          questionAr: "كيف يتم إرسال الإطارات التابعة للـ Native VLAN عبر الرابط الجذعي 802.1Q؟",
          optionsEn: ["Encrypted with AES", "Untagged without any 802.1Q header", "Tagged with VLAN ID 0", "Dropped automatically"],
          optionsAr: ["مشفرة بتقنية AES", "بدون وسم (Untagged) خالية من ترويسة 802.1Q", "موسومة برقم 0", "تُسقط تلقائياً"],
          correctIndex: 1,
          explanationEn: "By default, frames on the Native VLAN traverse 802.1Q trunks without any tagging.",
          explanationAr: "بشكل قياسي، تعبر حزم الـ Native VLAN الرابط الجذعي بدون إضافة أي وسم إضافي."
        },
        {
          questionEn: "Which Cisco IOS command restricts trunk Gi0/1 to carry only VLANs 10 and 20?",
          questionAr: "ما هو أمر سيسكو الذي يقصر مرور البيانات عبر الجذع Gi0/1 على VLAN 10 و 20 فقط؟",
          optionsEn: [
            "switchport trunk allow 10 20",
            "switchport trunk allowed vlan 10,20",
            "vlan trunk 10,20 permit",
            "trunk vlan-list 10 20"
          ],
          optionsAr: [
            "switchport trunk allow 10 20",
            "switchport trunk allowed vlan 10,20",
            "vlan trunk 10,20 permit",
            "trunk vlan-list 10 20"
          ],
          correctIndex: 1,
          explanationEn: "The command 'switchport trunk allowed vlan 10,20' restricts trunk transit to only the specified VLAN IDs.",
          explanationAr: "الأمر 'switchport trunk allowed vlan 10,20' يمنع مرور أي شبكة أخرى ويفسح المجال لهاتين الشبكتين فقط."
        }
      ]
    },

    {
      id: "lesson-2-4",
      month: 2,
      week: 4,
      titleEn: "802.1w Rapid Spanning Tree Protocol (RSTP)",
      titleAr: "بروتوكول الشجرة الممتدة السريعة 802.1w (RSTP)",
      domain: "Switching",
      estimatedMinutes: 45,
      summaryEn: "Prevent catastrophic broadcast loops and MAC thrashing using Rapid Spanning Tree Bridge Protocol Data Units (BPDUs).",
      summaryAr: "منع عواصف البث الكارثية وحلقات التكرار في الشبكة باستخدام بروتوكول RSTP وحزم BPDU.",
      presetTopologyKey: "vlan-trunk",
      concepts: [
        {
          titleEn: "The Layer 2 Loop Dilemma",
          titleAr: "معضلة الحلقات التكرارية في الطبقة الثانية",
          contentEn: "Ethernet frames have no TTL field. If redundant physical links exist between switches without spanning tree, broadcast frames (like ARP requests) loop infinitely, multiplying exponentially into a Broadcast Storm that completely saturates switch CPU and crashes the network in seconds.",
          contentAr: "لا تحتوي إطارات الإيثرنت على حقل TTL. في حال وجود روابط احتياطية مكررة بين المحولات دون وجود بروتوكول STP، فإن حزم البث العام تدور في حلقات لا نهائية مسببة عاصفة بث (Broadcast Storm) تشل الشبكة بالكامل في ثوانٍ.",
          keyTakeawayEn: "STP blocks redundant paths logically while preserving physical redundancy."
        },
        {
          titleEn: "Root Election & Port Roles",
          titleAr: "انتخاب جسر الجذر وأدوار المنافذ في RSTP",
          contentEn: "Switches exchange Bridge Protocol Data Units (BPDUs). The switch with the lowest Bridge ID (Priority + MAC) becomes Root Bridge. Non-root switches designate Root Ports (RP) facing the root, Designated Ports (DP) forwarding per segment, and Alternate Ports (AP) kept in DISCARDING state to break loops.",
          contentAr: "تتبادل المحولات حزم BPDU. المحول صاحب أقل Bridge ID (الأولوية + الماك) يُنتخب كجسر الجذر (Root Bridge)، وتُحدد المنافذ إلى: منفذ جذر (RP)، منفذ معين (DP)، ومنفذ بديل (AP) يوضع في حالة حجب (DISCARDING) لمنع الدوران.",
          keyTakeawayEn: "RSTP (802.1w) converges in under 1 second compared to classic STP's 50 seconds."
        }
      ],
      cliSteps: [
        {
          stepNum: 1,
          titleEn: "Inspect Spanning Tree Topology & Root Status",
          titleAr: "فحص حالة الشجرة الممتدة وتحديد جسر الجذر",
          targetDevice: "sw-dist-01",
          command: "show spanning-tree",
          explanationEn: "Examine the Root Bridge ID, local Bridge ID, and the port roles (RP, DP, AP) and states (FWD, BLK).",
          explanationAr: "معاينة معرف جسر الجذر والمنافذ العاملة والمنافذ المحجوبة لمنع الحلقات التكرارية."
        },
        {
          stepNum: 2,
          titleEn: "Verify Interface Spanning Tree Details",
          titleAr: "التحقق من تفاصيل المنفذ في الشجرة الممتدة",
          targetDevice: "sw-dist-01",
          command: "show spanning-tree detail",
          explanationEn: "Inspect BPDU transmission statistics and port convergence timers.",
          explanationAr: "معاينة إحصائيات إرسال حزم BPDU ومؤقتات تقارب المنافذ."
        }
      ],
      validationRules: [
        {
          id: "val-2-4-stp",
          descEn: "Switch must run Spanning Tree without loop errors",
          descAr: "يجب أن يعمل بروتوكول Spanning Tree بدون حلقات",
          checkType: "stp_active",
          deviceId: "sw-dist-01"
        }
      ],
      knowledgeCheck: [
        {
          questionEn: "Why do redundant Layer 2 links cause broadcast storms, whereas redundant Layer 3 links do not?",
          questionAr: "لماذا تسبب الروابط المكررة في الطبقة الثانية عواصف بث بينما لا تسببها روابط الطبقة الثالثة؟",
          optionsEn: ["Layer 2 cables carry higher voltage", "Ethernet frames have no TTL (Time to Live) field to kill looping packets", "Switches run slower processors than routers", "IPv4 addresses automatically expire"],
          optionsAr: ["كابلات L2 تحمل جهداً أعلى", "إطارات الإيثرنت لا تملك حقل زمن حياة (TTL) ينهي الحزم التائهة", "المحولات أبطأ من الراوترات", "عناوين IPv4 تنتهي تلقائياً"],
          correctIndex: 1,
          explanationEn: "Because Ethernet frames lack a TTL field, looped broadcast frames circulate indefinitely until a link is physically or logically severed.",
          explanationAr: "غياب حقل TTL في إطار الإيثرنت يجعل الحلقات تدور إلى ما لا نهاية مسببة انهيار الشبكة ما لم يتدخل بروتوكول STP."
        },
        {
          questionEn: "Which parameter is evaluated first during the election of the Spanning Tree Root Bridge?",
          questionAr: "ما هو المعيار الأول الذي يُقارن بين المحولات لانتخاب جسر الجذر (Root Bridge)؟",
          optionsEn: ["Highest MAC address", "Lowest Bridge Priority", "Number of active ports", "Highest port speed"],
          optionsAr: ["أعلى عنوان MAC", "أقل أولوية جسر (Lowest Bridge Priority)", "عدد المنافذ النشطة", "أعلى سرعة للمنافذ"],
          correctIndex: 1,
          explanationEn: "The switch with the lowest Bridge Priority (default: 32768) is elected Root Bridge. Ties are broken by lowest MAC address.",
          explanationAr: "المحول صاحب أقل أولوية جسر (الافتراضية 32768) يُنتخب كجذر، وعند التساوي يُرجح صاحب أقل عنوان MAC."
        },
        {
          questionEn: "What state does an 802.1w Rapid Spanning Tree Alternate Port (AP) remain in while standing by for a primary link failure?",
          questionAr: "في أي حالة يظل المنفذ البديل (Alternate Port) في بروتوكول RSTP أثناء ترقب حدوث عطل في الرابط الأساسي؟",
          optionsEn: ["Forwarding", "Learning", "Discarding", "Listening"],
          optionsAr: ["التمرير (Forwarding)", "التعلم (Learning)", "الإهمال/الحجب (Discarding)", "الإنصات (Listening)"],
          correctIndex: 2,
          explanationEn: "In RSTP, blocked/alternate ports reside in DISCARDING state, instantly transitioning to Forwarding if the root port fails.",
          explanationAr: "في بروتوكول RSTP، يظل المنفذ البديل في حالة Discarding لمنع الحلقات، ويتحول فوراً للتمرير عند انقطاع الرابط الرئيسي."
        }
      ]
    },

    // =========================================================================
    // MONTH 3: ENTERPRISE ROUTING, OSPF & PERIMETER SECURITY
    // =========================================================================
    {
      id: "lesson-3-1",
      month: 3,
      week: 1,
      titleEn: "Static Routing & Default Gateways",
      titleAr: "التوجيه الثابت (Static Routing) والبوابات الافتراضية",
      domain: "Routing",
      estimatedMinutes: 35,
      summaryEn: "Configure IPv4 static route statements and default routes (0.0.0.0/0) to direct enterprise outbound traffic.",
      summaryAr: "ضبط أوامر التوجيه الثابت والمسارات الافتراضية (0.0.0.0/0) لتوجيه حركة البيانات المؤسسية نحو الوجهات البعيدة.",
      presetTopologyKey: "roas",
      concepts: [
        {
          titleEn: "Routing Table Decision Logic",
          titleAr: "منطق اتخاذ القرار في جدول التوجيه",
          contentEn: "A router looks up the destination IP of every incoming packet against its Routing Table using the Longest Prefix Match (LPM) rule. The most specific prefix (e.g. /28 over /24) always wins, regardless of routing protocol or administrative distance.",
          contentAr: "يفحص الراوتر عنوان الوجهة لكل حزمة ويقارنه بجدول التوجيه وفق قاعدة التطابق الأطول للبادئة (Longest Prefix Match). المسار الأكثر تحديداً (مثلاً /28 مقابل /24) هو الذي يختاره الراوتر دائماً.",
          keyTakeawayEn: "LPM (Longest Prefix Match) is the foundational rule of IP forwarding."
        },
        {
          titleEn: "The Default Route of Last Resort (0.0.0.0/0)",
          titleAr: "المسار الافتراضي للملاذ الأخير (0.0.0.0/0)",
          contentEn: "Enterprise border routers cannot store the entire global Internet routing table. A default static route 'ip route 0.0.0.0 0.0.0.0 <next-hop>' matches any packet not covered by a more specific route, forwarding unknown traffic toward the upstream ISP.",
          contentAr: "لا يمكن لراوتر الشركة تخزين ملايين مسارات الإنترنت. لذا يُضبط المسار الافتراضي 0.0.0.0 0.0.0.0 لتوجيه أي حزمة لا تنتمي للشبكات المحلية نحو مزود خدمة الإنترنت (ISP).",
          keyTakeawayEn: "Administrative Distance of Static Route = 1 (highly trusted)."
        }
      ],
      cliSteps: [
        {
          stepNum: 1,
          titleEn: "Inspect Router Active Routing Table",
          titleAr: "معاينة جدول التوجيه النشط في الراوتر",
          targetDevice: "rtr-core-01",
          command: "show ip route",
          explanationEn: "Examine directly connected (C) subnets and static (S) routes configured on RTR-CORE-01.",
          explanationAr: "معاينة الشبكات المتصلة مباشرة والمسارات الثابتة في جدول التوجيه."
        },
        {
          stepNum: 2,
          titleEn: "Verify Reachability via Configured Gateway",
          titleAr: "التحقق من الوصول عبر البوابة المضبوطة",
          targetDevice: "rtr-core-01",
          command: "ping 10.0.1.254",
          explanationEn: "Test end-to-end ICMP connectivity through the configured gateway route.",
          explanationAr: "اختبار اتصال ICMP عبر مسار البوابة الافتراضية المضبوط."
        }
      ],
      validationRules: [
        {
          id: "val-3-1-routes",
          descEn: "Router must have active routing table populated",
          descAr: "يجب أن يحتوي الراوتر على جدول توجيه فعال",
          checkType: "router_has_routes",
          deviceId: "rtr-core-01"
        }
      ],
      knowledgeCheck: [
        {
          questionEn: "What is the Administrative Distance (AD) of a directly configured static route in Cisco IOS?",
          questionAr: "ما هي المسافة الإدارية (Administrative Distance) للمسار الثابت في راوترات سيسكو؟",
          optionsEn: ["0", "1", "90", "110"],
          optionsAr: ["0", "1", "90", "110"],
          correctIndex: 1,
          explanationEn: "A static route has an Administrative Distance of 1, making it more trusted than dynamic protocols like OSPF (110) or EIGRP (90).",
          explanationAr: "المسار الثابت يملك مسافة إدارية AD = 1، وهو أكثر موثوقية من بروتوكولات التوجيه الديناميكية كالـ OSPF (110)."
        },
        {
          questionEn: "Which routing rule dictates which path a router selects when multiple routes match a destination IP?",
          questionAr: "أي قاعدة ترجيح يعتمدها الراوتر لاختيار المسار الفائز عندما يتطابق أكثر من مسار مع عنوان الوجهة؟",
          optionsEn: ["Lowest Metric wins", "Longest Prefix Match (LPM) wins", "First route added wins", "Route with lowest IP wins"],
          optionsAr: ["أقل تكلفة تفوز", "أطول تطابق للبادئة (Longest Prefix Match) يفوز دائماً", "المسار الأقدم يفوز", "المسار صاحب أقل IP يفوز"],
          correctIndex: 1,
          explanationEn: "Longest Prefix Match takes absolute precedence: a /28 route is always chosen over a /24 route for matching destinations.",
          explanationAr: "قاعدة أطول تطابق للبادئة LPM تملك الأولوية المطلقة: مسار /28 يُفضل دائماً على مسار /24 بغض النظر عن البروتوكول."
        },
        {
          questionEn: "What is the purpose of configuring 'ip route 0.0.0.0 0.0.0.0 203.0.113.1' on an enterprise edge router?",
          questionAr: "ما هو الغرض من ضبط الأمر 'ip route 0.0.0.0 0.0.0.0 203.0.113.1' على راوتر حافة الشبكة؟",
          optionsEn: ["Blocks all Internet traffic", "Establishes a default route forwarding all non-local traffic to the ISP", "Enables OSPF routing", "Configures DHCP server"],
          optionsAr: ["حجب كافة اتصالات الإنترنت", "إنشاء مسار افتراضي يوجه أي حركة بيانات غير محلية نحو مزود الإنترنت ISP", "تفعيل بروتوكول OSPF", "ضبط خادم DHCP"],
          correctIndex: 1,
          explanationEn: "The 0.0.0.0/0 route acts as the gateway of last resort, forwarding all unmatched destination traffic to the ISP hop.",
          explanationAr: "المسار 0.0.0.0/0 يمثل بوابة الملاذ الأخير لتوجيه كافة الحزم غير المعرفة محلياً نحو مزود الخدمة."
        }
      ]
    },

    {
      id: "lesson-3-2",
      month: 3,
      week: 2,
      titleEn: "Router-on-a-Stick (ROAS) Inter-VLAN Routing",
      titleAr: "التوجيه بين شبكات VLAN عبر الراوتر ذو العصا (ROAS)",
      domain: "Routing",
      estimatedMinutes: 40,
      summaryEn: "Connect multiple isolated VLANs using subinterfaces and 802.1Q dot1q encapsulation on a single router link.",
      summaryAr: "ربط شبكات VLAN المعزولة ببعضها باستخدام الواجهات الفرعية وترميز 802.1Q عبر كابل واحد للراوتر.",
      presetTopologyKey: "roas",
      concepts: [
        {
          titleEn: "The Router-on-a-Stick Concept",
          titleAr: "مفهوم الراوتر ذو العصا (Router-on-a-Stick)",
          contentEn: "Rather than dedicating a separate physical router interface for every VLAN, Router-on-a-Stick multiplexes multiple logical subinterfaces (e.g. Gi0/0.10, Gi0/0.20) onto a single physical link connected to a switch trunk. Each subinterface acts as the default gateway for its respective VLAN.",
          contentAr: "بدلاً من تخصيص كابل ومنفذ فيزيائي مستقل لكل VLAN، تستخدم تقنية ROAS واجهات فرعية منطقية (مثل Gi0/0.10 و Gi0/0.20) عبر كابل جذعي واحد متصل بالمحول، حيث تمثل كل واجهة فرعية بوابة العبور الافتراضية لتلك الشبكة.",
          keyTakeawayEn: "Each subinterface requires encapsulation dot1Q <vlan-id> and an IP address."
        },
        {
          titleEn: "802.1Q Tagging Across the Trunk Link",
          titleAr: "إضافة علامات 802.1Q عبر الرابط الجذعي",
          contentEn: "When traffic leaves a switch trunk towards the router, each Ethernet frame contains an 802.1Q tag indicating its VLAN ID. The router's corresponding subinterface strips the tag, inspects the Layer 3 IP header, re-encapsulates the packet with the destination VLAN's 802.1Q tag, and forwards it back down the trunk.",
          contentAr: "عندما تخرج الحزم من منفذ الجذع (Trunk) بالمحول نحو الراوتر، يحمل كل إطار علامة 802.1Q تحدد رقم الـ VLAN. تستقبل الواجهة الفرعية المناسبة الإطار وتزيل العلامة ثم توجه الحزمة بإضافة علامة الـ VLAN الهدف لتعود عبر نفس الرابط الجذعي.",
          keyTakeawayEn: "Trunk link carries tagged traffic; the router routes between subnets at Layer 3."
        }
      ],
      cliSteps: [
        {
          stepNum: 1,
          titleEn: "Inspect Subinterfaces and 802.1Q Encapsulation",
          titleAr: "معاينة الواجهات الفرعية وترميز 802.1Q في الراوتر",
          targetDevice: "rtr-core-01",
          command: "show ip interface brief",
          explanationEn: "Verify that subinterfaces Gi0/0.10 (192.168.10.1) and Gi0/0.20 (192.168.20.1) are active.",
          explanationAr: "التحقق من عمل الواجهات الفرعية Gi0/0.10 و Gi0/0.20 كبوابات عبور لشبكتي HR و Finance."
        },
        {
          stepNum: 2,
          titleEn: "Test Routed Cross-VLAN Transit",
          titleAr: "اختبار التوجيه الفعلي بين شبكتي VLAN مختلفتين",
          targetDevice: "pc-hr",
          command: "ping 192.168.20.50",
          explanationEn: "Test inter-VLAN ping from PC-HR (VLAN 10) to PC-Finance (VLAN 20) routed through RTR-CORE-01.",
          explanationAr: "إرسال اختبار بينج من جهاز الـ HR إلى جهاز الـ Finance للتحقق من نجاح التوجيه عبر الراوتر."
        }
      ],
      validationRules: [
        {
          id: "val-3-2-roas",
          descEn: "PC-HR must reach PC-Finance across routed subinterfaces",
          descAr: "يجب أن يتمكن جهاز HR من الوصول لجهاز Finance عبر الراوتر",
          checkType: "ping_reachability",
          srcDev: "pc-hr",
          targetIp: "192.168.20.50"
        }
      ],
      knowledgeCheck: [
        {
          questionEn: "What must be configured on a router subinterface BEFORE assigning an IP address in Router-on-a-Stick?",
          questionAr: "ما الأمر الذي يجب كتابته في الواجهة الفرعية للراوتر قبل إسناد عنوان IP في بيئة ROAS؟",
          optionsEn: ["ip routing", "encapsulation dot1Q <vlan-id>", "no shutdown", "switchport mode trunk"],
          optionsAr: ["ip routing", "encapsulation dot1Q <vlan-id>", "no shutdown", "switchport mode trunk"],
          correctIndex: 1,
          explanationEn: "Cisco IOS requires the encapsulation dot1Q command to define which VLAN tag the subinterface handles before assigning an IP.",
          explanationAr: "يشترط نظام سيسكو تحديد رقم الـ VLAN عبر الأمر encapsulation dot1Q أولاً قبل السماح بإدخال الـ IP."
        },
        {
          questionEn: "What switchport configuration is required on the switch port connected to the router in a ROAS topology?",
          questionAr: "ما هو نوع المنفذ المطلوب في المحول المتصل بالراوتر في معمارية ROAS؟",
          optionsEn: ["Access Port", "Trunk Port (802.1Q)", "SPAN Monitor Port", "Dynamic Desirable only"],
          optionsAr: ["منفذ وصول (Access)", "منفذ جذعي (Trunk Port 802.1Q)", "منفذ مراقبة SPAN", "Dynamic Desirable فقط"],
          correctIndex: 1,
          explanationEn: "The switch port connecting to the router must be configured as a trunk port to carry tagged frames for all subinterfaces.",
          explanationAr: "يجب أن يكون منفذ المحول المتصل بالراوتر جذعياً (Trunk) لنقل وسوم كافة شبكات الـ VLAN للراوتر."
        },
        {
          questionEn: "What acts as the default gateway for workstations in VLAN 10 in a ROAS deployment?",
          questionAr: "ما الذي يمثل بوابة العبور الافتراضية لأجهزة الـ VLAN 10 في معمارية ROAS؟",
          optionsEn: ["The switch management IP", "The router subinterface IP configured for VLAN 10", "The DNS server", "The ISP gateway"],
          optionsAr: ["عنوان إدارة المحول", "عنوان IP الخاص بالواجهة الفرعية للراوتر في VLAN 10", "خادم DNS", "بوابة مزود الخدمة"],
          correctIndex: 1,
          explanationEn: "The subinterface configured with 'encapsulation dot1Q 10' serves as the default gateway IP for all hosts in VLAN 10.",
          explanationAr: "الواجهة الفرعية المضبوطة لـ VLAN 10 هي البوابة الافتراضية التي يوجه إليها كل جهاز حزمه الخارجة."
        }
      ]
    },

    {
      id: "lesson-3-3",
      month: 3,
      week: 3,
      titleEn: "Multi-Area OSPF Dynamic Routing",
      titleAr: "التوجيه الديناميكي المتقدم بروتوكول OSPF",
      domain: "Routing",
      estimatedMinutes: 45,
      summaryEn: "Build enterprise link-state routing using OSPF Dijkstra's Shortest Path First (SPF) and Area 0 backbone.",
      summaryAr: "بناء التوجيه الديناميكي بحالة الروابط OSPF باستخدام خوارزمية ديكسترا والمنطقة الرئيسية Area 0.",
      presetTopologyKey: "ospf",
      concepts: [
        {
          titleEn: "Link-State Routing & Dijkstra SPF Algorithm",
          titleAr: "توجيه حالة الروابط وخوارزمية ديكسترا (Dijkstra SPF)",
          contentEn: "Unlike distance-vector protocols, OSPF routers build a complete topological map of the network inside their Link State Database (LSDB). Running Dijkstra's Shortest Path First algorithm against this graph, every router calculates the mathematically shortest loop-free tree to every subnet.",
          contentAr: "يبني بروتوكول OSPF خريطة طوبولوجية كاملة للشبكة في قاعدة بيانات حالة الروابط (LSDB). ثم تشغل الراوترات خوارزمية ديكسترا لحساب الشجرة الرياضية الأقصر والخالية من الحلقات للوصول لكل شبكة فرعية.",
          keyTakeawayEn: "OSPF Metric = Cumulative Cost (Reference Bandwidth / Interface Bandwidth). Default 10^8/BW."
        },
        {
          titleEn: "OSPF Adjacency States",
          titleAr: "حالات الجوار في OSPF",
          contentEn: "Neighbors transition through deterministic states: Down ➔ Init ➔ 2-Way (DR/BDR elected on multiaccess) ➔ ExStart ➔ Exchange ➔ Loading ➔ Full. A state of FULL indicates that both routers have fully synchronized their LSDBs.",
          contentAr: "يمر الجوار بمراحل محددة: Down ➔ Init ➔ 2-Way ➔ ExStart ➔ Exchange ➔ Loading ➔ Full. وصول الجوار لحالة FULL يعني تطابق وتزامن قواعد بيانات LSDB بين الراوترين بالكامل.",
          keyTakeawayEn: "FULL adjacency = Completely synchronized LSDB."
        }
      ],
      cliSteps: [
        {
          stepNum: 1,
          titleEn: "Verify OSPF Neighbor Adjacency",
          titleAr: "التحقق من حالة الجوار لبروتوكول OSPF",
          targetDevice: "rtr-hq",
          command: "show ip ospf neighbor",
          explanationEn: "Confirm that RTR-HQ has established a FULL neighbor adjacency with RTR-Branch (2.2.2.2).",
          explanationAr: "التأكد من اكتمال علاقة الجوار وحالة FULL مع راوتر الفرع 2.2.2.2."
        },
        {
          stepNum: 2,
          titleEn: "Inspect OSPF Routes in Routing Table",
          titleAr: "معاينة مسارات OSPF المكتشفة ديناميكياً",
          targetDevice: "rtr-hq",
          command: "show ip route",
          explanationEn: "Verify that dynamic 'O' routes appear for RTR-Branch remote subnet 172.16.2.0/24 with calculated metric cost.",
          explanationAr: "التحقق من ظهور مسار OSPF الموسوم بحرف O لشبكة الفرع البعيدة بالتكلفة المحسوبة."
        },
        {
          stepNum: 3,
          titleEn: "Test End-to-End Dynamic Routing Transit",
          titleAr: "اختبار انتقال الحزم عبر المسار المكتشف بـ OSPF",
          targetDevice: "pc-hq",
          command: "ping 172.16.2.200",
          explanationEn: "Test end-to-end ping from PC-HQ in Area 0 to Linux Server in Branch across both OSPF routers.",
          explanationAr: "إجراء اختبار اتصال من جهاز المقر إلى خادم الفرع عبر راوترات OSPF للتحقق من وصول البيانات."
        }
      ],
      validationRules: [
        {
          id: "val-3-3-ospf",
          descEn: "PC-HQ must reach Branch Linux Server across OSPF",
          descAr: "يجب أن يتمكن جهاز المقر من الوصول لخادم الفرع عبر OSPF",
          checkType: "ping_reachability",
          srcDev: "pc-hq",
          targetIp: "172.16.2.200"
        }
      ],
      knowledgeCheck: [
        {
          questionEn: "What is the Administrative Distance (AD) of OSPF routes in Cisco IOS?",
          questionAr: "ما هي المسافة الإدارية (Administrative Distance) لبروتوكول OSPF في راوترات سيسكو؟",
          optionsEn: ["90", "100", "110", "120"],
          optionsAr: ["90", "100", "110", "120"],
          correctIndex: 2,
          explanationEn: "OSPF has an Administrative Distance of 110.",
          explanationAr: "يملك بروتوكول OSPF مسافة إدارية AD = 110."
        },
        {
          questionEn: "Which OSPF area MUST all other areas connect to in a multi-area enterprise design?",
          questionAr: "ما هي المنطقة الرئيسية في OSPF التي يجب أن ترتبط بها كافة المناطق الأخرى؟",
          optionsEn: ["Area 1", "Area 0 (Backbone Area)", "Area 100", "Stub Area"],
          optionsAr: ["المنطقة 1", "المنطقة 0 (Backbone Area)", "المنطقة 100", "المنطقة الفرعية Stub"],
          correctIndex: 1,
          explanationEn: "Area 0 (Backbone Area) is the mandatory core transit area through which all inter-area traffic must pass.",
          explanationAr: "المنطقة Area 0 هي العمود الفقري الإلزامي في OSPF التي تمر من خلالها حركة البيانات بين المناطق."
        },
        {
          questionEn: "What does the OSPF neighbor state of 'FULL' signify?",
          questionAr: "إلى ماذا تشير حالة الجوار 'FULL' في بروتوكول OSPF؟",
          optionsEn: ["Router memory is completely full", "Routers have fully synchronized their Link State Databases (LSDBs)", "Link bandwidth is saturated", "Routing updates have timed out"],
          optionsAr: ["ذاكرة الراوتر ممتلئة", "الراوتران قاما بمزامنة وتطابق قواعد بيانات LSDB بالكامل", "سعة الرابط مشغولة 100%", "انتهى وقت تحديثات التوجيه"],
          correctIndex: 1,
          explanationEn: "FULL state indicates complete LSDB synchronization between the two adjacent OSPF routers.",
          explanationAr: "حالة FULL تعني أن الراوترين تزامنا وتطابقا تماماً في قاعدة بيانات حالة الروابط LSDB."
        }
      ]
    },

    {
      id: "lesson-3-4",
      month: 3,
      week: 4,
      titleEn: "Stateful Inspection, NAT/PAT & Gateway Redundancy",
      titleAr: "الفحص الذكي للحزم، ترجمة العناوين NAT/PAT وتكرار البوابات HSRP",
      domain: "Security",
      estimatedMinutes: 45,
      summaryEn: "Protect enterprise perimeters using stateful conntrack PAT tables, firewall policies, and HSRP high availability.",
      summaryAr: "حماية محيط المؤسسة بجداول conntrack للفحص الذكي وترجمة PAT وتكرار البوابات عبر HSRP.",
      presetTopologyKey: "hsrp",
      concepts: [
        {
          titleEn: "Stateful Inspection vs Stateless Packet Filters",
          titleAr: "الفحص الذكي لحالة الاتصال مقابل التصفية التقليدية",
          contentEn: "Stateless ACLs evaluate every packet independently without memory. Stateful firewalls track active connections in a 5-tuple table (Src IP, Dst IP, Protocol, Src Port, Dst Port). Inbound return traffic matching an established outbound connection is automatically permitted without opening inbound holes.",
          contentAr: "قوائم التحكم التقليدية تفحص كل حزمة بمعزل عن الأخرى. أما الجدران النارية الذكية (Stateful) فتتتبع الجلسة في جدول خماسي المتغيرات، وتسمح بحزم العودة التابعة لجلسة بدأها مستخدم داخلي تلقائياً دون الحاجة لفتح منافذ خطرة.",
          keyTakeawayEn: "Conntrack automatically permits return traffic for ESTABLISHED sessions."
        },
        {
          titleEn: "HSRP First-Hop Gateway Redundancy",
          titleAr: "تكرار البوابات الافتراضية الأولى عبر HSRP",
          contentEn: "Cisco Hot Standby Router Protocol (HSRP) shares a single Virtual IP (VIP) and virtual MAC between an Active and Standby router. If the Active router fails, the Standby router assumes the VIP in under 3 seconds without clients dropping connection.",
          contentAr: "يقوم بروتوكول HSRP بمشاركة عنوان IP افتراضي موحد (VIP) بين راوتر أساسي وراوتر احتياطي. عند انقطاع الراوتر الأساسي، يتحول الاحتياطي فوراً لمباشرة التوجيه في أقل من 3 ثوانٍ دون انقطاع اتصال الأجهزة.",
          keyTakeawayEn: "Workstations configure the Virtual IP as their Default Gateway."
        }
      ],
      cliSteps: [
        {
          stepNum: 1,
          titleEn: "Inspect HSRP Redundancy State and VIP",
          titleAr: "معاينة حالة التكرار وعنوان الـ VIP في HSRP",
          targetDevice: "sw-core-active",
          command: "show ip interface brief",
          explanationEn: "Confirm that SW-CORE-ACTIVE has IP 10.0.0.2 with HSRP Active state on VIP 10.0.0.1.",
          explanationAr: "التأكد من امتلاك المحول الأساسي للعنوان 10.0.0.2 وتفعيله كـ Active للبوابة 10.0.0.1."
        },
        {
          stepNum: 2,
          titleEn: "Test Client Connectivity to Virtual Gateway VIP",
          titleAr: "اختبار اتصال العميل بالبوابة الافتراضية الموحدة VIP",
          targetDevice: "pc-client-01",
          command: "ping 10.0.0.1",
          explanationEn: "Verify that PC-Client-01 reaches the virtual gateway address 10.0.0.1 seamlessly.",
          explanationAr: "إجراء اختبار بينج نحو عنوان البوابة الافتراضية المشتركة 10.0.0.1 والتأكد من الاستجابة."
        }
      ],
      validationRules: [
        {
          id: "val-3-4-hsrp",
          descEn: "Client PC must ping HSRP Virtual Gateway IP 10.0.0.1",
          descAr: "يجب أن تتمكن محطة العمل من الوصول لعنوان البوابة الافتراضية 10.0.0.1",
          checkType: "ping_reachability",
          srcDev: "pc-client-01",
          targetIp: "10.0.0.1"
        }
      ],
      knowledgeCheck: [
        {
          questionEn: "In Cisco HSRP, what address do end-host workstations configure as their default gateway?",
          questionAr: "في بروتوكول HSRP، ما العنوان الذي تضبطه أجهزة الكمبيوتر كبوابة عبور افتراضية لها؟",
          optionsEn: ["Active router physical IP", "Standby router physical IP", "HSRP Virtual IP (VIP)", "Switch management IP"],
          optionsAr: ["عنوان الـ IP الفيزيائي للراوتر النشط", "عنوان الـ IP الفيزيائي للراوتر الاحتياطي", "عنوان الـ IP الافتراضي المشترك (HSRP VIP)", "عنوان إدارة المحول"],
          correctIndex: 2,
          explanationEn: "End hosts are configured with the HSRP Virtual IP (VIP), ensuring transparent failover between Active and Standby routers.",
          explanationAr: "تضبط الأجهزة عنوان الـ VIP الافتراضي كبوابة لها، ليتم التحويل التلقائي عند سقوط الراوتر النشط دون أي تعديل يدوي."
        },
        {
          questionEn: "What feature of a stateful firewall allows legitimate return traffic from web servers to pass back to an internal client?",
          questionAr: "ما الميزة في الجدار الناري الذكي التي تسمح بمرور حركة الرد القادمة من مواقع الويب إلى العميل الداخلي؟",
          optionsEn: ["Static NAT translation", "Connection Tracking (conntrack) state table", "MAC address filtering", "Proxy ARP"],
          optionsAr: ["ترجمة NAT الثابتة", "جدول تتبع الاتصالات وحالة الجلسة (conntrack State Table)", "تصفية عناوين MAC", "وكيل ARP"],
          correctIndex: 1,
          explanationEn: "Stateful inspection tracks outbound sessions and dynamically permits inbound return traffic matching the state table.",
          explanationAr: "يتتبع جدول conntrack الجلسات المفتوحة ويسمح بحزم الرد المتطابقة مع الجلسة تلقائياً."
        },
        {
          questionEn: "What is the default HSRP priority on a Cisco router interface?",
          questionAr: "ما هي الأولوية الافتراضية (Default Priority) لبروتوكول HSRP في أجهزة سيسكو؟",
          optionsEn: ["0", "50", "100", "255"],
          optionsAr: ["0", "50", "100", "255"],
          correctIndex: 2,
          explanationEn: "The default HSRP priority is 100. A router with higher priority (e.g. 110) will become Active if preempt is enabled.",
          explanationAr: "الأولوية الافتراضية هي 100. الراوتر صاحب الأولوية الأعلى (مثلاً 110) يُصبح الراوتر النشط Active."
        }
      ]
    },

    // =========================================================================
    // MONTH 4: WINDOWS SERVER & ACTIVE DIRECTORY DS
    // =========================================================================
    {
      id: "lesson-4-1",
      month: 4,
      week: 1,
      titleEn: "Active Directory DS Architecture & Domain Controllers",
      titleAr: "معمارية Active Directory DS وأجهزة التحكم بالمجال",
      domain: "Windows Server",
      estimatedMinutes: 40,
      summaryEn: "Explore AD DS logical and physical structures: Forests, Trees, Domains, OUs, and Domain Controller authentication roles.",
      summaryAr: "استكشاف البنية المنطقية والفيزيائية لـ AD DS: الغابات، الأشجار، النطاقات، والوحدات التنظيمية (OUs)، وأدوار مصادقة Domain Controller.",
      presetTopologyKey: "vlan-trunk",
      concepts: [
        {
          titleEn: "Logical Hierarchy vs Physical Architecture",
          titleAr: "التسلسل المنطقي مقابل المعمارية الفيزيائية",
          contentEn: "Active Directory separates logical organization (Forests, Domains, Organizational Units) from physical infrastructure (Sites, Subnets, Domain Controllers). An Organizational Unit (OU) is the smallest administrative boundary to which Group Policy Objects (GPOs) can be linked.",
          contentAr: "يفصل الدليل النشط بين التنظيم المنطقي (الغابات، المجالات، الوحدات التنظيمية OU) والبنية الفيزيائية (المواقع، الشبكات الفرعية، وأجهزة DC). تعتبر الوحدة التنظيمية OU أصغر وحدة إدارية يمكن ربط سياسات المجموعة (GPO) بها.",
          keyTakeawayEn: "OUs delegate administration and scope GPOs; Domains define security boundaries; Forests define the ultimate boundary of security in AD DS."
        },
        {
          titleEn: "FSMO Roles & Kerberos Authentication",
          titleAr: "أدوار FSMO ومصادقة Kerberos",
          contentEn: "While AD operates as a multi-master database, five Operations Master (FSMO) roles require single-master uniqueness (Schema Master, Domain Naming Master, PDC Emulator, RID Master, Infrastructure Master). Kerberos v5 uses Ticket-Granting Tickets (TGT) issued by the KDC on port 88.",
          contentAr: "على الرغم من أن AD نظام متعدد السادة (Multi-Master)، إلا أن هناك خمسة أدوار عمليات رئيسية (FSMO) تتطلب وجود جهاز تحكم واحد حصرياً. ويعتمد بروتوكول Kerberos على تذاكر TGT الصادرة من مركز KDC عبر منفذ 88.",
          keyTakeawayEn: "PDC Emulator coordinates domain time synchronization and password changes across all domain controllers."
        }
      ],
      cliSteps: [
        {
          stepNum: 1,
          titleEn: "Query Active Directory Domain & Forest Information",
          titleAr: "الاستعلام عن معلومات مجال وغابة Active Directory",
          targetDevice: "srv-dc01",
          command: "Get-ADDomain; Get-ADForest",
          explanationEn: "Retrieve domain functional level, forest name, and PDC emulator holder using PowerShell.",
          explanationAr: "عرض المستوى الوظيفي للمجال، اسم الغابة، ومتحكم الدور الرئيسي PDC عبر أوامر PowerShell."
        },
        {
          stepNum: 2,
          titleEn: "Verify All 5 FSMO Role Holders",
          titleAr: "التحقق من حاملي أدوار FSMO الخمسة",
          targetDevice: "srv-dc01",
          command: "netdom query fsmo",
          explanationEn: "Inspect which Domain Controllers host Schema, Domain Naming, PDC, RID, and Infrastructure roles.",
          explanationAr: "معرفة أي أجهزة DC تستضيف أدوار المخطط وتسمية النطاق وPDC وRID والبنية التحتية."
        }
      ],
      validationRules: [
        {
          id: "val-4-1-ad",
          descEn: "FSMO roles must be queried successfully on DC01",
          descAr: "يجب الاستعلام عن أدوار FSMO بنجاح على متحكم المجال DC01",
          checkType: "cli_command_match",
          srcDev: "srv-dc01",
          commandPattern: "netdom query fsmo"
        }
      ],
      knowledgeCheck: [
        {
          questionEn: "Which FSMO role acts as the authoritative master time server for the entire Active Directory domain?",
          questionAr: "أي دور من أدوار FSMO يعتبر خادم التوقيت المرجعي الموثوق لكامل مجال Active Directory؟",
          optionsEn: ["RID Master", "Schema Master", "PDC Emulator", "Domain Naming Master"],
          optionsAr: ["متحكم RID", "متحكم المخطط Schema", "محاكي PDC Emulator", "متحكم تسمية النطاق Domain Naming"],
          correctIndex: 2,
          explanationEn: "The PDC Emulator in the forest root domain acts as the root time source (NTP) and manages password changes and account lockouts.",
          explanationAr: "يتولى PDC Emulator في النطاق الجذري ضبط توقيت النطاق كمرجع NTP مركزي وإدارة تعديل كلمات المرور وقفل الحسابات."
        }
      ]
    },
    {
      id: "lesson-4-2",
      month: 4,
      week: 2,
      titleEn: "Group Policy Objects (GPO) Architecture & Enterprise Hardening",
      titleAr: "معمارية كائنات سياسة المجموعة (GPO) وتحصين بيئات العمل",
      domain: "Windows Server",
      estimatedMinutes: 45,
      summaryEn: "Master GPO processing order (LSDOU), security filtering, WMI filters, and corporate baseline enforcement.",
      summaryAr: "إتقان ترتيب معالجة GPO (نموذج LSDOU)، والتصفية الأمنية، وفلاتر WMI، وتطبيق السياسات الأمنية المؤسسية القياسية.",
      presetTopologyKey: "vlan-trunk",
      concepts: [
        {
          titleEn: "GPO Processing Precedence (LSDOU)",
          titleAr: "أسبقية معالجة سياسات GPO (نموذج LSDOU)",
          contentEn: "Windows processes Group Policies in a strict sequence: Local, Site, Domain, then Organizational Unit (LSDOU). Policies applied later override earlier settings, unless Enforced (No Override) is configured.",
          contentAr: "يعالج نظام Windows سياسات المجموعة بترتيب حاسم: محلي (Local)، الموقع (Site)، المجال (Domain)، ثم الوحدة التنظيمية (OU). وتلغي السياسات المطبقة لاحقاً إعدادات السياسات السابقة ما لم تكن السياسة مثبتة (Enforced).",
          keyTakeawayEn: "Block Inheritance stops higher-level policies from applying, while Enforced forces application down the tree regardless of blocks."
        }
      ],
      cliSteps: [
        {
          stepNum: 1,
          titleEn: "Force Immediate Group Policy Update",
          titleAr: "فرض تحديث فوري لسياسات المجموعة",
          targetDevice: "pc-sales-01",
          command: "gpupdate /force",
          explanationEn: "Forces immediate re-download and application of Computer and User policy extensions without waiting for the 90-minute refresh interval.",
          explanationAr: "إعادة تحميل وتطبيق سياسات الكمبيوتر والمستخدم فوراً دون انتظار فترة التحديث الدورية (90 دقيقة)."
        },
        {
          stepNum: 2,
          titleEn: "Generate Resultant Set of Policy (RSoP) Summary",
          titleAr: "استخراج تقرير محصلة السياسات المطبقة RSoP",
          targetDevice: "pc-sales-01",
          command: "gpresult /r",
          explanationEn: "Inspect applied GPOs, denied GPOs, and user/computer security group memberships.",
          explanationAr: "فحص السياسات المطبقة والملغاة والمجموعات الأمنية التي ينتمي إليها الحساب والجهاز."
        }
      ],
      validationRules: [
        {
          id: "val-4-2-gpresult",
          descEn: "Client must execute gpresult to verify policy application",
          descAr: "يجب تشغيل gpresult للتحقق من نجاح تطبيق السياسات على الجهاز",
          checkType: "cli_command_match",
          srcDev: "pc-sales-01",
          commandPattern: "gpresult"
        }
      ],
      knowledgeCheck: [
        {
          questionEn: "What is the correct processing order for Group Policy Objects in Windows?",
          questionAr: "ما هو الترتيب الصحيح لمعالجة سياسات المجموعة GPO في بيئات ويندوز؟",
          optionsEn: ["Domain, Site, OU, Local", "Local, Site, Domain, OU", "OU, Domain, Site, Local", "Site, Local, Domain, OU"],
          optionsAr: ["المجال، الموقع، الوحدة التنظيمية، المحلي", "المحلي، الموقع، المجال، الوحدة التنظيمية (LSDOU)", "الوحدة التنظيمية، المجال، الموقع، المحلي", "الموقع، المحلي، المجال، الوحدة التنظيمية"],
          correctIndex: 1,
          explanationEn: "Policies are processed in order: Local -> Site -> Domain -> Organizational Unit (LSDOU). The last processed setting wins.",
          explanationAr: "تُعالج السياسات بترتيب: محلي (Local) -> الموقع (Site) -> المجال (Domain) -> الوحدة التنظيمية (OU). وتكون الغلبة للسياسة المطبقة أخيراً."
        }
      ]
    },

    // =========================================================================
    // MONTH 5: LINUX ADMINISTRATION & ENTERPRISE SERVICES
    // =========================================================================
    {
      id: "lesson-5-1",
      month: 5,
      week: 1,
      titleEn: "Linux File Permissions, Ownership & Sudo Delegation",
      titleAr: "أذونات ملفات لينكس، والملكية، وتفويض صلاحيات Sudo",
      domain: "Linux",
      estimatedMinutes: 35,
      summaryEn: "Deep dive into Linux octal permissions (rwx), SUID/SGID/Sticky bit, group ownership, and granular sudoers configuration.",
      summaryAr: "شرح متقدم لأذونات لينكس الثمانية (rwx)، وبتات SUID/SGID/Sticky bit، وملكية المجموعات، وضبط ملف sudoers بدقة.",
      presetTopologyKey: "vlan-trunk",
      concepts: [
        {
          titleEn: "Octal Permissions & Special Bits",
          titleAr: "الأذونات الثمانية والبتات الخاصة",
          contentEn: "Linux file security is expressed as 3 sets of bits: User (u), Group (g), and Others (o). Each set calculates: Read (4), Write (2), Execute (1). Special bits include SUID (4000) for running with file owner privileges, SGID (2000) for inheriting directory group, and Sticky Bit (1000) preventing unauthorized deletions in shared folders like /tmp.",
          contentAr: "تُعبر أذونات لينكس عن 3 مجموعات: المالك، المجموعة، والآخرين. لكل مجموعة: قراءة (4)، كتابة (2)، وتنفيذ (1). وتشمل البتات الخاصة SUID للتنفيذ بصلاحيات المالك، وSGID لتوارث المجموعة، وSticky Bit لمنع حذف ملفات الآخرين من المجلدات المشتركة مثل /tmp.",
          keyTakeawayEn: "chmod 755 allows owner full access and others read/execute; chmod 600 restricts sensitive keys (like SSH private keys) to the owner exclusively."
        }
      ],
      cliSteps: [
        {
          stepNum: 1,
          titleEn: "Inspect Detailed File Permissions & Attributes",
          titleAr: "فحص أذونات وتفاصيل الملفات والمجلدات",
          targetDevice: "srv-linux01",
          command: "ls -la /etc/shadow",
          explanationEn: "Verify that /etc/shadow is locked down to root:shadow with permissions 640 or 000.",
          explanationAr: "التأكد من أن ملف كلمات المرور المشفرة /etc/shadow محمي ولا يمكن قراءته من المستخدمين العاديين."
        },
        {
          stepNum: 2,
          titleEn: "Set Secure Permissions on SSH Key Directory",
          titleAr: "ضبط أذونات آمنة على مجلد مفاتيح SSH",
          targetDevice: "srv-linux01",
          command: "chmod 700 ~/.ssh && chmod 600 ~/.ssh/authorized_keys",
          explanationEn: "OpenSSH strictly rejects logins if permissions on .ssh or authorized_keys are accessible by group or others.",
          explanationAr: "يرفض خادم OpenSSH تسجيل الدخول بالمفاتيح إذا كانت أذونات المجلد أو المفاتيح تسمح بالوصول لغير المالك."
        }
      ],
      validationRules: [
        {
          id: "val-5-1-ssh-perms",
          descEn: "SSH directory must be restricted to 700",
          descAr: "يجب ضبط مجلد SSH على أذونات 700",
          checkType: "cli_command_match",
          srcDev: "srv-linux01",
          commandPattern: "chmod 700"
        }
      ],
      knowledgeCheck: [
        {
          questionEn: "What octal permission must be assigned to an SSH private key (id_rsa) for ssh clients to accept it?",
          questionAr: "ما هو الإذن الثماني (Octal Permission) الإجباري لمفتاح SSH الخاص (id_rsa) لكي يقبله العميل؟",
          optionsEn: ["777", "755", "644", "600"],
          optionsAr: ["777", "755", "644", "600"],
          correctIndex: 3,
          explanationEn: "SSH private keys must be readable and writable only by the owner (chmod 600). Group or world read permissions will cause ssh to abort with 'UNPROTECTED PRIVATE KEY FILE!'.",
          explanationAr: "يجب أن يكون المفتاح الخاص مقروءاً ومكتوباً بواسطة المالك فقط (600)، وأي إذن للمجموعة سيتسبب في رفض المفتاح فوراً."
        }
      ]
    },

    // =========================================================================
    // MONTH 6: NEXT-GEN FIREWALLS & IPSEC VPN
    // =========================================================================
    {
      id: "lesson-6-1",
      month: 6,
      week: 1,
      titleEn: "Next-Gen Firewall (NGFW) Policies & Threat Prevention",
      titleAr: "سياسات جدران الحماية من الجيل القادم (NGFW) والحماية من التهديدات",
      domain: "Network Security",
      estimatedMinutes: 45,
      summaryEn: "Examine Layer 7 Application Control, SSL/TLS Deep Packet Inspection, IPS sensor tuning, and security policy matching.",
      summaryAr: "دراسة التحكم في تطبيقات الطبقة السابعة، وفحص حزم SSL/TLS المشفرة، ومستشعرات كشف التسلل IPS، وتطابق السياسات الأمنية.",
      presetTopologyKey: "vlan-trunk",
      concepts: [
        {
          titleEn: "Layer 4 vs Layer 7 Firewall Inspection",
          titleAr: "الفحص في الطبقة الرابعة مقابل الطبقة السابعة",
          contentEn: "Traditional Layer 4 firewalls only filter by IP addresses and TCP/UDP ports. Next-Generation Firewalls (FortiGate, Palo Alto, Sophos) inspect the application layer payload, identifying evasive applications (e.g. BitTorrent over port 80/443) and applying Antivirus, IPS, and Web Filtering regardless of port.",
          contentAr: "تكتفي الجدران التقليدية بتصفية العناوين والمنافذ في الطبقة 4، بينما تفحص جدران الجيل القادم NGFW محتوى الطبقة السابعة للتعرف على التطبيقات وفحص الفيروسات وهجمات التسلل IPS بغض النظر عن المنفذ المستخدم.",
          keyTakeawayEn: "Deep SSL Inspection requires installing the firewall CA certificate on client endpoints to decrypt and inspect TLS 1.3 payloads without security alerts."
        }
      ],
      cliSteps: [
        {
          stepNum: 1,
          titleEn: "Inspect FortiOS Firewall Policy Match Order",
          titleAr: "فحص ترتيب مطابقة سياسات الجدار الناري في FortiOS",
          targetDevice: "fw01-edge",
          command: "show firewall policy",
          explanationEn: "Displays active firewall rules, source/destination interfaces, addresses, service ports, and enabled security inspection profiles.",
          explanationAr: "عرض السياسات النشطة وواجهات الدخول والخروج وعناوين الشبكات والملفات الأمنية المطبقة."
        },
        {
          stepNum: 2,
          titleEn: "Monitor Active Session Conntrack Entries",
          titleAr: "مراقبة جلسات الاتصال النشطة في جدول conntrack",
          targetDevice: "fw01-edge",
          command: "diagnose sys session list",
          explanationEn: "Lists real-time stateful connections traversing the firewall, including NAT translations and packet byte counts.",
          explanationAr: "عرض اتصالات الجلسات المفتوحة عبر الجدار الناري مع ترجمات NAT وكميات الحزم المنقولة."
        }
      ],
      validationRules: [
        {
          id: "val-6-1-policy",
          descEn: "Inspect firewall policies on edge device",
          descAr: "فحص سياسات الجدار الناري على جهاز الحافة",
          checkType: "cli_command_match",
          srcDev: "fw01-edge",
          commandPattern: "show firewall policy"
        }
      ],
      knowledgeCheck: [
        {
          questionEn: "Why is a trusted Certificate Authority (CA) root certificate deployed to client endpoints for Full SSL/TLS Deep Packet Inspection?",
          questionAr: "لماذا يتم تثبيت شهادة جذر موثوقة (CA) على أجهزة الموظفين لتفعيل الفحص العميق لحزم SSL/TLS؟",
          optionsEn: ["To bypass firewall authentication", "To re-encrypt traffic using the firewall's certificate without browser warning alerts", "To disable TLS 1.3 protocol", "To enable Layer 2 switching"],
          optionsAr: ["لتخطي مصادقة الجدار الناري", "لإعادة توقيع الشهادات وتشفير الحركة دون ظهور تحذيرات أمنية في المتصفح", "لتعطيل بروتوكول TLS 1.3", "لتفعيل تحويل الطبقة الثانية"],
          correctIndex: 1,
          explanationEn: "In Full SSL Inspection, the firewall acts as a transparent proxy, decrypting traffic, inspecting it, and re-signing the session certificate. Endpoints require the firewall's CA to trust the re-signed certificate.",
          explanationAr: "يعمل الجدار الناري كوكيل يفحص المحتوى ويعيد توقيع الشهادة بشهادته الخاصة، ويلزم تثبيت شهادة الـ CA لكي يثق المتصفح بالاتصال دون تحذيرات."
        }
      ]
    }
  ];

  // Helper getters
  function getCurriculum() {
    return CURRICULUM;
  }

  function getLessonById(id) {
    return CURRICULUM.find(l => l.id === id) || CURRICULUM[0];
  }

  function getLessonsByMonth(month) {
    return CURRICULUM.filter(l => l.month === Number(month));
  }

  function getNextIncompleteLesson(completedLessonIds = []) {
    const completedSet = new Set(completedLessonIds || []);
    return CURRICULUM.find(l => !completedSet.has(l.id)) || CURRICULUM[0];
  }

  root.InfraData.CURRICULUM = CURRICULUM;
  root.InfraData.getCurriculum = getCurriculum;
  root.InfraData.getLessonById = getLessonById;
  root.InfraData.getLessonsByMonth = getLessonsByMonth;
  root.InfraData.getNextIncompleteLesson = getNextIncompleteLesson;

})(typeof window !== "undefined" ? window : globalThis);

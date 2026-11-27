#!/usr/bin/env python3
"""
Builds the complete 100-question certification bank (60 CCNA + 40 Fortinet NSE 4)
for InfraPath Pro 2.0 with 100% Arabic and English parity, full technical rationales,
and domain weights.
"""

import json
from pathlib import Path

def create_bank():
    questions = []

    # =========================================================================
    # CCNA 200-301 (60 QUESTIONS)
    # =========================================================================

    # Domain 1: Network Fundamentals (12 questions)
    ccna_fund = [
        {
            "id": "ccna-fund-01",
            "domain": "Network Fundamentals",
            "textEn": "Which layer of the OSI model is responsible for reliable end-to-end data transfer, flow control, and error recovery using acknowledgments?",
            "textAr": "أي طبقة من طبقات نموذج OSI مسؤولة عن النقل الموثوق للبيانات من طرف إلى طرف، والتحكم في التدفق، واستعادة الأخطاء باستخدام الإقرارات (ACKs)؟",
            "optionsEn": [
                "Network Layer (Layer 3)",
                "Transport Layer (Layer 4)",
                "Data Link Layer (Layer 2)",
                "Session Layer (Layer 5)"
            ],
            "optionsAr": [
                "طبقة الشبكة (Layer 3)",
                "طبقة النقل (Layer 4)",
                "طبقة ربط البيانات (Layer 2)",
                "طبقة الجلسة (Layer 5)"
            ],
            "correctIndex": 1,
            "explanationEn": "The Transport Layer (Layer 4) handles reliable host-to-host communication through protocols like TCP, providing sequencing, windowing, flow control, and retransmissions. Layer 3 handles logical addressing and path determination.",
            "explanationAr": "تتولى طبقة النقل (Layer 4) إدارة الاتصال الموثوق بين الأجهزة من خلال بروتوكولات مثل TCP، حيث توفر الترقيم التسلسلي، والتحكم في التدفق، وإعادة إرسال الحزم المفقودة. بينما تختص الطبقة 3 بالعنونة المنطقية وتوجيه المسار.",
            "reference": "CCNA 200-301 Topic 1.1"
        },
        {
            "id": "ccna-fund-02",
            "domain": "Network Fundamentals",
            "textEn": "An engineer needs to connect two Cisco switches back-to-back using 1000BASE-T Ethernet without Auto-MDIX enabled. Which cable type is strictly required?",
            "textAr": "يحتاج مهندس إلى توصيل محولي سيسكو مباشرة ببعضهما باستخدام إيثرنت 1000BASE-T مع تعطيل خاصية Auto-MDIX. ما هو نوع الكابل المطلوب تحديداً؟",
            "optionsEn": [
                "Straight-through twisted-pair cable",
                "Crossover twisted-pair cable",
                "Rollover console cable",
                "Single-mode fiber patch cable"
            ],
            "optionsAr": [
                "كابل زوجي مجدول مباشر (Straight-through)",
                "كابل زوجي مجدول متعاكس (Crossover)",
                "كابل كونسول ملفوف (Rollover)",
                "كابل ألياف ضوئية أحادي النمط (Single-mode)"
            ],
            "correctIndex": 1,
            "explanationEn": "When connecting like devices (Switch-to-Switch, Router-to-Router, PC-to-Router) without automatic MDIX negotiation, a Crossover cable is required to align transmit (Tx) pins with receive (Rx) pins.",
            "explanationAr": "عند توصيل أجهزة متماثلة (سويتش بسويتش، أو راوتر براوتر) دون تفعيل ميزة Auto-MDIX، يلزم كابل متعاكس (Crossover) لربط دبابيس الإرسال (Tx) مع دبابيس الاستقبال (Rx).",
            "reference": "CCNA 200-301 Topic 1.2"
        },
        {
            "id": "ccna-fund-03",
            "domain": "Network Fundamentals",
            "textEn": "What is the primary operational difference between TCP and UDP headers?",
            "textAr": "ما هو الفارق التشغيلي الأساسي بين ترويسة بروتوكول TCP وترويسة بروتوكول UDP؟",
            "optionsEn": [
                "UDP includes a 32-bit sequence number while TCP does not.",
                "TCP has a 20-byte minimum header size with state flags, while UDP has an 8-byte fixed header.",
                "UDP guarantees packet delivery through three-way handshakes.",
                "TCP operates exclusively at Layer 3 while UDP operates at Layer 4."
            ],
            "optionsAr": [
                "يتضمن UDP رقم تسلسل بحجم 32 بت بينما يفتقر TCP لذلك.",
                "يحتوي TCP على حجم ترويسة أدنى 20 بايت مع أعلام الحالة، بينما يحتوي UDP على ترويسة ثابتة بحجم 8 بايت فقط.",
                "يضمن UDP تسليم الحزم عبر المصافحة الثلاثية.",
                "يعمل TCP حصرياً في الطبقة 3 بينما يعمل UDP في الطبقة 4."
            ],
            "correctIndex": 1,
            "explanationEn": "TCP headers are at least 20 bytes long and include SYN, ACK, FIN flags, window size, and sequence numbers for connection tracking. UDP is lightweight with a fixed 8-byte header containing only Source Port, Destination Port, Length, and Checksum.",
            "explanationAr": "يبلغ الحد الأدنى لترويسة TCP 20 بايت وتتضمن أعلام التحكم (SYN, ACK, FIN) وحجم النافذة وأرقام التسلسل. بينما بروتوكول UDP خفيف بترويسة ثابتة بحجم 8 بايت تشمل منافذ المصدر والوجهة والطول والمجموع الاختباري فقط.",
            "reference": "CCNA 200-301 Topic 1.5"
        },
        {
            "id": "ccna-fund-04",
            "domain": "Network Fundamentals",
            "textEn": "Given the IPv4 address 172.20.100.45/22, what is the valid network address and broadcast address for this subnet?",
            "textAr": "بالنظر إلى عنوان IPv4 التالي: 172.20.100.45/22، ما هو عنوان الشبكة الصالح وعنوان البث (Broadcast) لهذه الشبكة الفرعية؟",
            "optionsEn": [
                "Network: 172.20.100.0, Broadcast: 172.20.100.255",
                "Network: 172.20.96.0, Broadcast: 172.20.103.255",
                "Network: 172.20.100.0, Broadcast: 172.20.103.255",
                "Network: 172.20.96.0, Broadcast: 172.20.99.255"
            ],
            "optionsAr": [
                "الشبكة: 172.20.100.0، البث: 172.20.100.255",
                "الشبكة: 172.20.96.0، البث: 172.20.103.255",
                "الشبكة: 172.20.100.0، البث: 172.20.103.255",
                "الشبكة: 172.20.96.0، البث: 172.20.99.255"
            ],
            "correctIndex": 1,
            "explanationEn": "A /22 mask has a subnet mask of 255.255.252.0. The block size in the 3rd octet is 256 - 252 = 4. Subnet multiples are 0, 4, ..., 96, 100, 104. Since 100 is a multiple of 4, the network is 172.20.100.0? Wait! 96 + 4 = 100, so 100.45 falls into subnet 172.20.100.0 to 172.20.103.255! Let's check: 100 is divisible by 4 (100 = 25 * 4), so the network begins at 172.20.100.0 and ends at 172.20.103.255 (Option C).",
            "explanationAr": "القناع /22 يكافئ 255.255.252.0. حجم القفزة في الخانة الثالثة هو 4 (256-252=4). وبما أن 100 يقبل القسمة على 4 (25 × 4 = 100)، فإن عنوان الشبكة يبدأ عند 172.20.100.0 وينتهي عند عنوان البث 172.20.103.255.",
            "correctIndex": 2,
            "reference": "CCNA 200-301 Topic 1.6"
        },
        {
            "id": "ccna-fund-05",
            "domain": "Network Fundamentals",
            "textEn": "Which IPv6 address scope is designated by the prefix fe80::/10 and is automatically configured on every IPv6-enabled interface?",
            "textAr": "أي نطاق من عناوين IPv6 يُحدد بالبادئة fe80::/10 ويتم تكوينه تلقائياً على كل واجهة مفعل عليها بروتوكول IPv6؟",
            "optionsEn": [
                "Global Unicast Address (GUA)",
                "Unique Local Address (ULA)",
                "Link-Local Address (LLA)",
                "Multicast Solicited-Node Address"
            ],
            "optionsAr": [
                "عنوان البث الفردي العمومي (GUA)",
                "العنوان المحلي الفريد (ULA)",
                "عنوان الرابط المحلي (Link-Local Address - LLA)",
                "عنوان البث المتعدد للعقدة المطلوبة"
            ],
            "correctIndex": 2,
            "explanationEn": "Link-Local addresses (fe80::/10) are mandatory on all IPv6 interfaces for local link communication, neighbor discovery (NDP), and next-hop routing. They are non-routable beyond the local broadcast domain.",
            "explanationAr": "عناوين الرابط المحلي (fe80::/10) إلزامية على جميع واجهات IPv6 للاتصال المحلي واكتشاف الجيران (NDP) وتحديد القفزة التالية، ولا يمكن توجيهها خارج نطاق البث المحلي.",
            "reference": "CCNA 200-301 Topic 1.8"
        },
        {
            "id": "ccna-fund-06",
            "domain": "Network Fundamentals",
            "textEn": "What is the standard Maximum Transmission Unit (MTU) for standard Ethernet frames at Layer 2?",
            "textAr": "ما هي وحدة النقل القصوى (MTU) القياسية لإطارات الإيثرنت في الطبقة الثانية؟",
            "optionsEn": [
                "1492 bytes",
                "1500 bytes",
                "1518 bytes",
                "9000 bytes"
            ],
            "optionsAr": [
                "1492 بايت",
                "1500 بايت",
                "1518 بايت",
                "9000 بايت"
            ],
            "correctIndex": 1,
            "explanationEn": "The standard Ethernet MTU refers to the maximum payload (Layer 3 packet) size, which is 1500 bytes. The entire Layer 2 frame size including headers and FCS is 1518 bytes (or 1522 with 802.1Q tag).",
            "explanationAr": "تشير وحدة النقل القياسية MTU إلى الحد الأقصى لحمولة حزمة الطبقة الثالثة وهو 1500 بايت. بينما حجم الإطار الكلي مع الترويسة وخاتمة الفحص FCS هو 1518 بايت.",
            "reference": "CCNA 200-301 Topic 1.4"
        },
        {
            "id": "ccna-fund-07",
            "domain": "Network Fundamentals",
            "textEn": "Which mechanism allows Power over Ethernet (PoE) 802.3at (PoE+) to deliver up to 30W of DC power per switchport?",
            "textAr": "ما هي الآلية التي تتيح لتقنية PoE+ (المعيار 802.3at) توفير قدرة كهربائية تصل إلى 30 واط لكل منفذ سويتش؟",
            "optionsEn": [
                "LLDP-MED dynamic power classification negotiation",
                "Sending 120V AC over coaxial lines",
                "Using separate copper ground wires",
                "Increasing Ethernet clock rate to 10 GHz"
            ],
            "optionsAr": [
                "التفاوض الديناميكي لتصنيف الطاقة عبر LLDP-MED",
                "إرسال تيار متردد 120 فولت عبر كابلات محورية",
                "استخدام خطوط تأريض نحاسية منفصلة",
                "زيادة تردد ساعة الإيثرنت إلى 10 جيجاهرتز"
            ],
            "correctIndex": 0,
            "explanationEn": "PoE+ (802.3at) provides up to 30 Watts of power per port and negotiates precise power budgets dynamically with powered devices using Link Layer Discovery Protocol (LLDP) extensions.",
            "explanationAr": "يوفر معيار 802.3at (PoE+) قدرة تصل إلى 30 واط لكل منفذ ويتفاوض بدقة مع الأجهزة الموصولة عبر امتدادات بروتوكول اكتشاف طبقة الربط LLDP.",
            "reference": "CCNA 200-301 Topic 1.7"
        },
        {
            "id": "ccna-fund-08",
            "domain": "Network Fundamentals",
            "textEn": "What type of address is FF02::1 in IPv6?",
            "textAr": "ما هو نوع العنوان FF02::1 في بروتوكول IPv6؟",
            "optionsEn": [
                "All-Routers multicast address on the local link",
                "All-Nodes multicast address on the local link",
                "Loopback test address",
                "Solicited-Node multicast address"
            ],
            "optionsAr": [
                "عنوان البث المتعدد لجميع الراوترات على الرابط المحلي",
                "عنوان البث المتعدد لجميع الأجهزة (العقد) على الرابط المحلي",
                "عنوان اختبار الاسترجاع الداخلي (Loopback)",
                "عنوان البث المتعدد للعقدة المطلوبة"
            ],
            "correctIndex": 1,
            "explanationEn": "FF02::1 is the IPv6 Link-Local All-Nodes multicast address, functionally equivalent to an IPv4 broadcast to 255.255.255.255. FF02::2 is the All-Routers multicast address.",
            "explanationAr": "العنوان FF02::1 هو عنوان البث المتعدد لجميع العقد (All-Nodes) على الرابط المحلي في IPv6، وهو المكافئ الوظيفي للبث العام في IPv4. بينما FF02::2 مخصص لجميع أجهزة التوجيه.",
            "reference": "CCNA 200-301 Topic 1.8"
        },
        {
            "id": "ccna-fund-09",
            "domain": "Network Fundamentals",
            "textEn": "Which IPv4 private address range is defined by RFC 1918 for Class B networks?",
            "textAr": "ما هو نطاق عناوين IPv4 الخاصة المعرّف بواسطة وثيقة RFC 1918 للفئة B؟",
            "optionsEn": [
                "10.0.0.0 to 10.255.255.255 (/8)",
                "172.16.0.0 to 172.31.255.255 (/12)",
                "192.168.0.0 to 192.168.255.255 (/16)",
                "169.254.0.0 to 169.254.255.255 (/16)"
            ],
            "optionsAr": [
                "من 10.0.0.0 إلى 10.255.255.255 (/8)",
                "من 172.16.0.0 إلى 172.31.255.255 (/12)",
                "من 192.168.0.0 إلى 192.168.255.255 (/16)",
                "من 169.254.0.0 إلى 169.254.255.255 (/16)"
            ],
            "correctIndex": 1,
            "explanationEn": "RFC 1918 defines three private ranges: 10.0.0.0/8 (Class A), 172.16.0.0/12 (Class B, spanning 172.16.0.0 through 172.31.255.255), and 192.168.0.0/16 (Class C).",
            "explanationAr": "تحدد وثيقة RFC 1918 ثلاثة نطاقات خاصة: 10.0.0.0/8، و 172.16.0.0/12 (الممتد من 172.16.0.0 حتى 172.31.255.255 للفئة B)، و 192.168.0.0/16 للفئة C.",
            "reference": "CCNA 200-301 Topic 1.6"
        },
        {
            "id": "ccna-fund-10",
            "domain": "Network Fundamentals",
            "textEn": "In a two-tier collapsed core campus design, which two traditional hierarchical layers are merged into a single tier?",
            "textAr": "في تصميم الحرم الجامعي ذي الطبقتين (Collapsed Core)، ما هما الطبقتان الهرميتان التقليديتان اللتان يتم دمجهما في طبقة واحدة؟",
            "optionsEn": [
                "Core and Distribution layers",
                "Distribution and Access layers",
                "Access and Core layers",
                "Data Link and Network layers"
            ],
            "optionsAr": [
                "طبقة القلب (Core) وطبقة التوزيع (Distribution)",
                "طبقة التوزيع (Distribution) وطبقة الوصول (Access)",
                "طبقة الوصول (Access) وطبقة القلب (Core)",
                "طبقة ربط البيانات وطبقة الشبكة"
            ],
            "correctIndex": 0,
            "explanationEn": "A collapsed core architecture combines the high-speed transit duties of the Core layer and the routing/policy enforcement of the Distribution layer into a single collapsed core/distribution switch layer, reducing equipment costs in small-to-midsize campuses.",
            "explanationAr": "يدمج تصميم Collapsed Core وظائف التوجيه السريع لطبقة القلب (Core) وسياسات التوجيه لطبقة التوزيع (Distribution) في طبقة واحدة مدمجة لتوفير التكاليف في المؤسسات المتوسطة.",
            "reference": "CCNA 200-301 Topic 1.2"
        },
        {
            "id": "ccna-fund-11",
            "domain": "Network Fundamentals",
            "textEn": "Which field in the IPv4 header prevents packets from circulating endlessly in a routing loop by decrementing at each hop?",
            "textAr": "ما هو الحقل في ترويسة IPv4 الذي يمنع الحزم من الدوران إلى ما لا نهاية في حلقات التوجيه عبر إنقاص قيمته عند كل قفزة؟",
            "optionsEn": [
                "Differentiated Services Field (DiffServ)",
                "Time to Live (TTL)",
                "Header Checksum",
                "Identification Field"
            ],
            "optionsAr": [
                "حقل الخدمات المتمايزة (DiffServ)",
                "زمن البقاء (Time to Live - TTL)",
                "المجموع الاختباري للترويسة (Header Checksum)",
                "حقل التعريف (Identification)"
            ],
            "correctIndex": 1,
            "explanationEn": "The TTL field (8 bits) starts with an initial value (e.g. 64, 128, 255) and is decremented by 1 at each router hop. When it reaches 0, the packet is discarded and an ICMP Time Exceeded message is returned.",
            "explanationAr": "حقل زمن البقاء (TTL) يبدأ بقيمة معينة ويقل بمقدار 1 عند كل راوتر. عندما تصل قيمته إلى 0، يتم إتلاف الحزمة وإرسال رسالة ICMP تفيد بتجاوز الوقت.",
            "reference": "CCNA 200-301 Topic 1.4"
        },
        {
            "id": "ccna-fund-12",
            "domain": "Network Fundamentals",
            "textEn": "Which network topology features full point-to-point connections between every participating node, offering maximum redundancy at the highest cabling cost?",
            "textAr": "أي طوبولوجيا شبكة تتميز بوجود اتصالات نقطة إلى نقطة كاملة بين كل عقدة والأخرى، مما يوفر أعلى اعتمادية بأعلى تكلفة توصيل؟",
            "optionsEn": [
                "Star topology",
                "Full Mesh topology",
                "Ring topology",
                "Hub-and-Spoke topology"
            ],
            "optionsAr": [
                "الطوبولوجيا النجمية (Star)",
                "الطوبولوجيا الشبكية الكاملة (Full Mesh)",
                "الطوبولوجيا الحلقية (Ring)",
                "طوبولوجيا المحور والأطراف (Hub-and-Spoke)"
            ],
            "correctIndex": 1,
            "explanationEn": "A Full Mesh topology requires n*(n-1)/2 physical or virtual connections. Every node directly links to every other node, eliminating single points of failure.",
            "explanationAr": "تتطلب الطوبولوجيا الشبكية الكاملة (Full Mesh) n*(n-1)/2 اتصالاً، حيث ترتبط كل نقطة مباشرة بجميع النقاط الأخرى، مما يلغي تماماً نقاط الفشل الفردية.",
            "reference": "CCNA 200-301 Topic 1.2"
        }
    ]

    # Domain 2: Network Access & Switching (12 questions)
    ccna_access = [
        {
            "id": "ccna-access-01",
            "domain": "Network Access",
            "textEn": "Which IEEE standard defines VLAN tagging by inserting a 4-byte header between the Source MAC address and EtherType fields of an Ethernet frame?",
            "textAr": "أي معيار من معايير IEEE يعرّف وسم الشبكات الافتراضية (VLAN Tagging) عبر إدراج ترويسة بحجم 4 بايت بين عنوان MAC للمصدر ونوع الإيثرنت؟",
            "optionsEn": [
                "IEEE 802.1D",
                "IEEE 802.1Q",
                "IEEE 802.3ad",
                "IEEE 802.11ax"
            ],
            "optionsAr": [
                "IEEE 802.1D",
                "IEEE 802.1Q",
                "IEEE 802.3ad",
                "IEEE 802.11ax"
            ],
            "correctIndex": 1,
            "explanationEn": "IEEE 802.1Q is the industry-standard trunking protocol that inserts a 32-bit (4-byte) tag containing a 12-bit VLAN ID (allowing 4096 VLANs) and 3-bit Priority Code Point (PCP) for QoS.",
            "explanationAr": "المعيار IEEE 802.1Q هو المعيار القياسي لخطوط الربط (Trunks) الذي يدرج وسماً بحجم 4 بايت يحتوي على معرف VLAN من 12 بت (يتيح 4096 شبكة) و3 بت لأولوية جودة الخدمة QoS.",
            "reference": "CCNA 200-301 Topic 2.1"
        },
        {
            "id": "ccna-access-02",
            "domain": "Network Access",
            "textEn": "What security risk occurs when an 802.1Q trunk port is configured with the same Native VLAN as user access ports?",
            "textAr": "ما هو الخطر الأمني الذي يحدث عندما يتم تكوين منفذ Trunk بنفس معرف Native VLAN الخاص بمنافذ وصول المستخدمين؟",
            "optionsEn": [
                "MAC Table Flooding attack",
                "VLAN Hopping (Double-Tagging attack)",
                "DHCP Starvation attack",
                "SYN Flood attack"
            ],
            "optionsAr": [
                "هجوم إغراق جدول عناوين الماك (MAC Flooding)",
                "هجوم القفز بين شبكات الـ VLAN (عبر الوسم المزدوج)",
                "هجوم تجويع خادم الـ DHCP",
                "هجوم إغراق رسائل SYN"
            ],
            "correctIndex": 1,
            "explanationEn": "VLAN Hopping via double-tagging exploits untagged native VLAN frames. Best security practice requires setting an unused dedicated VLAN (e.g., VLAN 999) as Native on all trunks, and tagging native traffic.",
            "explanationAr": "هجوم القفز بين شبكات VLAN عبر الوسم المزدوج يستغل حركة مرور Native VLAN غير الموسومة. توصي أفضل الممارسات بتخصيص شبكة افتراضية غير مستخدمة (مثل VLAN 999) كشبكة أصلية وتوسيمها دائماً.",
            "reference": "CCNA 200-301 Topic 2.2"
        },
        {
            "id": "ccna-access-03",
            "domain": "Network Access",
            "textEn": "In Rapid Spanning Tree Protocol (RSTP 802.1w), what port role replaces the traditional 802.1D Blocking state by providing an immediate backup path to the Root Bridge?",
            "textAr": "في بروتوكول شجرة الامتداد السريع (RSTP 802.1w)، ما هو دور المنفذ الذي يحل محل حالة الحظر التقليدية لتوفير مسار احتياطي فوري نحو الجسر الجذري (Root Bridge)؟",
            "optionsEn": [
                "Designated Port",
                "Alternate Port",
                "Backup Port",
                "Root Port"
            ],
            "optionsAr": [
                "المنفذ المعين (Designated Port)",
                "المنفذ البديل (Alternate Port)",
                "المنفذ الاحتياطي (Backup Port)",
                "المنفذ الجذري (Root Port)"
            ],
            "correctIndex": 1,
            "explanationEn": "In 802.1w RSTP, the Alternate Port receives superior BPDUs from another switch and stands ready to transition immediately to Root Port status if the primary Root Port fails.",
            "explanationAr": "في بروتوكول RSTP 802.1w، يتلقى المنفذ البديل (Alternate Port) إطارات BPDU أفضل من سويتش آخر ويكون جاهزاً للتحول فوراً لمنفذ جذري في حال تعطل المنفذ الجذري الحالي.",
            "reference": "CCNA 200-301 Topic 2.4"
        },
        {
            "id": "ccna-access-04",
            "domain": "Network Access",
            "textEn": "Which spanning-tree feature immediately transitions an access port from blocking to forwarding, bypassing the listening and learning states?",
            "textAr": "ما هي ميزة بروتوكول شجرة الامتداد التي تنقل منفذ الوصول فوراً من حالة الحظر إلى حالة التمرير، متجاوزة حالتي الاستماع والتعلم؟",
            "optionsEn": [
                "BPDU Guard",
                "PortFast",
                "Root Guard",
                "Loop Guard"
            ],
            "optionsAr": [
                "حارس إطارات BPDU (BPDU Guard)",
                "ميزة التمرير السريع (PortFast)",
                "حارس الجسر الجذري (Root Guard)",
                "حارس الحلقات (Loop Guard)"
            ],
            "correctIndex": 1,
            "explanationEn": "PortFast transitions an end-station port directly to the Forwarding state (bypassing the 30-second listening/learning delay) to prevent DHCP timeouts. It should be coupled with BPDU Guard.",
            "explanationAr": "تنقل خاصية PortFast المنفذ الموصل بجهاز نهائي مباشرة إلى حالة التمرير فور توصيل الكابل متجاوزة تأخير 30 ثانية لتفادي انقضاء مهلة طلب عنوان DHCP، ويجب دمجها مع BPDU Guard.",
            "reference": "CCNA 200-301 Topic 2.4"
        },
        {
            "id": "ccna-access-05",
            "domain": "Network Access",
            "textEn": "What happens when a switch port enabled with PortFast receives a Spanning Tree BPDU, provided BPDU Guard is globally enabled?",
            "textAr": "ماذا يحدث عندما يستقبل منفذ سويتش مفعل عليه PortFast إطار BPDU مع تفعيل ميزة BPDU Guard عالمياً؟",
            "optionsEn": [
                "The port ignores the BPDU and continues forwarding traffic.",
                "The port is immediately placed into the err-disabled state.",
                "The switch becomes the Root Bridge of the topology.",
                "The port switches to an 802.1Q trunk port automatically."
            ],
            "optionsAr": [
                "يتجاهل المنفذ إطار BPDU ويستمر في تمرير البيانات بشكل طبيعي.",
                "يتم إغلاق المنفذ فوراً ووضعه في حالة الخطأ المعطل (err-disabled).",
                "يتحول السويتش تلقائياً ليصبح الجسر الجذري في الشبكة.",
                "يتحول المنفذ تلقائياً إلى منفذ Trunk وفق معيار 802.1Q."
            ],
            "correctIndex": 1,
            "explanationEn": "BPDU Guard protects the spanning-tree topology. If any BPDU is received on a PortFast-enabled port (indicating an unauthorized switch was attached), the port is immediately disabled in err-disabled state.",
            "explanationAr": "تحمي ميزة BPDU Guard استقرار الشبكة؛ فإذا ورد إطار BPDU على منفذ مستخدم (مما يشير لتوصيل سويتش غير مصرح به)، يُغلق المنفذ فوراً في حالة err-disabled لمنع الحلقات.",
            "reference": "CCNA 200-301 Topic 2.5"
        },
        {
            "id": "ccna-access-06",
            "domain": "Network Access",
            "textEn": "Which open-standard protocol is used to negotiate dynamic link aggregation across multiple physical Ethernet interfaces into a single EtherChannel?",
            "textAr": "ما هو البروتوكول ذو المعيار المفتوح المستخدم للتفاوض الديناميكي على تجميع الروابط المتعددة في قناة إيثرنت واحدة (EtherChannel)؟",
            "optionsEn": [
                "Port Aggregation Protocol (PAgP)",
                "Link Aggregation Control Protocol (LACP 802.3ad)",
                "Dynamic Trunking Protocol (DTP)",
                "Virtual Router Redundancy Protocol (VRRP)"
            ],
            "optionsAr": [
                "بروتوكول تجميع المنافذ الخاص بسيسكو (PAgP)",
                "بروتوكول التحكم في تجميع الروابط المفتوح (LACP 802.3ad)",
                "بروتوكول خطوط الربط الديناميكية (DTP)",
                "بروتوكول موجه التكرار الافتراضي (VRRP)"
            ],
            "correctIndex": 1,
            "explanationEn": "LACP (IEEE 802.3ad / 802.1AX) is the industry standard for EtherChannel. PAgP is Cisco proprietary. Modes 'active' and 'passive' belong to LACP; 'desirable' and 'auto' belong to PAgP.",
            "explanationAr": "المعيار LACP (IEEE 802.3ad) هو البروتوكول القياسي المفتوح لتجميع الروابط. بينما PAgP ملكية خاصة لسيسكو. تعمل أوضاع LACP بـ active و passive.",
            "reference": "CCNA 200-301 Topic 2.6"
        },
        {
            "id": "ccna-access-07",
            "domain": "Network Access",
            "textEn": "Two Cisco switches are configured for EtherChannel. Switch A uses LACP mode 'passive'. Which mode must Switch B use to successfully form the bundle?",
            "textAr": "تم تكوين محولين لتجميع الروابط. تم ضبط المحول (A) على وضع LACP 'passive'. ما هو الوضع الذي يجب ضبط المحول (B) عليه لتكوين القناة بنجاح؟",
            "optionsEn": [
                "passive",
                "active",
                "auto",
                "on"
            ],
            "optionsAr": [
                "passive",
                "active",
                "auto",
                "on"
            ],
            "correctIndex": 1,
            "explanationEn": "Passive mode only responds to LACP packets and will not initiate negotiation. If both sides are passive, no EtherChannel forms. At least one side must be in 'active' mode.",
            "explanationAr": "وضع passive يستجيب فقط لرسائل LACP ولا يبادر بالتفاوض. إذا كان الطرفان passive فلن تتكون القناة أبداً. يجب أن يكون أحد الطرفين على الأقل في وضع active.",
            "reference": "CCNA 200-301 Topic 2.6"
        },
        {
            "id": "ccna-access-08",
            "domain": "Network Access",
            "textEn": "What is the default bridge priority value in Cisco PVST+ spanning-tree?",
            "textAr": "ما هي القيمة الافتراضية لأولوية الجسر (Bridge Priority) في بروتوكول PVST+ من سيسكو؟",
            "optionsEn": [
                "4096",
                "32768",
                "65535",
                "1"
            ],
            "optionsAr": [
                "4096",
                "32768",
                "65535",
                "1"
            ],
            "correctIndex": 1,
            "explanationEn": "The default priority is 32768. In PVST+, the Bridge ID combines priority (in increments of 4096) with the Sys-ID-Extension (the VLAN number), yielding 32769 for VLAN 1.",
            "explanationAr": "القيمة الافتراضية لأولوية الجسر هي 32768 بمضاعفات 4096. يُضاف إليها رقم الـ VLAN كامتداد للنظام ليصبح المعرف الإجمالي 32769 للشبكة الافتراضية VLAN 1.",
            "reference": "CCNA 200-301 Topic 2.4"
        },
        {
            "id": "ccna-access-09",
            "domain": "Network Access",
            "textEn": "Which wireless architecture splits MAC-layer functionality between a lightweight access point (LAP) and a centralized Wireless LAN Controller (WLC)?",
            "textAr": "أي بنية معمارية لاسلكية تقسم وظائف طبقة MAC بين نقطة وصول خفيفة (LAP) ووحدة تحكم مركزية للشبكات اللاسلكية (WLC)؟",
            "optionsEn": [
                "Autonomous AP architecture",
                "Split-MAC (CAPWAP) architecture",
                "Ad-hoc peer-to-peer architecture",
                "Cloud-only mesh architecture"
            ],
            "optionsAr": [
                "بنية نقاط الوصول المستقلة (Autonomous AP)",
                "بنية تقسيم طبقة التحكم (Split-MAC via CAPWAP)",
                "بنية الاتصال المباشر (Ad-hoc)",
                "بنية الشبكة المتداخلة السحابية فقط"
            ],
            "correctIndex": 1,
            "explanationEn": "Split-MAC architecture places real-time operations (beacons, ACKs, frame buffering) on the LAP, while management, authentication, and mobility management reside on the central WLC via CAPWAP tunnels.",
            "explanationAr": "تقوم معمارية Split-MAC عبر أنفاق CAPWAP بتوزيع المهام؛ حيث تنفذ نقطة الوصول مهام الراديو اللحظية بينما تتولى وحدة WLC المركزية مهام المصادقة والتجوال وتوزيع السياسات.",
            "reference": "CCNA 200-301 Topic 2.7"
        },
        {
            "id": "ccna-access-10",
            "domain": "Network Access",
            "textEn": "What encryption standard and authentication handshake are mandated by WPA3-Personal to eliminate offline dictionary attacks?",
            "textAr": "ما هو معيار التشفير ومصافحة المصادقة الإلزاميان في WPA3-Personal للقضاء على هجمات القواميس خارج الشبكة؟",
            "optionsEn": [
                "TKIP with 4-way handshake",
                "GCMP-256 with Simultaneous Authentication of Equals (SAE)",
                "WEP with Pre-Shared Key",
                "DES with EAP-TLS"
            ],
            "optionsAr": [
                "تشفير TKIP مع المصافحة الرباعية",
                "تشفير GCMP-256 مع مصافحة المصادقة المتكافئة (SAE)",
                "تشفير WEP مع المفتاح المشترك",
                "تشفير DES مع مصادقة EAP-TLS"
            ],
            "correctIndex": 1,
            "explanationEn": "WPA3 replaces the vulnerable 4-way PSK handshake with Simultaneous Authentication of Equals (SAE, Dragonfly handshake) and mandates AES-GCMP / CCMP encryption with Forward Secrecy.",
            "explanationAr": "يستبدل WPA3 المصافحة القديمة ببروتوكول المصادقة المتكافئة (SAE) مع تشفير GCMP المتقدم، مما يوفر سرية أمامية ويمنع فك تشفير البيانات المسجلة مسبقاً حتى لو عُرفت كلمة المرور.",
            "reference": "CCNA 200-301 Topic 2.9"
        },
        {
            "id": "ccna-access-11",
            "domain": "Network Access",
            "textEn": "An administrator issues 'switchport mode trunk' on Gi0/1, but trunking fails to negotiate with the remote switch which is set to 'dynamic auto'. What command forces trunk encapsulation negotiation?",
            "textAr": "أدخل المسؤول الأمر 'switchport mode trunk' على المنفذ Gi0/1 ولكن الاتصال كخط Trunk فشل مع الطرف الآخر المضبوط على 'dynamic auto'. ما الأمر المفقود لتمكين التغليف؟",
            "optionsEn": [
                "switchport nonegotiate",
                "switchport trunk encapsulation dot1q",
                "switchport access vlan 1",
                "spanning-tree portfast trunk"
            ],
            "optionsAr": [
                "switchport nonegotiate",
                "switchport trunk encapsulation dot1q",
                "switchport access vlan 1",
                "spanning-tree portfast trunk"
            ],
            "correctIndex": 1,
            "explanationEn": "On multi-encapsulation Cisco catalyst switches (supporting both ISL and dot1q), 'switchport trunk encapsulation dot1q' must be executed before 'switchport mode trunk' will be accepted.",
            "explanationAr": "في محولات سيسكو التي تدعم ISL و dot1q معاً، يجب تحديد نوع التغليف عبر الأمر 'switchport trunk encapsulation dot1q' قبل أن يقبل المنفذ التحول إلى وضع Trunk.",
            "reference": "CCNA 200-301 Topic 2.3"
        },
        {
            "id": "ccna-access-12",
            "domain": "Network Access",
            "textEn": "Which MAC address entry is automatically flushed from a switch's CAM table when the aging timer expires without receiving new frames from that source?",
            "textAr": "أي إدخال في جدول عناوين MAC (CAM Table) يتم حذفه تلقائياً عند انتهاء مؤقت الشيخوخة (Aging Timer) دون استقبال إطارات جديدة من ذلك المصدر؟",
            "optionsEn": [
                "Static MAC address entry",
                "Dynamic MAC address entry",
                "Multicast group entry",
                "Switch CPU management address"
            ],
            "optionsAr": [
                "إدخال عنوان MAC الثابت (Static)",
                "إدخال عنوان MAC الديناميكي (Dynamic)",
                "إدخال مجموعة البث المتعدد",
                "عنوان إدارة معالج السويتش"
            ],
            "correctIndex": 1,
            "explanationEn": "Dynamically learned MAC address entries expire after the aging timer (default 300 seconds) if no frames with that source MAC arrive, preventing stale forwarding entries.",
            "explanationAr": "يتم تنظيف عناوين MAC المتعلمة ديناميكياً بعد انقضاء مؤقت الخمول (الافتراضي 300 ثانية) إذا لم تصل أي إطارات جديدة تحمل ذلك العنوان، للحفاظ على دقة التوجيه.",
            "reference": "CCNA 200-301 Topic 2.1"
        }
    ]

    # Domain 3: IP Connectivity & Routing (15 questions)
    ccna_routing = [
        {
            "id": "ccna-rout-01",
            "domain": "IP Connectivity",
            "textEn": "When a router receives a packet destined for 10.1.5.129, and its routing table contains: (1) 10.0.0.0/8 via R1, (2) 10.1.0.0/16 via R2, and (3) 10.1.5.128/26 via R3. Which route will be selected?",
            "textAr": "عندما يستقبل الراوتر حزمة متجهة إلى 10.1.5.129، ويحتوي جدول توجيهه على: (1) 10.0.0.0/8 عبر R1، و(2) 10.1.0.0/16 عبر R2، و(3) 10.1.5.128/26 عبر R3. أي مسار سيتم اختياره؟",
            "optionsEn": [
                "10.0.0.0/8 (Lowest Administrative Distance)",
                "10.1.0.0/16 (Lowest metric)",
                "10.1.5.128/26 (Longest Prefix Match)",
                "The packet will be load-balanced equally across all three"
            ],
            "optionsAr": [
                "10.0.0.0/8 (أقل مسافة إدارية)",
                "10.1.0.0/16 (أقل مقياس)",
                "10.1.5.128/26 (المسار الأطول قناعاً والأكثر تحديداً - Longest Prefix Match)",
                "سيتم توزيع الحمل بالتساوي بين المسارات الثلاثة"
            ],
            "correctIndex": 2,
            "explanationEn": "Routing decisions are made FIRST based on Longest Prefix Match (the route with the longest subnet mask that covers the destination IP). /26 is more specific than /16 or /8.",
            "explanationAr": "تتخذ قرارات التوجيه أولاً بناءً على مبدأ مطابقة البادئة الأطول (Longest Prefix Match)؛ حيث يُختار القناع الأكثر تخصيصاً (/26) قبل النظر للمسافة الإدارية أو المقياس.",
            "reference": "CCNA 200-301 Topic 3.1"
        },
        {
            "id": "ccna-rout-02",
            "domain": "IP Connectivity",
            "textEn": "What is the default Administrative Distance (AD) of an internal OSPF route in Cisco IOS?",
            "textAr": "ما هي المسافة الإدارية الافتراضية (AD) لمسار OSPF الداخلي في نظام تشغيل سيسكو IOS؟",
            "optionsEn": [
                "90",
                "110",
                "115",
                "120"
            ],
            "optionsAr": [
                "90",
                "110",
                "115",
                "120"
            ],
            "correctIndex": 1,
            "explanationEn": "OSPF has a default AD of 110. (Connected=0, Static=1, eBGP=20, EIGRP internal=90, IS-IS=115, RIP=120, iBGP=200).",
            "explanationAr": "تبلغ المسافة الإدارية لبروتوكول OSPF 110 افتراضياً (المسارات المتصلة=0، الثابتة=1، EIGRP=90، RIP=120).",
            "reference": "CCNA 200-301 Topic 3.2"
        },
        {
            "id": "ccna-rout-03",
            "domain": "IP Connectivity",
            "textEn": "How is a floating static route configured in Cisco IOS to act as a backup to an OSPF learned route?",
            "textAr": "كيف يتم تكوين مسار ثابت عائم (Floating Static Route) في سيسكو IOS ليعمل كمسار احتياطي لمسار تم تعلمه عبر OSPF؟",
            "optionsEn": [
                "ip route 0.0.0.0 0.0.0.0 192.168.1.1 1",
                "ip route 0.0.0.0 0.0.0.0 192.168.1.1 90",
                "ip route 0.0.0.0 0.0.0.0 192.168.1.1 115",
                "ip route 0.0.0.0 0.0.0.0 192.168.1.1 tag 110"
            ],
            "optionsAr": [
                "ip route 0.0.0.0 0.0.0.0 192.168.1.1 1",
                "ip route 0.0.0.0 0.0.0.0 192.168.1.1 90",
                "ip route 0.0.0.0 0.0.0.0 192.168.1.1 115",
                "ip route 0.0.0.0 0.0.0.0 192.168.1.1 tag 110"
            ],
            "correctIndex": 2,
            "explanationEn": "OSPF has an AD of 110. A floating static route must have an administrative distance higher than 110 (such as 115) so it only installs into the routing table if the primary OSPF route goes down.",
            "explanationAr": "المسافة الإدارية لـ OSPF هي 110؛ لذا يجب تعيين مسافة إدارية للمسار الثابت أعلى من 110 (مثل 115) لكي يظل كامناً ولا يظهر في جدول التوجيه إلا عند انهيار مسار OSPF الأساسي.",
            "reference": "CCNA 200-301 Topic 3.3"
        },
        {
            "id": "ccna-rout-04",
            "domain": "IP Connectivity",
            "textEn": "What are the two multicast destination addresses used by OSPFv2 for sending Hello and Link-State updates?",
            "textAr": "ما هما عنوانا البث المتعدد (Multicast) اللذان يستخدمهما بروتوكول OSPFv2 لإرسال رسائل الترحيب وتحديثات حالة الروابط؟",
            "optionsEn": [
                "224.0.0.9 and 224.0.0.10",
                "224.0.0.5 (All OSPF Routers) and 224.0.0.6 (All DR/BDR Routers)",
                "224.0.0.1 and 224.0.0.2",
                "239.255.255.250 and 224.0.1.1"
            ],
            "optionsAr": [
                "224.0.0.9 و 224.0.0.10",
                "224.0.0.5 (لكافة أجهزة OSPF) و 224.0.0.6 (لأجهزة DR/BDR فقط)",
                "224.0.0.1 و 224.0.0.2",
                "239.255.255.250 و 224.0.1.1"
            ],
            "correctIndex": 1,
            "explanationEn": "OSPFv2 uses 224.0.0.5 to communicate with all OSPF routers, and 224.0.0.6 to communicate specifically with Designated Routers (DR) and Backup Designated Routers (BDR).",
            "explanationAr": "يستخدم OSPFv2 العنوان 224.0.0.5 لمخاطبة جميع موجهات OSPF، والعنوان 224.0.0.6 للتواصل مع الموجه المعين (DR) والموجه المعين الاحتياطي (BDR).",
            "reference": "CCNA 200-301 Topic 3.4"
        },
        {
            "id": "ccna-rout-05",
            "domain": "IP Connectivity",
            "textEn": "In what order does an OSPF router choose its Router ID (RID) if not explicitly configured with the 'router-id' command?",
            "textAr": "ما هو الترتيب الذي يتبعه راوتر OSPF لاختيار معرف الراوتر (RID) إذا لم يتم تحديده يدوياً بأمر 'router-id'؟",
            "optionsEn": [
                "1. Highest IP among active physical interfaces, 2. Lowest loopback IP",
                "1. Highest IP among active loopback interfaces, 2. Highest IP among active physical interfaces",
                "1. Lowest MAC address, 2. Highest loopback IP",
                "Randomly generated 32-bit integer"
            ],
            "optionsAr": [
                "1. أعلى عنوان IP للواجهات الفيزيائية، 2. أقل عنوان لواجهة loopback",
                "1. أعلى عنوان IP بين واجهات Loopback النشطة، 2. أعلى عنوان IP بين الواجهات الفيزيائية النشطة",
                "1. أقل عنوان MAC، 2. أعلى عنوان لواجهة loopback",
                "رقم عشوائي من 32 بت"
            ],
            "correctIndex": 1,
            "explanationEn": "If no manual RID is configured, OSPF chooses the highest IPv4 address on any active loopback interface. If no loopbacks exist, it selects the highest IPv4 address on any active physical interface in the 'up/up' state.",
            "explanationAr": "إذا لم يُحدد المعرف يدوياً، يختار OSPF أعلى عنوان IP على واجهات Loopback المفعلة. وإذا لم توجد، يختار أعلى عنوان IP على أي واجهة فيزيائية نشطة بحالة up/up.",
            "reference": "CCNA 200-301 Topic 3.4"
        },
        {
            "id": "ccna-rout-06",
            "domain": "IP Connectivity",
            "textEn": "What state must two OSPF routers reach on a multi-access broadcast network when one of them is elected as a DROTHER and the other is also a DROTHER?",
            "textAr": "ما هي الحالة التي يستقر عندها راوتران من نوع DROTHER في شبكة متعددة الوصول (Broadcast) ضمن بروتوكول OSPF؟",
            "optionsEn": [
                "Down",
                "2-Way",
                "ExStart",
                "Full"
            ],
            "optionsAr": [
                "Down",
                "2-Way",
                "ExStart",
                "Full"
            ],
            "correctIndex": 1,
            "explanationEn": "On multi-access networks, DROTHER routers form full adjacencies (FULL state) ONLY with the DR and BDR. Between two DROTHER routers, the neighbor adjacency remains in the 2-Way state.",
            "explanationAr": "في شبكات البث المتعدد، تبني موجهات DROTHER علاقة جوار كاملة (FULL) مع الـ DR والـ BDR فقط، بينما تستقر العلاقة بين موجهين من نوع DROTHER في حالة 2-Way لتوفير الذاكرة وتفادي تكرار التحديثات.",
            "reference": "CCNA 200-301 Topic 3.4"
        },
        {
            "id": "ccna-rout-07",
            "domain": "IP Connectivity",
            "textEn": "Which command prevents OSPF Hello packets from being transmitted out an interface while still advertising the connected subnet into the OSPF domain?",
            "textAr": "ما هو الأمر الذي يمنع إرسال حزم الترحيب (Hello) عبر واجهة معينة مع الاستمرار في الإعلان عن شبكتها المتصلة في نطاق OSPF؟",
            "optionsEn": [
                "shutdown",
                "passive-interface",
                "no ip ospf hello",
                "ip ospf network point-to-point"
            ],
            "optionsAr": [
                "shutdown",
                "passive-interface",
                "no ip ospf hello",
                "ip ospf network point-to-point"
            ],
            "correctIndex": 1,
            "explanationEn": "The 'passive-interface <interface>' command suppresses OSPF Hello transmission and processing on that interface. It is standard best practice on LAN-facing interfaces where no downstream routers exist.",
            "explanationAr": "يمنع الأمر 'passive-interface' إرسال واستقبال حزم Hello عبر الواجهة، مما يحمي الشبكة من أجهزة التوجيه غير المصرح بها مع إبقاء الشبكة معلنة وموجهة لباقي الراوترات.",
            "reference": "CCNA 200-301 Topic 3.4"
        },
        {
            "id": "ccna-rout-08",
            "domain": "IP Connectivity",
            "textEn": "In a multi-area OSPF design, to which mandatory area must all non-backbone areas physically or logically connect to prevent routing loops?",
            "textAr": "في تصميم OSPF متعدد المناطق، ما هي المنطقة الإلزامية التي يجب أن ترتبط بها جميع المناطق الأخرى مادياً أو منطقياً لمنع حلقات التوجيه؟",
            "optionsEn": [
                "Area 1 (Stub area)",
                "Area 0 (Backbone area)",
                "Area 100 (Transit area)",
                "NSSA area"
            ],
            "optionsAr": [
                "المنطقة 1 (Stub area)",
                "المنطقة 0 (منطقة العمود الفقري - Backbone Area)",
                "المنطقة 100",
                "منطقة NSSA"
            ],
            "correctIndex": 1,
            "explanationEn": "OSPF requires a two-level hierarchical design where Area 0 (0.0.0.0) is the backbone area. All inter-area traffic must traverse Area 0 to enforce loop-free loop-prevention rules.",
            "explanationAr": "يفرض OSPF تصميماً هرمياً ثنائي المستوى تكون فيه المنطقة 0 (Backbone) هي المركز الإلزامي، ويجب أن تمر كل حركة المرور بين المناطق عبر المنطقة 0 لمنع حلقات التوجيه.",
            "reference": "CCNA 200-301 Topic 3.4"
        },
        {
            "id": "ccna-rout-09",
            "domain": "IP Connectivity",
            "textEn": "What metric does OSPF use to determine the best path to a destination?",
            "textAr": "ما هو المقياس (Metric) الذي يعتمده بروتوكول OSPF لتحديد المسار الأفضل نحو الوجهة؟",
            "optionsEn": [
                "Hop count",
                "Cost, calculated as Reference Bandwidth / Interface Bandwidth",
                "Composite of Bandwidth and Delay",
                "Round-trip ping latency"
            ],
            "optionsAr": [
                "عدد القفزات (Hop count)",
                "التكلفة (Cost)، وتُحسب بقسمة النطاق الترددي المرجعي على النطاق الترددي للواجهة",
                "المقياس المركب للسرعة والتأخير (Bandwidth & Delay)",
                "زمن التأخير لرسائل البينج"
            ],
            "correctIndex": 1,
            "explanationEn": "OSPF uses Cost, which is inversely proportional to bandwidth: Cost = 100 Mbps / interface bandwidth (by default). On modern Gigabit/10G networks, 'auto-cost reference-bandwidth' must be adjusted.",
            "explanationAr": "يعتمد OSPF على التكلفة (Cost) المحسوبة من: النطاق الترددي المرجعي مقسوماً على سرعة الواجهة. في الشبكات الحديثة يلزم رفع النطاق المرجعي عبر auto-cost reference-bandwidth لتمييز سرعات 1G و 10G.",
            "reference": "CCNA 200-301 Topic 3.4"
        },
        {
            "id": "ccna-rout-10",
            "domain": "IP Connectivity",
            "textEn": "What must match between two OSPF routers before they can successfully form an adjacency?",
            "textAr": "ما هي المعايير التي يجب أن تتطابق بين راوترين لتكوين علاقة جوار OSPF بنجاح؟",
            "optionsEn": [
                "Router ID and Hostname",
                "Area ID, Subnet Mask, Hello/Dead Timers, and Authentication credentials",
                "Process ID and Autonomous System Number",
                "Interface MAC addresses"
            ],
            "optionsAr": [
                "معرف الراوتر واسم الجهاز",
                "رقم المنطقة (Area ID)، وقناع الشبكة، ومؤقتات Hello/Dead، وبيانات المصادقة",
                "رقم العملية (Process ID) ورقم النظام المستقل (AS)",
                "عناوين MAC للواجهات"
            ],
            "correctIndex": 1,
            "explanationEn": "To establish OSPF adjacency, routers on a shared link must agree on: Area ID, Subnet/Mask, Hello & Dead intervals, MTU, stub area flags, and authentication password.",
            "explanationAr": "لبناء علاقة جوار OSPF، يجب تطابق: رقم المنطقة (Area ID)، وقناع الشبكة، ومؤقتات الترحيب والوفاة (Hello/Dead)، وحجم MTU، وخيارات المصادقة.",
            "reference": "CCNA 200-301 Topic 3.4"
        },
        {
            "id": "ccna-rout-11",
            "domain": "IP Connectivity",
            "textEn": "What is the primary role of First Hop Redundancy Protocols (FHRP) such as HSRP, VRRP, and GLBP in an enterprise campus?",
            "textAr": "ما هو الدور الأساسي لبروتوكولات تكرار القفزة الأولى (FHRP) مثل HSRP و VRRP في شبكات المؤسسات؟",
            "optionsEn": [
                "Distribute dynamic routing tables across the Internet",
                "Provide a default gateway IP address that transparently fails over between redundant routers",
                "Synchronize firewall state tables",
                "Aggregate physical Ethernet links into a port channel"
            ],
            "optionsAr": [
                "توزيع جداول التوجيه الديناميكية عبر الإنترنت",
                "توفير عنوان بوابة افتراضية (Default Gateway) ينتقل بسلاسة عند تعطل أحد الراوترات الاحتياطية",
                "مزامنة جداول الجلسات لجدران الحماية",
                "دمج كابلات الإيثرنت في قناة موحدة"
            ],
            "correctIndex": 1,
            "explanationEn": "FHRP provides high availability for endpoint devices by presenting a shared Virtual IP (VIP) and Virtual MAC as their default gateway, dynamically electing an Active/Master router and Standby/Backup router.",
            "explanationAr": "توفر بروتوكولات FHRP استمرارية الاتصال للأجهزة الطرفية عبر مشاركة عنوان IP افتراضي وبوابة موحدة، مع انتقال الحمل تلقائياً للموجه الاحتياطي عند تعطل الموجه الأساسي دون انقطاع خدمة المستخدم.",
            "reference": "CCNA 200-301 Topic 3.5"
        },
        {
            "id": "ccna-rout-12",
            "domain": "IP Connectivity",
            "textEn": "In Cisco Hot Standby Router Protocol (HSRPv2), which virtual MAC address format is assigned to standby group 10?",
            "textAr": "في بروتوكول HSRPv2 من سيسكو، ما هي صيغة عنوان MAC الافتراضي المخصصة لمجموعة HSRP رقم 10؟",
            "optionsEn": [
                "0000.0c07.ac0a",
                "0000.0c9f.f00a",
                "0007.b400.010a",
                "ffff.ffff.ffff"
            ],
            "optionsAr": [
                "0000.0c07.ac0a",
                "0000.0c9f.f00a",
                "0007.b400.010a",
                "ffff.ffff.ffff"
            ],
            "correctIndex": 1,
            "explanationEn": "HSRPv2 uses virtual MAC range 0000.0C9F.Fxxx (where xxx is the 12-bit hex group number; group 10 is 00a -> 0000.0c9f.f00a). HSRPv1 uses 0000.0c07.acxx.",
            "explanationAr": "يستخدم HSRPv2 النطاق 0000.0C9F.Fxxx (حيث xxx هو رقم المجموعة بالنظام السداسي عشر؛ المجموعة 10 تكتب 00a فيصبح 0000.0c9f.f00a). بينما يستخدم الإصدار الأول 0000.0c07.acxx.",
            "reference": "CCNA 200-301 Topic 3.5"
        },
        {
            "id": "ccna-rout-13",
            "domain": "IP Connectivity",
            "textEn": "What feature must be enabled on an HSRP router with a higher priority so that it immediately regains the Active role upon recovering from a reboot?",
            "textAr": "ما هي الميزة التي يجب تفعيلها على راوتر HSRP ذي الأولوية الأعلى لكي يستعيد دوره كراوتر نشط (Active) فور إعادة تشغيله؟",
            "optionsEn": [
                "standby 1 priority 120",
                "standby 1 preempt",
                "standby 1 track",
                "standby 1 timers 1 3"
            ],
            "optionsAr": [
                "standby 1 priority 120",
                "standby 1 preempt (ميزة الاستباق / استرداد الدور)",
                "standby 1 track",
                "standby 1 timers 1 3"
            ],
            "correctIndex": 1,
            "explanationEn": "By default, HSRP does not preempt an existing Active router even if a recovered router has a higher priority. The 'standby <group> preempt' command instructs the router to assert the Active role immediately.",
            "explanationAr": "افتراضياً، لا ينتزع راوتر HSRP الدور النشط من الراوتر الحالي حتى لو كانت أولويته أعلى. يتيح الأمر 'preempt' استعادة الدور النشط فور عودة الراوتر للعمل.",
            "reference": "CCNA 200-301 Topic 3.5"
        },
        {
            "id": "ccna-rout-14",
            "domain": "IP Connectivity",
            "textEn": "Which IPv6 transition mechanism encapsulates IPv6 packets inside IPv4 headers (IP protocol 41) to traverse an IPv4-only ISP network?",
            "textAr": "ما هي آلية انتقال IPv6 التي تُغلف حزم IPv6 داخل ترويسات IPv4 (بروتوكول 41) لعبور شبكة مزود خدمة تعمل بـ IPv4 فقط؟",
            "optionsEn": [
                "Dual-stack",
                "IPv6-over-IPv4 manual GRE / 6to4 tunneling",
                "NAT64 / DNS64",
                "SLAAC"
            ],
            "optionsAr": [
                "التشغيل المزدوج (Dual-stack)",
                "أنفاق تغليف IPv6 عبر IPv4 (Manual/6to4 Tunneling)",
                "ترجمة NAT64 / DNS64",
                "التكوين التلقائي بدون خادم SLAAC"
            ],
            "correctIndex": 1,
            "explanationEn": "Tunneling encapsulates IPv6 packets inside IPv4 packets across an IPv4 backbone. Dual-stack runs both protocols simultaneously, and NAT64 translates between IPv6 and IPv4 networks.",
            "explanationAr": "تقوم تقنية الأنفاق بتغليف حزم IPv6 كحمولة داخل حزم IPv4 لتمريرها عبر شبكة قديمة. بينما Dual-Stack يُشغل البرتوكولين بالتوازي، و NAT64 يقوم بالترجمة بينهما.",
            "reference": "CCNA 200-301 Topic 1.9"
        },
        {
            "id": "ccna-rout-15",
            "domain": "IP Connectivity",
            "textEn": "What type of route is denoted by 'S*' in the Cisco IOS routing table output?",
            "textAr": "ما هو نوع المسار المشار إليه بالرمز 'S*' في مخرجات جدول توجيه سيسكو IOS؟",
            "optionsEn": [
                "Subnetted Static route",
                "Candidate Default Static route (Gateway of Last Resort)",
                "Summary OSPF route",
                "Statically pinned multicast route"
            ],
            "optionsAr": [
                "مسار ثابت لشبكة فرعية",
                "مسار ثابت افتراضي مرشح (بوابة الملاذ الأخير - Gateway of Last Resort)",
                "مسار OSPF ملخص",
                "مسار بث متعدد ثابت"
            ],
            "correctIndex": 1,
            "explanationEn": "In the Cisco IOS routing table, 'S' denotes a static route and '*' indicates a candidate default route (0.0.0.0/0), which serves as the Gateway of Last Resort for packets without more specific matches.",
            "explanationAr": "يشير الرمز 'S' إلى مسار ثابت (Static) والرمز '*' إلى أنه مسار افتراضي مرشح (0.0.0.0/0) ليكون بوابة الملاذ الأخير لكافة الحزم التي لا تجد مساراً محدداً.",
            "reference": "CCNA 200-301 Topic 3.1"
        }
    ]

    # Domain 4: IP Services (6 questions)
    ccna_services = [
        {
            "id": "ccna-serv-01",
            "domain": "IP Services",
            "textEn": "A router interface receives a broadcast DHCP Discover from a local client. Which interface configuration command forwards this request as a unicast packet to an external DHCP server at 10.0.0.50?",
            "textAr": "استقبلت واجهة الراوتر رسالة بث DHCP Discover من عميل محلي. ما هو أمر التكوين على الواجهة الذي يعيد توجيه هذا الطلب كحزمة أحادية (Unicast) إلى خادم DHCP خارجي بعنوان 10.0.0.50؟",
            "optionsEn": [
                "ip dhcp pool SERVER",
                "ip helper-address 10.0.0.50",
                "ip dhcp relay enable",
                "ip forward-protocol udp 67"
            ],
            "optionsAr": [
                "ip dhcp pool SERVER",
                "ip helper-address 10.0.0.50",
                "ip dhcp relay enable",
                "ip forward-protocol udp 67"
            ],
            "correctIndex": 1,
            "explanationEn": "The 'ip helper-address <ip>' command configures the router as a DHCP Relay Agent, converting client UDP broadcasts (ports 67/68) into unicast packets routed directly to the centralized DHCP server.",
            "explanationAr": "يعمل الأمر 'ip helper-address' كوكيل ترحيل لرسائل DHCP (Relay Agent)، حيث يحول رسائل البث العام للعملاء إلى حزم أحادية موجهة مباشرة لخادم DHCP المركزي عبر الشبكة.",
            "reference": "CCNA 200-301 Topic 4.1"
        },
        {
            "id": "ccna-serv-02",
            "domain": "IP Services",
            "textEn": "Which NAT technique maps thousands of private internal IP addresses to a single public IP address by tracking unique Layer 4 source port numbers?",
            "textAr": "ما هي تقنية ترجمة العناوين (NAT) التي تربط آلاف العناوين الداخلية الخاصة بعنوان IP عام واحد عبر تتبع أرقام منافذ الطبقة الرابعة؟",
            "optionsEn": [
                "Static NAT (One-to-One)",
                "Port Address Translation (PAT / NAT Overload)",
                "Dynamic NAT Pool",
                "Carrier-Grade NAT (CGNAT) without port translation"
            ],
            "optionsAr": [
                "ترجمة العناوين الثابتة (Static NAT واحد لواحد)",
                "ترجمة عناوين المنافذ (PAT / NAT Overload)",
                "مجموعة ترجمة العناوين الديناميكية بدون منافذ",
                "ترجمة مستوى مزود الخدمة دون تتبع المنافذ"
            ],
            "correctIndex": 1,
            "explanationEn": "Port Address Translation (PAT, also called NAT Overload) allows thousands of internal hosts to share one or a few public IPs by assigning each connection a unique source TCP/UDP port number.",
            "explanationAr": "تتيح تقنية PAT (المعروفة بـ NAT Overload) لآلاف الأجهزة الداخلية مشاركة عنوان إنترنت عام واحد عبر تمييز كل جلسة برقم منفذ فريد في طبقة النقل.",
            "reference": "CCNA 200-301 Topic 4.2"
        },
        {
            "id": "ccna-serv-03",
            "domain": "IP Services",
            "textEn": "What Network Time Protocol (NTP) stratum level is assigned to an atomic clock or GPS receiver connected directly to an NTP server?",
            "textAr": "ما هو مستوى الطبقة (Stratum Level) في بروتوكول توقيت الشبكة (NTP) المخصص لساعة ذرية أو مستقبل GPS متصل مباشرة بخادم توقيت؟",
            "optionsEn": [
                "Stratum 0",
                "Stratum 1",
                "Stratum 16",
                "Stratum 255"
            ],
            "optionsAr": [
                "الطبقة 0 (Stratum 0)",
                "الطبقة 1 (Stratum 1)",
                "الطبقة 16 (غير متزامن)",
                "الطبقة 255"
            ],
            "correctIndex": 0,
            "explanationEn": "Atomic clocks and GPS reference clocks are Stratum 0 devices. The servers directly connected to Stratum 0 devices are Stratum 1 servers. Stratum 16 indicates an unsynchronized device.",
            "explanationAr": "تُصنف الساعات الذرية ومستقبلات GPS كأجهزة Stratum 0. وتصبح الخوادم المتصلة بها مباشرة خوادم Stratum 1. بينما يشير الرقم 16 إلى جهاز غير متزامن تماماً.",
            "reference": "CCNA 200-301 Topic 4.3"
        },
        {
            "id": "ccna-serv-04",
            "domain": "IP Services",
            "textEn": "Which SNMP version introduces message integrity, authentication (SHA/MD5), and encryption (AES/DES) via user-based security (USM)?",
            "textAr": "أي إصدار من بروتوكول إدارة الشبكة (SNMP) يقدم سلامة الرسائل والمصادقة (SHA/MD5) والتشفير (AES/DES) عبر نموذج الأمان القائم على المستخدمين (USM)؟",
            "optionsEn": [
                "SNMPv1",
                "SNMPv2c",
                "SNMPv3",
                "SNMPv4"
            ],
            "optionsAr": [
                "SNMPv1",
                "SNMPv2c",
                "SNMPv3",
                "SNMPv4"
            ],
            "correctIndex": 2,
            "explanationEn": "SNMPv3 provides secure access by combining authentication and encryption. The 'authPriv' security level ensures both cryptographic authentication and AES payload encryption, replacing cleartext community strings.",
            "explanationAr": "يقدم SNMPv3 أماناً كاملاً بدعم المصادقة والتشفير (مستوى authPriv) عبر نموذج USM، متجاوزاً كلمات المجتمع (Community Strings) غير المشفرة في الإصدارين 1 و 2c.",
            "reference": "CCNA 200-301 Topic 4.4"
        },
        {
            "id": "ccna-serv-05",
            "domain": "IP Services",
            "textEn": "What is the primary role of the Domain Name System (DNS) in IP networks?",
            "textAr": "ما هو الدور الأساسي لنظام أسماء النطاقات (DNS) في شبكات IP؟",
            "optionsEn": [
                "Assign dynamic IP addresses to workstations",
                "Resolve human-readable fully qualified domain names (FQDNs) to numerical IP addresses",
                "Encrypt web traffic using SSL certificates",
                "Route packets across WAN circuits"
            ],
            "optionsAr": [
                "توزيع عناوين IP ديناميكية لمحطات العمل",
                "ترجمة أسماء النطاقات المقروءة (FQDNs) إلى عناوين IP رقمية",
                "تشفير حركة مرور الويب باستخدام شهادات SSL",
                "توجيه الحزم عبر شبكات الاتصال الموسعة WAN"
            ],
            "correctIndex": 1,
            "explanationEn": "DNS translates human-friendly domain names (e.g. www.cisco.com) into IP addresses (such as 72.163.4.185) so computers can address and route network traffic.",
            "explanationAr": "يقوم نظام DNS بترجمة أسماء النطاقات السهلة الحفظ للبشر إلى عناوين IP تفهمها الأجهزة والشبكات لتوجيه الاتصال بشكل صحيح.",
            "reference": "CCNA 200-301 Topic 4.5"
        },
        {
            "id": "ccna-serv-06",
            "domain": "IP Services",
            "textEn": "Which Syslog severity level corresponds to 'Severity 3' indicating a condition that affects device operations but does not require immediate system shutdown?",
            "textAr": "أي مستوى من مستويات رسائل سجل النظام (Syslog) يمثل 'المستوى 3' ويشير إلى حالة تؤثر على تشغيل الجهاز ولكنها لا تتطلب إيقاف النظام فوراً؟",
            "optionsEn": [
                "Alert (Severity 1)",
                "Error (Severity 3)",
                "Warning (Severity 4)",
                "Informational (Severity 6)"
            ],
            "optionsAr": [
                "تنبيه طارئ - Alert (المستوى 1)",
                "خطأ تشغيلي - Error (المستوى 3)",
                "تحذير - Warning (المستوى 4)",
                "معلوماتي - Informational (المستوى 6)"
            ],
            "correctIndex": 1,
            "explanationEn": "Syslog levels run 0 to 7: 0=Emergency, 1=Alert, 2=Critical, 3=Error, 4=Warning, 5=Notification, 6=Informational, 7=Debugging. Severity 3 is Error.",
            "explanationAr": "مستويات سجل النظام تبدأ من 0 إلى 7: (0 طوارئ، 1 تنبيه، 2 حرج، 3 خطأ Error، 4 تحذير، 5 إشعار، 6 معلوماتي، 7 تصحيح أخطاء).",
            "reference": "CCNA 200-301 Topic 4.6"
        }
    ]

    # Domain 5: Security Fundamentals (9 questions)
    ccna_sec = [
        {
            "id": "ccna-sec-01",
            "domain": "Security Fundamentals",
            "textEn": "Where should a Standard Access Control List (numbered 1-99) be placed to minimize unintended packet drops while maintaining network performance?",
            "textAr": "أين يجب وضع قائمة التحكم في الوصول القياسية (Standard ACL بأرقام 1-99) لتقليل حظر الحزم غير المقصود مع الحفاظ على الأداء؟",
            "optionsEn": [
                "As close to the source as possible",
                "As close to the destination as possible",
                "On the core switch trunk interfaces only",
                "At the ISP boundary edge router"
            ],
            "optionsAr": [
                "في أقرب مكان ممكن من المصدر",
                "في أقرب مكان ممكن من الوجهة (Destination)",
                "على منافذ Trunk للمحول المركزي فقط",
                "عند راوتر حافة مزود خدمة الإنترنت"
            ],
            "correctIndex": 1,
            "explanationEn": "Standard ACLs evaluate ONLY source IP addresses. If placed near the source, they inadvertently block traffic to all destinations. Therefore, Standard ACLs must be placed as close to the destination as possible. (Extended ACLs are placed close to source).",
            "explanationAr": "تفحص قوائم الوصول القياسية (Standard ACL) عنوان المصدر فقط؛ لذا إذا وُضعت قرب المصدر ستحظر الوصول لكافة الوجهات الأخرى غير المعنية. لهذا السبب توضع دائماً في أقرب مكان ممكن من الوجهة.",
            "reference": "CCNA 200-301 Topic 5.1"
        },
        {
            "id": "ccna-sec-02",
            "domain": "Security Fundamentals",
            "textEn": "What are the three port security violation modes in Cisco IOS, and which mode drops violating packets AND increments the security violation counter without shutting the port down?",
            "textAr": "ما هي أوضاع انتهاك أمان المنافذ (Port Security Violation) في سيسكو، وأي وضع يحظر الحزم المخالفة ويزيد عداد الانتهاكات دون إغلاق المنفذ؟",
            "optionsEn": [
                "Protect, Restrict, Shutdown; 'Restrict' mode drops traffic and increments counter.",
                "Protect, Restrict, Shutdown; 'Protect' mode shuts down the port.",
                "Disabled, Active, Logging; 'Logging' mode restarts the switch.",
                "Block, Alert, Drop; 'Alert' drops the port into VLAN 999."
            ],
            "optionsAr": [
                "Protect و Restrict و Shutdown؛ وضع 'Restrict' يسقط الحزم ويزيد العداد ويرسل تنبيه Syslog دون إغلاق المنفذ.",
                "Protect و Restrict و Shutdown؛ وضع 'Protect' يغلق المنفذ فوراً.",
                "Disabled و Active و Logging.",
                "Block و Alert و Drop."
            ],
            "correctIndex": 0,
            "explanationEn": "The three modes are: Protect (drops traffic silently), Restrict (drops traffic, increments violation counter, and generates SNMP/Syslog alerts), and Shutdown (default: drops traffic and places port into err-disabled).",
            "explanationAr": "الأوضاع الثلاثة هي: Protect (يحظر بصمت)، و Restrict (يحظر ويزيد العداد ويرسل إشعار Syslog)، و Shutdown (الافتراضي: يغلق المنفذ ويضعه في حالة err-disabled).",
            "reference": "CCNA 200-301 Topic 5.2"
        },
        {
            "id": "ccna-sec-03",
            "domain": "Security Fundamentals",
            "textEn": "Which Layer 2 security feature validates DHCP messages from untrusted ports and builds a binding database of valid IP-to-MAC mappings?",
            "textAr": "ما هي ميزة أمان الطبقة الثانية التي تفحص رسائل DHCP القادمة من المنافذ غير الموثوقة وتبني قاعدة بيانات بروابط IP إلى MAC الصالحة؟",
            "optionsEn": [
                "Dynamic ARP Inspection (DAI)",
                "DHCP Snooping",
                "IP Source Guard (IPSG)",
                "PortFast BPDU Guard"
            ],
            "optionsAr": [
                "الفحص الديناميكي لرسائل ARP (DAI)",
                "مراقبة بروتوكول الـ DHCP (DHCP Snooping)",
                "حارس مصدر الـ IP (IP Source Guard)",
                "حارس إطارات PortFast BPDU"
            ],
            "correctIndex": 1,
            "explanationEn": "DHCP Snooping designates switchports as trusted (connected to legitimate DHCP servers/uplinks) or untrusted (user access ports). It filters unauthorized DHCP Offer/Ack messages and populates the DHCP Snooping Binding Table.",
            "explanationAr": "تحدد ميزة DHCP Snooping المنافذ الموثوقة (المتصلة بخوادم DHCP الأصلية) وغير الموثوقة، وتمنع الخوادم الوهمية وتبني جدول الربط المعتمد للـ IP والـ MAC.",
            "reference": "CCNA 200-301 Topic 5.3"
        },
        {
            "id": "ccna-sec-04",
            "domain": "Security Fundamentals",
            "textEn": "What prerequisite feature must be enabled on a switch before Dynamic ARP Inspection (DAI) can validate ARP replies to mitigate ARP spoofing?",
            "textAr": "ما هي الميزة الأساسية التي يجب تفعيلها أولاً على السويتش لكي تتمكن ميزة DAI من فحص ردود ARP ومنع هجمات التسميم والاختراق (ARP Spoofing)؟",
            "optionsEn": [
                "Spanning Tree Root Guard",
                "DHCP Snooping",
                "Private VLANs",
                "TACACS+ Authentication"
            ],
            "optionsAr": [
                "حارس الجذر لشجرة الامتداد Root Guard",
                "مراقبة رسائل الـ DHCP (DHCP Snooping)",
                "الشبكات الافتراضية الخاصة Private VLANs",
                "مصادقة خادم TACACS+"
            ],
            "correctIndex": 1,
            "explanationEn": "Dynamic ARP Inspection relies directly on the DHCP Snooping Binding Table (or static ARP access-lists) to verify whether incoming ARP replies contain authentic IP-to-MAC associations.",
            "explanationAr": "تعتمد ميزة Dynamic ARP Inspection (DAI) كلياً على جدول ربط DHCP Snooping للتحقق من صحة ردود ARP ومنع هجمات تزوير عناوين MAC ورجل في المنتصف (Man-in-the-Middle).",
            "reference": "CCNA 200-301 Topic 5.3"
        },
        {
            "id": "ccna-sec-05",
            "domain": "Security Fundamentals",
            "textEn": "What implicit rule is automatically present at the very end of every Cisco Access Control List?",
            "textAr": "ما هي القاعدة الضمنية الموجودة تلقائياً في نهاية كل قائمة تحكم في الوصول (ACL) في سيسكو؟",
            "optionsEn": [
                "permit ip any any",
                "deny ip any any",
                "permit icmp any any",
                "log all matches"
            ],
            "optionsAr": [
                "السماح لكافة الحزم (permit ip any any)",
                "حظر ورفض كافة الحزم (deny ip any any)",
                "السماح لحزم بروتوكول ICMP فقط",
                "تسجيل كافة التطابقات تلقائياً"
            ],
            "correctIndex": 1,
            "explanationEn": "Every Cisco ACL concludes with an implicit 'deny ip any any'. If a packet does not match any configured permit statement, it is silently dropped.",
            "explanationAr": "تنتهي كل قائمة وصول ACL بسطر ضمني غير مرئي يحظر كافة الحزم 'deny ip any any'؛ فإذا لم تطابق الحزمة أي سطر سماح سابق فسيتم إسقاطها فوراً.",
            "reference": "CCNA 200-301 Topic 5.1"
        },
        {
            "id": "ccna-sec-06",
            "domain": "Security Fundamentals",
            "textEn": "What are the three pillars of AAA network security management?",
            "textAr": "ما هي الأركان الثلاثة لإدارة أمان الشبكات وفق نموذج AAA؟",
            "optionsEn": [
                "Authentication, Authorization, Accounting",
                "Access, Administration, Auditing",
                "Availability, Accuracy, Authentication",
                "Alerts, Anomaly, Action"
            ],
            "optionsAr": [
                "المصادقة (Authentication)، والترخيص والصلاحيات (Authorization)، والمحاسبة وتتبع السجلات (Accounting)",
                "الوصول، والإدارة، والتدقيق",
                "التوافرية، والدقة، والمصادقة",
                "التنبيهات، والشذوذ، والإجراء"
            ],
            "correctIndex": 0,
            "explanationEn": "AAA stands for Authentication (proving who you are), Authorization (determining what commands/resources you are allowed to access), and Accounting (logging what actions you performed and for how long).",
            "explanationAr": "يرمز نموذج AAA إلى: المصادقة (إثبات هوية المستخدم)، والترخيص (تحديد ما يُسمح له بفعله من أوامر)، والمحاسبة (تسجيل ما نفذه بدقة وتوثيق الجلسات).",
            "reference": "CCNA 200-301 Topic 5.4"
        },
        {
            "id": "ccna-sec-07",
            "domain": "Security Fundamentals",
            "textEn": "What is the primary difference between TACACS+ and RADIUS protocols?",
            "textAr": "ما هو الفارق الأساسي بين بروتوكولي TACACS+ و RADIUS في بيئات إدارة الشبكات؟",
            "optionsEn": [
                "TACACS+ uses UDP and encrypts only the password; RADIUS uses TCP and encrypts the entire packet.",
                "TACACS+ uses TCP port 49 and encrypts the entire packet payload; RADIUS uses UDP and encrypts only the password.",
                "RADIUS separates authentication and authorization; TACACS+ combines them.",
                "TACACS+ is an open IETF standard; RADIUS is proprietary to Cisco."
            ],
            "optionsAr": [
                "يستخدم TACACS+ بروتوكول UDP ويشفر كلمة المرور فقط، بينما يستخدم RADIUS بروتوكول TCP.",
                "يستخدم TACACS+ بروتوكول TCP المنفذ 49 ويشفر كامل الحزمة؛ بينما يستخدم RADIUS بروتوكول UDP ويشفر كلمة المرور فقط.",
                "يفصل RADIUS بين المصادقة والترخيص بينما يدمجهما TACACS+.",
                "يعتبر TACACS+ معياراً مفتوحاً بينما RADIUS ملكية خاصة لسيسكو."
            ],
            "correctIndex": 1,
            "explanationEn": "TACACS+ operates over TCP 49, separates Authentication/Authorization/Accounting modularly, and encrypts the complete packet body. RADIUS operates over UDP (ports 1812/1813), combines authentication and authorization, and encrypts only the password field.",
            "explanationAr": "يعمل TACACS+ عبر TCP 49 ويفصل وظائف AAA بدقة ويشفر جسم الحزمة بالكامل. بينما يعمل RADIUS عبر UDP ويدمج المصادقة والترخيص ويشفر كلمة المرور فقط.",
            "reference": "CCNA 200-301 Topic 5.4"
        },
        {
            "id": "ccna-sec-08",
            "domain": "Security Fundamentals",
            "textEn": "In an IPsec VPN tunnel, which protocol provides data confidentiality (encryption) along with authentication and integrity?",
            "textAr": "في نفق شبكة افتراضية خاصة (IPsec VPN)، أي بروتوكول يوفر سرية البيانات (التشفير) إلى جانب المصادقة وسلامة البيانات؟",
            "optionsEn": [
                "Authentication Header (AH, IP Protocol 51)",
                "Encapsulating Security Payload (ESP, IP Protocol 50)",
                "Internet Key Exchange (IKE UDP 500)",
                "Generic Routing Encapsulation (GRE IP Protocol 47)"
            ],
            "optionsAr": [
                "ترويسة المصادقة (AH - بروتوكول IP رقم 51)",
                "تغليف الأمان المشفر (ESP - بروتوكول IP رقم 50)",
                "بروتوكول تبادل المفاتيح IKE",
                "تغليف التوجيه العام GRE"
            ],
            "correctIndex": 1,
            "explanationEn": "ESP (IP protocol 50) provides encryption (confidentiality), authentication, and anti-replay services. AH (IP protocol 51) provides integrity and authentication only, with NO encryption.",
            "explanationAr": "يوفر بروتوكول ESP (رقم 50) تشفير البيانات وسريتها الكاملة إلى جانب المصادقة ومنع هجمات التكرار. بينما يوفر بروتوكول AH التحقق من السلامة دون أي تشفير للحمولة.",
            "reference": "CCNA 200-301 Topic 5.5"
        },
        {
            "id": "ccna-sec-09",
            "domain": "Security Fundamentals",
            "textEn": "What type of attack involves an attacker sending fraudulent unsolicited ARP replies across a local network segment to link their MAC address with the default gateway's IP address?",
            "textAr": "ما هو نوع الهجوم الذي يقوم فيه المهاجم بإرسال ردود ARP احتيالية غير مطلوبة عبر الشبكة لربط عنوان MAC الخاص به بعنوان IP للبوابة الافتراضية؟",
            "optionsEn": [
                "Smurf attack",
                "ARP Spoofing / ARP Poisoning",
                "DNS Amplification attack",
                "Buffer Overflow attack"
            ],
            "optionsAr": [
                "هجوم السنافر (Smurf Attack)",
                "تسميم جدول الـ ARP وانتحال الهوية (ARP Spoofing / Poisoning)",
                "هجوم تضخيم خوادم الـ DNS",
                "هجوم طفح الذاكرة المؤقتة (Buffer Overflow)"
            ],
            "correctIndex": 1,
            "explanationEn": "ARP Spoofing (ARP Cache Poisoning) tricks endpoints and switches into redirecting target traffic through the attacker's machine, enabling Man-in-the-Middle (MitM) eavesdropping or credential theft.",
            "explanationAr": "هجوم تسميم ARP يخدع الأجهزة ومحولات الشبكة لتوجيه حركة المرور عبر جهاز المهاجم، مما يتيح له التجسس واعتراض كلمات المرور وهجمات Man-in-the-Middle.",
            "reference": "CCNA 200-301 Topic 5.3"
        }
    ]

    # Domain 6: Automation & Programmability (6 questions)
    ccna_auto = [
        {
            "id": "ccna-auto-01",
            "domain": "Automation",
            "textEn": "In Software-Defined Networking (SDN), which architectural plane is centralized onto a software controller to make global forwarding and policy decisions?",
            "textAr": "في بنية الشبكات المعرفة بالبرمجيات (SDN)، أي مستوى معماري يتم تجميعه مركزياً في وحدة التحكم البرمجية لاتخاذ قرارات التوجيه والسياسات العامة؟",
            "optionsEn": [
                "Data plane (Forwarding plane)",
                "Control plane",
                "Management plane",
                "Physical cabling plane"
            ],
            "optionsAr": [
                "مستوى البيانات والتمرير (Data Plane)",
                "مستوى التحكم والقرارات (Control Plane)",
                "مستوى الإدارة (Management Plane)",
                "المستوى المادي للكابلات"
            ],
            "correctIndex": 1,
            "explanationEn": "SDN decouples the Control plane (routing intelligence, path determination) from the Data plane (hardware packet forwarding) and centralizes it on an SDN Controller like Cisco DNA Spaces / Catalyst Center.",
            "explanationAr": "تقوم بنية SDN بفصل مستوى التحكم (Control Plane) عن مستوى البيانات (Data Plane) وتمركزه في نظام برمجي مركزي لإدارة التوجيه والسياسات بذكاء ومرونة.",
            "reference": "CCNA 200-301 Topic 6.1"
        },
        {
            "id": "ccna-auto-02",
            "domain": "Automation",
            "textEn": "Which API direction connects an SDN controller to external applications, orchestration systems, and business logic scripts?",
            "textAr": "أي واجهة برمجة تطبيقات (API) تربط وحدة تحكم SDN بالتطبيقات الخارجية وأنظمة الأتمتة ونصوص الأعمال البرمجية؟",
            "optionsEn": [
                "Southbound APIs",
                "Northbound APIs (REST APIs)",
                "Eastbound APIs",
                "Serial RS-232 interfaces"
            ],
            "optionsAr": [
                "واجهات الاتصال الجنوبية (Southbound APIs)",
                "واجهات الاتصال الشمالية (Northbound APIs مثل REST)",
                "واجهات الاتصال الشرقية (Eastbound APIs)",
                "واجهات الكونسول التسلسلية RS-232"
            ],
            "correctIndex": 1,
            "explanationEn": "Northbound APIs allow applications and automation scripts to interact with the SDN controller (typically using RESTful JSON/HTTPS). Southbound APIs (OpenFlow, NETCONF, RESTCONF) communicate down to physical network devices.",
            "explanationAr": "تتيح واجهات البرمجة الشمالية (Northbound APIs) لتطبيقات الأعمال ونصوص بايثون التواصل مع وحدة التحكم SDN عبر طلبات REST. بينما تتواصل واجهات Southbound نحو أجهزة الشبكة المادية في الأسفل.",
            "reference": "CCNA 200-301 Topic 6.2"
        },
        {
            "id": "ccna-auto-03",
            "domain": "Automation",
            "textEn": "Which HTTP method is utilized in a RESTful API to update or replace an existing configuration resource entirely?",
            "textAr": "ما هي طريقة بروتوكول HTTP المستخدمة في واجهات RESTful API لتحديث أو استبدال مورد تكوين موجود بالكامل؟",
            "optionsEn": [
                "GET",
                "POST",
                "PUT",
                "DELETE"
            ],
            "optionsAr": [
                "GET (للقراءة والاسترجاع)",
                "POST (لإنشاء عنصر جديد)",
                "PUT (لتحديث واستبدال مورد بالكامل)",
                "DELETE (للحذف)"
            ],
            "correctIndex": 2,
            "explanationEn": "In REST APIs: GET retrieves resources, POST creates new resources, PUT replaces/updates an existing resource entirely, PATCH modifies partial attributes, and DELETE removes resources.",
            "explanationAr": "في واجهات REST: يُستخدم GET لجلب البيانات، و POST لإنشاء مورد جديد، و PUT لاستبدال وتحديث المورد بالكامل، و PATCH للتعديل الجزئي، و DELETE للحذف.",
            "reference": "CCNA 200-301 Topic 6.3"
        },
        {
            "id": "ccna-auto-04",
            "domain": "Automation",
            "textEn": "What data serialization format uses key-value pairs formatted with curly braces '{}' and arrays enclosed in square brackets '[]'?",
            "textAr": "ما هي صيغة تسلسل البيانات التي تستخدم أزواج المفاتيح والقيم المحاطة بأقواس معقوفة '{}' والمصفوفات المحاطة بأقواس مربعة '[]'؟",
            "optionsEn": [
                "XML",
                "JSON (JavaScript Object Notation)",
                "YAML",
                "CSV"
            ],
            "optionsAr": [
                "XML",
                "JSON (JavaScript Object Notation)",
                "YAML",
                "CSV"
            ],
            "correctIndex": 1,
            "explanationEn": "JSON represents objects with '{ key: value }' and ordered lists/arrays with '[ item1, item2 ]'. XML uses tags '<tag></tag>', and YAML uses indentation and dashes.",
            "explanationAr": "تستخدم لغة JSON الأقواس المعقوفة للكائنات والأقواس المربعة للقوائم والمصفوفات. بينما تستخدم XML الوسوم (<tag>) وتستخدم YAML المسافات البادئة والشرطات.",
            "reference": "CCNA 200-301 Topic 6.4"
        },
        {
            "id": "ccna-auto-05",
            "domain": "Automation",
            "textEn": "Which network automation configuration management tool uses an agentless architecture over SSH and YAML-formatted playbooks?",
            "textAr": "أي أداة لإدارة تكوين وأتمتة الشبكات تعتمد على بنية بدون عميل (Agentless) عبر بروتوكول SSH وتستخدم ملفات تشغيل (Playbooks) بصيغة YAML؟",
            "optionsEn": [
                "Puppet",
                "Chef",
                "Ansible",
                "SaltStack (Minion mode)"
            ],
            "optionsAr": [
                "Puppet (يتطلب عميلاً برمجياً)",
                "Chef (يتطلب عميلاً برمجياً)",
                "Ansible (بدون عميل عبر SSH وبملفات YAML)",
                "SaltStack"
            ],
            "correctIndex": 2,
            "explanationEn": "Ansible is agentless; it pushes configurations directly to target network switches and routers over standard SSH or NETCONF using human-readable YAML playbooks. Puppet and Chef require software agents.",
            "explanationAr": "تتميز أداة Ansible بأنها لا تتطلب تثبيت أي برامج عميلة (Agentless) على أجهزة الشبكة، بل تنفذ التغييرات مباشرة عبر SSH أو NETCONF باستخدام ملفات تشغيل مكتوبة بلغة YAML السهلة.",
            "reference": "CCNA 200-301 Topic 6.5"
        },
        {
            "id": "ccna-auto-06",
            "domain": "Automation",
            "textEn": "What is the primary function of Git version control in infrastructure-as-code and NetDevOps workflows?",
            "textAr": "ما هي الوظيفة الأساسية لنظام التحكم في الإصدارات Git في بيئات البنية التحتية كبرمجيات (IaC) و NetDevOps؟",
            "optionsEn": [
                "Compile Python scripts into machine bytecode",
                "Track modifications, branch feature changes, collaborate safely, and enable automated rollbacks of configurations",
                "Generate real-time SNMP traps for hardware failures",
                "Convert IPv4 subnets to IPv6 prefixes"
            ],
            "optionsAr": [
                "ترجمة نصوص بايثون إلى لغة الآلة",
                "تتبع التعديلات، وإنشاء الفروع البرمجية، والتعاون الآمن، وتمكين التراجع التلقائي (Rollback) عند حدوث أخطاء في التكوين",
                "توليد تنبيهات SNMP للأعطال المادية",
                "تحويل شبكات IPv4 إلى IPv6"
            ],
            "correctIndex": 1,
            "explanationEn": "Git provides distributed version control for network configurations, device templates, and automation playbooks, tracking who changed what and enabling seamless peer review and instant rollbacks.",
            "explanationAr": "يوفر Git سجلاً تاريخياً دقيقاً لكل تعديل يطرأ على ملفات تكوين الشبكة ونصوص الأتمتة، مما يسمح بمراجعة التغييرات والتعاون الجماعي والرجوع الفوري للإصدارات السابقة في حال حدوث خلل.",
            "reference": "CCNA 200-301 Topic 6.6"
        }
    ]

    for q in ccna_fund + ccna_access + ccna_routing + ccna_services + ccna_sec + ccna_auto:
        q["exam"] = "CCNA"
        questions.append(q)

    # =========================================================================
    # FORTINET NSE 4 (FORTIOS 7.x) (40 QUESTIONS)
    # =========================================================================

    # Domain 1: System & High Availability (8 questions)
    nse_sys = [
        {
            "id": "nse4-sys-01",
            "domain": "System & High Availability",
            "textEn": "Which FortiGate operating mode allows the unit to inspect traffic without requiring IP addresses on its interfaces, functioning as a Layer 2 transparent bridge?",
            "textAr": "أي وضع تشغيل في جدار حماية FortiGate يتيح له فحص حركة المرور دون الحاجة لتعيين عناوين IP على واجهاته، حيث يعمل كجسر في الطبقة الثانية (Layer 2)؟",
            "optionsEn": [
                "NAT Mode",
                "Transparent Mode",
                "Routed VDOM Mode",
                "Explicit Web Proxy Mode"
            ],
            "optionsAr": [
                "وضع التوجيه وترجمة العناوين (NAT Mode)",
                "الوضع الشفاف (Transparent Mode)",
                "وضع نطاقات التوجيه الافتراضية VDOM",
                "وضع البروكسي الصريح"
            ],
            "correctIndex": 1,
            "explanationEn": "In Transparent Mode, FortiGate functions at Layer 2 without routing traffic or modifying IP headers. A single management IP is configured for administrative access, but interfaces do not have IP addresses.",
            "explanationAr": "في الوضع الشفاف (Transparent Mode)، يعمل FortiGate كجسر في الطبقة الثانية دون تغيير ترويسات الحزم، ويُعين عنوان IP واحد فقط لإدارة الجهاز دون الحاجة لتغيير هيكل عناوين الشبكة القائمة.",
            "reference": "FortiOS 7.2 Administration Guide: System Operation"
        },
        {
            "id": "nse4-sys-02",
            "domain": "System & High Availability",
            "textEn": "What criteria are evaluated, in order of priority, to elect the primary unit in a FortiGate FGCP High Availability cluster when 'ha-direct' override is disabled?",
            "textAr": "ما هي المعايير المتبعة، حسب الأولوية، لانتخاب الوحدة الرئيسية في مصفوفة التوافرية العالية (FGCP HA) عندما يكون خيار override معطلاً؟",
            "optionsEn": [
                "1. Connected monitored ports, 2. HA priority, 3. Device uptime, 4. Serial number",
                "1. Connected monitored ports, 2. Device uptime (by > 5 minutes), 3. HA priority, 4. Serial number",
                "1. Serial number, 2. HA priority, 3. Firmware version, 4. Uptime",
                "1. HA priority, 2. Serial number, 3. Uptime, 4. Monitored ports"
            ],
            "optionsAr": [
                "1. عدد المنافذ المراقبة المتصلة، 2. أولوية الـ HA، 3. مدة التشغيل Uptime، 4. الرقم التسلسلي",
                "1. عدد المنافذ المراقبة المتصلة، 2. مدة التشغيل (إذا زاد الفارق عن 5 دقائق)، 3. أولوية الـ HA، 4. الرقم التسلسلي",
                "1. الرقم التسلسلي، 2. أولوية الـ HA، 3. إصدار النظام، 4. مدة التشغيل",
                "1. أولوية الـ HA أولاً، 2. الرقم التسلسلي"
            ],
            "correctIndex": 1,
            "explanationEn": "With override disabled (default), the FGCP election order is: 1. Number of connected monitored interfaces, 2. Uptime difference > 300 seconds (5 minutes), 3. Configured HA priority, 4. Lowest serial number. (When override is enabled, HA priority precedes uptime).",
            "explanationAr": "عند تعطيل خيار override (الافتراضي)، يتم الانتخاب كالتالي: 1. عدد المنافذ المراقبة النشطة، 2. وقت التشغيل Uptime إذا تجاوز الفارق 5 دقائق، 3. أولوية الجهاز HA Priority، 4. الرقم التسلسلي.",
            "reference": "FortiOS 7.2 Administration Guide: High Availability"
        },
        {
            "id": "nse4-sys-03",
            "domain": "System & High Availability",
            "textEn": "What happens in a FortiGate HA Active-Passive cluster when the primary unit fails?",
            "textAr": "ماذا يحدث في مصفوفة FortiGate HA من نوع (Active-Passive) عند تعطل الوحدة الرئيسية؟",
            "optionsEn": [
                "Traffic is dropped until an administrator manually promotes the secondary unit via CLI.",
                "The secondary unit assumes the primary role, adopts the virtual MAC address, and issues gratuitous ARPs to update neighbor switch CAM tables.",
                "Both units reboot simultaneously into recovery mode.",
                "The secondary unit forces all connected switches into spanning-tree blocking mode."
            ],
            "optionsAr": [
                "تتوقف حركة المرور حتى يقوم مسؤول الشبكة بترقية الوحدة يدوياً عبر سطر الأوامر.",
                "تتولى الوحدة الثانوية الدور الرئيسي فوراً، وتستخدم نفس عنوان MAC الافتراضي وترسل حزم Gratuitous ARP لتحديث جداول السويتشات المجاورة دون انقطاع.",
                "يعيد الجهازان التشغيل معاً في وضع الاستعادة.",
                "يتم حظر كافة المنافذ في شجرة الامتداد."
            ],
            "correctIndex": 1,
            "explanationEn": "In FGCP Active-Passive clusters, failover is seamless. The secondary detects heartbeat loss, promotes itself to primary, claims the cluster virtual MAC address, and broadcasts Gratuitous ARPs so surrounding switches immediately route frames to the new primary.",
            "explanationAr": "في نمط Active-Passive، تكتشف الوحدة الاحتياطية انقطاع نبضات القلب Heartbeat وتستلم فوراً عنوان MAC الافتراضي وترسل حزم Gratuitous ARP لتوجيه البيانات إليها في أجزاء من الثانية دون انقطاع الجلسات المتزامنة.",
            "reference": "FortiOS 7.2 Administration Guide: High Availability"
        },
        {
            "id": "nse4-sys-04",
            "domain": "System & High Availability",
            "textEn": "Which FortiGate feature allows dividing a single physical firewall into multiple independent virtual firewall instances, each with its own administrators, interfaces, and policies?",
            "textAr": "ما هي الميزة في FortiGate التي تتيح تقسيم جدار الحماية المادي إلى عدة جدران حماية افتراضية مستقلة، لكل منها مسؤولوه وواجهاته وسياساته الخاصة؟",
            "optionsEn": [
                "Software-Defined WAN (SD-WAN)",
                "Virtual Domains (VDOMs)",
                "Security Fabrics",
                "Explicit Proxy Clusters"
            ],
            "optionsAr": [
                "الشبكات الموسعة المعرفة برمجياً (SD-WAN)",
                "النطاقات الافتراضية (Virtual Domains - VDOMs)",
                "نسيج الأمان (Security Fabric)",
                "مجموعات البروكسي الصريح"
            ],
            "correctIndex": 1,
            "explanationEn": "Virtual Domains (VDOMs) enable multi-tenancy on FortiGate by creating isolated virtual instances running on a single hardware chassis. Each VDOM maintains independent routing tables, firewall policies, and admin accounts.",
            "explanationAr": "تتيح ميزة النطاقات الافتراضية (VDOMs) عزل البيئات وتعدد المستأجرين (Multi-Tenancy) على نفس الجهاز، حيث يعمل كل VDOM كجهاز جدار حماية مستقل بجدول توجيه وسياسات خاصة به تماماً.",
            "reference": "FortiOS 7.2 Administration Guide: Virtual Domains"
        },
        {
            "id": "nse4-sys-05",
            "domain": "System & High Availability",
            "textEn": "An administrator wants to group multiple physical and VLAN interfaces together into a single logical container to apply common security policies. Which FortiOS feature achieves this?",
            "textAr": "يرغب مسؤول في تجميع عدة واجهات فيزيائية وواجهات VLAN في حاوية منطقية موحدة لتطبيق سياسات أمان مشتركة عليها. أي ميزة في FortiOS تحقق ذلك؟",
            "optionsEn": [
                "Link Aggregation Group (LAG)",
                "Security Zone",
                "Hardware Switch",
                "Loopback Interface"
            ],
            "optionsAr": [
                "مجموعة تجميع الروابط (LAG)",
                "المناطق الأمنية (Security Zones)",
                "سويتش العتاد الصلب (Hardware Switch)",
                "واجهة Loopback"
            ],
            "correctIndex": 1,
            "explanationEn": "A Security Zone groups multiple interfaces under a single label (e.g. 'Internal_Zone' containing port2, port3, vlan10). Policies can then reference the Zone directly, simplifying rule management and intra-zone inspection.",
            "explanationAr": "تجمع المنطقة الأمنية (Security Zone) عدة واجهات معاً تحت مسمى واحد؛ مما يبسط كتابة سياسات جدار الحماية ويسمح بتطبيق القواعد على مستوى المنطقة بدلاً من تكرارها لكل واجهة منفردة.",
            "reference": "FortiOS 7.2 Administration Guide: Interfaces and Zones"
        },
        {
            "id": "nse4-sys-06",
            "domain": "System & High Availability",
            "textEn": "Which administrative protocol port does the FortiGate management GUI listen on by default for secure HTTPS connections?",
            "textAr": "ما هو منفذ البروتوكول الذي تستمع عليه واجهة إدارة FortiGate عبر متصفح الويب (GUI) لاتصالات HTTPS الآمنة افتراضياً؟",
            "optionsEn": [
                "TCP port 80",
                "TCP port 443",
                "TCP port 8443",
                "TCP port 22"
            ],
            "optionsAr": [
                "TCP المنفذ 80",
                "TCP المنفذ 443",
                "TCP المنفذ 8443",
                "TCP المنفذ 22"
            ],
            "correctIndex": 1,
            "explanationEn": "By default, FortiOS serves administrative HTTPS on standard TCP port 443 and SSH on port 22. In production, administrators often change the HTTPS admin port to avoid conflicts with SSL-VPN portals.",
            "explanationAr": "تستمع واجهة إدارة FortiOS افتراضياً عبر بروتوكول HTTPS على منفذ TCP 443. وتوصي الممارسات بتغيير المنفذ عند تفعيل خدمة SSL-VPN لتفادي تعارض المنافذ.",
            "reference": "FortiOS 7.2 Administration Guide: System Settings"
        },
        {
            "id": "nse4-sys-07",
            "domain": "System & High Availability",
            "textEn": "What type of administrative profile privilege should be granted to a security auditor who needs to inspect firewall configurations and logs without making any changes?",
            "textAr": "ما نوع صلاحيات ملف المسؤول الشخصي التي يجب منحها لمدقق أمني يحتاج إلى فحص تكوينات وسياسات وسجلات جدار الحماية دون إجراء أي تعديلات؟",
            "optionsEn": [
                "super_admin",
                "Read-Only profile",
                "Read/Write on Firewall only",
                "Guest administrator"
            ],
            "optionsAr": [
                "المسؤول الكامل (super_admin)",
                "ملف صلاحيات القراءة فقط (Read-Only)",
                "صلاحيات قراءة وكتابة على الجدار فقط",
                "مسؤول الضيوف"
            ],
            "correctIndex": 1,
            "explanationEn": "A Read-Only administrator profile allows viewing of system configurations, network routes, firewall policies, and log analytics while strictly blocking any modifications or CLI write access.",
            "explanationAr": "يسمح ملف الصلاحيات للقراءة فقط (Read-Only) للمدققين باستعراض كافة التكوينات والسياسات والسجلات وحالة النظام دون إمكانية التعديل أو تطبيق أي أوامر تغيير على الإطلاق.",
            "reference": "FortiOS 7.2 Administration Guide: Administrators"
        },
        {
            "id": "nse4-sys-08",
            "domain": "System & High Availability",
            "textEn": "Which FortiGate service connects to FortiGuard distribution servers to receive real-time signature updates for Antivirus, IPS, Web Filtering, and Application Control?",
            "textAr": "ما هي خدمة FortiGate التي تتصل بخوادم توزيع FortiGuard لتلقي تحديثات التوقيعات اللحظية لمكافحة الفيروسات، ومنع الاختراق، وتصفية الويب؟",
            "optionsEn": [
                "FortiAnalyzer protocol",
                "FortiGuard Update Client (via HTTPS / anycast)",
                "SNMP Trap Receiver",
                "LDAP Synchronization"
            ],
            "optionsAr": [
                "بروتوكول FortiAnalyzer",
                "عميل تحديثات FortiGuard (عبر بروتوكول HTTPS وخوادم Anycast)",
                "مستقبل تنبيهات SNMP",
                "مزامنة خوادم LDAP"
            ],
            "correctIndex": 1,
            "explanationEn": "The FortiGuard update daemon uses secure HTTPS (or anycast DNS/HTTPS) to query FortiGuard Global Distribution Servers (FDS) for antivirus definitions, IPS attack signatures, and URL categorization ratings.",
            "explanationAr": "يتصل عميل تحديثات FortiGuard بخوادم التوزيع العالمية (FDS) باستخدام بروتوكول HTTPS المشفر لتنزيل أحدث توقيعات الفيروسات وأنماط الاختراق وتصنيفات مواقع الويب بشكل تلقائي ومستمر.",
            "reference": "FortiOS 7.2 Administration Guide: FortiGuard"
        }
    ]

    # Domain 2: Firewall Policies & NAT (10 questions)
    nse_pol = [
        {
            "id": "nse4-pol-01",
            "domain": "Firewall Policies & NAT",
            "textEn": "In what order does the FortiOS kernel evaluate firewall policies when matching incoming packets?",
            "textAr": "بأي ترتيب يقوم نواة نظام FortiOS بفحص وتقييم سياسات جدار الحماية عند مطابقة الحزم الواردة؟",
            "optionsEn": [
                "Bottom-to-top by policy ID",
                "Top-to-bottom order (First matching policy wins)",
                "By policy hit count (highest traffic first)",
                "Random order based on CPU load"
            ],
            "optionsAr": [
                "من الأسفل إلى الأعلى وفق رقم المعرف",
                "من الأعلى إلى الأسفل بالتسلسل (أول سياسة تطابق الشروط تنفذ فوراً)",
                "وفق عدد الحزم المطابقة",
                "ترتيب عشوائي"
            ],
            "correctIndex": 1,
            "explanationEn": "FortiGate processes firewall policies in strict top-to-bottom order. The first policy whose Source Interface, Dest Interface, Source Address, Dest Address, Service, and Schedule match the packet is executed. Subsequent policies are ignored.",
            "explanationAr": "يعالج FortiGate السياسات بترتيب صارم من الأعلى إلى الأسفل؛ وأول سياسة تتطابق معاييرها (الواجهات، العناوين، الخدمات، والوقت) يتم تطبيقها فوراً ويتم تجاهل باقي السياسات أدناها.",
            "reference": "FortiOS 7.2 Administration Guide: Firewall Policies"
        },
        {
            "id": "nse4-pol-02",
            "domain": "Firewall Policies & NAT",
            "textEn": "What happens if a packet arrives at FortiGate and does not match any user-defined firewall policy?",
            "textAr": "ماذا يحدث إذا وصلت حزمة بيانات إلى جدار الحماية FortiGate ولم تتطابق مع أي سياسة من السياسات المعرفة من قبل المستخدم؟",
            "optionsEn": [
                "The packet is forwarded directly to the WAN interface.",
                "The packet is dropped by the implicit deny policy (Policy ID 0).",
                "The packet is redirected to the management interface.",
                "FortiGate broadcasts the packet to all connected interfaces."
            ],
            "optionsAr": [
                "يتم تمرير الحزمة مباشرة إلى منفذ الإنترنت.",
                "يتم إسقاط الحزمة وحظرها بواسطة سياسة الحظر الضمني الافتراضية (Policy ID 0).",
                "يتم إعادة توجيه الحزمة لواجهة الإدارة.",
                "يقوم الجدار ببث الحزمة لكافة المنافذ."
            ],
            "correctIndex": 1,
            "explanationEn": "FortiOS includes an unremovable Implicit Deny policy at the bottom of the policy table (Policy ID 0) with action Deny. Any unmatched packet is dropped and can be logged if enabled.",
            "explanationAr": "يحتوي FortiOS في نهاية الجدول على سياسة الحظر الضمني (Implicit Deny - ID 0) غير القابلة للحذف، وتقوم بحظر أي حزمة لا تطابق القواعد السابقة وتسجيلها في السجلات.",
            "reference": "FortiOS 7.2 Administration Guide: Firewall Policies"
        },
        {
            "id": "nse4-pol-03",
            "domain": "Firewall Policies & NAT",
            "textEn": "When Source NAT (SNAT) is enabled in a firewall policy using 'Use Outgoing Interface Address', what IP address replaces the client's private source IP?",
            "textAr": "عند تفعيل ترجمة المصدر (Source NAT) في السياسة واختيار 'Use Outgoing Interface Address'، ما هو عنوان IP الذي يحل محل عنوان المصدر الخاص للعميل؟",
            "optionsEn": [
                "The IP address of the incoming internal interface",
                "The primary IP address of the outgoing interface towards the destination",
                "The IP address of the FortiGate management port",
                "A random public IP address from the FortiGuard pool"
            ],
            "optionsAr": [
                "عنوان IP للواجهة الداخلية المستقبلة",
                "عنوان IP الأساسي المعين على الواجهة الخارجية الخارجة نحو الوجهة",
                "عنوان IP لمنفذ الإدارة",
                "عنوان عشوائي من خوادم فورتي جارد"
            ],
            "correctIndex": 1,
            "explanationEn": "Selecting 'Use Outgoing Interface Address' performs PAT (overload) using the primary IP configured on the interface through which the packet exits FortiGate towards the destination network.",
            "explanationAr": "يؤدي اختيار 'Use Outgoing Interface Address' إلى استبدال عنوان المصدر بعنوان IP الأساسي الخاص بالواجهة الخارجية التي تخرج منها الحزمة باتجاه الإنترنت أو الوجهة المطلوبة.",
            "reference": "FortiOS 7.2 Administration Guide: Source NAT"
        },
        {
            "id": "nse4-pol-04",
            "domain": "Firewall Policies & NAT",
            "textEn": "Which FortiOS object must be configured to implement Destination NAT (DNAT) and port forwarding to an internal web server?",
            "textAr": "ما هو الكائن الذي يجب إنشاؤه في FortiOS لتطبيق ترجمة الوجهة (Destination NAT) وتمرير المنافذ (Port Forwarding) لخادم ويب داخلي؟",
            "optionsEn": [
                "IP Pool",
                "Virtual IP (VIP)",
                "Service Group",
                "Firewall Address Object (Subnet type)"
            ],
            "optionsAr": [
                "مجموعة عناوين IP Pool",
                "عنوان IP الافتراضي (Virtual IP - VIP)",
                "مجموعة خدمات Service Group",
                "كائن عنوان جدار الحماية العادي"
            ],
            "correctIndex": 1,
            "explanationEn": "A Virtual IP (VIP) object maps an external public IP and port to an internal private IP address and port (DNAT). The VIP is then referenced as the Destination Address in a firewall policy.",
            "explanationAr": "يُستخدم كائن الـ Virtual IP (VIP) لربط عنوان عام ومنفذ خارجي بعنوان خادم داخلي خاص ومنفذه (Destination NAT)، ثم يُحدد الـ VIP كعنوان وجهة في سياسة جدار الحماية.",
            "reference": "FortiOS 7.2 Administration Guide: Virtual IPs"
        },
        {
            "id": "nse4-pol-05",
            "domain": "Firewall Policies & NAT",
            "textEn": "What is the key functional difference between Policy NAT and Central NAT in FortiOS?",
            "textAr": "ما هو الفارق الوظيفي الجوهري بين Policy NAT و Central NAT في نظام FortiOS؟",
            "optionsEn": [
                "Policy NAT configures NAT directly inside each individual firewall policy, while Central NAT decouples SNAT/DNAT rules into a dedicated central NAT table.",
                "Policy NAT only supports IPv6; Central NAT only supports IPv4.",
                "Central NAT is executed by FortiAnalyzer, whereas Policy NAT is executed locally.",
                "Policy NAT requires an active FortiCloud subscription."
            ],
            "optionsAr": [
                "تُحدد ترجمة Policy NAT داخل كل سياسة جدار حماية على حدة، بينما تفصل Central NAT قواعد الترجمة في جدول مركزي مستقل عن سياسات التمرير.",
                "تدعم Policy NAT بروتوكول IPv6 فقط.",
                "تُنفذ Central NAT عبر سحابة فورتي نت.",
                "تتطلب Policy NAT اشتراكاً مدفوعاً."
            ],
            "correctIndex": 0,
            "explanationEn": "With Policy NAT (default), NAT settings are embedded inside each firewall policy rule. Central NAT separates NAT rules from security policies, creating an explicit Central SNAT / Central DNAT table similar to Cisco and Checkpoint firewalls.",
            "explanationAr": "في الوضع الافتراضي (Policy NAT)، تُدمج الترجمة داخل نفس قاعدة السياسة. أما في وضع Central NAT، فتُفصل قواعد الترجمة تماماً في جدول مركزي مستقل عن سياسات الأمان والتصريح.",
            "reference": "FortiOS 7.2 Administration Guide: Central NAT"
        },
        {
            "id": "nse4-pol-06",
            "domain": "Firewall Policies & NAT",
            "textEn": "An IP Pool of type 'Overload' is configured on FortiGate. How does it handle multiple client connections sharing the pool addresses?",
            "textAr": "تم تكوين مجموعة IP Pool من نوع 'Overload' على FortiGate. كيف تتعامل هذه المجموعة مع اتصالات العملاء المتعددين؟",
            "optionsEn": [
                "Assigns one public IP to one internal host exclusively (1-to-1)",
                "Performs Port Address Translation (PAT) using IP and port multiplexing to support multiple clients per IP address",
                "Rejects all connections when the first client connects",
                "Rotates IP addresses per packet without tracking sessions"
            ],
            "optionsAr": [
                "تخصص كل عنوان عام لجهاز داخلي واحد فقط بشكل حصري (1-to-1)",
                "تطبق ترجمة عناوين المنافذ (PAT) عبر مضاعفة المنافذ لتمكين العديد من الأجهزة من مشاركة نفس عنوان الـ IP",
                "ترفض الاتصالات الجديدة عند اتصال أول عميل",
                "تغير العناوين لكل حزمة دون تتبع الجلسات"
            ],
            "correctIndex": 1,
            "explanationEn": "An Overload IP Pool uses Port Address Translation (PAT). Many internal client sockets are multiplexed over the pool's IP addresses using unique port numbers (unlike 'One-to-One' which allows only one client per IP).",
            "explanationAr": "يقوم نوع Overload في مصفوفة IP Pool بتطبيق تقنية PAT؛ حيث يشترك عدد كبير من الأجهزة في نفس عناوين الـ IP عبر تمييز كل جهاز بأرقام منافذ مختلفة في طبقة النقل.",
            "reference": "FortiOS 7.2 Administration Guide: IP Pools"
        },
        {
            "id": "nse4-pol-07",
            "domain": "Firewall Policies & NAT",
            "textEn": "Which CLI command displays live, real-time session table entries on FortiGate for troubleshooting active connections?",
            "textAr": "ما هو الأمر في سطر أوامر FortiGate (CLI) الذي يعرض جدول الجلسات اللحظي النشط لاستكشاف أخطاء الاتصالات المباشرة؟",
            "optionsEn": [
                "diagnose sys session list",
                "show firewall session",
                "get router info routing-table all",
                "diagnose hardware test"
            ],
            "optionsAr": [
                "diagnose sys session list",
                "show firewall session",
                "get router info routing-table all",
                "diagnose hardware test"
            ],
            "correctIndex": 0,
            "explanationEn": "The command 'diagnose sys session list' prints active stateful session table entries including source/destination IPs, ports, NAT translations, proto state, and security profile inspection flags.",
            "explanationAr": "يعرض الأمر 'diagnose sys session list' تفاصيل الجلسات النشطة في جدول الحالة، متضمناً عناوين ومنافذ المصدر والوجهة، وبيانات ترجمة NAT، وحالة الفحص الأمني للجلسة.",
            "reference": "FortiOS 7.2 Administration Guide: Troubleshooting Sessions"
        },
        {
            "id": "nse4-pol-08",
            "domain": "Firewall Policies & NAT",
            "textEn": "What is the purpose of the 'Session Helper' in FortiOS?",
            "textAr": "ما هو الغرض من 'مساعد الجلسات' (Session Helper) في نظام FortiOS؟",
            "optionsEn": [
                "Accelerates SSL-VPN encryption using CP9 hardware",
                "Inspects and modifies control connection payloads for complex multi-channel protocols like FTP, SIP, and TFTP to open dynamic pinhole data ports",
                "Automates GUI administrator session timeouts",
                "Balances sessions across HA cluster members"
            ],
            "optionsAr": [
                "تسريع تشفير VPN عبر معالجات CP9 المادية",
                "فحص وتعديل حزم بروتوكولات القنوات المتعددة المعقدة (مثل FTP و SIP) لفتح منافذ البيانات الديناميكية المناسبة في جدار الحماية",
                "أتمتة إنهاء جلسات المسؤولين على المتصفح",
                "توزيع الجلسات بين أجهزة مصفوفة الـ HA"
            ],
            "correctIndex": 1,
            "explanationEn": "Session Helpers (and ALGs) analyze protocols that negotiate secondary data connections within the payload (like FTP PASV, SIP, or H.323), allowing FortiGate to open matching dynamic pinhole policies and translate embedded IP addresses.",
            "explanationAr": "تقوم مساعدات الجلسات (Session Helpers) بمراقبة بروتوكولات القنوات المتعددة (مثل FTP و SIP) التي تتفاوض على منافذ بيانات عشوائية داخل الرسائل، لتفتح لها منافذ مؤقتة وترجم العناوين المضمنة داخل الحزم.",
            "reference": "FortiOS 7.2 Administration Guide: Session Helpers"
        },
        {
            "id": "nse4-pol-09",
            "domain": "Firewall Policies & NAT",
            "textEn": "What does enabling 'Match VIP' on a firewall policy do when Central NAT is disabled?",
            "textAr": "ماذا يفعل خيار 'Match VIP' عند تفعيله في سياسة جدار الحماية في بيئات FortiOS؟",
            "optionsEn": [
                "Allows the policy to match incoming traffic directed to the public IP address configured in Virtual IP objects",
                "Grants priority bandwidth to VIP users",
                "Bypasses antivirus scanning for VIP addresses",
                "Forces all outgoing sessions to use the VIP as source"
            ],
            "optionsAr": [
                "يتيح للسياسة مطابقة حركة المرور الواردة والموجهة إلى العنوان الخارجي المعرف في كائنات Virtual IP",
                "يمنح أولوية سرعة للـ VIP",
                "يتجاوز فحص الفيروسات",
                "يجبر الجلسات الخارجة على استخدام الـ VIP كمصدر"
            ],
            "correctIndex": 0,
            "explanationEn": "When Match VIP is checked (or a VIP object is selected as the Destination Address), FortiGate matches incoming packets targeting the VIP external address and applies the configured Destination NAT translation.",
            "explanationAr": "يتيح خيار Match VIP (أو اختيار كائن VIP كعنوان وجهة) مطابقة الحزم القادمة الموجهة للعنوان العام الخارجي، وتطبيق قواعد التمرير والأمان والترجمة للعنوان الداخلي المحدد.",
            "reference": "FortiOS 7.2 Administration Guide: Virtual IPs"
        },
        {
            "id": "nse4-pol-10",
            "domain": "Firewall Policies & NAT",
            "textEn": "Which routing concept allows FortiGate to dynamically select the best WAN link based on latency, jitter, packet loss, and link cost measurements?",
            "textAr": "أي مفهوم توجيه في FortiGate يتيح له الاختيار الديناميكي لأفضل خط إنترنت (WAN) بناءً على مقاييس التأخير والارتعاش وفقدان الحزم وتكلفة الرابط؟",
            "optionsEn": [
                "Static Default Route",
                "SD-WAN (Software-Defined WAN)",
                "OSPF Multi-Area",
                "Policy-Based Routing (PBR) without performance monitoring"
            ],
            "optionsAr": [
                "المسار الثابت الافتراضي",
                "الشبكات الموسعة المعرفة بالبرمجيات (SD-WAN)",
                "توجيه OSPF متعدد المناطق",
                "التوجيه القائم على السياسات العادي (PBR)"
            ],
            "correctIndex": 1,
            "explanationEn": "Fortinet Secure SD-WAN continuously tests WAN member links via Performance SLA probes (latency, jitter, packet loss). SD-WAN rules dynamically steer business-critical traffic over the healthiest link.",
            "explanationAr": "تقوم ميزة SD-WAN من فورتينت باختبار جودة خطوط الإنترنت باستمرار عبر فحص اتفاقيات مستوى الخدمة (SLA) للتأخير والارتعاش وفقد الحزم، وتوجه البيانات المهمة تلقائياً عبر الخط الأفضل.",
            "reference": "FortiOS 7.2 Administration Guide: SD-WAN"
        }
    ]

    # Domain 3: Authentication & FSSO (6 questions)
    nse_auth = [
        {
            "id": "nse4-auth-01",
            "domain": "Authentication & FSSO",
            "textEn": "Which Fortinet technology transparently authenticates Active Directory domain users on the firewall without prompting them for credentials via a captive portal?",
            "textAr": "ما هي تقنية فورتينت التي تقوم بمصادقة مستخدمي نطاق Active Directory بسلاسة على جدار الحماية دون مطالبتهم بإدخال بياناتهم عبر صفحة تسجيل دخول؟",
            "optionsEn": [
                "Explicit Web Proxy Auth",
                "Fortinet Single Sign-On (FSSO)",
                "SAML Identity Provider",
                "Local User Database"
            ],
            "optionsAr": [
                "مصادقة البروكسي الصريح",
                "تسجيل الدخول الموحد من فورتينت (Fortinet Single Sign-On - FSSO)",
                "مزود هوية SAML",
                "قاعدة بيانات المستخدمين المحلية"
            ],
            "correctIndex": 1,
            "explanationEn": "FSSO monitors Windows Domain Controller logon events (Event ID 4624) or uses a Collector Agent to associate user identities and AD security groups with workstation IP addresses transparently.",
            "explanationAr": "تقوم تقنية FSSO بمراقبة سجلات تسجيل الدخول على خوادم Active Directory (Event ID 4624) لربط هوية المستخدم ومجموعاته بعنوان IP لجهازه دون الحاجة لإدخال كلمة المرور مرة أخرى.",
            "reference": "FortiOS 7.2 Administration Guide: FSSO"
        },
        {
            "id": "nse4-auth-02",
            "domain": "Authentication & FSSO",
            "textEn": "In FSSO Collector Agent mode, which two methods are available to collect Windows logon events from Domain Controllers?",
            "textAr": "في نمط وكيل التجميع (FSSO Collector Agent)، ما هما الطريقتان المتاحتان لجمع أحداث تسجيل دخول ويندوز من خوادم الـ Domain Controller؟",
            "optionsEn": [
                "SNMP polling and Syslog",
                "DC Agent mode (Installed on DC) and Polling mode (WMI / NetAPI)",
                "RADIUS accounting and TACACS+",
                "Telnet and TFTP scraping"
            ],
            "optionsAr": [
                "استعلام SNMP وسجلات Syslog",
                "نمط عميل الخادم (DC Agent مثبت على DC) ونمط الاستعلام (Polling عبر WMI أو WinAPI)",
                "محاسبة RADIUS و TACACS+",
                "قراءة بيانات Telnet"
            ],
            "correctIndex": 1,
            "explanationEn": "FSSO Collector Agent can either gather logon events using DC Agents installed directly on every domain controller (faster, lower network overhead) or by using Polling Mode via WMI/NetAPI without installing software on DCs.",
            "explanationAr": "يمكن لوكيل FSSO جمع الأحداث بطريقتين: إما بتثبيت DC Agent خفيف على كل خادم تحكم بالنطاق (أسرع وأدق)، أو عبر نمط الاستعلام Polling باستخدام WMI/NetAPI دون تثبيت برامج على خوادم DC.",
            "reference": "FortiOS 7.2 Administration Guide: FSSO Collector Agent"
        },
        {
            "id": "nse4-auth-03",
            "domain": "Authentication & FSSO",
            "textEn": "What happens when an FSSO user logs off their Windows workstation, provided the Collector Agent has Workstation Verify enabled?",
            "textAr": "ماذا يحدث عند تسجيل خروج مستخدم FSSO من جهاز ويندوز الخاص به مع تفعيل ميزة التحقق من محطة العمل (Workstation Verify) في وكيل التجميع؟",
            "optionsEn": [
                "The user remains authenticated forever.",
                "The Collector Agent detects the session closure via periodic verification, removes the IP-to-user mapping, and notifies FortiGate.",
                "FortiGate reboots the user's PC remotely.",
                "FortiGate locks the user's Active Directory account."
            ],
            "optionsAr": [
                "يبقى المستخدم مصادقاً إلى الأبد.",
                "يكتشف وكيل التجميع إنهاء الجلسة عبر التحقق الدوري، ويحذف ارتباط الـ IP بالمستخدم ويخطر FortiGate بإلغاء تسجيله فوراً.",
                "يعيد FortiGate تشغيل حاسوب المستخدم.",
                "يتم قفل حساب المستخدم في الدومين."
            ],
            "correctIndex": 1,
            "explanationEn": "Workstation Verify periodically checks if the user is still logged onto the workstation IP via WMI or registry queries. When logoff is confirmed, the mapping entry is cleared from the FortiGate user table.",
            "explanationAr": "تقوم ميزة Workstation Verify بالتحقق الدوري من بقاء المستخدم مسجلاً على نفس الجهاز عبر استعلام WMI، وعند تأكيد تسجيل الخروج يُحذف الربط من جدول مستخدمي جدار الحماية فوراً لمنع انتحال الشخصية.",
            "reference": "FortiOS 7.2 Administration Guide: FSSO"
        },
        {
            "id": "nse4-auth-04",
            "domain": "Authentication & FSSO",
            "textEn": "Which remote authentication server protocol sends attributes structured as Type-Length-Value (TLV) and communicates over UDP ports 1812 and 1813?",
            "textAr": "أي بروتوكول لمصادقة المستخدمين عن بُعد يرسل سماته بهيكلية (Type-Length-Value - TLV) ويتواصل عبر منفذي UDP 1812 و 1813؟",
            "optionsEn": [
                "RADIUS",
                "LDAP",
                "TACACS+",
                "Kerberos"
            ],
            "optionsAr": [
                "بروتوكول RADIUS",
                "بروتوكول LDAP",
                "بروتوكول TACACS+",
                "بروتوكول Kerberos"
            ],
            "correctIndex": 0,
            "explanationEn": "RADIUS uses UDP port 1812 for Authentication and 1813 for Accounting. User authorization attributes and Fortinet vendor-specific attributes (VSAs) are structured as TLV fields.",
            "explanationAr": "يستخدم بروتوكول RADIUS منفذي UDP 1812 للمصادقة و 1813 للمحاسبة، وتُرسل السمات وصلاحيات الوصول بصيغة TLV المعيارية.",
            "reference": "FortiOS 7.2 Administration Guide: Remote Authentication"
        },
        {
            "id": "nse4-auth-05",
            "domain": "Authentication & FSSO",
            "textEn": "What two-factor authentication (2FA) solution is natively supported by FortiOS using time-based one-time passwords (TOTP) mobile app tokens?",
            "textAr": "ما هو حل المصادقة الثنائية (2FA) المدعوم بشكل أصيل في نظام FortiOS باستخدام تطبيق رموز المرور المؤقتة (TOTP) على الهواتف الذكية؟",
            "optionsEn": [
                "FortiToken Mobile",
                "RSA SecurID hardware-only dongle",
                "SMS plain text broadcast",
                "SmartCard without PIN"
            ],
            "optionsAr": [
                "تطبيق FortiToken Mobile",
                "بطاقات RSA المادية فقط",
                "رسائل SMS غير المشفرة",
                "البطاقات الذكية بدون رقم سري"
            ],
            "correctIndex": 0,
            "explanationEn": "FortiToken Mobile (and FortiToken hardware) generates standard OATH-compliant TOTP tokens directly integrated with FortiGate for administrative access, SSL-VPN, and captive portal 2FA.",
            "explanationAr": "يوفر تطبيق FortiToken Mobile رموز مرور متغيرة قائمة على الوقت (TOTP) متكاملة كلياً مع نظام FortiOS لتأمين وصول المسؤولين، ومستخدمي شبكات SSL-VPN، والبوابات الإلكترونية.",
            "reference": "FortiOS 7.2 Administration Guide: FortiToken"
        },
        {
            "id": "nse4-auth-06",
            "domain": "Authentication & FSSO",
            "textEn": "In a FortiGate firewall policy, what must be added as a Source requirement alongside the IP address subnet to enforce user identity-based access control?",
            "textAr": "في سياسة جدار الحماية FortiGate، ما الذي يجب إضافته كشرط للمصدر (Source) إلى جانب نطاق عناوين IP لفرض التحكم في الوصول القائم على هوية المستخدم؟",
            "optionsEn": [
                "User Group (Local or FSSO group)",
                "Antivirus Profile",
                "NAT Pool",
                "VIP Object"
            ],
            "optionsAr": [
                "مجموعة المستخدمين (User Group محلية أو من مجموعات FSSO)",
                "ملف مكافحة الفيروسات",
                "مجموعة عناوين NAT",
                "كائن VIP"
            ],
            "correctIndex": 0,
            "explanationEn": "Identity-based policies require selecting a User Group in the Source field of the firewall policy. Only packets originating from the specified source IPs AND authenticated as members of that user group match the policy.",
            "explanationAr": "تتطلب سياسات الأمان القائمة على الهوية تحديد مجموعة مستخدمين (User Group) في حقل المصدر إلى جانب عناوين IP، لضمان قصر التمرير على الأشخاص المصرح لهم والمصادقين فقط.",
            "reference": "FortiOS 7.2 Administration Guide: User Authentication"
        }
    ]

    # Domain 4: Security Profiles & Inspection (8 questions)
    nse_secprof = [
        {
            "id": "nse4-prof-01",
            "domain": "Security Profiles & Inspection",
            "textEn": "What is the primary difference between Flow-Based inspection mode and Proxy-Based inspection mode in FortiOS?",
            "textAr": "ما هو الفارق الأساسي بين وضع الفحص المتدفق (Flow-Based) ووضع الفحص القائم على البروكسي (Proxy-Based) في FortiOS؟",
            "optionsEn": [
                "Flow-based inspects packets packet-by-packet in memory for high throughput; Proxy-based buffers entire files/payloads before analysis for comprehensive inspection.",
                "Flow-based is only for IPv6; Proxy-based is only for IPv4.",
                "Flow-based requires a separate Linux VM; Proxy-based runs on ASIC.",
                "Proxy-based cannot inspect SSL/TLS traffic."
            ],
            "optionsAr": [
                "يفحص وضع التدفق (Flow-based) الحزم حزمة بحزمة في الذاكرة لأعلى سرعة وأقل تأخير؛ بينما يقوم وضع البروكسي (Proxy-based) بتخزين الملفات بالكامل في الذاكرة المؤقتة لتحليلها بدقة شاملة.",
                "وضع التدفق مخصص لـ IPv6 فقط.",
                "يتطلب وضع التدفق جهازاً افتراضياً منفصلاً.",
                "لا يستطيع وضع البروكسي فحص اتصالات SSL المشفرة."
            ],
            "correctIndex": 0,
            "explanationEn": "Flow-Based inspection analyzes packets as they traverse the engine without buffering full files, leveraging Fortinet CP/SP ASIC processors for ultra-high throughput. Proxy-Based inspection reconstructs and buffers the full payload, enabling advanced features like DLP, client-comforting, and complete protocol compliance.",
            "explanationAr": "يفحص وضع Flow-Based الحزم فور تدفقها عبر معالجات التسريع ASIC دون انتظار اكتمال تنزيل الملف كاملاً مما يوفر سرعات فائقة. بينما يعيد وضع Proxy-Based تجميع الحزم وتحليل الملف كاملاً لفحص دقيق ومتقدم كمنع تسريب البيانات DLP.",
            "reference": "FortiOS 7.2 Administration Guide: Inspection Modes"
        },
        {
            "id": "nse4-prof-02",
            "domain": "Security Profiles & Inspection",
            "textEn": "What type of SSL/TLS inspection inspects only the Server Name Indication (SNI) in the TLS Client Hello and the server certificate without decrypting the payload?",
            "textAr": "ما هو نوع فحص اتصالات SSL/TLS الذي يفحص فقط اسم الخادم (SNI) في ترويسة البداية وشهادة الخادم دون فك تشفير البيانات الداخلية؟",
            "optionsEn": [
                "Certificate Inspection (SSL Certificate Inspection)",
                "Full SSL/TLS Deep Inspection",
                "SSH Deep Inspection",
                "Cleartext Pass-through"
            ],
            "optionsAr": [
                "فحص الشهادات فقط (Certificate Inspection)",
                "الفحص العميق المشفر (Full SSL Deep Inspection)",
                "فحص SSH العميق",
                "التمرير غير المشفر"
            ],
            "correctIndex": 0,
            "explanationEn": "Certificate Inspection inspects only the plain-text TLS handshake (including SNI and certificate CN/SAN) to verify destination domain categorization without decrypting data. It requires no client certificates installed on endpoints.",
            "explanationAr": "يقوم فحص الشهادات (Certificate Inspection) بقراءة المصافحة غير المشفرة فقط مثل اسم النطاق SNI وشهادة الخادم للتحقق من تصنيف الموقع، دون فك تشفير البيانات الداخلية ولا يتطلب تثبيت شهادات على أجهزة المستخدمين.",
            "reference": "FortiOS 7.2 Administration Guide: SSL/TLS Inspection"
        },
        {
            "id": "nse4-prof-03",
            "domain": "Security Profiles & Inspection",
            "textEn": "What requirement must be met on client workstations to prevent browser security warnings when Full SSL Deep Inspection is enabled on FortiGate?",
            "textAr": "ما هو المطلب الأساسي الذي يجب توفره على أجهزة المستخدمين لمنع ظهور تحذيرات الأمان في المتصفحات عند تفعيل الفحص العميق (Full SSL Deep Inspection)؟",
            "optionsEn": [
                "Disable all antivirus software on the workstation",
                "Import the FortiGate CA certificate (or enterprise Sub-CA) into the trusted root certificate store of all client endpoints",
                "Change workstation IP addresses to static addresses",
                "Install the FortiClient VPN software"
            ],
            "optionsAr": [
                "تعطيل برامج مكافحة الفيروسات على أجهزة المستخدمين",
                "تثبيت وتثقيف شهادة المرجع المصدق (CA Certificate) الخاصة بـ FortiGate في مخزن الشهادات الجذرية الموثوقة على كافة أجهزة المستخدمين",
                "تغيير عناوين الأجهزة إلى عناوين ثابتة",
                "تثبيت برنامج فورتي كلاينت إجبارياً"
            ],
            "correctIndex": 1,
            "explanationEn": "Full SSL Deep Inspection acts as a transparent proxy, decrypting and re-encrypting sessions on the fly. To prevent untrusted issuer warnings, FortiGate's signing CA certificate must be deployed to client Trusted Root Certification Authorities stores (e.g. via Active Directory GPO).",
            "explanationAr": "يعمل الفحص العميق كبروكسي وسيط يفك تشفير الحزم ثم يعيد تشفيرها بشهادته الخاصة؛ لذا يجب نشر شهادة FortiGate CA في مخزن الشهادات الموثوقة (Trusted Root CA) عبر سياسات GPO لتجنب ظهور تحذيرات المتصفح.",
            "reference": "FortiOS 7.2 Administration Guide: Deep Inspection"
        },
        {
            "id": "nse4-prof-04",
            "domain": "Security Profiles & Inspection",
            "textEn": "Which Web Filter action allows users to access a blocked or warned website category only after entering an authorized administrator password or clicking an acknowledgment?",
            "textAr": "أي إجراء في تصفية الويب (Web Filter) يتيح للمستخدمين الوصول إلى تصنيف مواقع محظور فقط بعد إدخال كلمة مرور من المسؤول أو الضغط على إقرار بالموافقة؟",
            "optionsEn": [
                "Block",
                "Warning / Override",
                "Monitor",
                "Exempt"
            ],
            "optionsAr": [
                "حظر تام (Block)",
                "التحذير والتجاوز (Warning / Override)",
                "مراقبة فقط (Monitor)",
                "استثناء دائم (Exempt)"
            ],
            "correctIndex": 1,
            "explanationEn": "The 'Warning' action displays a interstitial warning page where the user can click 'Proceed'. The 'Override' action requires the user or an administrator to supply an override credentials group before temporarily unlocking the category.",
            "explanationAr": "يتيح إجراء 'Warning' عرض صفحة تحذيرية يمكن للمستخدم المتابعة بعدها على مسؤوليته، بينما يفرض إجراء 'Override' إدخال كلمة مرور مصرح بها لفتح التصنيف المحظور مؤقتاً.",
            "reference": "FortiOS 7.2 Administration Guide: Web Filtering"
        },
        {
            "id": "nse4-prof-05",
            "domain": "Security Profiles & Inspection",
            "textEn": "Which FortiOS security feature identifies and controls network traffic based on software application behavior and cloud service attributes, rather than relying solely on TCP/UDP port numbers?",
            "textAr": "ما هي الميزة الأمنية في FortiOS التي تتعرف على حركة مرور الشبكة وتتحكم فيها بناءً على سلوك التطبيقات وخدمات السحابة بدلاً من الاعتماد على أرقام المنافذ فقط؟",
            "optionsEn": [
                "Application Control",
                "DNS Filter",
                "Antivirus Scanning",
                "Port Security"
            ],
            "optionsAr": [
                "التحكم في التطبيقات (Application Control)",
                "تصفية نظام أسماء النطاقات (DNS Filter)",
                "فحص الفيروسات",
                "أمان المنافذ"
            ],
            "correctIndex": 0,
            "explanationEn": "Application Control uses deep packet signature inspection to identify thousands of known applications (e.g. BitTorrent, Facebook, Zoom, PowerShell) even when they communicate over non-standard ports or tunnel over HTTPS (port 443).",
            "explanationAr": "تستخدم ميزة التحكم في التطبيقات (Application Control) توقيعات متقدمة للتعرف على التطبيقات والخدمات السحابية (مثل Zoom و YouTube و BitTorrent) والتحكم فيها حتى لو استخدمت منافذ متغيرة أو تخفت عبر منفذ الويب 443.",
            "reference": "FortiOS 7.2 Administration Guide: Application Control"
        },
        {
            "id": "nse4-prof-06",
            "domain": "Security Profiles & Inspection",
            "textEn": "What are the two primary detection mechanisms utilized by the FortiGate Intrusion Prevention System (IPS)?",
            "textAr": "ما هما آليتا الاكتشاف الأساسيتان اللتان يعتمد عليهما نظام منع الاختراق (IPS) في FortiGate؟",
            "optionsEn": [
                "Signature-based detection and Rate-based / Anomaly detection",
                "MAC address filtering and ping sweeps",
                "Static port lookup and DNS caching",
                "URL keyword matching and OCR"
            ],
            "optionsAr": [
                "الاكتشاف القائم على التوقيعات (Signatures) والاكتشاف القائم على معدل التدفق والأنماط الشاذة (Anomaly/Rate-based)",
                "تصفية عناوين MAC وفحص البينج",
                "مطابقة المنافذ الثابتة",
                "مطابقة الكلمات المفتاحية"
            ],
            "correctIndex": 0,
            "explanationEn": "FortiGate IPS protects against network-level and application vulnerabilities using: 1. Signatures (known attack patterns matching CVEs), and 2. Anomalies/Rate-based sensors (identifying flood attacks, port scans, and protocol violations).",
            "explanationAr": "يحمي نظام IPS ضد الثغرات البرمجية والهجمات عبر آليتين: 1. التوقيعات المعيارية لمطابقة الهجمات المعروفة عالمياً (CVEs)، 2. مستشعرات الشذوذ والمعدل لاكتشاف هجمات الإغراق وهجمات مسح المنافذ.",
            "reference": "FortiOS 7.2 Administration Guide: Intrusion Prevention"
        },
        {
            "id": "nse4-prof-07",
            "domain": "Security Profiles & Inspection",
            "textEn": "Which FortiOS Antivirus database option provides the most extensive zero-day and heuristic protection database at the cost of higher memory consumption?",
            "textAr": "أي خيار من قواعد بيانات مكافحة الفيروسات في FortiOS يوفر أوسع حماية استكشافية وللثغرات غير المعروفة مقابل استهلاك أعلى للذاكرة؟",
            "optionsEn": [
                "Regular Database",
                "Extended Database / Extreme Database",
                "Compact Database",
                "Cloud-only Sandbox lookup"
            ],
            "optionsAr": [
                "قاعدة البيانات العادية (Regular Database)",
                "قاعدة البيانات الموسعة (Extended / Extreme Database)",
                "قاعدة البيانات المدمجة",
                "البحث السحابي فقط"
            ],
            "correctIndex": 1,
            "explanationEn": "FortiGate models with sufficient RAM can enable the Extended/Extreme Antivirus Database, which adds thousands of legacy virus signatures, heuristic definitions, and dormant malware variants beyond the active threat database.",
            "explanationAr": "تتيح أجهزة FortiGate ذات الذاكرة الكافية تفعيل قاعدة البيانات الموسعة (Extended Database)، والتي تتضمن أرشيفاً ضخماً من التوقيعات القديمة والتحليلات الإحصائية لتوفير أعلى مستوى حماية.",
            "reference": "FortiOS 7.2 Administration Guide: Antivirus"
        },
        {
            "id": "nse4-prof-08",
            "domain": "Security Profiles & Inspection",
            "textEn": "What happens when a file passing through FortiGate matches a configured file filter rule with the action set to 'Block' inside an Antivirus profile?",
            "textAr": "ماذا يحدث عند مرور ملف عبر FortiGate يتطابق مع قاعدة حظر أنواع الملفات (File Filter) في ملف مكافحة الفيروسات؟",
            "optionsEn": [
                "The file transfer is aborted, and a replacement message is sent to the client.",
                "The file is encrypted with a password and saved to the hard drive.",
                "The file is forwarded to the client with a warning banner inserted.",
                "FortiGate changes the file extension to .txt automatically."
            ],
            "optionsAr": [
                "يتم إلغاء نقل الملف فوراً وإرسال رسالة استبدال تفيد بالحظر للمستخدم",
                "يتم تشفير الملف وحفظه على القرص الصلب",
                "يتم تمرير الملف مع إضافة شريط تحذيري",
                "يغير الجدار امتداد الملف إلى .txt تلقائياً"
            ],
            "correctIndex": 0,
            "explanationEn": "File Filter blocks unwanted or high-risk file types (such as .exe, .bat, .dll, or macro-enabled docs) by examining file headers. The transmission is terminated and the FortiOS replacement message is returned.",
            "explanationAr": "تفحص أداة File Filter ترويسات الملفات لحظر الملفات التنفيذية والخطرة (.exe و .bat)، وتقوم بإنهاء جلسة النقل فوراً وإظهار رسالة استبدال نظام فورتي جيت التي توضح سبب المنع.",
            "reference": "FortiOS 7.2 Administration Guide: File Filter"
        }
    ]

    # Domain 5: IPsec & SSL-VPN (8 questions)
    nse_vpn = [
        {
            "id": "nse4-vpn-01",
            "domain": "IPsec & SSL-VPN",
            "textEn": "In an IPsec VPN tunnel, which phase negotiates encryption algorithms (AES), hash algorithms (SHA), Diffie-Hellman groups, and pre-shared key authentication to establish the secure management channel (IKE SA)?",
            "textAr": "في نفق IPsec VPN، أي مرحلة تتفاوض على خوارزميات التشفير (AES) والتجزئة (SHA) ومجموعات ديفي هيلمان ومصادقة المفتاح المشترك لبناء قناة الإدارة الآمنة (IKE SA)؟",
            "optionsEn": [
                "Phase 1 (IKE Phase 1)",
                "Phase 2 (IPsec Phase 2)",
                "Phase 3 (Routing Phase)",
                "Phase 4 (SSL Handshake)"
            ],
            "optionsAr": [
                "المرحلة الأولى (Phase 1 / IKE SA)",
                "المرحلة الثانية (Phase 2 / IPsec SA)",
                "المرحلة الثالثة للتوجيه",
                "المرحلة الرابعة لمصافحة SSL"
            ],
            "correctIndex": 0,
            "explanationEn": "IKE Phase 1 authenticates the peers and establishes the secure IKE Security Association (ISAKMP SA) using encryption, hashing, DH exchange, and authentication proposals. Phase 2 then negotiates the actual data tunnel (IPsec SA).",
            "explanationAr": "تقوم المرحلة الأولى (Phase 1) بمصادقة طرفي الاتصال وبناء قناة إدارة مشفرة وآمنة عبر مفاوضات IKE ومجموعات Diffie-Hellman، ليتم بعدها في المرحلة الثانية بناء أنفاق نقل البيانات الفعلية.",
            "reference": "FortiOS 7.2 Administration Guide: IPsec VPN"
        },
        {
            "id": "nse4-vpn-02",
            "domain": "IPsec & SSL-VPN",
            "textEn": "What is the primary advantage of Route-Based IPsec VPN over Policy-Based IPsec VPN in FortiOS?",
            "textAr": "ما هي الميزة الأساسية لشبكات IPsec VPN القائمة على التوجيه (Route-Based) مقارنة بتلك القائمة على السياسات (Policy-Based) في FortiOS؟",
            "optionsEn": [
                "Route-based creates a virtual tunnel interface, supports dynamic routing protocols (like OSPF/BGP), and simplifies policy management.",
                "Policy-based supports faster hardware acceleration.",
                "Route-based eliminates the need for encryption.",
                "Policy-based works without Phase 2 selectors."
            ],
            "optionsAr": [
                "تنشئ Route-Based واجهة نفق افتراضية، وتدعم بروتوكولات التوجيه الديناميكي (مثل OSPF و BGP)، وتبسط إدارة السياسات.",
                "الشبكات القائمة على السياسات تدعم تسريعاً أسرع.",
                "تلغي Route-Based الحاجة للتشفير.",
                "تعمل بدون مرحلة Phase 2."
            ],
            "correctIndex": 0,
            "explanationEn": "FortiOS recommends Route-Based IPsec VPN. It creates a dedicated virtual tunnel interface that functions like a physical port, allowing static routes, dynamic routing (OSPF, BGP), SD-WAN integration, and clean firewall policies.",
            "explanationAr": "تنشئ الطريقة القائمة على التوجيه (Route-Based) واجهة نفق افتراضية مستقلة تعمل كمنفذ مادي، مما يسمح بتشغيل بروتوكولات التوجيه الديناميكي كـ OSPF و BGP، والتكامل مع SD-WAN وكتابة سياسات أمان واضحة.",
            "reference": "FortiOS 7.2 Administration Guide: Route-Based VPN"
        },
        {
            "id": "nse4-vpn-03",
            "domain": "IPsec & SSL-VPN",
            "textEn": "What feature detects dead IPsec VPN peers by sending periodic heartbeat query messages and automatically tears down the tunnel if responses fail?",
            "textAr": "ما هي الميزة التي تكتشف تعطل الطرف الآخر في نفق IPsec VPN عبر إرسال استعلامات نبضات قلب دورية وتفكيك النفق تلقائياً عند غياب الرد؟",
            "optionsEn": [
                "Dead Peer Detection (DPD)",
                "Auto-Negotiate Phase 2",
                "Perfect Forward Secrecy (PFS)",
                "Aggressive Mode Negotiation"
            ],
            "optionsAr": [
                "اكتشاف موت الطرف الآخر (Dead Peer Detection - DPD)",
                "التفاوض التلقائي للمرحلة الثانية",
                "السرية الأمامية التامة (PFS)",
                "النمط العدواني Aggressive Mode"
            ],
            "correctIndex": 0,
            "explanationEn": "Dead Peer Detection (DPD, RFC 3706) verifies connectivity to the remote VPN gateway by sending periodic R-U-THERE queries. If the peer is unresponsive, FortiGate flushes the stale SAs and re-initiates Phase 1.",
            "explanationAr": "تقوم ميزة DPD بالتحقق من استجابة الطرف الآخر لنفق IPsec بإرسال رسائل دورية، وفي حال انقطاع الرد تقوم بإنهاء الجلسات العالقة وإعادة بناء النفق أو التحويل للمسار البديل.",
            "reference": "FortiOS 7.2 Administration Guide: IPsec DPD"
        },
        {
            "id": "nse4-vpn-04",
            "domain": "IPsec & SSL-VPN",
            "textEn": "What are the Phase 2 selectors in a FortiGate route-based IPsec VPN configuration?",
            "textAr": "ما هي محددات المرحلة الثانية (Phase 2 Selectors) في تكوين شبكة IPsec VPN في FortiGate؟",
            "optionsEn": [
                "The encryption password and serial number",
                "The Local and Remote subnet definitions (Proxy IDs) that specify what traffic is permitted inside the IPsec tunnel",
                "The admin usernames allowed to manage the tunnel",
                "The physical MAC addresses of the connected firewalls"
            ],
            "optionsAr": [
                "كلمة مرور التشفير والرقم التسلسلي",
                "تعريفات الشبكات المحلية والبعيدة (Local/Remote Subnets أو Proxy IDs) التي تحدد حركة المرور المسموح بمرورها داخل النفق",
                "أسماء المسؤولين المصرح لهم",
                "عناوين MAC الفيزيائية للأجهزة"
            ],
            "correctIndex": 1,
            "explanationEn": "Phase 2 selectors (Proxy IDs) define the local and remote address scopes permitted across the IPsec Security Association. In route-based VPNs connecting to third-party devices, they must match identically on both ends.",
            "explanationAr": "تحدد محددات المرحلة الثانية (Phase 2 Selectors / Proxy IDs) نطاقات شبكات المصدر والوجهة المسموح بتشفيرها ونقلها عبر النفق، ويجب أن تتطابق تماماً في كلا طرفي الاتصال لتجنب فشل إنشاء النفق.",
            "reference": "FortiOS 7.2 Administration Guide: Phase 2 Selectors"
        },
        {
            "id": "nse4-vpn-05",
            "domain": "IPsec & SSL-VPN",
            "textEn": "Which SSL-VPN portal mode in FortiOS provides clientless access to internal web and RDP applications through a standard web browser without installing endpoint software?",
            "textAr": "أي نمط من أنماط بوابات SSL-VPN في FortiOS يوفر وصولاً لتطبيقات الويب وسطح المكتب البعيد RDP عبر المتصفح دون الحاجة لتثبيت أي برامج على جهاز المستخدم؟",
            "optionsEn": [
                "Tunnel Mode",
                "Web Mode (Clientless)",
                "Full-Tunnel Mode",
                "Bridge Mode"
            ],
            "optionsAr": [
                "نمط النفق الكامل (Tunnel Mode)",
                "نمط الويب بدون عميل (Web Mode Clientless)",
                "نمط النفق الكامل الإجباري",
                "نمط الجسر"
            ],
            "correctIndex": 1,
            "explanationEn": "Web Mode is clientless. Users log in to the FortiGate SSL-VPN web portal using standard browsers (Chrome, Edge) to access internal bookmarks, web servers, and HTML5-based RDP/VNC/SSH consoles.",
            "explanationAr": "يعمل نمط Web Mode بدون الحاجة لتثبيت برامج عميلة؛ حيث يسجل المستخدم دخوله عبر المتصفح العادي لبوابة فورتي جيت، ويصل للخوادم ومواقع الويب وجلسات RDP/SSH عبر تقنية HTML5 المضمنة.",
            "reference": "FortiOS 7.2 Administration Guide: SSL-VPN Web Mode"
        },
        {
            "id": "nse4-vpn-06",
            "domain": "IPsec & SSL-VPN",
            "textEn": "What network configuration is applied when 'Split Tunneling' is enabled on an SSL-VPN Tunnel Mode connection?",
            "textAr": "ما هو التكوين الشبكي الذي يتم تطبيقه عند تفعيل ميزة 'Split Tunneling' في اتصال SSL-VPN بنمط النفق (Tunnel Mode)؟",
            "optionsEn": [
                "All internet traffic from the remote client is routed through the corporate FortiGate firewall.",
                "Only traffic destined for corporate subnets is routed through the SSL-VPN tunnel, while general Internet browsing exits via the client's local ISP.",
                "The client's wireless card is shut down.",
                "The user is restricted to a single browser tab."
            ],
            "optionsAr": [
                "يتم توجيه كامل حركة مرور الإنترنت للعميل عبر جدار حماية الشركة",
                "يتم توجيه حركة المرور المتجهة لشبكات الشركة فقط عبر نفق VPN، بينما يمر تصفح الإنترنت العام مباشرة عبر مزود الخدمة المنزلي للعميل",
                "يتم إيقاف كارت الشبكة اللاسلكية للمستخدم",
                "يتم حصر المستخدم في علامة تبويب واحدة"
            ],
            "correctIndex": 1,
            "explanationEn": "Split Tunneling installs specific routes for enterprise networks on the client's virtual adapter. Corporate traffic goes through the secure tunnel, while personal Internet traffic (YouTube, Netflix) exits locally, conserving corporate bandwidth.",
            "explanationAr": "تثبت ميزة Split Tunneling مسارات شبكات الشركة الداخلية فقط عبر محول VPN الافتراضي، فتذهب بيانات العمل عبر النفق المشفر بينما يمر تصفح الإنترنت العادي عبر مزود خدمة المستخدم لتوفير سرعة وسعة الشركة.",
            "reference": "FortiOS 7.2 Administration Guide: SSL-VPN Split Tunneling"
        },
        {
            "id": "nse4-vpn-07",
            "domain": "IPsec & SSL-VPN",
            "textEn": "Which Fortinet endpoint client software provides SSL-VPN and IPsec VPN connectivity, along with endpoint posture checking and telemetry?",
            "textAr": "ما هو برنامج العميل المكتبي من فورتينت الذي يوفر اتصال SSL-VPN و IPsec VPN، إلى جانب فحص حالة الأجهزة وإرسال القياسات الأمنية عن بُعد؟",
            "optionsEn": [
                "FortiClient",
                "FortiSwitch Manager",
                "FortiToken Mobile",
                "FortiManager Agent"
            ],
            "optionsAr": [
                "برنامج FortiClient",
                "مدير سويتشات فورتي نت",
                "تطبيق FortiToken Mobile",
                "وكيل فورتي مانجر"
            ],
            "correctIndex": 0,
            "explanationEn": "FortiClient is the unified endpoint client providing SSL-VPN and IPsec VPN connectivity, vulnerability scanning, web filtering, and Security Fabric telemetry integration with FortiGate/FortiClient EMS.",
            "explanationAr": "برنامج FortiClient هو العميل البرمجي الموحد لأجهزة ويندوز وماك الذي يوفر اتصال VPN آمناً، وفحص الثغرات، وتكامل القياسات الأمنية عن بُعد مع جدار حماية FortiGate ونظام إدارة EMS.",
            "reference": "FortiOS 7.2 Administration Guide: FortiClient Integration"
        },
        {
            "id": "nse4-vpn-08",
            "domain": "IPsec & SSL-VPN",
            "textEn": "What Diffie-Hellman (DH) group provides modern 256-bit elliptic-curve cryptography security and is recommended for IKE Phase 1 key exchanges?",
            "textAr": "ما هي مجموعة ديفي هيلمان (DH Group) التي توفر تشفيراً بالمنحنيات الإهليلجية بقوة 256 بت والموصى بها في مفاوضات IKE Phase 1؟",
            "optionsEn": [
                "DH Group 1 (768-bit MODP - Deprecated)",
                "DH Group 2 (1024-bit MODP - Weak)",
                "DH Group 19 (256-bit Elliptic Curve ECP)",
                "DH Group 5 (1536-bit MODP)"
            ],
            "optionsAr": [
                "المجموعة 1 (768 بت - ملغاة)",
                "المجموعة 2 (1024 بت - ضعيفة)",
                "المجموعة 19 (منحنيات إهليلجية 256 بت ECP عالية الأمان)",
                "المجموعة 5 (1536 بت)"
            ],
            "correctIndex": 2,
            "explanationEn": "DH Group 19 uses NIST P-256 Elliptic Curve cryptography, offering equivalent security to 3072-bit RSA with vastly reduced computation overhead and faster IKE negotiation. Groups 1, 2, and 5 are obsolete.",
            "explanationAr": "تستخدم المجموعة 19 تشفير المنحنيات الإهليلجية (NIST P-256 ECP) الذي يوفر أماناً يكافئ مفاتيح 3072 بت مع استهلاك أقل بكثير للمعالج وسرعة فائقة في بناء الاتصال، بينما المجموعات 1 و 2 أصبحت ملغاة وضعيفة.",
            "reference": "FortiOS 7.2 Administration Guide: Cryptographic Standards"
        }
    ]

    for q in nse_sys + nse_pol + nse_auth + nse_secprof + nse_vpn:
        q["exam"] = "NSE4"
        questions.append(q)

    return questions

def main():
    questions = create_bank()
    ccna_count = sum(1 for q in questions if q["exam"] == "CCNA")
    nse_count = sum(1 for q in questions if q["exam"] == "NSE4")
    print(f"Total questions generated: {len(questions)}")
    print(f"CCNA questions: {ccna_count}")
    print(f"NSE 4 questions: {nse_count}")
    assert len(questions) == 100
    assert ccna_count == 60
    assert nse_count == 40

    # Verify each question has all required fields and valid options
    for i, q in enumerate(questions):
        assert q["id"], f"Missing id at {i}"
        assert q["domain"], f"Missing domain at {i}"
        assert q["textEn"], f"Missing textEn at {i}"
        assert q["textAr"], f"Missing textAr at {i}"
        assert len(q["optionsEn"]) == 4, f"OptionsEn must be 4 at {i}"
        assert len(q["optionsAr"]) == 4, f"OptionsAr must be 4 at {i}"
        assert 0 <= q["correctIndex"] <= 3, f"Invalid correctIndex at {i}"
        assert q["explanationEn"], f"Missing explanationEn at {i}"
        assert q["explanationAr"], f"Missing explanationAr at {i}"
        assert q["reference"], f"Missing reference at {i}"

    js_content = f"""/**
 * InfraPath Pro 2.0 — Certification Exam Simulator Question Bank
 * Contains 100 independently authored original practice questions:
 * - 60 CCNA (200-301) questions across 6 official domains.
 * - 40 Fortinet NSE 4 (FortiOS 7.x) questions across 5 core domains.
 * - 100% Arabic and English bilingual parity for text, options, and technical explanations.
 */

(function (root) {{
  "use strict";

  root.InfraData = root.InfraData || {{}};

  root.InfraData.examQuestions = {json.dumps(questions, ensure_ascii=False, indent=2)};

}})(typeof globalThis !== "undefined" ? globalThis : window);
"""

    out_path = Path("js/exam-data.js")
    out_path.write_text(js_content, encoding="utf-8")
    print(f"Successfully wrote {out_path} ({len(js_content)} bytes)")

if __name__ == "__main__":
    main()

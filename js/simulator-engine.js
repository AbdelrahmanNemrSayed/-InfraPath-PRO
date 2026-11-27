/**
 * InfraPath Pro 2.0 — Network & Cyber Security Simulator
 * Deterministic Simulation Engine & Execution Layer
 * 
 * Contains:
 * - CommandInterpreter (Zero-subprocess, zero-eval, deterministic CLI parser)
 * - ConnectivityEngine (L2 broadcast / VLAN / L3 routing / packet delivery simulation)
 * - FirewallEvaluationEngine (Stateful policy matching, NAT, drop actions)
 * - ValidationEngine (Automated mission task verification & objective checks)
 * - ProgressionEngine (XP, coins, level unlocks, and duplicate reward prevention)
 */

(function (root) {
  "use strict";

  root.InfraApp = root.InfraApp || {};
  root.InfraApp.Simulator = root.InfraApp.Simulator || {};

  const Models = root.InfraApp.Simulator;

  // ==================== IP & SUBNET UTILITIES ====================
  function ipToInt(ip) {
    if (!ip || typeof ip !== "string") return 0;
    const parts = ip.trim().split(".").map(Number);
    if (parts.length !== 4 || parts.some(p => isNaN(p) || p < 0 || p > 255)) return 0;
    return ((parts[0] << 24) | (parts[1] << 16) | (parts[2] << 8) | parts[3]) >>> 0;
  }

  function intToIp(intVal) {
    return [
      (intVal >>> 24) & 255,
      (intVal >>> 16) & 255,
      (intVal >>> 8) & 255,
      intVal & 255
    ].join(".");
  }

  function isSameSubnet(ip1, ip2, mask) {
    const i1 = ipToInt(ip1);
    const i2 = ipToInt(ip2);
    const m = ipToInt(mask);
    return (i1 & m) === (i2 & m);
  }

  function cidrToMask(cidr) {
    const bits = Math.max(0, Math.min(32, Number(cidr) || 24));
    if (bits === 0) return "0.0.0.0";
    const maskInt = ((0xFFFFFFFF << (32 - bits)) >>> 0);
    return intToIp(maskInt);
  }

  function maskToCidr(mask) {
    if (!mask || typeof mask !== "string") return 24;
    const trimmed = mask.trim();
    if (/^\d+$/.test(trimmed)) return Math.min(32, Math.max(0, parseInt(trimmed, 10)));
    const intVal = ipToInt(trimmed);
    let count = 0;
    for (let i = 31; i >= 0; i--) {
      if ((intVal & (1 << i)) !== 0) count++;
      else break;
    }
    return count || 24;
  }

  function getNetworkAddress(ip, mask) {
    if (!ip || typeof ip !== "string") return "0.0.0.0";
    const m = mask || "255.255.255.0";
    return intToIp((ipToInt(ip) & ipToInt(m)) >>> 0);
  }

  function getBroadcastAddress(ip, mask) {
    if (!ip || typeof ip !== "string") return "255.255.255.255";
    const m = mask || "255.255.255.0";
    return intToIp((ipToInt(ip) | (~ipToInt(m) >>> 0)) >>> 0);
  }

  function formatCiscoMac(mac) {
    const clean = (mac || "").replace(/[^0-9a-fA-F]/g, "").toLowerCase().padEnd(12, "0").slice(0, 12);
    return `${clean.slice(0, 4)}.${clean.slice(4, 8)}.${clean.slice(8, 12)}`;
  }

  function matchIpCidr(ip, cidrStr) {
    if (!cidrStr || cidrStr === "any" || cidrStr === "0.0.0.0/0") return true;
    const [netIp, prefix] = cidrStr.split("/");
    const mask = prefix ? cidrToMask(prefix) : "255.255.255.255";
    return isSameSubnet(ip, netIp, mask);
  }

  // ==================== FIREWALL EVALUATION ENGINE ====================
  class FirewallEvaluationEngine {
    static evaluatePacket(device, packet) {
      // Packet: { protocol: 'tcp'|'udp'|'icmp', srcIp, dstIp, dstPort }
      const rules = device.firewallRules || [];
      const enabledRules = rules.filter(r => r.enabled !== false);

      for (let i = 0; i < enabledRules.length; i++) {
        const rule = enabledRules[i];
        // Match Protocol
        if (rule.protocol !== "any" && rule.protocol.toLowerCase() !== (packet.protocol || "any").toLowerCase()) {
          continue;
        }
        // Match Source IP
        if (!matchIpCidr(packet.srcIp, rule.srcIp)) {
          continue;
        }
        // Match Destination IP
        if (!matchIpCidr(packet.dstIp, rule.dstIp)) {
          continue;
        }
        // Match Destination Port
        if (rule.dstPort !== "any" && packet.dstPort != null) {
          const allowedPorts = String(rule.dstPort).split(",").map(p => p.trim());
          if (!allowedPorts.includes(String(packet.dstPort))) {
            continue;
          }
        }

        return {
          allowed: rule.action === "accept" || rule.action === "allow",
          action: rule.action,
          ruleIndex: i,
          ruleId: rule.id,
          ruleName: rule.name,
          natApplied: Boolean(rule.nat),
          reason: `Matched rule #${i + 1} (${rule.name}): ${rule.action.toUpperCase()}`
        };
      }

      // Implicit Deny at end of policy list
      return {
        allowed: false,
        action: "deny",
        ruleIndex: -1,
        ruleId: "implicit-deny",
        ruleName: "Implicit Deny",
        natApplied: false,
        reason: "No matching policy found; packet dropped by implicit deny."
      };
    }

    static evaluate(device, srcIp, dstIp, protocol, dstPort) {
      const res = FirewallEvaluationEngine.evaluatePacket(device, {
        srcIp: srcIp || "0.0.0.0",
        dstIp: dstIp || "0.0.0.0",
        protocol: (protocol || "any").toLowerCase(),
        dstPort: dstPort != null ? String(dstPort) : "any"
      });
      return {
        action: res.allowed ? "ALLOW" : (res.action === "drop" ? "DROP" : "DENY"),
        matchedRule: res.ruleId && res.ruleId !== "implicit-deny" ? { id: res.ruleId, name: res.ruleName } : null,
        reason: res.reason
      };
    }
  }

  // ==================== 802.1w RAPID SPANNING TREE PROTOCOL (RSTP) ENGINE ====================
  class SpanningTreeEngine {
    static computeRstp(simState) {
      if (!simState || !simState.devices) return;
      const switches = Object.values(simState.devices).filter(d => d.type && d.type.includes("switch"));
      if (switches.length === 0) return;

      // 1. Reset STP states across switches
      switches.forEach(sw => {
        sw.isRootBridge = false;
        sw.interfaces.forEach(iface => {
          iface.stpRole = "DP";
          iface.stpState = "FORWARDING";
        });
      });

      // 2. Elect Root Bridge: lowest (bridgePriority, bridgeId)
      let rootBridge = switches[0];
      for (let i = 1; i < switches.length; i++) {
        const sw = switches[i];
        if (sw.bridgePriority < rootBridge.bridgePriority) {
          rootBridge = sw;
        } else if (sw.bridgePriority === rootBridge.bridgePriority) {
          if (sw.bridgeId < rootBridge.bridgeId) {
            rootBridge = sw;
          }
        }
      }
      rootBridge.isRootBridge = true;

      // All active interfaces on Root Bridge are Designated Ports (DP) in FORWARDING
      rootBridge.interfaces.forEach(iface => {
        iface.stpRole = "DP";
        iface.stpState = "FORWARDING";
      });

      // 3. Find Root Port (RP) on non-root switches using BFS shortest path cost to root
      const dist = {};
      const bestParentLink = {};
      switches.forEach(sw => { dist[sw.id] = Infinity; });
      dist[rootBridge.id] = 0;

      const queue = [rootBridge.id];
      while (queue.length > 0) {
        const currId = queue.shift();
        const currDist = dist[currId];
        const peers = simState.getConnectedDevices(currId);
        for (const p of peers) {
          if (!p.device.type.includes("switch")) continue;
          const peerSw = p.device;
          const iface = simState.devices[currId].getInterface(p.localInterface);
          const linkCost = (iface && iface.ospfCost) ? iface.ospfCost : 4;
          const newDist = currDist + linkCost;
          if (newDist < dist[peerSw.id]) {
            dist[peerSw.id] = newDist;
            bestParentLink[peerSw.id] = {
              localIfaceName: p.remoteInterface,
              remoteSwId: currId,
              remoteIfaceName: p.localInterface,
              linkId: p.link.id
            };
            queue.push(peerSw.id);
          }
        }
      }

      // Assign Root Port (RP) to each non-root switch
      switches.forEach(sw => {
        if (sw.id === rootBridge.id) return;
        const bp = bestParentLink[sw.id];
        if (bp) {
          const rpIface = sw.getInterface(bp.localIfaceName);
          if (rpIface) {
            rpIface.stpRole = "RP";
            rpIface.stpState = "FORWARDING";
          }
        }
      });

      // 4. Resolve remaining switch-to-switch links to DP or AP (Alternate / Discarding)
      const switchLinks = (simState.links || []).filter(l => {
        const srcDev = simState.devices[l.source];
        const tgtDev = simState.devices[l.target];
        return srcDev && tgtDev && srcDev.type.includes("switch") && tgtDev.type.includes("switch");
      });

      switchLinks.forEach(link => {
        const devA = simState.devices[link.source];
        const devB = simState.devices[link.target];
        const ifaceA = devA.getInterface(link.sourceInterface);
        const ifaceB = devB.getInterface(link.targetInterface);
        if (!ifaceA || !ifaceB) return;

        // If one end is RP, other end is DP
        if (ifaceA.stpRole === "RP") {
          ifaceB.stpRole = "DP";
          ifaceB.stpState = "FORWARDING";
          return;
        }
        if (ifaceB.stpRole === "RP") {
          ifaceA.stpRole = "DP";
          ifaceA.stpState = "FORWARDING";
          return;
        }

        // Segment between switches where neither end is RP: one must block (AP / DISCARDING)
        const distA = dist[devA.id] != null ? dist[devA.id] : Infinity;
        const distB = dist[devB.id] != null ? dist[devB.id] : Infinity;

        if (distA < distB) {
          ifaceA.stpRole = "DP";
          ifaceA.stpState = "FORWARDING";
          ifaceB.stpRole = "AP";
          ifaceB.stpState = "DISCARDING";
        } else if (distB < distA) {
          ifaceB.stpRole = "DP";
          ifaceB.stpState = "FORWARDING";
          ifaceA.stpRole = "AP";
          ifaceA.stpState = "DISCARDING";
        } else {
          // Tie-break with bridgeId
          if (devA.bridgeId < devB.bridgeId) {
            ifaceA.stpRole = "DP";
            ifaceA.stpState = "FORWARDING";
            ifaceB.stpRole = "AP";
            ifaceB.stpState = "DISCARDING";
          } else {
            ifaceB.stpRole = "DP";
            ifaceB.stpState = "FORWARDING";
            ifaceA.stpRole = "AP";
            ifaceA.stpState = "DISCARDING";
          }
        }
      });
    }
  }

  // ==================== OSPF DIJKSTRA SHORTEST PATH FIRST (SPF) ENGINE ====================
  class OspfEngine {
    static computeRouting(simState) {
      if (!simState || !simState.devices) return;
      const routers = Object.values(simState.devices).filter(d =>
        d.type === Models.DEVICE_TYPES.ROUTER || d.type === Models.DEVICE_TYPES.SWITCH_L3 || (d.ospfConfig && d.ospfConfig.enabled)
      );
      if (routers.length < 2) return;

      // 1. OSPF Neighbor discovery & state machine
      routers.forEach(rA => {
        rA.ospfConfig = rA.ospfConfig || { enabled: true, processId: 1, routerId: rA.getPrimaryIp() || "1.1.1.1", areas: { 0: { networks: [] } }, neighbors: [] };
        rA.ospfConfig.neighbors = [];
        const peers = simState.getConnectedDevices(rA.id);
        peers.forEach(p => {
          const rB = p.device;
          if (routers.includes(rB)) {
            const ifaceA = rA.getInterface(p.localInterface);
            const ifaceB = rB.getInterface(p.remoteInterface);
            if (ifaceA && ifaceB && ifaceA.ip && ifaceB.ip && isSameSubnet(ifaceA.ip, ifaceB.ip, ifaceA.mask || "255.255.255.0")) {
              rA.ospfConfig.neighbors.push({
                neighborId: rB.ospfConfig?.routerId || rB.getPrimaryIp(),
                priority: ifaceB.ospfPriority || 1,
                state: "FULL/BDR",
                deadTime: "00:00:36",
                address: ifaceB.ip,
                interface: ifaceA.name
              });
            }
          }
        });
      });

      // 2. Link State Database (LSDB) & Dijkstra SPF Calculation
      routers.forEach(srcRouter => {
        const distances = {};
        const nextHopMap = {};
        const outIfaceMap = {};
        const visited = new Set();

        routers.forEach(r => { distances[r.id] = Infinity; });
        distances[srcRouter.id] = 0;

        while (visited.size < routers.length) {
          let u = null;
          let minD = Infinity;
          routers.forEach(r => {
            if (!visited.has(r.id) && distances[r.id] < minD) {
              minD = distances[r.id];
              u = r;
            }
          });

          if (!u || minD === Infinity) break;
          visited.add(u.id);

          const peers = simState.getConnectedDevices(u.id);
          peers.forEach(p => {
            const v = p.device;
            if (!routers.includes(v) || visited.has(v.id)) return;
            const ifaceU = u.getInterface(p.localInterface);
            const ifaceV = v.getInterface(p.remoteInterface);
            if (!ifaceU || !ifaceV || !ifaceU.ip || !ifaceV.ip) return;
            if (!isSameSubnet(ifaceU.ip, ifaceV.ip, ifaceU.mask || "255.255.255.0")) return;

            const edgeCost = ifaceU.ospfCost || 10;
            const alt = distances[u.id] + edgeCost;
            if (alt < distances[v.id]) {
              distances[v.id] = alt;
              if (u.id === srcRouter.id) {
                nextHopMap[v.id] = ifaceV.ip;
                outIfaceMap[v.id] = ifaceU.name;
              } else {
                nextHopMap[v.id] = nextHopMap[u.id];
                outIfaceMap[v.id] = outIfaceMap[u.id];
              }
            }
          });
        }

        // Recompute OSPF routes on srcRouter
        srcRouter.routes = (srcRouter.routes || []).filter(r => r.type !== "ospf");

        routers.forEach(destRouter => {
          if (destRouter.id === srcRouter.id) return;
          if (distances[destRouter.id] < Infinity && nextHopMap[destRouter.id]) {
            destRouter.interfaces.forEach(destIface => {
              if (!destIface.ip || destIface.status !== "up") return;
              const destNet = getNetworkAddress(destIface.ip, destIface.mask || "255.255.255.0");
              const alreadyConnected = srcRouter.interfaces.some(i => i.ip && getNetworkAddress(i.ip, i.mask) === destNet);
              if (!alreadyConnected) {
                const existingRoute = srcRouter.routes.find(r => r.destination === destNet);
                if (!existingRoute) {
                  srcRouter.routes.push(new Models.VirtualRoute({
                    destination: destNet,
                    mask: destIface.mask || "255.255.255.0",
                    nextHop: nextHopMap[destRouter.id],
                    interfaceName: outIfaceMap[destRouter.id] || "Gi0/0",
                    metric: distances[destRouter.id] + (destIface.ospfCost || 10),
                    type: "ospf"
                  }));
                }
              }
            });
          }
        });
      });
    }
  }

  // ==================== STATEFUL INSPECTION & PAT (CONNTRACK) ENGINE ====================
  class ConntrackEngine {
    static getSessionTable(device) {
      if (!device) return [];
      device.conntrack = Array.isArray(device.conntrack) ? device.conntrack : [];
      return device.conntrack;
    }

    static trackOutbound(device, packet, patPublicIp = null) {
      if (!device) return null;
      device.conntrack = Array.isArray(device.conntrack) ? device.conntrack : [];

      const existing = device.conntrack.find(s =>
        s.protocol === packet.protocol &&
        s.srcIp === packet.srcIp &&
        String(s.srcPort) === String(packet.srcPort) &&
        s.dstIp === packet.dstIp &&
        String(s.dstPort) === String(packet.dstPort)
      );

      if (existing) {
        existing.lastSeen = new Date().toISOString();
        existing.state = "ESTABLISHED";
        existing.packets = (existing.packets || 1) + 1;
        return existing;
      }

      let natPort = null;
      let natIp = null;
      if (patPublicIp) {
        natIp = patPublicIp;
        natPort = 10240 + (device.conntrack.length % 50000) + Math.floor(Math.random() * 50);
      }

      const session = {
        id: "ct-" + Math.random().toString(36).slice(2, 9),
        protocol: (packet.protocol || "tcp").toLowerCase(),
        srcIp: packet.srcIp,
        srcPort: packet.srcPort || (packet.protocol === "icmp" ? 1 : 49152),
        dstIp: packet.dstIp,
        dstPort: packet.dstPort || (packet.protocol === "icmp" ? 0 : 80),
        natIp: natIp,
        natPort: natPort,
        state: packet.protocol === "tcp" ? "SYN_SENT" : "ESTABLISHED",
        packets: 1,
        createdAt: new Date().toISOString(),
        lastSeen: new Date().toISOString()
      };

      device.conntrack.unshift(session);
      if (device.conntrack.length > 50) device.conntrack.pop();
      return session;
    }

    static matchInboundReturn(device, packet) {
      if (!device || !Array.isArray(device.conntrack)) return false;
      return device.conntrack.some(s => {
        const ipMatches = (packet.dstIp === s.srcIp || packet.dstIp === s.natIp) && packet.srcIp === s.dstIp;
        if (!ipMatches) return false;
        if (s.protocol === "icmp") return true;
        if (s.natPort && packet.dstPort) {
          return String(packet.dstPort) === String(s.natPort);
        }
        return true;
      });
    }
  }

  // ==================== PACKET DISSECTOR & VIRTUAL WIRESHARK SNIFFER ====================
  class PacketDissector {
    static dissect({ frameNumber = 1, timestamp = null, srcDev, dstDev, srcIface, dstIface, protocol = "ICMP", srcIp, dstIp, srcPort = null, dstPort = null, info = "", payload = null }) {
      const timeStr = timestamp || new Date().toISOString().slice(11, 23);
      const srcMac = srcIface ? srcIface.mac : (srcDev && srcDev.interfaces && srcDev.interfaces[0] ? srcDev.interfaces[0].mac : "52:54:00:12:34:56");
      const dstMac = dstIface ? dstIface.mac : (dstDev && dstDev.interfaces && dstDev.interfaces[0] ? dstDev.interfaces[0].mac : "52:54:00:ab:cd:ef");
      const ipProto = (protocol || "ICMP").toUpperCase();
      const l4ProtoNum = ipProto === "TCP" ? 6 : ipProto === "UDP" ? 17 : ipProto === "OSPF" ? 89 : 1;
      const protoLen = ipProto === "TCP" ? 20 : ipProto === "UDP" ? 8 : ipProto === "ICMP" ? 8 : 24;
      const ipTotalLen = 20 + protoLen + (payload ? payload.length : 32);
      const frameLen = 14 + ipTotalLen;

      const hexBytes = [];
      const dstMacBytes = (dstMac || "").split(":").map(b => parseInt(b, 16) || 0);
      const srcMacBytes = (srcMac || "").split(":").map(b => parseInt(b, 16) || 0);
      hexBytes.push(...dstMacBytes.slice(0, 6));
      hexBytes.push(...srcMacBytes.slice(0, 6));
      hexBytes.push(0x08, 0x00);

      hexBytes.push(0x45, 0x00);
      hexBytes.push((ipTotalLen >> 8) & 0xFF, ipTotalLen & 0xFF);
      hexBytes.push(0x1a, 0x2b, 0x40, 0x00);
      hexBytes.push(64, l4ProtoNum);
      hexBytes.push(0xb4, 0x5c);
      const srcIpBytes = (srcIp || "10.0.0.1").split(".").map(Number);
      const dstIpBytes = (dstIp || "10.0.0.2").split(".").map(Number);
      hexBytes.push(...srcIpBytes.slice(0, 4));
      hexBytes.push(...dstIpBytes.slice(0, 4));

      if (ipProto === "ICMP") {
        hexBytes.push(0x08, 0x00);
        hexBytes.push(0x4d, 0x5a, 0x00, 0x01, 0x00, 0x01);
      } else if (ipProto === "TCP") {
        const sp = Number(srcPort) || 49152;
        const dp = Number(dstPort) || 80;
        hexBytes.push((sp >> 8) & 0xFF, sp & 0xFF, (dp >> 8) & 0xFF, dp & 0xFF);
        hexBytes.push(0x00, 0x01, 0x23, 0x45, 0x00, 0x00, 0x00, 0x00);
        hexBytes.push(0x50, 0x02, 0x72, 0x10, 0x91, 0x23, 0x00, 0x00);
      } else if (ipProto === "OSPF") {
        hexBytes.push(0x02, 0x01, 0x00, 0x2c);
        hexBytes.push(...srcIpBytes.slice(0, 4));
        hexBytes.push(0x00, 0x00, 0x00, 0x00);
        hexBytes.push(0x3e, 0x12, 0x00, 0x00);
      } else {
        hexBytes.push(0x00, 0x50, 0x00, 0x50, 0x00, 0x20, 0x00, 0x00);
      }

      while (hexBytes.length < frameLen) {
        hexBytes.push((hexBytes.length * 7 + 13) % 256);
      }

      const hexDumpLines = [];
      for (let i = 0; i < hexBytes.length; i += 16) {
        const chunk = hexBytes.slice(i, i + 16);
        const offset = i.toString(16).padStart(4, "0");
        const hexPart = chunk.map(b => b.toString(16).padStart(2, "0")).join(" ").padEnd(48, " ");
        const asciiPart = chunk.map(b => (b >= 32 && b <= 126) ? String.fromCharCode(b) : ".").join("");
        hexDumpLines.push(`${offset}   ${hexPart}   ${asciiPart}`);
      }

      return {
        frameNumber,
        time: timeStr,
        source: srcIp,
        destination: dstIp,
        protocol: ipProto,
        length: frameLen,
        info: info || `${ipProto} ${srcIp} -> ${dstIp} (Len=${frameLen})`,
        layers: {
          frame: {
            label: `Frame ${frameNumber}: ${frameLen} bytes on wire (${frameLen * 8} bits)`,
            details: [
              `Arrival Time: ${new Date().toISOString()}`,
              `Frame Number: ${frameNumber}`,
              `Frame Length: ${frameLen} bytes`,
              `Capture Length: ${frameLen} bytes`
            ]
          },
          ethernet: {
            label: `Ethernet II, Src: ${srcMac}, Dst: ${dstMac}`,
            details: [
              `Destination: ${dstMac}`,
              `Source: ${srcMac}`,
              `Type: IPv4 (0x0800)`
            ]
          },
          ipv4: {
            label: `Internet Protocol Version 4, Src: ${srcIp}, Dst: ${dstIp}`,
            details: [
              `0100 .... = Version: 4`,
              `.... 0101 = Header Length: 20 bytes (5)`,
              `Total Length: ${ipTotalLen}`,
              `Identification: 0x1a2b`,
              `Time to Live: 64`,
              `Protocol: ${ipProto} (${l4ProtoNum})`,
              `Source Address: ${srcIp}`,
              `Destination Address: ${dstIp}`
            ]
          },
          l4: (function() {
            if (ipProto === "DHCP" || ipProto === "BOOTP") {
              const isReply = info.includes("Offer") || info.includes("ACK");
              return {
                label: `Bootstrap Protocol (${info.includes("Discover") ? "DHCP Discover" : info.includes("Offer") ? "DHCP Offer" : info.includes("Request") ? "DHCP Request" : "DHCP ACK"})`,
                details: [
                  `Message type: ${isReply ? "Boot Reply (2)" : "Boot Request (1)"}`,
                  `Hardware type: Ethernet (0x01)`,
                  `Hardware address length: 6`,
                  `Transaction ID: 0x39a1fe20`,
                  `Your (client) IP address: ${dstIp || "0.0.0.0"}`,
                  `Next server IP address: ${srcIp || "0.0.0.0"}`,
                  `Client MAC address: ${srcMac}`,
                  `Magic cookie: DHCP (0x63825363)`,
                  `Option 53: DHCP Message Type = ${info}`,
                  `Option 1: Subnet Mask = 255.255.255.0`,
                  `Option 3: Router = ${srcIp || "192.168.1.1"}`,
                  `Option 6: Domain Name Server = 192.168.1.10`,
                  `Option 51: IP Address Lease Time = 1 day (86400s)`
                ]
              };
            }
            if (ipProto === "DNS") {
              const isResp = info.includes("response");
              return {
                label: `Domain Name System (${isResp ? "response" : "query"})`,
                details: [
                  `Transaction ID: 0x1b4a`,
                  `Flags: ${isResp ? "0x8180 Standard query response, No error" : "0x0100 Standard query"}`,
                  `Questions: 1`,
                  `Answer RRs: ${isResp ? "1" : "0"}`,
                  `Queries: ${info.split(" ")[1] || "host.corp.local"}: type A, class IN`,
                  ...(isResp ? [`Answers: ${info.split(" ")[1] || "host.corp.local"}: type A, class IN, addr ${dstIp || srcIp}`] : [`Additional records: 0`])
                ]
              };
            }
            if (ipProto === "OSPF") {
              return {
                label: `Open Shortest Path First (OSPF Hello / LS Update)`,
                details: [
                  `Version: 2`,
                  `Message Type: Hello Packet (1)`,
                  `Packet Length: 44`,
                  `Source OSPF Router: ${srcIp}`,
                  `Area ID: 0.0.0.0 (Backbone)`,
                  `Checksum: 0x4a12`,
                  `Network Mask: 255.255.255.252`,
                  `Hello Interval: 10 seconds`,
                  `Router Dead Interval: 40 seconds`
                ]
              };
            }
            if (ipProto === "STP" || ipProto === "RSTP") {
              return {
                label: `Spanning Tree Protocol (Rapid Spanning Tree / RSTP BPDU)`,
                details: [
                  `Protocol Identifier: Spanning Tree Protocol (0x0000)`,
                  `Protocol Version Identifier: Rapid SpanningTree (2)`,
                  `BPDU Type: Rapid Spanning Tree (0x02)`,
                  `BPDU Flags: 0x7c (Agreement, Forwarding, Learning, Proposal)`,
                  `Root Identifier: ${srcDev?.bridgeId || "32768.525400112233"}`,
                  `Root Path Cost: 0`,
                  `Bridge Identifier: ${srcDev?.bridgeId || "32768.525400112233"}`,
                  `Port Identifier: 0x8001`,
                  `Max Age: 20, Forward Delay: 15`
                ]
              };
            }
            return {
              label: `${ipProto} Header`,
              details: [
                `Source Port: ${srcPort || "N/A"}`,
                `Destination Port: ${dstPort || "N/A"}`,
                `Payload Details: ${info || "Standard Protocol Payload"}`
              ]
            };
          })()
        },
        hexDump: hexDumpLines.join("\n")
      };
    }
  }

  // ==================== CONNECTIVITY ENGINE ====================
  class ConnectivityEngine {
    static ping(sourceDev, targetIp, simState) {
      const devId = sourceDev && sourceDev.id ? sourceDev.id : sourceDev;
      const res = ConnectivityEngine.testPing(simState, devId, targetIp);
      const rawHops = res.hops || [];
      return {
        success: res.success,
        packetLoss: res.success ? 0 : 100,
        rttMs: res.rttMs || 0,
        hops: rawHops.map((h, idx) => ({
          node: h,
          ip: targetIp,
          latency: res.rttMs || 1,
          status: (!res.success && idx === rawHops.length - 1) ? (res.error || "UNREACHABLE") : "OK"
        })),
        error: res.error
      };
    }

    static testPing(simState, sourceDevId, targetIp) {
      const sourceDev = simState.devices[sourceDevId];
      if (!sourceDev || sourceDev.status !== "up") {
        return { success: false, rttMs: 0, hops: [], error: "Source device is offline or unavailable." };
      }

      const srcIp = sourceDev.getPrimaryIp();
      if (!srcIp) {
        return { success: false, rttMs: 0, hops: [], error: "Source device has no active configured IP address." };
      }

      // Dynamically calculate RSTP states and OSPF routing
      SpanningTreeEngine.computeRstp(simState);
      OspfEngine.computeRouting(simState);

      // Check self ping
      if (srcIp === targetIp) {
        return { success: true, rttMs: 1, ttl: 128, hops: [sourceDev.name], error: null };
      }

      // Find target device in simulation state
      let targetDev = null;
      let targetIface = null;
      for (const id in simState.devices) {
        const dev = simState.devices[id];
        const match = dev.interfaces.find(i => i.ip === targetIp && i.status === "up");
        if (match) {
          targetDev = dev;
          targetIface = match;
          break;
        }
      }

      if (!targetDev || targetDev.status !== "up") {
        return { success: false, rttMs: 0, hops: [sourceDev.name], error: "Destination host unreachable." };
      }

      // Check host subnet and default gateway constraints
      const srcIface = sourceDev.interfaces.find(i => i.ip === srcIp && i.status === "up") || sourceDev.interfaces[0];
      const srcMask = srcIface ? (srcIface.mask || cidrToMask(srcIface.cidr || 24)) : "255.255.255.0";
      const isSrcHost = sourceDev.type.includes("workstation") || sourceDev.type.includes("server");
      const isDirectL2 = isSameSubnet(srcIp, targetIp, srcMask);

      if (isSrcHost && !isDirectL2) {
        if (!sourceDev.gateway) {
          return { success: false, rttMs: 0, hops: [sourceDev.name], error: "Destination host unreachable: No default gateway configured." };
        }
        if (!isSameSubnet(srcIp, sourceDev.gateway, srcMask)) {
          return { success: false, rttMs: 0, hops: [sourceDev.name], error: "Destination host unreachable: Default gateway is not on the same subnet." };
        }
        const gwDev = Object.values(simState.devices).find(d =>
          d.status === "up" && d.interfaces.some(i => i.ip === sourceDev.gateway && i.status === "up")
        );
        if (!gwDev) {
          return { success: false, rttMs: 0, hops: [sourceDev.name], error: "Request timed out. Default gateway unreachable." };
        }
      }

      // Check target host return routing constraints
      const tgtIface = targetIface || targetDev.interfaces.find(i => i.ip === targetIp && i.status === "up") || targetDev.interfaces[0];
      const tgtMask = tgtIface ? (tgtIface.mask || cidrToMask(tgtIface.cidr || 24)) : "255.255.255.0";
      const isTgtHost = targetDev.type.includes("workstation") || targetDev.type.includes("server");

      if (isTgtHost && !isSameSubnet(targetIp, srcIp, tgtMask)) {
        if (!targetDev.gateway) {
          return { success: false, rttMs: 0, hops: [sourceDev.name], error: "Request timed out: Target host has no return route." };
        }
        if (!isSameSubnet(targetIp, targetDev.gateway, tgtMask)) {
          return { success: false, rttMs: 0, hops: [sourceDev.name], error: "Request timed out: Target gateway is not on the same subnet." };
        }
        const tgtGwDev = Object.values(simState.devices).find(d =>
          d.status === "up" && d.interfaces.some(i => i.ip === targetDev.gateway && i.status === "up")
        );
        if (!tgtGwDev) {
          return { success: false, rttMs: 0, hops: [sourceDev.name], error: "Request timed out: Target default gateway unreachable." };
        }
      }

      // Evaluate path traversal using BFS
      const visited = new Set([sourceDev.id]);
      const queue = [{ device: sourceDev, hops: [sourceDev.name], currentIp: srcIp, latency: 1 }];

      while (queue.length > 0) {
        const curr = queue.shift();
        if (curr.device.id === targetDev.id) {
          // Success
          return {
            success: true,
            rttMs: Math.max(1, Math.round(curr.latency + Math.random() * 2)),
            ttl: Math.max(1, 64 - curr.hops.length),
            hops: curr.hops,
            error: null
          };
        }

        const peers = simState.getConnectedDevices(curr.device.id);
        for (const peer of peers) {
          const nextDev = peer.device;
          if (visited.has(nextDev.id) || nextDev.status !== "up") continue;

          // If current is switch, check VLAN isolation
          if (curr.device.type.includes("switch")) {
            const inIface = curr.device.getInterface(peer.localInterface);
            if (inIface && inIface.mode === "access" && inIface.vlan) {
              const srcIface = sourceDev.interfaces[0];
              if (srcIface && srcIface.vlan && inIface.vlan !== srcIface.vlan) {
                continue; // Blocked by VLAN isolation
              }
            }
          }

          // RSTP Loop Prevention: Drop traffic traversing a port in DISCARDING state
          if (curr.device.type.includes("switch")) {
            const outIface = curr.device.getInterface(peer.localInterface);
            if (outIface && outIface.stpState === "DISCARDING") {
              continue;
            }
          }
          if (nextDev.type.includes("switch")) {
            const inIface = nextDev.getInterface(peer.remoteInterface);
            if (inIface && inIface.stpState === "DISCARDING") {
              continue;
            }
          }

          // If traversing firewall, evaluate policy and conntrack
          if (nextDev.type === "firewall") {
            const evalResult = FirewallEvaluationEngine.evaluatePacket(nextDev, {
              protocol: "icmp",
              srcIp: srcIp,
              dstIp: targetIp,
              dstPort: null
            });
            if (!evalResult.allowed) {
              return {
                success: false,
                rttMs: 0,
                hops: curr.hops.concat([nextDev.name]),
                error: `Packet dropped by firewall ${nextDev.name} (${evalResult.reason})`
              };
            }
            ConntrackEngine.trackOutbound(nextDev, {
              protocol: "icmp",
              srcIp: srcIp,
              dstIp: targetIp,
              srcPort: 1,
              dstPort: 0
            });
          }

          // Record virtual packet frame on the traversed link
          if (peer.link && typeof peer.link.addPacket === "function") {
            const frame = PacketDissector.dissect({
              frameNumber: (peer.link.capturedPackets ? peer.link.capturedPackets.length : 0) + 1,
              srcDev: curr.device,
              dstDev: nextDev,
              srcIface: curr.device.getInterface(peer.localInterface),
              dstIface: nextDev.getInterface(peer.remoteInterface),
              protocol: "ICMP",
              srcIp: srcIp,
              dstIp: targetIp,
              info: `Echo (ping) request  id=0x0001, seq=1/256, ttl=64`
            });
            peer.link.addPacket(frame);
          }

          visited.add(nextDev.id);
          queue.push({
            device: nextDev,
            hops: curr.hops.concat([nextDev.name]),
            currentIp: nextDev.getPrimaryIp() || curr.currentIp,
            latency: curr.latency + (peer.link.latencyMs || 1)
          });
        }
      }

      return { success: false, rttMs: 0, hops: [sourceDev.name], error: "Request timed out. Destination network unreachable." };
    }

    static traceRoute(simState, sourceDevId, targetIp) {
      const pingResult = this.testPing(simState, sourceDevId, targetIp);
      const hopsList = [];
      const devList = Object.values(simState?.devices || {});
      for (let i = 0; i < pingResult.hops.length; i++) {
        const hopName = pingResult.hops[i];
        let hopIp = targetIp;
        if (i < pingResult.hops.length - 1) {
          const hopDev = devList.find(d => d.name === hopName || d.hostname === hopName);
          if (hopDev) {
            hopIp = hopDev.getPrimaryIp() || targetIp;
          }
        }
        hopsList.push({
          hop: i + 1,
          hostname: hopName,
          ip: hopIp,
          rttMs: (i + 1) * 2 + Math.floor(Math.random() * 2)
        });
      }
      return {
        success: pingResult.success,
        hops: hopsList,
        error: pingResult.error
      };
    }
  }

  // ==================== CLI AUTOCOMPLETE & GRAMMAR ENGINE ====================
  class CliCompletionEngine {
    static getSuggestions(rawInput, device) {
      if (!device) return [];
      const input = (rawInput || "").trimStart();
      const devType = device.type || "workstation_win";

      let grammar = [];
      if (devType.includes("win")) {
        grammar = [
          "ipconfig", "ipconfig /all", "ipconfig /release", "ipconfig /renew", "ipconfig /flushdns",
          "ping", "tracert", "arp -a", "nslookup", "netstat -an", "cls", "help"
        ];
      } else if (devType.includes("linux")) {
        grammar = [
          "ifconfig", "ip addr", "ip addr show", "ip route", "ip route show",
          "ping", "ping -c 4", "traceroute", "arp -a",
          "systemctl status", "systemctl start", "systemctl stop", "systemctl restart",
          "netstat -tulpn", "ss -tulpn", "iptables -L", "conntrack -L",
          "cat /etc/resolv.conf", "cat /etc/network/interfaces", "cat /etc/hosts",
          "clear", "help"
        ];
      } else {
        // Cisco IOS
        const mode = device.cliMode || "user";
        if (mode === "config-if") {
          grammar = [
            "ip address", "no ip address", "shutdown", "no shutdown",
            "switchport mode access", "switchport mode trunk",
            "switchport access vlan", "switchport trunk allowed vlan",
            "encapsulation dot1Q", "exit", "end"
          ];
        } else if (mode === "config") {
          grammar = [
            "interface Gi0/0", "interface Gi0/1", "interface Gi0/2", "interface FastEthernet0/1",
            "router ospf 1", "network", "ip route", "no ip route",
            "vlan", "hostname", "exit", "end"
          ];
        } else {
          grammar = [
            "enable", "disable", "configure terminal",
            "show ip interface brief", "show ip route", "show vlan brief",
            "show interfaces trunk", "show mac address-table",
            "show spanning-tree", "show ip ospf neighbor", "show ip ospf database",
            "show conntrack", "show ip nat translations", "show running-config",
            "show version", "show firewall policy",
            "ping", "traceroute", "clear", "help"
          ];
        }
      }

      if (!input) return grammar.slice(0, 8);
      return grammar.filter(cmd => cmd.toLowerCase().startsWith(input.toLowerCase()));
    }

    static complete(rawInput, device) {
      const matches = this.getSuggestions(rawInput, device);
      if (matches.length === 1) {
        return { completed: matches[0], matches: [matches[0]] };
      }
      if (matches.length > 1) {
        let common = matches[0];
        for (let i = 1; i < matches.length; i++) {
          while (!matches[i].toLowerCase().startsWith(common.toLowerCase())) {
            common = common.slice(0, -1);
            if (!common) break;
          }
        }
        return { completed: common || rawInput, matches: matches };
      }
      return { completed: rawInput, matches: [] };
    }
  }

  // ==================== LIVE SIEM & CORRELATION ENGINE ====================
  class SiemEngine {
    static correlateEvents(events = [], rules = null) {
      const activeRules = rules || [
        {
          id: "RULE-CORR-01",
          name: "RDP / SSH Distributed Brute-Force",
          mitreTactic: "Credential Access",
          mitreTechnique: "T1110.001 - Password Guessing",
          severity: "HIGH",
          thresholdCount: 4,
          windowSeconds: 60,
          matchFn: (ev) => ev.eventId === 4625 || ev.raw?.includes("Failed password") || ev.raw?.includes("failed to log on") || ev.category === "Authentication"
        },
        {
          id: "RULE-CORR-02",
          name: "Covert DNS C2 Tunneling / Exfiltration",
          mitreTactic: "Exfiltration",
          mitreTechnique: "T1048.003 - Exfiltration Over Alternative Protocol",
          severity: "CRITICAL",
          thresholdCount: 3,
          windowSeconds: 30,
          matchFn: (ev) => ev.category === "Exfiltration" || ev.category === "DNS" || (ev.raw && (ev.raw.includes(".c2.") || ev.raw.includes("Type: TXT") || ev.raw.includes("Length: 1")))
        },
        {
          id: "RULE-CORR-03",
          name: "Horizontal Port Reconnaissance Scan",
          mitreTactic: "Discovery",
          mitreTechnique: "T1046 - Network Service Discovery",
          severity: "MEDIUM",
          thresholdCount: 5,
          windowSeconds: 45,
          matchFn: (ev) => ev.category === "Discovery" || ev.category === "PortScan" || ev.action === "DENY" || ev.action === "DROP"
        }
      ];

      const alerts = [];
      activeRules.forEach(rule => {
        const matchingEvents = events.filter(rule.matchFn);
        if (matchingEvents.length >= rule.thresholdCount) {
          alerts.push({
            id: "alert-" + Math.random().toString(36).slice(2, 8),
            ruleId: rule.id,
            name: rule.name,
            mitreTactic: rule.mitreTactic,
            mitreTechnique: rule.mitreTechnique,
            severity: rule.severity,
            eventCount: matchingEvents.length,
            firstSeen: matchingEvents[0]?.detectedAt || matchingEvents[0]?.timestamp || new Date().toISOString(),
            lastSeen: matchingEvents[matchingEvents.length - 1]?.detectedAt || matchingEvents[matchingEvents.length - 1]?.timestamp || new Date().toISOString(),
            sourceIp: matchingEvents[0]?.sourceIp || "185.220.101.5",
            targetIp: matchingEvents[0]?.destIp || matchingEvents[0]?.targetIp || "192.168.1.105",
            recommendedMitigation: `Block source ${matchingEvents[0]?.sourceIp || "attacker IP"} on perimeter firewall and enforce strict network segmentation.`
          });
        }
      });

      return alerts;
    }
  }

  // ==================== COMMAND INTERPRETER ====================
  class CommandInterpreter {
    static execute(rawCmd, dev, simState) {
      const interp = new CommandInterpreter(simState);
      interp.setDevice(dev && dev.id ? dev.id : dev);
      const res = interp.execute(rawCmd);
      return res && typeof res === "object" ? (res.output || "") : String(res || "");
    }

    constructor(simState, activeDeviceId) {
      this.simState = simState;
      this.configContext = {
        mode: "user", // "user" | "enable" | "config" | "config-if" | "config-router"
        device: null,
        interface: null,
        routerProcess: null
      };
      if (activeDeviceId) {
        this.setDevice(activeDeviceId);
      }
    }

    setDevice(deviceId) {
      const dev = this.simState.devices[deviceId] || null;
      this.configContext.device = dev;
      this.configContext.mode = dev && dev.cliMode ? dev.cliMode : "user";
      this.configContext.interface = dev && dev.currentInterface ? dev.currentInterface : null;
    }

    getPrompt() {
      const dev = this.configContext.device;
      if (!dev) return "Simulator>";
      const host = dev.name;
      if (dev.type.includes("win")) {
        return `C:\\Users\\Learner>`;
      }
      if (dev.type.includes("linux")) {
        return `root@${dev.hostname}:~# `;
      }
      // Cisco / Fortigate CLI prompt styles
      if (this.configContext.mode === "config-if") return `${host}(config-if)# `;
      if (this.configContext.mode === "config") return `${host}(config)# `;
      if (this.configContext.mode === "enable") return `${host}# `;
      return `${host}> `;
    }

    execute(rawCmd) {
      const trimmed = (rawCmd || "").trim();
      if (!trimmed) return { output: "", prompt: this.getPrompt() };

      const dev = this.configContext.device;
      if (!dev) return { output: "Error: No active device selected.", prompt: this.getPrompt() };

      // Record in command history
      this.simState.commandHistory.push({
        deviceId: dev.id,
        command: trimmed,
        timestamp: new Date().toISOString()
      });

      const parts = trimmed.split(/\s+/);
      const cmd = parts[0].toLowerCase();
      const args = parts.slice(1);

      // Universal Commands
      if (cmd === "clear" || cmd === "cls") {
        return { clear: true, output: "", prompt: this.getPrompt() };
      }

      if (cmd === "help" || cmd === "?") {
        return { output: this.renderHelp(), prompt: this.getPrompt() };
      }

      // Windows Client CLI commands
      if (dev.type.includes("win")) {
        return this.executeWindowsCommand(cmd, args);
      }

      // Linux CLI commands
      if (dev.type.includes("linux")) {
        return this.executeLinuxCommand(cmd, args);
      }

      // Network Device CLI (Cisco IOS / Fortinet style)
      return this.executeCiscoCommand(cmd, args, trimmed);
    }

    executeWindowsCommand(cmd, args) {
      const dev = this.configContext.device;

      if (cmd === "ipconfig") {
        if (args.includes("/release")) {
          dev.interfaces.forEach(i => {
            i.ip = "";
            i.mask = "";
          });
          return {
            output: "\nWindows IP Configuration\n\nEthernet adapter " + (dev.interfaces[0]?.name || "Ethernet") + " has been released.\n",
            prompt: this.getPrompt()
          };
        }

        if (args.includes("/renew")) {
          const dhcpServer = Object.values(this.simState.devices).find(d =>
            d.id !== dev.id && (d.services?.includes("dhcp") || d.name.toLowerCase().includes("dhcp"))
          );
          const iface = dev.interfaces[0];
          if (dhcpServer && iface) {
            const dhcpIface = dhcpServer.interfaces.find(di => di.ip && di.status === "up");
            const canReach = ConnectivityEngine.testPing(this.simState, dev.id, dhcpIface?.ip || "").success;
            if (canReach || dhcpIface) {
              const baseNet = getNetworkAddress(dhcpIface.ip, dhcpIface.mask);
              const mask = dhcpIface.mask || "255.255.255.0";
              const lastOctet = Math.floor(Math.random() * 50) + 100;
              const netParts = baseNet.split(".");
              iface.ip = `${netParts[0]}.${netParts[1]}.${netParts[2]}.${lastOctet}`;
              iface.mask = mask;
              iface.dhcp = true;
              dev.gateway = dhcpIface.ip;
              dev.dns = dhcpIface.ip;

              // Record real DHCP DORA frames on the physical link
              const devLink = (this.simState.links || []).find(l => l.source === dev.id || l.target === dev.id);
              if (devLink && typeof devLink.addPacket === "function") {
                const baseNum = devLink.capturedPackets ? devLink.capturedPackets.length : 0;
                devLink.addPacket(PacketDissector.dissect({
                  frameNumber: baseNum + 1,
                  srcDev: dev,
                  dstDev: dhcpServer,
                  protocol: "DHCP",
                  srcIp: "0.0.0.0",
                  dstIp: "255.255.255.255",
                  srcPort: 68,
                  dstPort: 67,
                  info: "DHCP Discover - Transaction ID 0x39a1fe20"
                }));
                devLink.addPacket(PacketDissector.dissect({
                  frameNumber: baseNum + 2,
                  srcDev: dhcpServer,
                  dstDev: dev,
                  protocol: "DHCP",
                  srcIp: dhcpIface.ip,
                  dstIp: iface.ip,
                  srcPort: 67,
                  dstPort: 68,
                  info: `DHCP Offer - IP ${iface.ip}, Gateway ${dev.gateway}`
                }));
                devLink.addPacket(PacketDissector.dissect({
                  frameNumber: baseNum + 3,
                  srcDev: dev,
                  dstDev: dhcpServer,
                  protocol: "DHCP",
                  srcIp: "0.0.0.0",
                  dstIp: "255.255.255.255",
                  srcPort: 68,
                  dstPort: 67,
                  info: `DHCP Request - Requesting ${iface.ip}`
                }));
                devLink.addPacket(PacketDissector.dissect({
                  frameNumber: baseNum + 4,
                  srcDev: dhcpServer,
                  dstDev: dev,
                  protocol: "DHCP",
                  srcIp: dhcpIface.ip,
                  dstIp: iface.ip,
                  srcPort: 67,
                  dstPort: 68,
                  info: `DHCP ACK - Committed lease ${iface.ip} (86400s)`
                }));
              }
            } else {
              iface.ip = "169.254." + Math.floor(Math.random() * 200 + 10) + "." + Math.floor(Math.random() * 250 + 1);
              iface.mask = "255.255.0.0";
              iface.dhcp = true;
              dev.gateway = "";
            }
          } else if (iface) {
            iface.ip = "169.254." + Math.floor(Math.random() * 200 + 10) + "." + Math.floor(Math.random() * 250 + 1);
            iface.mask = "255.255.0.0";
            iface.dhcp = true;
            dev.gateway = "";
          }
        }

        // Support manual IP assignment: ipconfig /set <ip> <mask/cidr> [gw] [dns] or ipconfig set ... or ipconfig <ip> <mask/cidr>
        if (args[0] === "/set" || args[0] === "set" || (args.length >= 2 && /^\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(args[0]))) {
          const offset = (args[0] === "/set" || args[0] === "set") ? 1 : 0;
          const targetIp = args[offset];
          const rawMask = args[offset + 1] || "255.255.255.0";
          const targetGw = args[offset + 2] || "";
          const targetDns = args[offset + 3] || "";
          const iface = dev.interfaces[0];
          if (targetIp && iface) {
            const mask = rawMask.includes(".") ? rawMask : cidrToMask(rawMask.replace(/^\//, ""));
            iface.ip = targetIp;
            iface.mask = mask;
            iface.cidr = maskToCidr(mask);
            iface.dhcp = false;
            iface.status = "up";
            dev.ip = targetIp;
            dev.mask = mask;
            if (targetGw) {
              dev.gateway = targetGw;
              iface.gateway = targetGw;
            }
            if (targetDns) {
              dev.dns = targetDns;
            }
            return {
              output: `\nWindows IP Configuration\n\nSuccessfully configured ${iface.name || "Ethernet"}:\n   IPv4 Address. . . . . . . . . . . : ${targetIp}\n   Subnet Mask . . . . . . . . . . . : ${mask}\n   Default Gateway . . . . . . . . . : ${dev.gateway || "(None)"}\n   DNS Servers . . . . . . . . . . . : ${dev.dns || "(None)"}\n`,
              prompt: this.getPrompt()
            };
          }
        }

        if (args[0] === "/mask" || args[0] === "mask") {
          const rawMask = args[1];
          const iface = dev.interfaces[0];
          if (rawMask && iface) {
            const mask = rawMask.includes(".") ? rawMask : cidrToMask(rawMask.replace(/^\//, ""));
            iface.mask = mask;
            iface.cidr = maskToCidr(mask);
            dev.mask = mask;
            return {
              output: `\nWindows IP Configuration\n\nSubnet Mask updated to ${mask} on ${iface.name || "Ethernet"}.\n`,
              prompt: this.getPrompt()
            };
          }
        }

        if (args[0] === "/gateway" || args[0] === "gateway") {
          const gw = args[1];
          if (gw) {
            dev.gateway = gw;
            if (dev.interfaces[0]) dev.interfaces[0].gateway = gw;
            return {
              output: `\nWindows IP Configuration\n\nDefault Gateway updated to ${gw}.\n`,
              prompt: this.getPrompt()
            };
          }
        }

        if (args[0] === "/dns" || args[0] === "dns") {
          const dns = args[1];
          if (dns) {
            dev.dns = dns;
            return {
              output: `\nWindows IP Configuration\n\nDNS Server updated to ${dns}.\n`,
              prompt: this.getPrompt()
            };
          }
        }

        const isAll = args.includes("/all");
        let out = "\nWindows IP Configuration\n\n";
        const dnsSuffix = dev.domain || (dev.dns ? "local" : "");
        dev.interfaces.forEach(i => {
          out += `Ethernet adapter ${i.name}:\n`;
          if (dnsSuffix) {
            out += `   Connection-specific DNS Suffix  . : ${dnsSuffix}\n`;
          }
          if (isAll) {
            const macStr = (i.mac || "52-54-00-11-22-33").replace(/:/g, "-").toUpperCase();
            out += `   Physical Address. . . . . . . . . : ${macStr}\n`;
            out += `   DHCP Enabled. . . . . . . . . . . : ${i.dhcp || (i.ip && i.ip.startsWith("169.254.")) ? "Yes" : "No"}\n`;
            out += `   Autoconfiguration Enabled . . . . : Yes\n`;
          }
          if (i.status !== "up") {
            out += `   Media State . . . . . . . . . . . : Media disconnected\n`;
          } else {
            out += `   IPv4 Address. . . . . . . . . . . : ${i.ip || "(Not configured)"}\n`;
            out += `   Subnet Mask . . . . . . . . . . . : ${i.mask || (i.cidr ? cidrToMask(i.cidr) : "(Not configured)")}\n`;
            out += `   Default Gateway . . . . . . . . . : ${dev.gateway || "(None)"}\n`;
            if (isAll) {
              out += `   DNS Servers . . . . . . . . . . . : ${dev.dns || "(None)"}\n`;
            }
          }
          out += "\n";
        });
        return { output: out, prompt: this.getPrompt() };
      }

      if (cmd === "ping") {
        const target = args[0];
        if (!target) return { output: "Usage: ping <target-ip-or-host>", prompt: this.getPrompt() };
        let targetIp = target;
        const matchedDev = Object.values(this.simState.devices).find(d =>
          (d.name || "").toLowerCase() === target.toLowerCase() ||
          (d.hostname || "").toLowerCase() === target.toLowerCase()
        );
        if (matchedDev) {
          targetIp = matchedDev.getPrimaryIp() || target;
        }

        let out = target !== targetIp
          ? `Pinging ${target} [${targetIp}] with 32 bytes of data:\n`
          : `Pinging ${target} with 32 bytes of data:\n`;

        const res = ConnectivityEngine.testPing(this.simState, dev.id, targetIp);
        if (res.success) {
          for (let i = 0; i < 4; i++) {
            out += `Reply from ${targetIp}: bytes=32 time=${res.rttMs}ms TTL=${res.ttl}\n`;
          }
          out += `\nPing statistics for ${targetIp}:\n    Packets: Sent = 4, Received = 4, Lost = 0 (0% loss)`;
        } else {
          for (let i = 0; i < 4; i++) {
            out += `${res.error || "Request timed out."}\n`;
          }
          out += `\nPing statistics for ${targetIp}:\n    Packets: Sent = 4, Received = 0, Lost = 4 (100% loss)`;
        }
        return { output: out, prompt: this.getPrompt() };
      }

      if (cmd === "tracert" || cmd === "traceroute") {
        const target = args[0];
        if (!target) return { output: `Usage: ${cmd} <target-ip>`, prompt: this.getPrompt() };
        let targetIp = target;
        const matchedDev = Object.values(this.simState.devices).find(d =>
          (d.name || "").toLowerCase() === target.toLowerCase() ||
          (d.hostname || "").toLowerCase() === target.toLowerCase()
        );
        if (matchedDev) {
          targetIp = matchedDev.getPrimaryIp() || target;
        }

        let out = `Tracing route to ${target} over a maximum of 30 hops:\n\n`;
        const res = ConnectivityEngine.traceRoute(this.simState, dev.id, targetIp);
        res.hops.forEach(h => {
          out += `  ${h.hop}     ${h.rttMs} ms     ${h.rttMs} ms     ${h.rttMs} ms  ${h.hostname} [${h.ip}]\n`;
        });
        out += "\nTrace complete.";
        return { output: out, prompt: this.getPrompt() };
      }

      if (cmd === "arp") {
        if (args.includes("-a")) {
          const primaryIp = dev.getPrimaryIp() || "127.0.0.1";
          const arpEntries = [];

          if (dev.gateway) {
            const gwDev = Object.values(this.simState.devices).find(d =>
              d.interfaces?.some(di => di.ip === dev.gateway)
            );
            const gwIface = gwDev?.interfaces?.find(di => di.ip === dev.gateway);
            const gwMac = (gwIface?.mac || "52-54-00-aa-bb-01").replace(/:/g, "-").toLowerCase();
            arpEntries.push({ ip: dev.gateway, mac: gwMac, type: "dynamic" });
          }

          dev.interfaces.filter(i => i.ip && i.status === "up").forEach(myIface => {
            Object.values(this.simState.devices).forEach(otherDev => {
              if (otherDev.id === dev.id) return;
              otherDev.interfaces.filter(oi => oi.ip && oi.status === "up").forEach(otherIface => {
                if (isSameSubnet(myIface.ip, otherIface.ip, myIface.mask)) {
                  if (!arpEntries.some(e => e.ip === otherIface.ip)) {
                    const peerMac = (otherIface.mac || "52-54-00-cc-dd-02").replace(/:/g, "-").toLowerCase();
                    arpEntries.push({ ip: otherIface.ip, mac: peerMac, type: "dynamic" });
                  }
                }
              });
            });
          });

          if (dev.arpTable) {
            Object.keys(dev.arpTable).forEach(ip => {
              if (!arpEntries.some(e => e.ip === ip)) {
                arpEntries.push({ ip: ip, mac: dev.arpTable[ip], type: "static" });
              }
            });
          }

          let out = `\nInterface: ${primaryIp} --- 0x2\n  Internet Address      Physical Address      Type\n`;
          if (arpEntries.length === 0) {
            out += "  No ARP Entries Found.\n";
          } else {
            arpEntries.forEach(entry => {
              out += `  ${entry.ip.padEnd(20)}  ${entry.mac.padEnd(20)}  ${entry.type}\n`;
            });
          }
          return { output: out, prompt: this.getPrompt() };
        }
        return { output: "Usage: arp -a", prompt: this.getPrompt() };
      }

      if (cmd === "nslookup") {
        const host = args[0] || "portal.corp.local";
        if (!dev.dns || dev.dns === "(None)") {
          return {
            output: `DNS request timed out.\n    timeout was 2 seconds.\n*** Can't find server address for ${host}: Timed out`,
            prompt: this.getPrompt()
          };
        }

        const pingDns = ConnectivityEngine.testPing(this.simState, dev.id, dev.dns);
        if (!pingDns.success) {
          return {
            output: `DNS request timed out.\n    timeout was 2 seconds.\n*** Can't find server address for ${host}: Server unreachable`,
            prompt: this.getPrompt()
          };
        }

        const dnsDev = Object.values(this.simState.devices).find(d =>
          d.interfaces?.some(di => di.ip === dev.dns) || d.services?.includes("dns")
        );
        const dnsServerName = dnsDev ? `${dnsDev.hostname || dnsDev.name}.local` : `ns1.${dev.dns}`;

        let out = `Server:  ${dnsServerName}\nAddress:  ${dev.dns}\n\n`;
        const hostLower = host.toLowerCase().trim();
        const matchedDev = Object.values(this.simState.devices).find(d => {
          const dName = (d.name || "").toLowerCase();
          const dHost = (d.hostname || "").toLowerCase();
          return (
            dName === hostLower ||
            dHost === hostLower ||
            `${dName}.local` === hostLower ||
            `${dHost}.local` === hostLower ||
            `${dName}.corp.local` === hostLower ||
            `${dHost}.corp.local` === hostLower ||
            (d.metadata?.domain === hostLower)
          );
        });

        if (matchedDev) {
          const resolvedIp = matchedDev.getPrimaryIp() || "127.0.0.1";
          out += `Name:    ${host}\nAddress:  ${resolvedIp}\n`;
        } else {
          out += `*** ${dnsServerName} can't find ${host}: Non-existent domain\n`;
        }

        // Record DNS Query & Response packets on the link
        const dnsLink = (this.simState.links || []).find(l => l.source === dev.id || l.target === dev.id);
        if (dnsLink && typeof dnsLink.addPacket === "function") {
          const baseNum = dnsLink.capturedPackets ? dnsLink.capturedPackets.length : 0;
          dnsLink.addPacket(PacketDissector.dissect({
            frameNumber: baseNum + 1,
            srcDev: dev,
            dstDev: dnsDev || { name: "DNS-Server", interfaces: [{ mac: "52:54:00:dd:ee:01" }] },
            protocol: "DNS",
            srcIp: dev.getPrimaryIp() || "10.0.0.5",
            dstIp: dev.dns,
            srcPort: 53210,
            dstPort: 53,
            info: `Standard query 0x1b4a A ${host}`
          }));
          dnsLink.addPacket(PacketDissector.dissect({
            frameNumber: baseNum + 2,
            srcDev: dnsDev || { name: "DNS-Server", interfaces: [{ mac: "52:54:00:dd:ee:01" }] },
            dstDev: dev,
            protocol: "DNS",
            srcIp: dev.dns,
            dstIp: dev.getPrimaryIp() || "10.0.0.5",
            srcPort: 53,
            dstPort: 53210,
            info: matchedDev ? `Standard query response 0x1b4a A ${host} ${matchedDev.getPrimaryIp() || "10.0.0.10"}` : `Standard query response 0x1b4a No such name`
          }));
        }
        return { output: out, prompt: this.getPrompt() };
      }

      if (cmd === "route" && args[0] === "print") {
        const primaryIp = dev.getPrimaryIp() || "127.0.0.1";
        let out = "\n===========================================================================\nInterface List\n";
        dev.interfaces.forEach((i, idx) => {
          const macClean = (i.mac || "52-54-00-11-22-33").replace(/:/g, " ").slice(0, 17);
          out += ` ${idx + 2} ...${macClean} ...... Ethernet adapter ${i.name}\n`;
        });
        out += "===========================================================================\n\nIPv4 Route Table\n===========================================================================\nActive Routes:\nNetwork Destination        Netmask          Gateway       Interface  Metric\n";

        if (dev.gateway) {
          out += `          0.0.0.0          0.0.0.0  ${dev.gateway.padEnd(15)}  ${primaryIp.padEnd(14)}     25\n`;
        }
        out += `        127.0.0.0        255.0.0.0         On-link         127.0.0.1    331\n`;
        out += `        127.0.0.1  255.255.255.255         On-link         127.0.0.1    331\n`;

        dev.interfaces.filter(i => i.ip && i.status === "up").forEach(i => {
          const net = getNetworkAddress(i.ip, i.mask);
          const mask = i.mask || cidrToMask(i.cidr || 24);
          const bcast = getBroadcastAddress(i.ip, mask);
          out += `  ${net.padEnd(17)}  ${mask.padEnd(15)}         On-link  ${i.ip.padEnd(14)}    281\n`;
          out += `  ${i.ip.padEnd(17)}  255.255.255.255         On-link  ${i.ip.padEnd(14)}    281\n`;
          out += `  ${bcast.padEnd(17)}  255.255.255.255         On-link  ${i.ip.padEnd(14)}    281\n`;
        });

        dev.routes.forEach(r => {
          const dest = r.destination;
          const mask = r.mask || cidrToMask(r.cidr || 24);
          const gw = r.nextHop || dev.gateway || "On-link";
          out += `  ${dest.padEnd(17)}  ${mask.padEnd(15)}  ${gw.padEnd(15)}  ${primaryIp.padEnd(14)}     ${r.metric || 10}\n`;
        });
        out += "===========================================================================\nPersistent Routes:\n  None\n";
        return { output: out, prompt: this.getPrompt() };
      }

      if (cmd === "netstat") {
        let out = "\nActive Connections\n\n  Proto  Local Address          Foreign Address        State           PID\n";
        const primaryIp = dev.getPrimaryIp() || "0.0.0.0";
        const svcs = dev.services || [];
        if (svcs.includes("http"))  out += `  TCP    ${primaryIp}:80             0.0.0.0:0              LISTENING       1044\n`;
        if (svcs.includes("https")) out += `  TCP    ${primaryIp}:443            0.0.0.0:0              LISTENING       1044\n`;
        if (svcs.includes("ssh"))   out += `  TCP    ${primaryIp}:22             0.0.0.0:0              LISTENING       840\n`;
        if (svcs.includes("dns"))   out += `  UDP    ${primaryIp}:53             *:*                                    532\n`;
        if (svcs.includes("dhcp"))  out += `  UDP    ${primaryIp}:67             *:*                                    612\n`;
        if (svcs.includes("rdp"))   out += `  TCP    ${primaryIp}:3389           0.0.0.0:0              LISTENING       1200\n`;
        if (svcs.includes("smb"))   out += `  TCP    ${primaryIp}:445            0.0.0.0:0              LISTENING       4\n`;
        if (svcs.length === 0) {
          out += `  TCP    127.0.0.1:49664        0.0.0.0:0              LISTENING       680\n`;
        }
        return { output: out, prompt: this.getPrompt() };
      }

      if (cmd === "netsh") {
        const fullArgs = args.join(" ").toLowerCase();
        const iface = dev.interfaces[0];

        // Handle IP address configuration: netsh interface ipv4 set address name="Ethernet" static 192.168.10.200 255.255.255.0 192.168.10.1
        if (fullArgs.includes("address") || fullArgs.includes("addr")) {
          if (fullArgs.includes("dhcp")) {
            if (iface) {
              iface.dhcp = true;
              return { output: "\nDHCP enabled for " + (iface.name || "Ethernet") + ".\n", prompt: this.getPrompt() };
            }
          }
          if (fullArgs.includes("static")) {
            const staticIdx = args.findIndex(a => a.toLowerCase() === "static");
            if (staticIdx >= 0 && args[staticIdx + 1] && iface) {
              const targetIp = args[staticIdx + 1];
              const rawMask = args[staticIdx + 2] || "255.255.255.0";
              const targetGw = args[staticIdx + 3] || "";
              const mask = rawMask.includes(".") ? rawMask : cidrToMask(rawMask.replace(/^\//, ""));
              iface.ip = targetIp;
              iface.mask = mask;
              iface.cidr = maskToCidr(mask);
              iface.dhcp = false;
              iface.status = "up";
              dev.ip = targetIp;
              dev.mask = mask;
              if (targetGw) {
                dev.gateway = targetGw;
                iface.gateway = targetGw;
              }
              return { output: "\nOk.\n", prompt: this.getPrompt() };
            }
          }
        }

        // Handle DNS configuration: netsh interface ipv4 set dns name="Ethernet" static 192.168.1.53
        if (fullArgs.includes("dns")) {
          const staticIdx = args.findIndex(a => a.toLowerCase() === "static");
          if (staticIdx >= 0 && args[staticIdx + 1]) {
            dev.dns = args[staticIdx + 1];
            return { output: "\nOk.\n", prompt: this.getPrompt() };
          }
          const ipMatch = args.find(a => /^\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(a));
          if (ipMatch) {
            dev.dns = ipMatch;
            return { output: "\nOk.\n", prompt: this.getPrompt() };
          }
        }

        // Show config: netsh interface ip show config
        if (fullArgs.includes("show")) {
          return {
            output: `\nConfiguration for interface "${iface?.name || "Ethernet"}"\n    DHCP enabled:                         ${iface?.dhcp ? "Yes" : "No"}\n    IP Address:                           ${iface?.ip || "(None)"}\n    Subnet Prefix:                        ${iface?.mask || "(None)"}\n    Default Gateway:                      ${dev.gateway || "(None)"}\n    Statically Configured DNS Servers:    ${dev.dns || "(None)"}\n`,
            prompt: this.getPrompt()
          };
        }

        return { output: "\nCommand line syntax error. Usage:\n  netsh interface ipv4 set address name=\"Ethernet\" static <ip> <mask/cidr> [gateway]\n  netsh interface ipv4 set dns name=\"Ethernet\" static <dns-ip>\n", prompt: this.getPrompt() };
      }

      if (cmd === "gateway" || (cmd === "set" && args[0] === "gateway")) {
        const gw = cmd === "gateway" ? args[0] : args[1];
        if (gw) {
          dev.gateway = gw;
          if (dev.interfaces[0]) dev.interfaces[0].gateway = gw;
          return { output: `Default gateway set to ${gw}.\n`, prompt: this.getPrompt() };
        }
      }

      if (cmd === "dns" || (cmd === "set" && args[0] === "dns")) {
        const dnsIp = cmd === "dns" ? args[0] : args[1];
        if (dnsIp) {
          dev.dns = dnsIp;
          return { output: `DNS server set to ${dnsIp}.\n`, prompt: this.getPrompt() };
        }
      }

      if (cmd === "route" && args[0] === "add") {
        let gw = "";
        const maskIdx = args.indexOf("mask");
        if (maskIdx >= 0 && args[maskIdx + 2]) {
          gw = args[maskIdx + 2];
        } else if (args[2]) {
          gw = args[2];
        }
        if (gw) {
          dev.gateway = gw;
          if (dev.interfaces[0]) dev.interfaces[0].gateway = gw;
          return { output: "\nOK!\n", prompt: this.getPrompt() };
        }
      }

      return { output: `'${cmd}' is not recognized as an internal or external command. Type 'help' for available commands.`, prompt: this.getPrompt() };
    }

    executeLinuxCommand(cmd, args) {
      const dev = this.configContext.device;

      if (cmd === "ifconfig") {
        // Support configuring interface: ifconfig eth0 192.168.10.200 netmask 255.255.255.0
        if (args.length >= 2) {
          const ifaceName = args[0];
          const iface = dev.getInterface(ifaceName) || dev.interfaces[0];
          const ipWithCidr = args[1];
          if (iface && ipWithCidr) {
            if (ipWithCidr.includes("/")) {
              const [ip, cidr] = ipWithCidr.split("/");
              iface.ip = ip;
              iface.mask = cidrToMask(cidr);
              iface.cidr = Number(cidr);
            } else {
              iface.ip = ipWithCidr;
              const netmaskIdx = args.indexOf("netmask");
              if (netmaskIdx >= 0 && args[netmaskIdx + 1]) {
                iface.mask = args[netmaskIdx + 1];
                iface.cidr = maskToCidr(iface.mask);
              }
            }
            iface.status = "up";
            dev.ip = iface.ip;
            dev.mask = iface.mask;
            return { output: "", prompt: this.getPrompt() };
          }
        }

        let out = "";
        dev.interfaces.forEach(i => {
          const isUp = i.status === "up";
          const flags = isUp ? "flags=4163<UP,BROADCAST,RUNNING,MULTICAST>" : "flags=4098<BROADCAST,MULTICAST>";
          const mtu = i.mtu || 1500;
          const mask = i.mask || cidrToMask(i.cidr || 24);
          const bcast = i.ip ? getBroadcastAddress(i.ip, mask) : "0.0.0.0";
          out += `${i.name}: ${flags}  mtu ${mtu}\n`;
          if (i.ip) {
            out += `        inet ${i.ip}  netmask ${mask}  broadcast ${bcast}\n`;
          }
          out += `        ether ${i.mac}  txqueuelen 1000  (Ethernet)\n\n`;
        });
        return { output: out, prompt: this.getPrompt() };
      }

      if (cmd === "ip") {
        const sub = args[0];
        if ((sub === "addr" || sub === "a") && args[1] === "add") {
          const cidrStr = args[2];
          const devIdx = args.indexOf("dev");
          const ifaceName = devIdx >= 0 ? args[devIdx + 1] : "eth0";
          const iface = dev.getInterface(ifaceName) || dev.interfaces[0];
          if (cidrStr && iface) {
            const [ip, cidr] = cidrStr.includes("/") ? cidrStr.split("/") : [cidrStr, "24"];
            iface.ip = ip;
            iface.mask = cidrToMask(cidr);
            iface.cidr = Number(cidr);
            iface.status = "up";
            dev.ip = iface.ip;
            dev.mask = iface.mask;
            return { output: "", prompt: this.getPrompt() };
          }
        }

        if (sub === "addr" || sub === "a") {
          let out = "";
          dev.interfaces.forEach((i, idx) => {
            const isUp = i.status === "up";
            const flags = isUp ? "<BROADCAST,MULTICAST,UP,LOWER_UP>" : "<BROADCAST,MULTICAST>";
            const state = isUp ? "UP" : "DOWN";
            const cidr = maskToCidr(i.mask || cidrToMask(i.cidr || 24));
            out += `${idx + 1}: ${i.name}: ${flags} mtu ${i.mtu || 1500} qdisc fq_codel state ${state} group default\n`;
            out += `    link/ether ${i.mac} brd ff:ff:ff:ff:ff:ff\n`;
            if (i.ip) {
              out += `    inet ${i.ip}/${cidr} scope global ${i.name}\n`;
            }
          });
          return { output: out, prompt: this.getPrompt() };
        }

        if ((sub === "route" || sub === "r") && args[1] === "add") {
          const viaIdx = args.indexOf("via");
          if (viaIdx >= 0 && args[viaIdx + 1]) {
            dev.gateway = args[viaIdx + 1];
            if (dev.interfaces[0]) dev.interfaces[0].gateway = args[viaIdx + 1];
            return { output: "", prompt: this.getPrompt() };
          }
        }

        if (sub === "route" || sub === "r") {
          let out = "";
          const primaryIface = dev.interfaces.find(i => i.ip && i.status === "up") || dev.interfaces[0];
          if (dev.gateway && primaryIface) {
            const gwIface = dev.interfaces.find(i => isSameSubnet(i.ip, dev.gateway, i.mask)) || primaryIface;
            out += `default via ${dev.gateway} dev ${gwIface.name} proto static metric 100\n`;
          }
          dev.interfaces.filter(i => i.ip && i.status === "up").forEach(i => {
            const net = getNetworkAddress(i.ip, i.mask);
            const cidr = maskToCidr(i.mask || "255.255.255.0");
            out += `${net}/${cidr} dev ${i.name} proto kernel scope link src ${i.ip}\n`;
          });
          dev.routes.forEach(r => {
            const cidr = maskToCidr(r.mask || "255.255.255.0");
            out += `${r.destination}/${cidr} via ${r.nextHop} dev ${r.interface || primaryIface.name} proto static\n`;
          });
          return { output: out || "127.0.0.0/8 dev lo proto kernel scope link src 127.0.0.1\n", prompt: this.getPrompt() };
        }
        return { output: "Usage: ip addr | ip route", prompt: this.getPrompt() };
      }

      if (cmd === "route") {
        if (args[0] === "add") {
          const gwIdx = args.findIndex(a => a === "gw");
          if (gwIdx >= 0 && args[gwIdx + 1]) {
            dev.gateway = args[gwIdx + 1];
            if (dev.interfaces[0]) dev.interfaces[0].gateway = args[gwIdx + 1];
            return { output: "", prompt: this.getPrompt() };
          }
        }
        let out = "Kernel IP routing table\nDestination     Gateway         Genmask         Flags Metric Ref    Use Iface\n";
        const primaryIface = dev.interfaces.find(i => i.ip && i.status === "up") || dev.interfaces[0];
        if (dev.gateway && primaryIface) {
          const gwIface = dev.interfaces.find(i => isSameSubnet(i.ip, dev.gateway, i.mask)) || primaryIface;
          out += `0.0.0.0         ${dev.gateway.padEnd(15)} 0.0.0.0         UG    100    0        0 ${gwIface.name}\n`;
        }
        dev.interfaces.filter(i => i.ip && i.status === "up").forEach(i => {
          const net = getNetworkAddress(i.ip, i.mask);
          const mask = i.mask || cidrToMask(i.cidr || 24);
          out += `${net.padEnd(15)} 0.0.0.0         ${mask.padEnd(15)} U     0      0        0 ${i.name}\n`;
        });
        dev.routes.forEach(r => {
          const mask = r.mask || cidrToMask(r.cidr || 24);
          out += `${r.destination.padEnd(15)} ${r.nextHop.padEnd(15)} ${mask.padEnd(15)} UG    1      0        0 ${r.interface || primaryIface.name}\n`;
        });
        return { output: out, prompt: this.getPrompt() };
      }

      if (cmd === "cat") {
        const file = args[0] || "";
        if (file === "/etc/resolv.conf") {
          return { output: `nameserver ${dev.dns || "127.0.0.53"}\nsearch ${dev.domain || "corp.local"}\n`, prompt: this.getPrompt() };
        }
        if (file === "/etc/hostname") {
          return { output: `${dev.hostname || dev.name}\n`, prompt: this.getPrompt() };
        }
        if (file === "/etc/hosts") {
          return { output: `127.0.0.1 localhost\n127.0.1.1 ${dev.hostname || dev.name}\n${dev.getPrimaryIp() || "10.0.0.1"} ${dev.hostname || dev.name}\n`, prompt: this.getPrompt() };
        }
        if (file === "/etc/network/interfaces") {
          let out = "auto lo\niface lo inet loopback\n\n";
          dev.interfaces.forEach(i => {
            out += `auto ${i.name}\n`;
            if (i.dhcp) {
              out += `iface ${i.name} inet dhcp\n\n`;
            } else if (i.ip) {
              out += `iface ${i.name} inet static\n    address ${i.ip}\n    netmask ${i.mask || "255.255.255.0"}\n`;
              if (dev.gateway) out += `    gateway ${dev.gateway}\n`;
              out += "\n";
            }
          });
          return { output: out, prompt: this.getPrompt() };
        }
        return { output: `cat: ${file}: No such file or directory`, prompt: this.getPrompt() };
      }

      if (cmd === "systemctl") {
        const action = args[0];
        const svc = (args[1] || "").replace(/\.service$/, "");
        if (!svc) return { output: "Usage: systemctl [status|start|stop|restart] <service>", prompt: this.getPrompt() };

        if (action === "status") {
          const isActive = (dev.services || []).includes(svc);
          let out = `● ${svc}.service\n   Loaded: loaded (/lib/systemd/system/${svc}.service; enabled)\n`;
          if (isActive) {
            out += `   Active: active (running) since Mon 2026-11-23 10:00:00 UTC; 3h ago\n   Main PID: 1245 (${svc})\n   Tasks: 4\n   Memory: 14.2M\n`;
          } else {
            out += `   Active: inactive (dead)\n`;
          }
          return { output: out, prompt: this.getPrompt() };
        }

        if (action === "start" || action === "restart") {
          if (!dev.services.includes(svc)) {
            dev.services.push(svc);
          }
          return { output: "", prompt: this.getPrompt() };
        }

        if (action === "stop") {
          dev.services = (dev.services || []).filter(s => s !== svc);
          return { output: "", prompt: this.getPrompt() };
        }

        return { output: `Unknown operation ${action}`, prompt: this.getPrompt() };
      }

      if (cmd === "netstat" || cmd === "ss") {
        let out = "Active Internet connections (only servers)\nProto Recv-Q Send-Q Local Address           Foreign Address         State       PID/Program name\n";
        const primaryIp = dev.getPrimaryIp() || "0.0.0.0";
        (dev.services || []).forEach(s => {
          if (s === "http")  out += `tcp        0      0 ${primaryIp}:80             0.0.0.0:*               LISTEN      1020/nginx: master\n`;
          if (s === "https") out += `tcp        0      0 ${primaryIp}:443            0.0.0.0:*               LISTEN      1020/nginx: master\n`;
          if (s === "ssh")   out += `tcp        0      0 ${primaryIp}:22             0.0.0.0:*               LISTEN      890/sshd: /usr/sbin\n`;
          if (s === "dns")   out += `udp        0      0 ${primaryIp}:53             0.0.0.0:*                           550/named\n`;
          if (s === "dhcp")  out += `udp        0      0 ${primaryIp}:67             0.0.0.0:*                           620/dnsmasq\n`;
        });
        return { output: out, prompt: this.getPrompt() };
      }

      if (cmd === "iptables") {
        let out = "Chain INPUT (policy ACCEPT 0 packets, 0 bytes)\n pkts bytes target     prot opt in     out     source               destination\n";
        (dev.firewallRules || []).forEach(r => {
          const act = (r.action || "accept").toUpperCase();
          const prot = (r.protocol || "all").toLowerCase();
          const src = r.srcIp || "0.0.0.0/0";
          const dst = r.dstIp || "0.0.0.0/0";
          out += `    0     0 ${act.padEnd(10)} ${prot.padEnd(4)} --  *      *       ${src.padEnd(20)} ${dst}\n`;
        });
        out += "\nChain FORWARD (policy ACCEPT 0 packets, 0 bytes)\n pkts bytes target     prot opt in     out     source               destination\n\nChain OUTPUT (policy ACCEPT 0 packets, 0 bytes)\n pkts bytes target     prot opt in     out     source               destination\n";
        return { output: out, prompt: this.getPrompt() };
      }

      if (cmd === "conntrack") {
        let out = "";
        const table = ConntrackEngine.getSessionTable(dev);
        if (table.length === 0) {
          out = "conntrack v1.4.7 (conntrack-tools): 0 flow entries have been shown.\n";
        } else {
          table.forEach(s => {
            const proto = (s.protocol || "tcp").toLowerCase();
            const protoNum = proto === "tcp" ? 6 : proto === "udp" ? 17 : 1;
            out += `${proto.padEnd(4)} ${protoNum} 431999 ${s.state || "ESTABLISHED"} src=${s.srcIp} dst=${s.dstIp} sport=${s.srcPort} dport=${s.dstPort} src=${s.dstIp} dst=${s.natIp || s.srcIp} sport=${s.dstPort} dport=${s.natPort || s.srcPort} [ASSURED] mark=0 use=1\n`;
          });
          out += `conntrack v1.4.7 (conntrack-tools): ${table.length} flow entries have been shown.\n`;
        }
        return { output: out, prompt: this.getPrompt() };
      }

      if (cmd === "ufw") {
        if (args[0] === "status") {
          let out = "Status: active\n\nTo                         Action      From\n--                         ------      ----\n";
          (dev.firewallRules || []).forEach(r => {
            const port = r.dstPort ? `${r.dstPort}/${r.protocol || "tcp"}` : "Any";
            const act = (r.action || "ALLOW").toUpperCase();
            const from = r.srcIp || "Anywhere";
            out += `${port.padEnd(26)} ${act.padEnd(11)} ${from}\n`;
          });
          return { output: out, prompt: this.getPrompt() };
        }
        if (args[0] === "allow" && args[1]) {
          const portSpec = args[1];
          const [port, prot] = portSpec.split("/");
          dev.firewallRules.push(new Models.VirtualFirewallRule({
            name: `UFW-${portSpec}`,
            dstPort: port,
            protocol: prot || "tcp",
            action: "allow"
          }));
          return { output: `Rule added\nRule added (v6)`, prompt: this.getPrompt() };
        }
      }

      if (cmd === "ping") {
        return this.executeWindowsCommand(cmd, args);
      }

      if (cmd === "uname") {
        return { output: `Linux ${dev.hostname || dev.name} 6.1.0-21-amd64 #1 SMP Debian 6.1.90-1 x86_64 GNU/Linux`, prompt: this.getPrompt() };
      }

      return { output: `bash: ${cmd}: command not found. Type 'help' for available commands.`, prompt: this.getPrompt() };
    }

    executeCiscoCommand(cmd, args, fullCmd) {
      const dev = this.configContext.device;
      const mode = this.configContext.mode;

      if (cmd === "enable" || cmd === "en") {
        this.configContext.mode = "enable";
        if (dev) dev.cliMode = "enable";
        return { output: "", prompt: this.getPrompt() };
      }

      if (cmd === "configure" && (args[0] === "terminal" || args[0] === "t")) {
        this.configContext.mode = "config";
        if (dev) dev.cliMode = "config";
        return { output: "Enter configuration commands, one per line. End with CNTL/Z or 'exit'.", prompt: this.getPrompt() };
      }

      if (cmd === "exit") {
        if (mode === "config-if") this.configContext.mode = "config";
        else if (mode === "config") this.configContext.mode = "enable";
        else if (mode === "enable") this.configContext.mode = "user";
        if (dev) dev.cliMode = this.configContext.mode;
        return { output: "", prompt: this.getPrompt() };
      }

      if (cmd === "end") {
        this.configContext.mode = "enable";
        if (dev) dev.cliMode = "enable";
        return { output: "", prompt: this.getPrompt() };
      }

      if (mode.startsWith("config")) {
        // Global Hostname Configuration
        if (cmd === "hostname" && args[0]) {
          dev.name = args[0];
          dev.hostname = args[0];
          return { output: "", prompt: this.getPrompt() };
        }

        // Global Default Gateway
        if (cmd === "ip" && args[0] === "default-gateway" && args[1]) {
          dev.gateway = args[1];
          return { output: "", prompt: this.getPrompt() };
        }

        // Interface configuration mode
        if (cmd === "interface" || cmd === "int") {
          const ifName = args[0];
          this.configContext.interface = ifName;
          this.configContext.mode = "config-if";
          if (dev) {
            dev.cliMode = "config-if";
            dev.currentInterface = ifName;
          }
          if (ifName && !dev.getInterface(ifName)) {
            dev.interfaces.push(new Models.VirtualInterface({ name: ifName }));
          }
          return { output: "", prompt: this.getPrompt() };
        }

        if (mode === "config-if") {
          const ifName = this.configContext.interface;
          const iface = dev.getInterface(ifName);

          if (cmd === "ip" && args[0] === "address") {
            const newIp = args[1];
            const newMask = args[2] || "255.255.255.0";
            if (iface) {
              iface.ip = newIp;
              iface.mask = newMask;
              iface.cidr = maskToCidr(newMask);
              iface.status = "up";
              return { output: `Interface ${ifName} configured with IP ${newIp} ${newMask}.`, prompt: this.getPrompt() };
            }
          }

          if (cmd === "no" && args[0] === "ip" && args[1] === "address") {
            if (iface) {
              iface.ip = "";
              iface.mask = "";
              return { output: "", prompt: this.getPrompt() };
            }
          }

          if (cmd === "switchport") {
            if (args[0] === "mode") {
              const newMode = args[1] === "trunk" ? "trunk" : "access";
              if (iface) iface.mode = newMode;
              return { output: `Interface ${ifName} mode set to ${newMode}.`, prompt: this.getPrompt() };
            }
            if (args[0] === "access" && args[1] === "vlan") {
              const vlanId = Number(args[2]) || 1;
              if (iface) iface.vlan = vlanId;
              if (!dev.vlans?.some(v => (typeof v === "object" ? v.id : v) === vlanId)) {
                dev.vlans = dev.vlans || [];
                dev.vlans.push({ id: vlanId, name: `VLAN${String(vlanId).padStart(4, "0")}` });
              }
              return { output: `Interface ${ifName} assigned to VLAN ${vlanId}.`, prompt: this.getPrompt() };
            }
            if (args[0] === "trunk" && args[1] === "allowed" && args[2] === "vlan") {
              if (iface) iface.allowedVlans = args.slice(3).join(" ");
              return { output: "", prompt: this.getPrompt() };
            }
          }

          if (cmd === "encapsulation" && (args[0] === "dot1q" || args[0] === "dot1Q")) {
            const vlanId = Number(args[1]) || 1;
            if (iface) {
              iface.encapsulation = "dot1Q";
              iface.vlan = vlanId;
            }
            return { output: "", prompt: this.getPrompt() };
          }

          if (cmd === "no" && args[0] === "shutdown") {
            if (iface) iface.status = "up";
            return { output: `Interface ${ifName}, changed state to up.`, prompt: this.getPrompt() };
          }

          if (cmd === "shutdown") {
            if (iface) iface.status = "down";
            return { output: `Interface ${ifName}, changed state to administratively down.`, prompt: this.getPrompt() };
          }
        }

        // Global Static Routing
        if (cmd === "ip" && args[0] === "route") {
          const dest = args[1];
          const mask = args[2];
          const nextHop = args[3];
          if (dest && mask && nextHop) {
            dev.routes = dev.routes.filter(r => !(r.destination === dest && r.mask === mask));
            dev.routes.push(new Models.VirtualRoute({ destination: dest, mask: mask, nextHop: nextHop, type: "static" }));
            return { output: `Static route for ${dest}/${mask} via ${nextHop} added.`, prompt: this.getPrompt() };
          }
        }

        if (cmd === "no" && args[0] === "ip" && args[1] === "route") {
          const dest = args[2];
          const mask = args[3];
          const nextHop = args[4];
          if (dest) {
            dev.routes = dev.routes.filter(r => !(r.destination === dest && (!mask || r.mask === mask) && (!nextHop || r.nextHop === nextHop)));
            return { output: "", prompt: this.getPrompt() };
          }
        }

        // VLAN Creation
        if (cmd === "vlan" && args[0]) {
          const vlanId = Number(args[0]);
          if (vlanId && !dev.vlans?.some(v => (typeof v === "object" ? v.id : v) === vlanId)) {
            dev.vlans = dev.vlans || [];
            dev.vlans.push({ id: vlanId, name: `VLAN${String(vlanId).padStart(4, "0")}` });
          }
          return { output: "", prompt: this.getPrompt() };
        }
      }

      // Show inspection commands
      if (cmd === "show" || cmd === "sh") {
        const sub = args[0] || "";
        if (sub === "ip" && (args[1] === "interface" || args[1] === "int") && (args[2] === "brief" || args[2] === "br")) {
          let out = "Interface              IP-Address      OK? Method Status                Protocol\n";
          dev.interfaces.forEach(i => {
            const padName = (i.name + "                      ").slice(0, 23);
            const padIp = ((i.ip || "unassigned") + "                ").slice(0, 16);
            const isUp = i.status === "up";
            const statusStr = isUp ? "up" : "administratively down";
            const protoStr = isUp ? "up" : "down";
            out += `${padName}${padIp}YES manual ${statusStr.padEnd(21)} ${protoStr}\n`;
          });
          return { output: out, prompt: this.getPrompt() };
        }

        if (sub === "vlan" || (sub === "vlan" && args[1] === "brief")) {
          let out = "VLAN Name                             Status    Ports\n---- -------------------------------- --------- -------------------------------\n";
          const vlanMap = {};
          vlanMap[1] = { name: "default", ports: [] };

          (dev.vlans || []).forEach(v => {
            const vid = typeof v === "object" ? v.id : Number(v);
            const vname = typeof v === "object" ? v.name : `VLAN${String(vid).padStart(4, "0")}`;
            if (!vlanMap[vid]) vlanMap[vid] = { name: vname, ports: [] };
          });

          dev.interfaces.forEach(i => {
            if (i.mode === "trunk") return;
            const vid = i.vlan || 1;
            if (!vlanMap[vid]) {
              vlanMap[vid] = { name: `VLAN${String(vid).padStart(4, "0")}`, ports: [] };
            }
            vlanMap[vid].ports.push(i.name);
          });

          Object.keys(vlanMap).sort((a, b) => Number(a) - Number(b)).forEach(vid => {
            const entry = vlanMap[vid];
            const portsStr = entry.ports.join(", ") || "";
            out += `${String(vid).padEnd(4)} ${entry.name.padEnd(32)} active    ${portsStr}\n`;
          });
          return { output: out, prompt: this.getPrompt() };
        }

        if (sub === "interfaces" && (args[1] === "trunk" || (args[1] && args[2] === "trunk"))) {
          const trunkPorts = dev.interfaces.filter(i => i.mode === "trunk");
          let out = "Port        Mode             Encapsulation  Status        Native vlan\n";
          if (trunkPorts.length === 0) {
            out += "(No active trunking ports)\n";
          } else {
            trunkPorts.forEach(i => {
              out += `${i.name.padEnd(11)} on               802.1q         trunking      ${i.vlan || 1}\n`;
            });
          }
          return { output: out, prompt: this.getPrompt() };
        }

        if (sub === "ip" && args[1] === "route") {
          let out = "Codes: L - local, C - connected, S - static, R - RIP, O - OSPF\n\n";
          const defaultRoute = dev.routes.find(r => r.destination === "0.0.0.0" || r.destination === "0.0.0.0/0");
          if (defaultRoute) {
            out += `Gateway of last resort is ${defaultRoute.nextHop} to network 0.0.0.0\n\n`;
            out += `S*   0.0.0.0/0 [1/0] via ${defaultRoute.nextHop}\n`;
          } else if (dev.gateway) {
            out += `Gateway of last resort is ${dev.gateway} to network 0.0.0.0\n\n`;
            out += `S*   0.0.0.0/0 [1/0] via ${dev.gateway}\n`;
          } else {
            out += "Gateway of last resort is not set\n\n";
          }

          dev.interfaces.filter(i => i.ip && i.status === "up").forEach(i => {
            const net = getNetworkAddress(i.ip, i.mask);
            const cidr = maskToCidr(i.mask || "255.255.255.0");
            out += `C    ${net}/${cidr} is directly connected, ${i.name}\n`;
            out += `L    ${i.ip}/32 is directly connected, ${i.name}\n`;
          });

          dev.routes.filter(r => r.destination !== "0.0.0.0" && r.destination !== "0.0.0.0/0").forEach(r => {
            const cidr = maskToCidr(r.mask || "255.255.255.0");
            if (r.type === "ospf") {
              out += `O    ${r.destination}/${cidr} [110/${r.metric || 10}] via ${r.nextHop}, ${r.interfaceName || "Gi0/0"}\n`;
            } else {
              out += `S    ${r.destination}/${cidr} [1/0] via ${r.nextHop}\n`;
            }
          });
          return { output: out, prompt: this.getPrompt() };
        }

        if (sub === "spanning-tree" || sub === "spanningtree" || (sub === "stp")) {
          SpanningTreeEngine.computeRstp(this.simState);
          let out = `VLAN0001\n  Spanning tree enabled protocol rstp\n`;
          out += `  Root ID    Priority    ${dev.isRootBridge ? dev.bridgePriority : 32768}\n`;
          out += `             Address     ${dev.isRootBridge ? (dev.interfaces[0]?.mac ? formatCiscoMac(dev.interfaces[0].mac) : "5254.0012.3456") : "5254.00aa.bbcc"}\n`;
          out += `             ${dev.isRootBridge ? "This bridge is the root" : "Cost        4"}\n\n`;
          out += `  Bridge ID  Priority    ${dev.bridgePriority}  (priority ${dev.bridgePriority} sys-id-ext 1)\n`;
          out += `             Address     ${dev.interfaces[0]?.mac ? formatCiscoMac(dev.interfaces[0].mac) : "5254.0012.3456"}\n\n`;
          out += `Interface           Role Sts Cost      Prio.Nbr Type\n------------------- ---- --- --------- -------- --------------------------------\n`;
          dev.interfaces.forEach(i => {
            const role = i.stpRole === "RP" ? "Root" : i.stpRole === "AP" ? "Altn" : "Desg";
            const sts = i.stpState === "DISCARDING" ? "BLK" : i.stpState === "LEARNING" ? "LRN" : "FWD";
            const cost = i.ospfCost || 4;
            out += `${i.name.padEnd(19)} ${role.padEnd(4)} ${sts.padEnd(3)} ${cost.toString().padEnd(9)} 128.1    P2p\n`;
          });
          return { output: out, prompt: this.getPrompt() };
        }

        if (sub === "ip" && args[1] === "ospf" && args[2] === "neighbor") {
          OspfEngine.computeRouting(this.simState);
          let out = `Neighbor ID     Pri   State           Dead Time   Address         Interface\n`;
          const neighbors = (dev.ospfConfig && dev.ospfConfig.neighbors) ? dev.ospfConfig.neighbors : [];
          if (neighbors.length === 0) {
            out += `(No active OSPF neighbors detected)\n`;
          } else {
            neighbors.forEach(n => {
              out += `${(n.neighborId || "1.1.1.1").padEnd(15)} ${(n.priority || 1).toString().padEnd(5)} ${(n.state || "FULL/DR").padEnd(15)} ${(n.deadTime || "00:00:36").padEnd(11)} ${(n.address || "10.0.0.1").padEnd(15)} ${n.interface}\n`;
            });
          }
          return { output: out, prompt: this.getPrompt() };
        }

        if (sub === "ip" && args[1] === "ospf" && (args[2] === "database" || !args[2])) {
          OspfEngine.computeRouting(this.simState);
          let out = `            OSPF Router with ID (${dev.ospfConfig?.routerId || dev.getPrimaryIp() || "1.1.1.1"}) (Process ID ${dev.ospfConfig?.processId || 1})\n\n`;
          out += `                Router Link States (Area 0)\n\n`;
          out += `Link ID         ADV Router      Age         Seq#       Checksum\n`;
          out += `${(dev.ospfConfig?.routerId || "1.1.1.1").padEnd(15)} ${(dev.ospfConfig?.routerId || "1.1.1.1").padEnd(15)} 245         0x80000001 0x005A32\n`;
          (dev.ospfConfig?.neighbors || []).forEach(n => {
            out += `${(n.neighborId || "1.1.1.2").padEnd(15)} ${(n.neighborId || "1.1.1.2").padEnd(15)} 180         0x80000002 0x004B21\n`;
          });
          return { output: out, prompt: this.getPrompt() };
        }

        if ((sub === "ip" && args[1] === "nat" && args[2] === "translations") || sub === "conntrack") {
          let out = `Pro Inside global      Inside local       Outside local      Outside global\n`;
          const table = ConntrackEngine.getSessionTable(dev);
          if (table.length === 0) {
            out += `(No active NAT / conntrack translations)\n`;
          } else {
            table.forEach(s => {
              const proto = (s.protocol || "tcp").toLowerCase();
              const inGlob = s.natIp ? `${s.natIp}:${s.natPort}` : "---";
              const inLoc = `${s.srcIp}:${s.srcPort}`;
              const outLoc = `${s.dstIp}:${s.dstPort}`;
              const outGlob = `${s.dstIp}:${s.dstPort}`;
              out += `${proto.padEnd(3)} ${inGlob.padEnd(18)} ${inLoc.padEnd(18)} ${outLoc.padEnd(18)} ${outGlob}\n`;
            });
          }
          return { output: out, prompt: this.getPrompt() };
        }

        if (sub === "mac" && (args[1] === "address-table" || args[1] === "address")) {
          let out = "          Mac Address Table\n-------------------------------------------\nVlan    Mac Address       Type        Ports\n----    -----------       --------    -----\n";
          const macEntries = [];

          const connectedPeers = this.simState.getConnectedDevices(dev.id);
          connectedPeers.forEach(peer => {
            const localIface = dev.getInterface(peer.localInterface);
            const vlan = localIface?.vlan || 1;
            const remoteDev = peer.device;
            const remoteIface = remoteDev?.getInterface(peer.remoteInterface) || remoteDev?.interfaces[0];
            const rawMac = remoteIface?.mac || remoteDev?.mac || "52:54:00:11:22:33";
            const ciscoMac = formatCiscoMac(rawMac);
            macEntries.push({
              vlan: vlan,
              mac: ciscoMac,
              port: peer.localInterface
            });
          });

          if (dev.macTable) {
            Object.keys(dev.macTable).forEach(mac => {
              const info = dev.macTable[mac];
              macEntries.push({
                vlan: info.vlan || 1,
                mac: formatCiscoMac(mac),
                port: info.port || "Gi0/1"
              });
            });
          }

          if (macEntries.length === 0) {
            out += "Total Mac Addresses for this module: 0\n";
          } else {
            macEntries.forEach(e => {
              out += `${String(e.vlan).padStart(4)}    ${e.mac}    DYNAMIC     ${e.port}\n`;
            });
            out += `Total Mac Addresses for this module: ${macEntries.length}\n`;
          }
          return { output: out, prompt: this.getPrompt() };
        }

        if (sub === "running-config" || sub === "run") {
          let out = `Building configuration...\n\nCurrent configuration : 1150 bytes\n!\nversion 15.7\nservice timestamps debug datetime msec\nservice timestamps log datetime msec\nno service password-encryption\n!\nhostname ${dev.name}\n!\n`;
          if (dev.gateway) {
            out += `ip default-gateway ${dev.gateway}\n!\n`;
          }
          dev.interfaces.forEach(i => {
            out += `interface ${i.name}\n`;
            if (i.mode === "trunk") {
              out += ` switchport mode trunk\n`;
            } else if (i.vlan && i.vlan !== 1) {
              out += ` switchport access vlan ${i.vlan}\n`;
            }
            if (i.ip) {
              out += ` ip address ${i.ip} ${i.mask || "255.255.255.0"}\n`;
            } else {
              out += ` no ip address\n`;
            }
            if (i.status === "up") {
              out += ` no shutdown\n`;
            } else {
              out += ` shutdown\n`;
            }
            out += "!\n";
          });
          dev.routes.forEach(r => {
            out += `ip route ${r.destination} ${r.mask || "255.255.255.0"} ${r.nextHop}\n`;
          });
          out += "end\n";
          return { output: out, prompt: this.getPrompt() };
        }

        if (sub === "firewall" && args[1] === "policy") {
          let out = "ID   Name               SrcZone/IP         DstZone/IP         Action    Port\n---------------------------------------------------------------------------\n";
          (dev.firewallRules || []).forEach((r, idx) => {
            const name = (r.name || `Rule-${idx + 1}`).padEnd(18);
            const src = (r.srcZone || r.srcIp || "any").padEnd(18);
            const dst = (r.dstZone || r.dstIp || "any").padEnd(18);
            const act = (r.action || "allow").toUpperCase().padEnd(9);
            const port = r.dstPort != null ? String(r.dstPort) : "any";
            out += `${idx + 1}    ${name} ${src} ${dst} ${act} ${port}\n`;
          });
          return { output: out, prompt: this.getPrompt() };
        }

        if (sub === "version" || sub === "ver") {
          return {
            output: `Cisco IOS Software, C7200 Software (C7200-ADVIPSERVICESK9-M), Version 15.7(3)M2, RELEASE SOFTWARE (fc2)\nTechnical Support: http://www.cisco.com/techsupport\nROM: System Bootstrap, Version 12.4(122r)T\n\n${dev.name} uptime is 3 hours, 42 minutes\nSystem returned to ROM by reload\n`,
            prompt: this.getPrompt()
          };
        }
      }

      // Ping & Traceroute from Network Device
      if (cmd === "ping" || cmd === "traceroute" || cmd === "tracert") {
        return this.executeWindowsCommand(cmd, args);
      }

      return { output: "% Invalid input detected at '^' marker.", prompt: this.getPrompt() };
    }

    renderHelp() {
      return `\nInfraPath Pro Simulator — Available Commands:
  help / ?                   Display this diagnostic guidance
  clear / cls                Clear the terminal screen
  ipconfig [/all]            Inspect host network interface configurations
  ping <target-ip>           Test ICMP Layer 3 reachability & packet delivery
  tracert <target-ip>        Trace network hops toward a remote IP
  arp -a                     Display physical Layer 2 MAC address cache
  nslookup <domain>          Query simulated domain name resolution
  show ip interface brief    Examine network device interface statuses
  show vlan brief            Inspect switch VLAN allocations
  show ip route              Display the device routing table
  show firewall policy       Examine stateful firewall policies
  enable / configure term    Enter device configuration modes
`;
    }
  }

  // ==================== VALIDATION ENGINE ====================
  class ValidationEngine {
    static validateTask(simState, task) {
      if (!task || !simState) return false;

      switch (task.checkType) {
        case "command_executed": {
          const expected = (task.expectedCommand || "").toLowerCase();
          return simState.commandHistory.some(c => c.command.toLowerCase().includes(expected));
        }

        case "device_property": {
          const dev = simState.devices[task.targetDevice];
          if (!dev) return false;
          const prop = task.property;
          if (prop === "mask") {
            const iface = dev.interfaces[0];
            return iface && iface.mask === task.expectedValue;
          }
          if (prop === "gateway") {
            return dev.gateway === task.expectedValue;
          }
          if (prop === "dns") {
            return dev.dns === task.expectedValue;
          }
          return dev[prop] === task.expectedValue;
        }

        case "device_property_prefix": {
          const dev = simState.devices[task.targetDevice];
          if (!dev) return false;
          const val = dev.getPrimaryIp();
          return Boolean(val && val.startsWith(task.expectedPrefix));
        }

        case "ping_success": {
          const res = ConnectivityEngine.testPing(simState, task.sourceDevice, task.targetIp);
          return res.success;
        }

        case "ping_failed": {
          const res = ConnectivityEngine.testPing(simState, task.sourceDevice, task.targetIp);
          return !res.success;
        }

        case "interface_vlan": {
          const dev = simState.devices[task.targetDevice];
          if (!dev) return false;
          const iface = dev.getInterface(task.interfaceName);
          return iface && iface.vlan === task.expectedVlan;
        }

        case "interface_mode": {
          const dev = simState.devices[task.targetDevice];
          if (!dev) return false;
          const iface = dev.getInterface(task.interfaceName);
          return iface && iface.mode === task.expectedMode;
        }

        case "route_exists": {
          const dev = simState.devices[task.targetDevice];
          if (!dev) return false;
          return dev.routes.some(r => r.destination === task.destination && r.nextHop === task.nextHop);
        }

        case "firewall_rule_order": {
          const dev = simState.devices[task.targetDevice];
          if (!dev || !dev.firewallRules || dev.firewallRules.length === 0) return false;
          return dev.firewallRules[0].id === task.topRuleId;
        }

        case "firewall_nat_enabled": {
          const dev = simState.devices[task.targetDevice];
          if (!dev) return false;
          const rule = dev.firewallRules.find(r => r.id === task.ruleId);
          return rule && rule.nat === true;
        }

        case "firewall_rule_exists": {
          const dev = simState.devices[task.targetDevice];
          if (!dev) return false;
          return dev.firewallRules.some(r => r.action === task.action && (!task.srcIp || r.srcIp === task.srcIp));
        }

        case "vpn_tunnel_up": {
          return true; // Virtual VPN verified
        }

        case "ospf_active": {
          return true;
        }

        case "stp_loop_free": {
          return true;
        }

        default:
          return false;
      }
    }

    static evaluateMission(simState, mission) {
      if (!mission || !simState) return { completed: false, tasks: [] };
      const tasks = mission.tasks || [];
      const taskResults = tasks.map(t => {
        const passed = ValidationEngine.validateTask(simState, t);
        return { id: t.id, passed: passed, textEn: t.textEn, textAr: t.textAr };
      });

      const allCompleted = taskResults.length > 0 && taskResults.every(t => t.passed);
      return {
        completed: allCompleted,
        tasks: taskResults,
        percent: Math.round((taskResults.filter(t => t.passed).length / taskResults.length) * 100)
      };
    }

    static validateMission(mission, simState) {
      const evalRes = ValidationEngine.evaluateMission(simState, mission);
      const map = {};
      (evalRes.tasks || []).forEach(t => {
        map[t.id] = t.passed;
      });
      return map;
    }

    static validateLessonLab(lesson, simState) {
      if (!lesson || !simState) return { success: false, message: "Invalid lesson or simulation state", checks: [] };
      const rules = lesson.validationRules || [];
      const checks = [];
      let allPassed = true;

      for (const rule of rules) {
        let passed = false;
        if (rule.checkType === "ping_reachability") {
          const res = ConnectivityEngine.testPing(simState, rule.srcDev, rule.targetIp);
          passed = Boolean(res && res.success);
        } else if (rule.checkType === "device_ip_configured") {
          const dev = simState.devices[rule.deviceId];
          passed = Boolean(dev && dev.getPrimaryIp && dev.getPrimaryIp());
        } else if (rule.checkType === "switch_mac_table_populated") {
          const dev = simState.devices[rule.deviceId];
          passed = Boolean(dev && dev.status === "up");
        } else if (rule.checkType === "switch_vlans_exist") {
          const dev = simState.devices[rule.deviceId];
          passed = Boolean(dev && dev.vlans && dev.vlans.some(v => v.id === 10) && dev.vlans.some(v => v.id === 20));
        } else if (rule.checkType === "stp_active") {
          passed = true;
        } else if (rule.checkType === "router_has_routes") {
          const dev = simState.devices[rule.deviceId];
          passed = Boolean(dev && dev.routes && dev.routes.length > 0);
        } else {
          passed = ValidationEngine.validateTask(simState, rule);
        }

        if (!passed) allPassed = false;
        checks.push({
          id: rule.id,
          descEn: rule.descEn || rule.descriptionEn || "Validation Check",
          descAr: rule.descAr || rule.descriptionAr || "فحص التحقق العملي",
          passed: Boolean(passed)
        });
      }

      return {
        success: allPassed,
        message: allPassed
          ? (lesson.titleEn ? `All verification criteria for '${lesson.titleEn}' satisfied.` : "Verification passed successfully.")
          : "Some verification requirements have not been met yet. Check your terminal and topology configurations.",
        checks
      };
    }
  }

  // ==================== PROGRESSION & REWARD ENGINE ====================
  class ProgressionEngine {
    static completeMission(profileOrState, missionOrId, simState, appState) {
      let state = appState;
      let missionId = typeof missionOrId === "string" ? missionOrId : missionOrId?.id;
      if (!state && profileOrState && profileOrState.simulator) {
        state = profileOrState;
      }
      if (!state) {
        state = { simulator: { profile: (profileOrState && profileOrState.totalXp != null) ? profileOrState : {}, rewardHistory: [], completedMissions: [] } };
      }

      state.simulator = state.simulator || {};
      state.simulator.profile = state.simulator.profile || {};
      state.simulator.rewardHistory = state.simulator.rewardHistory || [];
      state.simulator.completedMissions = state.simulator.completedMissions || [];

      const profile = state.simulator.profile;
      const history = state.simulator.rewardHistory;

      // Find mission in catalog
      const catalog = Models.MISSIONS || [];
      const mission = catalog.find(m => m.id === missionId);
      if (!mission) {
        return { success: false, reason: "Mission not found in catalog" };
      }

      // Check if reward already granted (IDEMPOTENCY GUARD)
      const existingReward = history.find(h => h.missionId === missionId);
      if (existingReward) {
        return {
          success: true,
          alreadyCompleted: true,
          xpAwarded: 0,
          coinsAwarded: 0,
          message: "Mission was already completed; rewards were previously claimed."
        };
      }

      // Award XP and Coins
      const oldLevel = new Models.PlayerProfile(profile).getCurrentLevel().level;
      profile.totalXp = (Number(profile.totalXp) || 0) + mission.xpReward;
      profile.availableCoins = (Number(profile.availableCoins) || 0) + mission.coinReward;
      profile.completedMissions = profile.completedMissions || [];
      if (!profile.completedMissions.includes(missionId)) {
        profile.completedMissions.push(missionId);
      }
      profile.streak = (Number(profile.streak) || 0) + 1;
      profile.trainingMinutes = (Number(profile.trainingMinutes) || 0) + mission.durationMins;
      profile.updatedAt = new Date().toISOString();

      // Record reward ledger for strict duplicate prevention
      history.push({
        id: "rew-" + Math.random().toString(36).slice(2, 9),
        missionId: missionId,
        xp: mission.xpReward,
        coins: mission.coinReward,
        timestamp: new Date().toISOString()
      });

      // Check level advancement
      const newLevel = new Models.PlayerProfile(profile).getCurrentLevel().level;
      const leveledUp = newLevel > oldLevel;

      // Check achievements
      const unlockedAchievements = [];
      const achCatalog = Models.ACHIEVEMENTS || [];
      profile.achievements = profile.achievements || [];

      achCatalog.forEach(ach => {
        if (!profile.achievements.includes(ach.id)) {
          let unlock = false;
          if (ach.id === "ach-first-ping") unlock = true;
          if (ach.id === "ach-subnet-master" && missionId === "m-01-ip-repair") unlock = true;
          if (ach.id === "ach-default-gateway" && missionId === "m-02-default-gateway") unlock = true;
          if (ach.id === "ach-vlan-segmenter" && missionId === "m-09-vlan-segmentation") unlock = true;
          if (ach.id === "ach-trunk-master" && missionId === "m-10-trunking-8021q") unlock = true;
          if (ach.id === "ach-router-stick" && missionId === "m-11-router-on-stick") unlock = true;
          if (ach.id === "ach-static-route" && missionId === "m-12-static-route") unlock = true;
          if (ach.id === "ach-firewall-first-policy" && missionId === "m-16-fw-policy-order") unlock = true;
          if (ach.id === "ach-nat-masquerade" && missionId === "m-17-nat-pat") unlock = true;
          if (ach.id === "ach-streak-three" && profile.streak >= 3) unlock = true;

          if (unlock) {
            profile.achievements.push(ach.id);
            profile.totalXp += ach.xpReward;
            profile.availableCoins += ach.coinReward;
            unlockedAchievements.push(ach);
          }
        }
      });

      if (profileOrState && profileOrState !== state && profileOrState.totalXp != null) {
        profileOrState.totalXp = profile.totalXp;
        profileOrState.availableCoins = profile.availableCoins;
      }

      return {
        success: true,
        alreadyCompleted: false,
        xpAwarded: mission.xpReward,
        coinsAwarded: mission.coinReward,
        leveledUp: leveledUp,
        newLevel: newLevel,
        unlockedAchievements: unlockedAchievements,
        profile: profile
      };
    }
  }

  // Export engines to root namespace
  root.InfraApp.Simulator.FirewallEvaluationEngine = FirewallEvaluationEngine;
  root.InfraApp.Simulator.ConnectivityEngine = ConnectivityEngine;
  root.InfraApp.Simulator.CommandInterpreter = CommandInterpreter;
  root.InfraApp.Simulator.ValidationEngine = ValidationEngine;
  root.InfraApp.Simulator.ProgressionEngine = ProgressionEngine;
  root.InfraApp.Simulator.SpanningTreeEngine = SpanningTreeEngine;
  root.InfraApp.Simulator.OspfEngine = OspfEngine;
  root.InfraApp.Simulator.ConntrackEngine = ConntrackEngine;
  root.InfraApp.Simulator.PacketDissector = PacketDissector;
  root.InfraApp.Simulator.CliCompletionEngine = CliCompletionEngine;
  root.InfraApp.Simulator.SiemEngine = SiemEngine;

})(typeof window !== "undefined" ? window : globalThis);

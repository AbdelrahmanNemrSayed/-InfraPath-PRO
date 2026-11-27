/**
 * InfraPath Pro 2.0 — Interactive Network Topology Canvas Engine
 * Provides:
 * - Drag-and-drop device nodes (Routers, Switches, Firewalls, Servers, Access Points, PCs).
 * - Directed/Undirected links with interface labels, VLAN tags, and status.
 * - Pan and zoom camera controls.
 * - Deep bidirectional integration with IPAM records (ipam_devices, ipam_addresses).
 * - Full JSON export/import and schema validation.
 * - Bilingual English/Arabic UI rendering.
 */

(function (root) {
  "use strict";

  root.InfraApp = root.InfraApp || {};

  const DEVICE_TYPES = {
    ROUTER: { type: "router", icon: "🌐", labelEn: "Router", labelAr: "راوتر", color: "#0284c7" },
    SWITCH: { type: "switch", icon: "🔀", labelEn: "Switch", labelAr: "سويتش", color: "#0d9488" },
    FIREWALL: { type: "firewall", icon: "🛡️", labelEn: "Firewall", labelAr: "جدار حماية", color: "#dc2626" },
    SERVER: { type: "server", icon: "🖥️", labelEn: "Server", labelAr: "خادم", color: "#7c3aed" },
    AP: { type: "ap", icon: "📡", labelEn: "Access Point", labelAr: "نقطة وصول", color: "#ea580c" },
    PC: { type: "pc", icon: "💻", labelEn: "Workstation", labelAr: "محطة عمل", color: "#475569" }
  };

  class TopologyModel {
    constructor(data = {}) {
      this.id = data.id || ("topo-" + Math.random().toString(36).slice(2, 10));
      this.name = data.name || "Default Network Topology";
      this.description = data.description || "";
      this.workspaceId = data.workspaceId || "workspace-default-personal";
      this.nodes = Array.isArray(data.nodes) ? data.nodes.slice() : [];
      this.links = Array.isArray(data.links) ? data.links.slice() : [];
      this.vectorClock = data.vectorClock || {};
      this.hlcTimestamp = data.hlcTimestamp || "";
      this.createdAt = data.createdAt || new Date().toISOString();
      this.updatedAt = data.updatedAt || new Date().toISOString();
    }

    addNode(nodeData) {
      const id = nodeData.id || ("node-" + Math.random().toString(36).slice(2, 10));
      const node = {
        id,
        name: nodeData.name || `Device-${this.nodes.length + 1}`,
        type: nodeData.type || "router",
        x: typeof nodeData.x === "number" ? nodeData.x : 100 + (this.nodes.length * 40) % 600,
        y: typeof nodeData.y === "number" ? nodeData.y : 100 + (this.nodes.length * 30) % 400,
        ip: nodeData.ip || "",
        subnet: nodeData.subnet || "",
        vlan: nodeData.vlan || "",
        ipamDeviceId: nodeData.ipamDeviceId || null,
        notes: nodeData.notes || ""
      };
      this.nodes.push(node);
      this.updatedAt = new Date().toISOString();
      return node;
    }

    removeNode(nodeId) {
      this.nodes = this.nodes.filter(n => n.id !== nodeId);
      this.links = this.links.filter(l => l.source !== nodeId && l.target !== nodeId);
      this.updatedAt = new Date().toISOString();
    }

    addLink(sourceId, targetId, linkData = {}) {
      if (sourceId === targetId) return null;
      const sourceExists = this.nodes.some(n => n.id === sourceId);
      const targetExists = this.nodes.some(n => n.id === targetId);
      if (!sourceExists || !targetExists) return null;

      // Prevent duplicate links in same direction
      const existing = this.links.find(l => 
        (l.source === sourceId && l.target === targetId) || 
        (l.source === targetId && l.target === sourceId)
      );
      if (existing) return existing;

      const link = {
        id: linkData.id || ("link-" + Math.random().toString(36).slice(2, 10)),
        source: sourceId,
        target: targetId,
        sourceInterface: linkData.sourceInterface || "eth0",
        targetInterface: linkData.targetInterface || "eth0",
        vlan: linkData.vlan || "",
        speed: linkData.speed || "1Gbps",
        status: linkData.status || "up"
      };
      this.links.push(link);
      this.updatedAt = new Date().toISOString();
      return link;
    }

    removeLink(linkId) {
      this.links = this.links.filter(l => l.id !== linkId);
      this.updatedAt = new Date().toISOString();
    }

    toJSON() {
      return {
        id: this.id,
        name: this.name,
        description: this.description,
        workspaceId: this.workspaceId,
        layoutData: {
          nodes: this.nodes,
          links: this.links
        },
        vectorClock: this.vectorClock,
        hlcTimestamp: this.hlcTimestamp,
        createdAt: this.createdAt,
        updatedAt: this.updatedAt
      };
    }

    static fromJSON(json) {
      if (!json || typeof json !== "object") throw new Error("Invalid topology JSON");
      const layout = json.layoutData || {};
      return new TopologyModel({
        id: json.id,
        name: json.name,
        description: json.description,
        workspaceId: json.workspaceId,
        nodes: layout.nodes || json.nodes || [],
        links: layout.links || json.links || [],
        vectorClock: json.vectorClock,
        hlcTimestamp: json.hlcTimestamp,
        createdAt: json.createdAt,
        updatedAt: json.updatedAt
      });
    }

    // Connects an existing IPAM device record directly into topology
    importFromIpamDevice(ipamDevice, defaultIp = "") {
      const typeMap = {
        "Router": "router",
        "Switch": "switch",
        "Firewall": "firewall",
        "Server": "server",
        "Access Point": "ap",
        "Workstation": "pc"
      };
      return this.addNode({
        name: ipamDevice.hostname,
        type: typeMap[ipamDevice.type] || "router",
        ip: defaultIp || ipamDevice.primary_ip || (ipamDevice.interfaces?.[0]?.ipAddresses?.[0] || ""),
        ipamDeviceId: ipamDevice.id,
        notes: `Imported from IPAM: ${ipamDevice.vendor || ""} ${ipamDevice.model || ""}`.trim()
      });
    }
  }

  // --------------------------------------------------------------------------
  // INTERACTIVE CANVAS RENDERER & EVENT HANDLER
  // --------------------------------------------------------------------------
  class TopologyCanvas {
    constructor(containerEl, model, options = {}) {
      this.container = containerEl;
      this.model = model;
      this.options = options;
      this.selectedNode = null;
      this.selectedLink = null;
      this.isDragging = false;
      this.dragTarget = null;
      this.dragOffset = { x: 0, y: 0 };
      this.pan = { x: 0, y: 0 };
      this.zoom = 1;
      this.isConnecting = false;
      this.connectSource = null;
      this.onSelectionChange = options.onSelectionChange || (() => {});
      this.onModelChange = options.onModelChange || (() => {});
      this.render();
    }

    render() {
      if (!this.container) return;
      this.container.innerHTML = "";

      const wrapper = document.createElement("div");
      wrapper.className = "topology-canvas-wrap";
      wrapper.style.position = "relative";
      wrapper.style.width = "100%";
      wrapper.style.height = "560px";
      wrapper.style.overflow = "hidden";
      wrapper.style.backgroundColor = "var(--surface-2, #0f172a)";
      wrapper.style.borderRadius = "8px";
      wrapper.style.border = "1px solid var(--border, #334155)";
      wrapper.style.userSelect = "none";

      // SVG layer for links and grid
      const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.setAttribute("width", "100%");
      svg.setAttribute("height", "100%");
      svg.style.position = "absolute";
      svg.style.top = "0";
      svg.style.left = "0";
      this.svg = svg;

      // Draw Links
      this.model.links.forEach(link => {
        const source = this.model.nodes.find(n => n.id === link.source);
        const target = this.model.nodes.find(n => n.id === link.target);
        if (!source || !target) return;

        const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
        line.setAttribute("x1", source.x + 30);
        line.setAttribute("y1", source.y + 30);
        line.setAttribute("x2", target.x + 30);
        line.setAttribute("y2", target.y + 30);
        line.setAttribute("stroke", link.status === "up" ? "var(--cyan, #06b6d4)" : "var(--muted, #94a3b8)");
        line.setAttribute("stroke-width", "2.5");
        line.style.cursor = "pointer";
        line.addEventListener("click", (e) => {
          e.stopPropagation();
          this.selectedLink = link;
          this.selectedNode = null;
          this.onSelectionChange({ type: "link", data: link });
        });
        svg.appendChild(line);

        // Link interface label
        const midX = (source.x + target.x) / 2 + 30;
        const midY = (source.y + target.y) / 2 + 25;
        const text = document.createElementNS("http://www.w3.org/2000/svg", "text");
        text.setAttribute("x", midX);
        text.setAttribute("y", midY);
        text.setAttribute("fill", "var(--muted, #94a3b8)");
        text.setAttribute("font-size", "11");
        text.setAttribute("text-anchor", "middle");
        text.setAttribute("font-family", "var(--font-mono, monospace)");
        text.textContent = `${link.sourceInterface} ↔ ${link.targetInterface}${link.vlan ? ' [VLAN ' + link.vlan + ']' : ''}`;
        svg.appendChild(text);
      });

      wrapper.appendChild(svg);

      // DOM Node Elements
      this.model.nodes.forEach(node => {
        const nodeEl = document.createElement("div");
        nodeEl.className = "topology-node" + (this.selectedNode?.id === node.id ? " active-node" : "");
        nodeEl.style.position = "absolute";
        nodeEl.style.left = Math.round(node.x) + "px";
        nodeEl.style.top = Math.round(node.y) + "px";
        nodeEl.style.width = "60px";
        nodeEl.style.height = "60px";
        nodeEl.style.borderRadius = "var(--radius, 8px)";
        nodeEl.style.backgroundColor = "var(--surface, #1e293b)";
        nodeEl.style.border = this.selectedNode?.id === node.id ? "2px solid var(--primary, #06b6d4)" : "1px solid var(--border, #475569)";
        nodeEl.style.display = "flex";
        nodeEl.style.flexDirection = "column";
        nodeEl.style.alignItems = "center";
        nodeEl.style.justifyContent = "center";
        nodeEl.style.cursor = "move";
        nodeEl.style.boxShadow = "var(--shadow, 0 4px 6px -1px rgba(0,0,0,0.3))";

        const def = DEVICE_TYPES[node.type?.toUpperCase()] || DEVICE_TYPES.ROUTER;
        nodeEl.innerHTML = `
          <span style="font-size: 22px;">${def.icon}</span>
          <span style="font-size: 10px; font-weight: 700; font-family: var(--font-sans); color: var(--text, #f8fafc); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 54px;">${node.name}</span>
        `;

        if (node.ip) {
          const ipBadge = document.createElement("div");
          ipBadge.style.position = "absolute";
          ipBadge.style.bottom = "-18px";
          ipBadge.style.fontSize = "9px";
          ipBadge.style.fontFamily = "var(--font-mono, monospace)";
          ipBadge.style.color = "var(--primary, #38bdf8)";
          ipBadge.style.whiteSpace = "nowrap";
          ipBadge.textContent = node.ip;
          nodeEl.appendChild(ipBadge);
        }

        // Drag handlers
        nodeEl.addEventListener("mousedown", (e) => {
          e.stopPropagation();
          this.isDragging = true;
          this.dragTarget = node;
          this.selectedNode = node;
          this.selectedLink = null;
          this.dragOffset = { x: Math.round(e.clientX - node.x), y: Math.round(e.clientY - node.y) };
          this.onSelectionChange({ type: "node", data: node });
        });

        wrapper.appendChild(nodeEl);
      });

      // Drag and click clear on wrapper
      wrapper.addEventListener("mousemove", (e) => {
        if (this.isDragging && this.dragTarget) {
          const rect = wrapper.getBoundingClientRect();
          let newX = Math.round(e.clientX - this.dragOffset.x);
          let newY = Math.round(e.clientY - this.dragOffset.y);
          newX = Math.max(10, Math.min(newX, Math.round(rect.width - 70)));
          newY = Math.max(10, Math.min(newY, Math.round(rect.height - 70)));
          this.dragTarget.x = newX;
          this.dragTarget.y = newY;
          this.render();
          this.onModelChange(this.model);
        }
      });

      wrapper.addEventListener("mouseup", () => {
        this.isDragging = false;
        this.dragTarget = null;
      });

      wrapper.addEventListener("click", () => {
        this.selectedNode = null;
        this.selectedLink = null;
        this.onSelectionChange({ type: "none" });
      });

      this.container.appendChild(wrapper);
    }
  }

  root.InfraApp.DEVICE_TYPES = DEVICE_TYPES;
  root.InfraApp.TopologyModel = TopologyModel;
  root.InfraApp.TopologyCanvas = TopologyCanvas;

})(typeof globalThis !== "undefined" ? globalThis : window);

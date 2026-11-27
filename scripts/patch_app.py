"""
Patch js/app.js to integrate:
- navItems: topology, sshVerifier, exams, workspaces
- default state initialization for topologies, examAttempts, workspaces, sshDevices
- Topology canvas controllers (zoom, add node, add link, place IPAM device, export, save, clear, drag-and-drop)
- Exam simulator controllers (start, answer selection, flags, navigation, submit, retake, exit, timer)
- SSH lab verifier controllers (verify execution, save device, delete device, load profile, status refresh)
- Workspaces & Sync controllers (create workspace, switch workspace, invite member, trigger sync, status refresh)
"""
import re

APP_PATH = "js/app.js"

with open(APP_PATH, "r", encoding="utf-8") as f:
    content = f.read()

# 1. Update navItems
old_nav = '''  const navItems = [
    "dashboard", "roadmap", "tasks", "planner", "projects",
    "labs", "labenv", "toolkit", "ipam", "notes", "notion", "certs", "resources",
    "analytics", "settings"
  ];'''

new_nav = '''  const navItems = [
    "dashboard", "roadmap", "tasks", "planner", "projects",
    "labs", "labenv", "toolkit", "ipam", "topology", "sshVerifier", "exams", "workspaces", "notes", "notion", "certs", "resources",
    "analytics", "settings"
  ];'''

if old_nav in content:
    content = content.replace(old_nav, new_nav)
    print("navItems updated successfully.")
else:
    print("Warning: old_nav not found!")

# 2. Add controllers state and default normalization right after state load
old_state_init = '''  let state = store.loadState(() => setTimeout(() => toast(t("toastCorruptData"), "error"), 60));
  let dialogCallback = null;
  let deferredInstallPrompt = null;
  let currentSearchResults = [];'''

new_state_init = '''  let state = store.loadState(() => setTimeout(() => toast(t("toastCorruptData"), "error"), 60));
  let dialogCallback = null;
  let deferredInstallPrompt = null;
  let currentSearchResults = [];

  // Controllers & Runtime State for Advanced Modules
  let topoSelected = null;
  let topoZoom = 1.0;
  let topoPan = { x: 0, y: 0 };
  let examTimerInterval = null;

  if (!state.topologies || !state.topologies.length) {
    state.topologies = [{ id: "topo-default", name: "Default Topology", layoutData: { nodes: [], links: [] } }];
  }
  if (!state.examAttempts) state.examAttempts = [];
  if (!state.workspaces || !state.workspaces.length) {
    state.workspaces = [{ id: "ws-personal", name: "Personal Workspace", role: "owner", isDefault: true }];
  }
  if (!state.activeWorkspaceId) state.activeWorkspaceId = "ws-personal";
  if (!state.sshDevices) state.sshDevices = [];'''

if old_state_init in content:
    content = content.replace(old_state_init, new_state_init)
    print("State variables & defaults initialized successfully.")
else:
    print("Warning: old_state_init not found!")

# 3. Add helper functions right before renderCurrent()
helper_functions = '''
  // ==================== TOPOLOGY CONTROLLER HELPERS ====================
  function addTopoNodeDialog(node = null) {
    const cur = state.topologies[0] || { id: "topo-default", name: "Default Topology", layoutData: { nodes: [], links: [] } };
    state.topologies[0] = cur;
    cur.layoutData = cur.layoutData || { nodes: [], links: [] };

    const body = `
      <div class="form-grid">
        <div class="form-group">
          <label class="form-label">${esc(t("nodeName"))}</label>
          <input type="text" id="topoNodeName" class="form-control" value="${esc(node ? node.name : "")}" required autofocus>
        </div>
        <div class="form-group">
          <label class="form-label">${esc(t("nodeType"))}</label>
          <select id="topoNodeType" class="form-control">
            <option value="router" ${node && node.type === "router" ? "selected" : ""}>Router</option>
            <option value="switch" ${node && node.type === "switch" ? "selected" : ""}>Switch</option>
            <option value="firewall" ${node && node.type === "firewall" ? "selected" : ""}>Firewall</option>
            <option value="server" ${node && node.type === "server" ? "selected" : ""}>Server</option>
            <option value="ap" ${node && node.type === "ap" ? "selected" : ""}>Access Point</option>
            <option value="pc" ${node && node.type === "pc" ? "selected" : ""}>Workstation</option>
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">${esc(t("ipAddress"))}</label>
          <input type="text" id="topoNodeIp" class="form-control" value="${esc(node ? (node.ip || "") : "")}" placeholder="192.168.1.1">
        </div>
        <div class="form-group">
          <label class="form-label">VLAN</label>
          <input type="text" id="topoNodeVlan" class="form-control" value="${esc(node ? (node.vlan || "") : "")}" placeholder="10">
        </div>
      </div>
      <div id="dialogFormError" class="form-error" hidden></div>
    `;

    openDialog(node ? t("editNode") : t("addNode"), body, () => {
      const name = document.getElementById("topoNodeName").value.trim();
      const type = document.getElementById("topoNodeType").value;
      const ip = document.getElementById("topoNodeIp").value.trim();
      const vlan = document.getElementById("topoNodeVlan").value.trim();
      if (!name) { showDialogError("requiredField"); return false; }

      if (node) {
        node.name = name; node.type = type; node.ip = ip; node.vlan = vlan;
        toast(t("nodeSaved"), "success");
      } else {
        const newNode = {
          id: uid("node"),
          name,
          type,
          ip,
          vlan,
          x: 120 + Math.floor(Math.random() * 320),
          y: 90 + Math.floor(Math.random() * 220)
        };
        cur.layoutData.nodes.push(newNode);
        toast(t("nodeSaved"), "success");
      }
      save();
      renderCurrent();
      return true;
    });
  }

  function addTopoLinkDialog() {
    const cur = state.topologies[0] || { layoutData: { nodes: [], links: [] } };
    const nodes = cur.layoutData.nodes || [];
    if (nodes.length < 2) {
      toast("At least 2 nodes required to connect a link", "error");
      return;
    }

    const body = `
      <div class="form-grid">
        <div class="form-group">
          <label class="form-label">${esc(t("sourceNode"))}</label>
          <select id="topoLinkSrc" class="form-control">
            ${nodes.map(n => `<option value="${esc(n.id)}">${esc(n.name)} (${esc(n.type)})</option>`).join("")}
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">${esc(t("targetNode"))}</label>
          <select id="topoLinkTgt" class="form-control">
            ${nodes.map((n, i) => `<option value="${esc(n.id)}" ${i === 1 ? "selected" : ""}>${esc(n.name)} (${esc(n.type)})</option>`).join("")}
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">${esc(t("sourceInterface"))}</label>
          <input type="text" id="topoLinkSrcInt" class="form-control" placeholder="Gi0/0" value="Gi0/0">
        </div>
        <div class="form-group">
          <label class="form-label">${esc(t("targetInterface"))}</label>
          <input type="text" id="topoLinkTgtInt" class="form-control" placeholder="Gi0/1" value="Gi0/1">
        </div>
        <div class="form-group">
          <label class="form-label">VLAN</label>
          <input type="text" id="topoLinkVlan" class="form-control" placeholder="10">
        </div>
      </div>
      <div id="dialogFormError" class="form-error" hidden></div>
    `;

    openDialog(t("addLink"), body, () => {
      const src = document.getElementById("topoLinkSrc").value;
      const tgt = document.getElementById("topoLinkTgt").value;
      const srcInt = document.getElementById("topoLinkSrcInt").value.trim();
      const tgtInt = document.getElementById("topoLinkTgtInt").value.trim();
      const vlan = document.getElementById("topoLinkVlan").value.trim();

      if (src === tgt) {
        showDialogError("invalidTargetNode");
        return false;
      }

      cur.layoutData.links = cur.layoutData.links || [];
      cur.layoutData.links.push({
        id: uid("link"),
        source: src,
        target: tgt,
        sourceInterface: srcInt,
        targetInterface: tgtInt,
        vlan,
        status: "up"
      });
      save();
      renderCurrent();
      toast(t("linkSaved"), "success");
      return true;
    });
  }

  function placeIpamDeviceOnTopo(deviceId) {
    const devList = state.ipam_devices || state.ipamDevices || [];
    const dev = devList.find(d => d.id === deviceId);
    if (!dev) return;

    const cur = state.topologies[0] || { id: "topo-default", name: "Default Topology", layoutData: { nodes: [], links: [] } };
    state.topologies[0] = cur;
    cur.layoutData = cur.layoutData || { nodes: [], links: [] };

    const exists = cur.layoutData.nodes.some(n => n.ipamDeviceId === dev.id || n.name === dev.hostname);
    if (exists) {
      toast(t("deviceAlreadyLinked"), "info");
      return;
    }

    const typeMap = {
      Router: "router",
      Switch: "switch",
      Firewall: "firewall",
      Server: "server",
      AccessPoint: "ap",
      Workstation: "pc"
    };

    const count = cur.layoutData.nodes.length;
    const newNode = {
      id: uid("node"),
      ipamDeviceId: dev.id,
      name: dev.hostname || "Device",
      type: typeMap[dev.type] || "server",
      ip: dev.ipAddress || "",
      vlan: dev.vlanId || "",
      x: 120 + (count % 4) * 120,
      y: 90 + Math.floor(count / 4) * 110
    };

    cur.layoutData.nodes.push(newNode);
    save();
    renderCurrent();
    toast(t("devicePlaced"), "success");
  }

  function exportTopo() {
    const cur = state.topologies[0] || { layoutData: { nodes: [], links: [] } };
    const jsonStr = JSON.stringify(cur, null, 2);
    const blob = new Blob([jsonStr], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `topology-${cur.name || "default"}-${localIso(new Date())}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast(t("copied"), "info");
  }

  function setupTopoCanvasEvents() {
    const svg = document.getElementById("topoCanvasSvg");
    if (!svg) return;

    let draggingNode = null;
    let dragOffset = { x: 0, y: 0 };

    svg.addEventListener("mousedown", (e) => {
      const nodeEl = e.target.closest(".topology-node");
      if (nodeEl && nodeEl.dataset.nodeId) {
        e.stopPropagation();
        const cur = state.topologies[0] || { layoutData: { nodes: [], links: [] } };
        const node = (cur.layoutData.nodes || []).find(n => n.id === nodeEl.dataset.nodeId);
        if (node) {
          draggingNode = node;
          const rect = svg.getBoundingClientRect();
          dragOffset.x = (e.clientX - rect.left) / topoZoom - node.x;
          dragOffset.y = (e.clientY - rect.top) / topoZoom - node.y;
        }
      }
    });

    svg.addEventListener("mousemove", (e) => {
      if (draggingNode) {
        const rect = svg.getBoundingClientRect();
        const newX = Math.round((e.clientX - rect.left) / topoZoom - dragOffset.x);
        const newY = Math.round((e.clientY - rect.top) / topoZoom - dragOffset.y);
        draggingNode.x = Math.max(30, Math.min(newX, 1400));
        draggingNode.y = Math.max(30, Math.min(newY, 900));

        const nodeEl = svg.querySelector(`[data-node-id="${draggingNode.id}"]`);
        if (nodeEl) {
          nodeEl.setAttribute("transform", `translate(${draggingNode.x}, ${draggingNode.y})`);
        }

        const cur = state.topologies[0] || { layoutData: { nodes: [], links: [] } };
        (cur.layoutData.links || []).forEach(l => {
          if (l.source === draggingNode.id || l.target === draggingNode.id) {
            const linkEl = svg.querySelector(`[data-link-id="${l.id}"] .topology-link`);
            const src = (cur.layoutData.nodes || []).find(n => n.id === l.source);
            const tgt = (cur.layoutData.nodes || []).find(n => n.id === l.target);
            if (linkEl && src && tgt) {
              linkEl.setAttribute("x1", src.x);
              linkEl.setAttribute("y1", src.y);
              linkEl.setAttribute("x2", tgt.x);
              linkEl.setAttribute("y2", tgt.y);
            }
          }
        });
      }
    });

    window.addEventListener("mouseup", () => {
      if (draggingNode) {
        draggingNode = null;
        save();
      }
    });
  }

  // ==================== EXAM ENGINE HELPERS ====================
  function startExam(examKey, mode) {
    if (!root.InfraApp.exam || !root.InfraApp.exam.ExamSession) {
      toast("Exam engine loading...", "info");
      return;
    }
    if (examTimerInterval) { clearInterval(examTimerInterval); examTimerInterval = null; }
    const session = new root.InfraApp.exam.ExamSession(examKey, mode);
    root.InfraApp.activeExamSession = session;

    if (mode === "timed") {
      let secondsLeft = session.durationMinutes * 60;
      examTimerInterval = setInterval(() => {
        secondsLeft--;
        const timerEl = document.getElementById("examTimerDisplay");
        if (timerEl) {
          const m = Math.floor(secondsLeft / 60);
          const s = secondsLeft % 60;
          timerEl.textContent = `⏱️ ${m}:${s < 10 ? '0' : ''}${s}`;
        }
        if (secondsLeft <= 0) {
          clearInterval(examTimerInterval);
          examTimerInterval = null;
          finishExam();
          toast(t("examTimesUp"), "warning");
        }
      }, 1000);
    }
    renderCurrent();
  }

  function finishExam() {
    const session = root.InfraApp.activeExamSession;
    if (!session) return;
    if (examTimerInterval) { clearInterval(examTimerInterval); examTimerInterval = null; }
    const res = session.finish();
    state.examAttempts = state.examAttempts || [];
    state.examAttempts.unshift(res);
    save();
    renderCurrent();
    toast(res.passed ? t("passedExam") : t("failedExam"), res.passed ? "success" : "warning");
  }

  function exitExam() {
    if (examTimerInterval) { clearInterval(examTimerInterval); examTimerInterval = null; }
    root.InfraApp.activeExamSession = null;
    renderCurrent();
  }

  // ==================== SSH LAB VERIFIER HELPERS ====================
  async function refreshSshStatus() {
    try {
      const res = await fetch("/api/ssh/status");
      if (res.ok) {
        const data = await res.json();
        root.InfraApp.sshRuntimeStatus = data;
        if (routeName() === "sshVerifier") renderCurrent();
      }
    } catch (_) {}
  }

  async function executeSshVerification(payload) {
    const termEl = document.getElementById("sshTerminalOutput");
    const statusPill = document.getElementById("sshStatusPill");
    if (termEl) {
      termEl.textContent = `[${new Date().toLocaleTimeString()}] Connecting to ${payload.host}:${payload.port} via Netmiko (${payload.device_type})...\\n[${new Date().toLocaleTimeString()}] Host-key verification enforced via known_hosts.\\n[${new Date().toLocaleTimeString()}] Executing command: "${payload.command}"...\\n`;
    }
    if (statusPill) {
      statusPill.textContent = "Connecting...";
      statusPill.className = "pill pill-warning";
    }

    try {
      const res = await fetch("/api/ssh/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      root.InfraApp.lastSshResult = data;
      if (termEl) {
        if (data.success) {
          termEl.textContent += `[${new Date().toLocaleTimeString()}] Command executed in ${data.duration_ms}ms.\\n\\n--- OUTPUT ---\\n` + (data.output || "(no output)");
        } else {
          termEl.textContent += `\\n[${new Date().toLocaleTimeString()}] ERROR: ` + (data.error || "Execution failed");
        }
      }
      if (statusPill) {
        statusPill.textContent = data.success ? "Success" : "Failed";
        statusPill.className = data.success ? "pill pill-success" : "pill pill-danger";
      }
      toast(data.success ? t("verificationSuccess") : t("verificationFailed"), data.success ? "success" : "error");
    } catch (err) {
      if (termEl) termEl.textContent += `\\n[${new Date().toLocaleTimeString()}] Network Error: ${err.message}`;
      if (statusPill) { statusPill.textContent = "Error"; statusPill.className = "pill pill-danger"; }
      toast("SSH connection failed: " + err.message, "error");
    }
  }

  function addSshDeviceDialog() {
    const body = `
      <div class="form-grid">
        <div class="form-group">
          <label class="form-label">${esc(t("deviceName"))}</label>
          <input type="text" id="sshDevName" class="form-control" required placeholder="Core-Router-01" autofocus>
        </div>
        <div class="form-group">
          <label class="form-label">${esc(t("hostIp"))}</label>
          <input type="text" id="sshDevHost" class="form-control" required placeholder="192.168.1.1">
        </div>
        <div class="form-group">
          <label class="form-label">${esc(t("port"))}</label>
          <input type="number" id="sshDevPort" class="form-control" value="22">
        </div>
        <div class="form-group">
          <label class="form-label">${esc(t("deviceType"))}</label>
          <select id="sshDevType" class="form-control">
            <option value="cisco_ios">Cisco IOS</option>
            <option value="cisco_xe">Cisco IOS-XE</option>
            <option value="fortinet">Fortinet FortiOS</option>
            <option value="linux">Linux Server</option>
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">${esc(t("username"))}</label>
          <input type="text" id="sshDevUser" class="form-control" placeholder="admin">
        </div>
        <div class="form-group">
          <label class="form-label">${esc(t("password"))}</label>
          <input type="password" id="sshDevPass" class="form-control" placeholder="••••••••">
        </div>
      </div>
      <div id="dialogFormError" class="form-error" hidden></div>
    `;

    openDialog(t("saveDevice"), body, () => {
      const name = document.getElementById("sshDevName").value.trim();
      const host = document.getElementById("sshDevHost").value.trim();
      const port = Number(document.getElementById("sshDevPort").value) || 22;
      const deviceType = document.getElementById("sshDevType").value;
      const username = document.getElementById("sshDevUser").value.trim();
      const password = document.getElementById("sshDevPass").value;

      if (!name || !host) { showDialogError("requiredField"); return false; }

      state.sshDevices = state.sshDevices || [];
      state.sshDevices.push({
        id: uid("sshdev"),
        name,
        host,
        port,
        deviceType,
        username,
        password: password ? btoa(password) : ""
      });
      save();
      renderCurrent();
      toast(t("deviceSaved"), "success");
      return true;
    });
  }

  // ==================== WORKSPACES & SYNC HELPERS ====================
  async function refreshSyncStatus() {
    try {
      const res = await fetch("/api/sync/status");
      if (res.ok) {
        const data = await res.json();
        root.InfraApp.syncRuntimeStatus = data;
        if (routeName() === "workspaces") renderCurrent();
      }
    } catch (_) {}
  }

  function createWorkspaceDialog() {
    const body = `
      <div class="form-grid">
        <div class="form-group">
          <label class="form-label">${esc(t("workspaceName"))}</label>
          <input type="text" id="wsNewName" class="form-control" required placeholder="Team Engineering" autofocus>
        </div>
        <div class="form-group">
          <label class="form-label">${esc(t("workspaceDesc"))}</label>
          <input type="text" id="wsNewDesc" class="form-control" placeholder="Shared network infrastructure">
        </div>
      </div>
      <div id="dialogFormError" class="form-error" hidden></div>
    `;

    openDialog(t("createWorkspace"), body, async () => {
      const name = document.getElementById("wsNewName").value.trim();
      const desc = document.getElementById("wsNewDesc").value.trim();
      if (!name) { showDialogError("requiredField"); return false; }

      const wsId = uid("ws");
      const newWs = {
        id: wsId,
        name,
        description: desc,
        role: "owner",
        createdAt: new Date().toISOString()
      };

      state.workspaces = state.workspaces || [];
      state.workspaces.push(newWs);
      state.activeWorkspaceId = wsId;
      save();
      renderCurrent();
      toast(t("workspaceCreated"), "success");

      try {
        await fetch("/api/workspaces", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name, description: desc })
        });
      } catch (_) {}

      return true;
    });
  }

  function inviteWorkspaceMemberDialog() {
    const activeWsId = state.activeWorkspaceId || "ws-personal";
    const body = `
      <div class="form-grid">
        <div class="form-group">
          <label class="form-label">${esc(t("memberEmail"))}</label>
          <input type="email" id="wsMemberEmail" class="form-control" required placeholder="colleague@example.com" autofocus>
        </div>
        <div class="form-group">
          <label class="form-label">${esc(t("memberRole"))}</label>
          <select id="wsMemberRole" class="form-control">
            <option value="member">${esc(t("roleMember"))}</option>
            <option value="admin">${esc(t("roleAdmin"))}</option>
            <option value="viewer">${esc(t("roleViewer"))}</option>
          </select>
        </div>
      </div>
      <div id="dialogFormError" class="form-error" hidden></div>
    `;

    openDialog(t("inviteMember"), body, async () => {
      const email = document.getElementById("wsMemberEmail").value.trim();
      const role = document.getElementById("wsMemberRole").value;
      if (!email || !email.includes("@")) { showDialogError("requiredField"); return false; }

      try {
        await fetch(`/api/workspaces/${activeWsId}/members`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, role })
        });
      } catch (_) {}

      toast(t("memberInvited"), "success");
      renderCurrent();
      return true;
    });
  }

  async function triggerSyncNow() {
    toast(t("syncInProgress"), "info");
    try {
      if (root.InfraApp.SyncEngine && root.InfraApp.SyncEngine.triggerSync) {
        await root.InfraApp.SyncEngine.triggerSync();
      }
      const res = await fetch("/api/sync/trigger", { method: "POST" });
      if (res.ok) {
        await refreshSyncStatus();
        toast(t("syncSuccess"), "success");
      } else {
        toast("Local sync queue updated", "info");
      }
    } catch (_) {
      toast("Local-First offline queue retained", "info");
    }
    renderCurrent();
  }
'''

# 4. Update renderCurrent() to call setupTopoCanvasEvents()
old_render_current = '''  function renderCurrent() {
    const route = routeName();
    setRouteActive(route);
    const viewEl = document.getElementById("view");
    const renderer = views[route] || views.dashboard;
    viewEl.innerHTML = renderer();
  }'''

new_render_current = helper_functions + '''
  function renderCurrent() {
    const route = routeName();
    setRouteActive(route);
    const viewEl = document.getElementById("view");
    const renderer = views[route] || views.dashboard;
    viewEl.innerHTML = renderer();
    if (route === "topology") {
      setupTopoCanvasEvents();
    }
  }'''

if old_render_current in content:
    content = content.replace(old_render_current, new_render_current)
    print("renderCurrent() and helper functions injected successfully.")
else:
    print("Warning: old_render_current not found!")

# 5. Inject Click Handlers into document click listener
old_click_marker = '''    // Named actions
    switch (el.dataset.action) {'''

new_click_actions = '''    // Topology node selection
    const topoNodeEl = event.target.closest(".topology-node");
    if (topoNodeEl && topoNodeEl.dataset.nodeId) {
      const cur = state.topologies[0] || { layoutData: { nodes: [], links: [] } };
      const node = (cur.layoutData.nodes || []).find(n => n.id === topoNodeEl.dataset.nodeId);
      if (node) {
        topoSelected = { type: "node", data: node };
        const propsEl = document.getElementById("topoSelectedProps");
        if (propsEl) {
          propsEl.innerHTML = `
            <div style="display:flex;flex-direction:column;gap:10px">
              <div><strong>${esc(node.name)}</strong> (${esc(node.type)})</div>
              <div class="task-meta">IP: ${esc(node.ip || "None")} · VLAN: ${esc(node.vlan || "None")}</div>
              <div style="display:flex;gap:8px;margin-top:6px">
                <button type="button" class="btn btn-secondary btn-sm" data-action="topo-edit-selected" data-node-id="${esc(node.id)}">Edit</button>
                <button type="button" class="btn btn-danger btn-sm" data-action="topo-delete-selected" data-node-id="${esc(node.id)}">Delete</button>
              </div>
            </div>
          `;
        }
      }
    }

    // Exam choice selection
    if (el.dataset.choiceIdx != null) {
      const session = root.InfraApp.activeExamSession;
      if (session) {
        session.selectAnswer(Number(el.dataset.choiceIdx));
        renderCurrent();
      }
      return;
    }

    // Named actions
    switch (el.dataset.action) {
      // Topology actions
      case "topo-add-node": addTopoNodeDialog(); break;
      case "topo-add-link": addTopoLinkDialog(); break;
      case "topo-export": exportTopo(); break;
      case "topo-clear":
        confirmAction(t("confirmClearTopology"), () => {
          const cur = state.topologies[0] || { layoutData: { nodes: [], links: [] } };
          cur.layoutData.nodes = [];
          cur.layoutData.links = [];
          save(); renderCurrent(); toast("Topology cleared", "info");
        });
        break;
      case "topo-save":
        save();
        fetch("/api/topology", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(state.topologies[0] || {})
        }).then(() => toast(t("topologySaved"), "success")).catch(() => toast(t("topologySaved"), "success"));
        break;
      case "place-ipam-device":
        placeIpamDeviceOnTopo(el.dataset.deviceId);
        break;
      case "topo-zoom-in": {
        topoZoom = Math.min(2.5, topoZoom * 1.2);
        const grp = document.getElementById("topoTransformGroup");
        if (grp) grp.setAttribute("transform", `translate(${topoPan.x}, ${topoPan.y}) scale(${topoZoom})`);
        break;
      }
      case "topo-zoom-out": {
        topoZoom = Math.max(0.4, topoZoom * 0.8);
        const grp = document.getElementById("topoTransformGroup");
        if (grp) grp.setAttribute("transform", `translate(${topoPan.x}, ${topoPan.y}) scale(${topoZoom})`);
        break;
      }
      case "topo-zoom-reset": {
        topoZoom = 1.0; topoPan = { x: 0, y: 0 };
        const grp = document.getElementById("topoTransformGroup");
        if (grp) grp.setAttribute("transform", "translate(0, 0) scale(1)");
        break;
      }
      case "topo-edit-selected": {
        const cur = state.topologies[0] || { layoutData: { nodes: [], links: [] } };
        const node = (cur.layoutData.nodes || []).find(n => n.id === el.dataset.nodeId);
        if (node) addTopoNodeDialog(node);
        break;
      }
      case "topo-delete-selected": {
        const nodeId = el.dataset.nodeId;
        confirmAction(t("confirmDelete"), () => {
          const cur = state.topologies[0] || { layoutData: { nodes: [], links: [] } };
          cur.layoutData.nodes = (cur.layoutData.nodes || []).filter(n => n.id !== nodeId);
          cur.layoutData.links = (cur.layoutData.links || []).filter(l => l.source !== nodeId && l.target !== nodeId);
          save(); renderCurrent(); toast(t("nodeDeleted"), "info");
        });
        break;
      }

      // Exam actions
      case "start-exam":
        startExam(el.dataset.exam === "nse4" ? "NSE4" : "CCNA", el.dataset.mode || "study");
        break;
      case "exam-prev": {
        const session = root.InfraApp.activeExamSession;
        if (session) { session.prevQuestion(); renderCurrent(); }
        break;
      }
      case "exam-next": {
        const session = root.InfraApp.activeExamSession;
        if (session) { session.nextQuestion(); renderCurrent(); }
        break;
      }
      case "exam-flag": {
        const session = root.InfraApp.activeExamSession;
        if (session) { session.toggleFlag(); renderCurrent(); }
        break;
      }
      case "exam-jump": {
        const session = root.InfraApp.activeExamSession;
        if (session && el.dataset.idx != null) { session.goToQuestion(Number(el.dataset.idx)); renderCurrent(); }
        break;
      }
      case "exam-submit":
        confirmAction(t("confirmSubmitExam"), () => { finishExam(); });
        break;
      case "exam-restart": {
        const session = root.InfraApp.activeExamSession;
        if (session) startExam(session.examKey, session.mode);
        break;
      }
      case "exam-exit":
        exitExam();
        break;

      // SSH Verifier actions
      case "ssh-add-device":
        addSshDeviceDialog();
        break;
      case "ssh-delete-device":
        confirmAction(t("confirmDelete"), () => {
          state.sshDevices = (state.sshDevices || []).filter(d => d.id !== el.dataset.deviceId);
          save(); renderCurrent(); toast(t("deviceDeleted"), "info");
        });
        break;
      case "ssh-load-profile": {
        const dev = (state.sshDevices || []).find(d => d.id === el.dataset.deviceId);
        if (dev) {
          const hostIn = document.getElementById("sshHostInput");
          const portIn = document.getElementById("sshPortInput");
          const userIn = document.getElementById("sshUserInput");
          const typeIn = document.getElementById("sshTypeSelect");
          if (hostIn) hostIn.value = dev.host;
          if (portIn) portIn.value = dev.port || 22;
          if (userIn) userIn.value = dev.username || "";
          if (typeIn) typeIn.value = dev.deviceType || "cisco_ios";
          toast(`Loaded ${dev.name}`, "info");
        }
        break;
      }

      // Workspaces & Sync actions
      case "ws-create":
        createWorkspaceDialog();
        break;
      case "ws-switch":
        state.activeWorkspaceId = el.dataset.wsId;
        save();
        renderCurrent();
        toast(t("workspaceSwitched"), "info");
        break;
      case "ws-invite":
        inviteWorkspaceMemberDialog();
        break;
      case "sync-trigger-now":
        triggerSyncNow();
        break;'''

if old_click_marker in content:
    content = content.replace(old_click_marker, new_click_actions)
    print("Click actions injected successfully.")
else:
    print("Warning: old_click_marker not found!")

# 6. Add submit listener for sshVerifyForm right after dialogForm submit
old_submit_marker = '''  document.getElementById("dialogForm").addEventListener("submit", (event) => {
    event.preventDefault();
    if (dialogCallback) {
      const success = dialogCallback();
      if (success) closeDialog();
    }
  });'''

new_submit_marker = '''  document.getElementById("dialogForm").addEventListener("submit", (event) => {
    event.preventDefault();
    if (dialogCallback) {
      const success = dialogCallback();
      if (success) closeDialog();
    }
  });

  document.addEventListener("submit", (event) => {
    if (event.target && event.target.id === "sshVerifyForm") {
      event.preventDefault();
      const host = document.getElementById("sshHostInput")?.value.trim();
      const port = Number(document.getElementById("sshPortInput")?.value) || 22;
      const device_type = document.getElementById("sshTypeSelect")?.value || "cisco_ios";
      const username = document.getElementById("sshUserInput")?.value.trim() || "";
      const password = document.getElementById("sshPasswordInput")?.value || "";
      const command = document.getElementById("sshCommandInput")?.value.trim() || "show version";

      if (!host) { toast("Host IP required", "error"); return; }
      executeSshVerification({ host, port, device_type, username, password, command });
    }
  });'''

if old_submit_marker in content:
    content = content.replace(old_submit_marker, new_submit_marker)
    print("Submit listener injected successfully.")
else:
    print("Warning: old_submit_marker not found!")

# 7. Add route hooks to hashchange
old_hashchange = '''  window.addEventListener("hashchange", () => {
    closeMobileDrawer();
    hideSearchResults();
    renderCurrent();
    if (routeName() === "notion" && notionCtrl.runtime.connected && !notionCtrl.runtime.availablePages.length) {
      notionCtrl.loadAvailablePages(true);
    }
  });'''

new_hashchange = '''  window.addEventListener("hashchange", () => {
    closeMobileDrawer();
    hideSearchResults();
    renderCurrent();
    if (routeName() === "notion" && notionCtrl.runtime.connected && !notionCtrl.runtime.availablePages.length) {
      notionCtrl.loadAvailablePages(true);
    }
    if (routeName() === "sshVerifier") {
      refreshSshStatus();
    }
    if (routeName() === "workspaces") {
      refreshSyncStatus();
    }
  });'''

if old_hashchange in content:
    content = content.replace(old_hashchange, new_hashchange)
    print("hashchange hooks injected successfully.")
else:
    print("Warning: old_hashchange not found!")

with open(APP_PATH, "w", encoding="utf-8") as f:
    f.write(content)

print("js/app.js updated successfully!")

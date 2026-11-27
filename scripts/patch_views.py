import sys
from pathlib import Path

views_file = Path('F:/Infrastructure-Roadmap/js/views.js')
text = views_file.read_text(encoding='utf-8')

new_views_code = '''
    // ==================== TOPOLOGY CANVAS ====================
    function topology() {
      const state = ctx.getState();
      const topos = state.topologies || [];
      const currentTopo = topos[0] || {
        id: "topo-default",
        name: "Default Topology",
        layoutData: { nodes: [], links: [] }
      };
      const nodes = (currentTopo.layoutData && currentTopo.layoutData.nodes) || [];
      const links = (currentTopo.layoutData && currentTopo.layoutData.links) || [];
      const ipamDevices = state.ipamDevices || [];

      return `
        <div class="page-header">
          <div>
            <h1>${esc(ctx.t("topologyTitle"))}</h1>
            <p>${esc(ctx.t("topologySub"))}</p>
          </div>
          <div class="header-actions">
            <button type="button" class="btn btn-secondary" data-action="topo-import-ipam">${esc(ctx.t("ipamLinkDevice"))}</button>
            <button type="button" class="btn btn-secondary" data-action="topo-export">${esc(ctx.t("exportTopology"))}</button>
            <button type="button" class="btn btn-primary" data-action="topo-add-node">+ ${esc(ctx.t("addNode"))}</button>
          </div>
        </div>

        <div class="topology-toolbar">
          <div style="display:flex;align-items:center;gap:8px">
            <button type="button" class="btn btn-secondary btn-sm" data-action="topo-zoom-in">${esc(ctx.t("zoomIn"))} +</button>
            <button type="button" class="btn btn-secondary btn-sm" data-action="topo-zoom-out">${esc(ctx.t("zoomOut"))} -</button>
            <button type="button" class="btn btn-secondary btn-sm" data-action="topo-zoom-reset">${esc(ctx.t("resetZoom"))}</button>
            <button type="button" class="btn btn-secondary btn-sm" data-action="topo-add-link">+ ${esc(ctx.t("addLink"))}</button>
          </div>
          <div style="display:flex;align-items:center;gap:10px">
            <span class="task-meta">${nodes.length} devices · ${links.length} links</span>
            <button type="button" class="btn btn-primary btn-sm" data-action="topo-save">${esc(ctx.t("saveTopology"))}</button>
            <button type="button" class="btn btn-danger btn-sm" data-action="topo-clear">${esc(ctx.t("clearTopology"))}</button>
          </div>
        </div>

        <div class="topology-workspace-wrapper" style="margin-top:14px">
          <div class="topology-canvas-wrap" id="topoCanvasWrap">
            <svg id="topoCanvasSvg" class="topology-canvas-svg">
              <defs>
                <pattern id="topoGrid" width="40" height="40" patternUnits="userSpaceOnUse">
                  <path d="M 40 0 L 0 0 0 40" fill="none" stroke="var(--border)" stroke-width="0.7" opacity="0.6"/>
                </pattern>
              </defs>
              <rect width="100%" height="100%" fill="url(#topoGrid)" />
              <g id="topoTransformGroup" transform="translate(0, 0) scale(1)">
                <g id="topoLinksGroup">
                  ${links.map(l => {
                    const src = nodes.find(n => n.id === l.source);
                    const tgt = nodes.find(n => n.id === l.target);
                    if (!src || !tgt) return "";
                    const midX = (src.x + tgt.x) / 2;
                    const midY = (src.y + tgt.y) / 2;
                    return `
                      <g class="topology-link-wrap" data-link-id="${esc(l.id)}">
                        <line class="topology-link" x1="${src.x}" y1="${src.y}" x2="${tgt.x}" y2="${tgt.y}" />
                        ${l.vlan ? `
                          <rect x="${midX - 35}" y="${midY - 10}" width="70" height="20" rx="4" fill="var(--surface)" stroke="var(--border)" stroke-width="1"/>
                          <text x="${midX}" y="${midY + 4}" text-anchor="middle" font-size="10" font-weight="600" fill="var(--text)">${esc(l.vlan)}</text>
                        ` : ""}
                        ${l.sourceInterface ? `
                          <text x="${src.x + (tgt.x - src.x) * 0.2}" y="${src.y + (tgt.y - src.y) * 0.2}" font-size="9" font-family="monospace" fill="var(--muted)">${esc(l.sourceInterface)}</text>
                        ` : ""}
                        ${l.targetInterface ? `
                          <text x="${src.x + (tgt.x - src.x) * 0.8}" y="${src.y + (tgt.y - src.y) * 0.8}" font-size="9" font-family="monospace" fill="var(--muted)">${esc(l.targetInterface)}</text>
                        ` : ""}
                      </g>`;
                  }).join("")}
                </g>
                <g id="topoNodesGroup">
                  ${nodes.map(n => {
                    const typeIcon = n.type === "router" ? "🌐" : n.type === "switch" ? "🔀" : n.type === "firewall" ? "🛡️" : n.type === "server" ? "🖥️" : n.type === "ap" ? "📡" : "💻";
                    const color = n.type === "router" ? "#0284c7" : n.type === "switch" ? "#0d9488" : n.type === "firewall" ? "#dc2626" : n.type === "server" ? "#7c3aed" : "#475569";
                    return `
                      <g class="topology-node" data-node-id="${esc(n.id)}" transform="translate(${n.x}, ${n.y})">
                        <circle r="26" fill="var(--surface)" stroke="${color}" stroke-width="2.5" />
                        <text y="6" text-anchor="middle" font-size="18">${typeIcon}</text>
                        <text y="42" text-anchor="middle" font-size="12" font-weight="700" fill="var(--text)">${esc(n.name)}</text>
                        <text y="56" text-anchor="middle" font-size="10" font-family="monospace" fill="var(--muted)">${esc(n.ip || "")}</text>
                      </g>`;
                  }).join("")}
                </g>
              </g>
            </svg>
          </div>

          <div class="topology-side-panel">
            <div class="card">
              <div class="card-header">
                <h2>${esc(ctx.t("nodeProperties"))}</h2>
              </div>
              <div class="card-body" id="topoSelectedProps">
                <p class="task-meta" style="text-align:center;padding:24px 0">Click on any device or link to view and edit its network properties, interfaces, and IPAM bindings.</p>
              </div>
            </div>

            <div class="card" style="margin-top:14px">
              <div class="card-header">
                <h2>${esc(ctx.t("ipamLinkDevice"))}</h2>
              </div>
              <div class="card-body">
                <p class="task-meta" style="margin-bottom:10px">Drag or click to place IPAM devices on your topology canvas:</p>
                <div style="display:flex;flex-direction:column;gap:6px;max-height:220px;overflow-y:auto">
                  ${ipamDevices.length ? ipamDevices.map(d => `
                    <div class="task-row" style="padding:8px 10px;cursor:pointer" data-action="place-ipam-device" data-device-id="${esc(d.id)}">
                      <div style="font-size:16px">${d.type === "Router" ? "🌐" : d.type === "Switch" ? "🔀" : d.type === "Firewall" ? "🛡️" : "🖥️"}</div>
                      <div style="flex:1">
                        <div style="font-weight:600;font-size:12px">${esc(d.hostname)}</div>
                        <div class="task-meta" style="font-size:10px">${esc(d.vendor || "")} ${esc(d.model || "")} · ${esc(d.type)}</div>
                      </div>
                      <button type="button" class="btn btn-secondary btn-sm" style="font-size:11px" data-action="place-ipam-device" data-device-id="${esc(d.id)}">+</button>
                    </div>
                  `).join("") : `<p class="task-meta">No IPAM devices yet. Create devices in the IPAM tab first.</p>`}
                </div>
              </div>
            </div>
          </div>
        </div>
      `;
    }

    // ==================== CERTIFICATION EXAM SIMULATOR ====================
    function exams() {
      const state = ctx.getState();
      const attempts = state.examAttempts || [];
      const session = root.InfraApp.activeExamSession;

      if (session) {
        if (session.finished) {
          // Render Scorecard
          const res = session.result;
          return `
            <div class="page-header">
              <div>
                <h1>${esc(ctx.t("examResults"))}</h1>
                <p>${esc(session.config.titleEn)} (${session.mode === "timed" ? esc(ctx.t("timedExam")) : esc(ctx.t("studyMode"))})</p>
              </div>
              <div class="header-actions">
                <button type="button" class="btn btn-primary" data-action="exam-restart">${esc(ctx.t("retakeExam"))}</button>
                <button type="button" class="btn btn-secondary" data-action="exam-exit">Back to Overview</button>
              </div>
            </div>

            <div class="card ${res.passed ? "banner-success" : "banner-danger"}" style="padding:24px;margin-bottom:16px;text-align:center">
              <h2 style="font-size:28px;margin-bottom:8px">${res.passed ? "🎉 " + esc(ctx.t("passedExam")) : "⚠️ " + esc(ctx.t("failedExam"))}</h2>
              <div style="font-size:42px;font-weight:800;color:${res.passed ? "var(--success)" : "var(--danger)"}">${res.score}%</div>
              <p class="task-meta">${esc(ctx.t("passingThreshold"))}: ${res.passingThreshold}% · ${res.correctCount} / ${res.totalQuestions} Questions Correct</p>
            </div>

            <div class="card" style="margin-bottom:16px">
              <div class="card-header"><h2>${esc(ctx.t("domainBreakdown"))}</h2></div>
              <div class="card-body">
                <div style="display:flex;flex-direction:column;gap:12px">
                  ${Object.entries(res.domainBreakdown || {}).map(([dom, d]) => `
                    <div>
                      <div style="display:flex;justify-content:space-between;margin-bottom:4px;font-size:13px;font-weight:600">
                        <span>${esc(dom)}</span>
                        <span>${d.correct} / ${d.total} (${d.percentage}%)</span>
                      </div>
                      <div class="progress-bar-wrap" style="height:8px;background:var(--surface-3);border-radius:4px;overflow:hidden">
                        <div style="height:100%;width:${d.percentage}%;background:${d.percentage >= 80 ? "var(--success)" : d.percentage >= 60 ? "var(--warning)" : "var(--danger)"}"></div>
                      </div>
                    </div>
                  `).join("")}
                </div>
              </div>
            </div>

            <div class="card">
              <div class="card-header"><h2>Question Review</h2></div>
              <div class="card-body">
                <div style="display:flex;flex-direction:column;gap:16px">
                  ${session.questions.map((q, idx) => {
                    const ans = session.answers[idx];
                    const isCorrect = ans && (Array.isArray(ans) ? ans.sort().join(",") === q.correctAnswer.sort().join(",") : ans === q.correctAnswer);
                    const lang = state.settings.language === "ar" ? "ar" : "en";
                    const prompt = lang === "ar" && q.promptAr ? q.promptAr : q.promptEn;
                    const explanation = lang === "ar" && q.explanationAr ? q.explanationAr : q.explanationEn;
                    return `
                      <div class="card" style="padding:16px;background:var(--surface-2);border-left:4px solid ${isCorrect ? "var(--success)" : "var(--danger)"}">
                        <div style="display:flex;justify-content:space-between;margin-bottom:8px">
                          <strong>Q${idx + 1}. ${esc(q.domain)}</strong>
                          <span class="pill ${isCorrect ? "pill-success" : "pill-danger"}">${isCorrect ? "Correct" : "Incorrect"}</span>
                        </div>
                        <p style="font-weight:600;margin-bottom:12px">${esc(prompt)}</p>
                        <div class="exam-explanation-box">
                          <strong>${esc(ctx.t("explanation"))}:</strong>
                          <p style="margin-top:6px;font-size:13px;line-height:1.5">${esc(explanation)}</p>
                        </div>
                      </div>
                    `;
                  }).join("")}
                </div>
              </div>
            </div>
          `;
        }

        // Active Session Screen
        const currentQ = session.getCurrentQuestion();
        const currentIdx = session.currentIndex;
        const total = session.totalQuestions;
        const lang = state.settings.language === "ar" ? "ar" : "en";
        const prompt = lang === "ar" && currentQ.promptAr ? currentQ.promptAr : currentQ.promptEn;
        const explanation = lang === "ar" && currentQ.explanationAr ? currentQ.explanationAr : currentQ.explanationEn;
        const options = (lang === "ar" && currentQ.optionsAr) ? currentQ.optionsAr : currentQ.optionsEn;
        const selectedOption = session.answers[currentIdx];
        const isFlagged = session.flagged.has(currentIdx);

        return `
          <div class="page-header">
            <div>
              <h1>${esc(session.config.titleEn)}</h1>
              <p>${session.mode === "timed" ? esc(ctx.t("timedExam")) : esc(ctx.t("studyMode"))} · ${esc(ctx.t("questionNum", { current: currentIdx + 1, total: total }))}</p>
            </div>
            <div class="header-actions">
              ${session.mode === "timed" ? `
                <div class="exam-timer-pill" id="examTimerDisplay">⏱ 00:00</div>
              ` : ""}
              <button type="button" class="btn ${isFlagged ? "btn-warning" : "btn-secondary"}" data-action="exam-toggle-flag">
                ${isFlagged ? "★ " + esc(ctx.t("unflagQuestion")) : "☆ " + esc(ctx.t("flagQuestion"))}
              </button>
              <button type="button" class="btn btn-danger" data-action="exam-finish">${esc(ctx.t("submitExam"))}</button>
            </div>
          </div>

          <div class="exam-layout">
            <div class="exam-question-card">
              <div style="display:flex;justify-content:space-between;align-items:center">
                <span class="pill pill-primary">${esc(currentQ.domain)}</span>
                <span class="task-meta">Question ${currentIdx + 1} of ${total}</span>
              </div>
              <h2 style="font-size:18px;line-height:1.5">${esc(prompt)}</h2>

              <div style="display:flex;flex-direction:column;gap:10px;margin-top:10px">
                ${options.map((opt, oIdx) => {
                  const isChecked = selectedOption === oIdx;
                  return `
                    <label class="exam-option-item ${isChecked ? "selected" : ""}" data-action="exam-select-opt" data-option-idx="${oIdx}">
                      <input type="radio" name="exam_q_opt" value="${oIdx}" ${isChecked ? "checked" : ""} style="margin-top:3px">
                      <span style="font-size:14px;line-height:1.4">${esc(opt)}</span>
                    </label>
                  `;
                }).join("")}
              </div>

              ${session.mode === "study" && selectedOption !== undefined ? `
                <div class="exam-explanation-box" style="margin-top:16px">
                  <div style="font-weight:700;margin-bottom:6px;color:var(--primary)">${esc(ctx.t("explanation"))}</div>
                  <p style="font-size:13px;line-height:1.5">${esc(explanation)}</p>
                </div>
              ` : ""}

              <div style="display:flex;justify-content:space-between;margin-top:16px">
                <button type="button" class="btn btn-secondary" data-action="exam-prev" ${currentIdx === 0 ? "disabled" : ""}>‹ ${esc(ctx.t("prevQuestion"))}</button>
                <button type="button" class="btn btn-primary" data-action="exam-next">${currentIdx + 1 === total ? esc(ctx.t("submitExam")) : esc(ctx.t("nextQuestion")) + " ›"}</button>
              </div>
            </div>

            <div class="card">
              <div class="card-header"><h2>Question Palette</h2></div>
              <div class="card-body">
                <div class="exam-palette-grid">
                  ${Array.from({ length: total }, (_, i) => {
                    const isAns = session.answers[i] !== undefined;
                    const isFlg = session.flagged.has(i);
                    const isCur = session.currentIndex === i;
                    let cls = "exam-palette-btn";
                    if (isCur) cls += " current";
                    if (isFlg) cls += " flagged";
                    else if (isAns) cls += " answered";
                    return `<button type="button" class="${cls}" data-action="exam-jump" data-target-idx="${i}">${i + 1}</button>`;
                  }).join("")}
                </div>
              </div>
            </div>
          </div>
        `;
      }

      // Default Overview Screen
      return `
        <div class="page-header">
          <div>
            <h1>${esc(ctx.t("examSimulatorTitle"))}</h1>
            <p>${esc(ctx.t("examSimulatorSub"))}</p>
          </div>
        </div>

        <div class="exam-selector-cards">
          <div class="exam-card">
            <span class="pill pill-primary" style="align-self:flex-start">Cisco Systems</span>
            <h2>200-301 CCNA</h2>
            <p class="task-meta">60 Questions · 6 Knowledge Domains · Network Fundamentals, IP Connectivity, Security, Automation.</p>
            <div style="display:flex;gap:10px;margin-top:auto">
              <button type="button" class="btn btn-primary" style="flex:1" data-action="start-exam" data-exam-key="CCNA" data-mode="timed">Timed Exam</button>
              <button type="button" class="btn btn-secondary" style="flex:1" data-action="start-exam" data-exam-key="CCNA" data-mode="study">Study Mode</button>
            </div>
          </div>

          <div class="exam-card">
            <span class="pill pill-danger" style="align-self:flex-start">Fortinet Network Security</span>
            <h2>NSE 4 (FortiOS 7.x)</h2>
            <p class="task-meta">40 Questions · 5 Domains · Firewall Policies, IPsec VPN, Security Fabric, NAT, Routing & HA.</p>
            <div style="display:flex;gap:10px;margin-top:auto">
              <button type="button" class="btn btn-primary" style="flex:1" data-action="start-exam" data-exam-key="NSE4" data-mode="timed">Timed Exam</button>
              <button type="button" class="btn btn-secondary" style="flex:1" data-action="start-exam" data-exam-key="NSE4" data-mode="study">Study Mode</button>
            </div>
          </div>
        </div>

        <div class="card" style="margin-top:20px">
          <div class="card-header">
            <h2>${esc(ctx.t("examHistory"))}</h2>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Exam</th>
                  <th>Mode</th>
                  <th>Score</th>
                  <th>Status</th>
                  <th>Date</th>
                  <th>Duration</th>
                </tr>
              </thead>
              <tbody>
                ${attempts.length ? attempts.map(a => `
                  <tr>
                    <td><strong>${esc(a.examKey)}</strong> (${esc(a.examTitle || "")})</td>
                    <td><span class="pill pill-sm ${a.mode === "timed" ? "pill-primary" : "pill-secondary"}">${esc(a.mode)}</span></td>
                    <td><strong style="color:${a.passed ? "var(--success)" : "var(--danger)"}">${a.score}%</strong></td>
                    <td><span class="pill pill-sm ${a.passed ? "pill-success" : "pill-danger"}">${a.passed ? "PASSED" : "FAILED"}</span></td>
                    <td>${esc(a.date)}</td>
                    <td>${Math.round((a.durationSeconds || 0) / 60)} min</td>
                  </tr>
                `).join("") : `<tr><td colspan="6" style="text-align:center;padding:24px;color:var(--muted)">${esc(ctx.t("noAttemptsYet"))}</td></tr>`}
              </tbody>
            </table>
          </div>
        </div>
      `;
    }

    // ==================== SSH LAB VERIFIER ====================
    function sshVerifier() {
      const state = ctx.getState();
      const sshStatus = root.InfraApp.sshRuntimeStatus || { dpapiAvailable: true, netmikoAvailable: true, devices: [] };
      const lastResult = root.InfraApp.lastSshResult;

      return `
        <div class="page-header">
          <div>
            <h1>${esc(ctx.t("sshVerifierTitle"))}</h1>
            <p>${esc(ctx.t("sshVerifierSub"))}</p>
          </div>
          <div class="header-actions">
            <button type="button" class="btn btn-primary" data-action="ssh-add-device">+ ${esc(ctx.t("saveDevice"))}</button>
          </div>
        </div>

        <div style="display:flex;gap:10px;margin-bottom:16px;flex-wrap:wrap">
          <span class="pill pill-success">🛡️ ${esc(ctx.t("dpapiProtected"))}</span>
          <span class="pill pill-primary">⚡ ${esc(ctx.t("netmikoEngine"))}</span>
          <span class="pill pill-info">🔒 RFC 1918 Pinned IP Guard</span>
        </div>

        <div class="card" style="margin-bottom:20px">
          <div class="card-header">
            <h2>${esc(ctx.t("verifyTarget"))}</h2>
          </div>
          <div class="card-body">
            <form id="sshVerifyForm" class="form-grid">
              <div class="form-field">
                <label>${esc(ctx.t("targetHost"))}</label>
                <input class="form-control" name="host" id="sshTargetHost" value="192.168.1.1" required placeholder="192.168.1.1 or lab-r1.local">
              </div>
              <div class="form-field">
                <label>${esc(ctx.t("targetPort"))}</label>
                <input class="form-control" name="port" id="sshTargetPort" type="number" value="22" required>
              </div>
              <div class="form-field">
                <label>${esc(ctx.t("devicePlatform"))}</label>
                <select class="form-select" name="platform" id="sshPlatform">
                  <option value="cisco_ios">Cisco IOS</option>
                  <option value="fortios">Fortinet FortiOS</option>
                  <option value="linux">Linux Server</option>
                </select>
              </div>
              <div class="form-field">
                <label>${esc(ctx.t("inspectionCommand"))}</label>
                <input class="form-control mono" name="command" id="sshCommand" value="show ip interface brief" required placeholder="show ip interface brief">
              </div>
              <div class="form-field">
                <label>${esc(ctx.t("expectedOutput"))}</label>
                <input class="form-control" name="expected" id="sshExpected" value="up" required placeholder="up, GigabitEthernet, or regex">
              </div>
              <div class="form-field">
                <label>${esc(ctx.t("matchType"))}</label>
                <select class="form-select" name="matchType" id="sshMatchType">
                  <option value="contains">${esc(ctx.t("matchContains"))}</option>
                  <option value="regex">${esc(ctx.t("matchRegex"))}</option>
                  <option value="status">${esc(ctx.t("matchStatus"))}</option>
                  <option value="not_contains">${esc(ctx.t("matchNotContains"))}</option>
                </select>
              </div>
              <div class="form-field full" style="display:flex;align-items:center;justify-content:space-between;margin-top:8px">
                <label style="display:flex;align-items:center;gap:8px;cursor:pointer">
                  <input type="checkbox" id="sshSimulateToggle" checked>
                  <span>${esc(ctx.t("isSimulated"))}</span>
                </label>
                <button type="button" class="btn btn-primary" data-action="run-ssh-verify">⚡ ${esc(ctx.t("verifyTarget"))}</button>
              </div>
            </form>

            ${lastResult ? `
              <div style="margin-top:20px">
                <div class="card ${lastResult.passed ? "banner-success" : "banner-danger"}" style="padding:14px;margin-bottom:12px">
                  <div style="display:flex;justify-content:space-between;align-items:center">
                    <strong>${lastResult.passed ? "✓ " + esc(ctx.t("verificationPassed")) : "✗ " + esc(ctx.t("verificationFailed"))}</strong>
                    <span class="task-meta">${lastResult.durationMs}ms · Target: ${esc(lastResult.pinnedIp || lastResult.device)}:${lastResult.port}</span>
                  </div>
                </div>
                <div style="font-weight:700;margin-bottom:6px">${esc(ctx.t("actualOutput"))}:</div>
                <pre class="terminal-output">${esc(lastResult.actualOutput)}</pre>
              </div>
            ` : ""}
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <h2>${esc(ctx.t("savedDevices"))}</h2>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Host / IP</th>
                  <th>Port</th>
                  <th>Platform</th>
                  <th>Mode</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody id="sshDevicesTbody">
                <tr><td colspan="6" style="text-align:center;padding:20px;color:var(--muted)">Loading saved SSH device profiles...</td></tr>
              </tbody>
            </table>
          </div>
        </div>
      `;
    }

    // ==================== WORKSPACES & COLLABORATION ====================
    function workspaces() {
      const state = ctx.getState();
      const wsList = state.workspaces || [{ id: "ws-personal", name: "Personal Workspace", role: "owner", isDefault: true }];
      const activeId = state.activeWorkspaceId || "ws-personal";
      const activeWs = wsList.find(w => w.id === activeId) || wsList[0];
      const syncStatus = root.InfraApp.syncRuntimeStatus || { online: true, historyCount: 0 };

      return `
        <div class="page-header">
          <div>
            <h1>${esc(ctx.t("workspacesTitle"))}</h1>
            <p>${esc(ctx.t("workspacesSub"))}</p>
          </div>
          <div class="header-actions">
            <button type="button" class="btn btn-primary" data-action="ws-create">+ ${esc(ctx.t("createWorkspace"))}</button>
          </div>
        </div>

        <div class="card" style="margin-bottom:20px">
          <div class="card-header">
            <h2>${esc(ctx.t("activeWorkspace"))}</h2>
            <span class="pill pill-primary">${esc(activeWs.role || "owner").toUpperCase()}</span>
          </div>
          <div class="card-body">
            <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px">
              <div>
                <h3 style="font-size:20px;margin-bottom:4px">${esc(activeWs.name)}</h3>
                <p class="task-meta">Slug: <span class="mono">${esc(activeWs.slug || "personal")}</span> · Workspace ID: <span class="mono">${esc(activeWs.id)}</span></p>
              </div>
              <div style="display:flex;align-items:center;gap:10px">
                <label style="font-weight:600">${esc(ctx.t("switchWorkspace"))}:</label>
                <select class="form-select" id="workspaceSelect" style="min-width:180px">
                  ${wsList.map(w => `<option value="${esc(w.id)}" ${w.id === activeId ? "selected" : ""}>${esc(w.name)} (${esc(w.role || "member")})</option>`).join("")}
                </select>
              </div>
            </div>
          </div>
        </div>

        <div class="card" style="margin-bottom:20px">
          <div class="card-header">
            <h2>${esc(ctx.t("members"))}</h2>
            <button type="button" class="btn btn-secondary btn-sm" data-action="ws-invite-member">+ ${esc(ctx.t("inviteMember"))}</button>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>User / Email</th>
                  <th>Role</th>
                  <th>Joined</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody id="wsMembersTbody">
                <tr>
                  <td><strong>learner@infrapath.local</strong> (Personal Learner)</td>
                  <td><span class="pill pill-success">Owner</span></td>
                  <td>Initial</td>
                  <td>-</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <h2>${esc(ctx.t("cloudSyncTitle"))}</h2>
            <button type="button" class="btn btn-primary btn-sm" data-action="sync-trigger-now">⚡ ${esc(ctx.t("syncTrigger"))}</button>
          </div>
          <div class="card-body">
            <div style="display:grid;grid-template-columns:repeat(auto-fit, minmax(200px, 1fr));gap:14px;margin-bottom:16px">
              <div class="stat-card">
                <div class="stat-label">${esc(ctx.t("syncStatus"))}</div>
                <div class="stat-value" style="color:var(--success)">Online</div>
                <div class="stat-meta">Local-First Engine Active</div>
              </div>
              <div class="stat-card">
                <div class="stat-label">Cloud Backend</div>
                <div class="stat-value">${syncStatus.cloudConfigured ? "Connected" : "Standalone"}</div>
                <div class="stat-meta">${syncStatus.cloudUrl ? esc(syncStatus.cloudUrl) : "Local Storage Primary"}</div>
              </div>
              <div class="stat-card">
                <div class="stat-label">Sync Events</div>
                <div class="stat-value">${syncStatus.historyCount || 0}</div>
                <div class="stat-meta">Deterministic HLC Order</div>
              </div>
            </div>
          </div>
        </div>
      `;
    }
'''

# Find insertion anchor right before return statement of createViews
target_return = '    return {\n      dashboard, roadmap, tasks, taskList, planner, projects, labs, labenv,'
replacement_return = new_views_code + '\n    return {\n      dashboard, roadmap, tasks, taskList, planner, projects, labs, labenv,\n      topology, exams, sshVerifier, workspaces,'

if target_return in text and 'function topology()' not in text:
    text = text.replace(target_return, replacement_return, 1)
    views_file.write_text(text, encoding='utf-8')
    print("Views injected successfully into js/views.js!")
else:
    print("Target return not found or views already present.")

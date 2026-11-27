import sys
from pathlib import Path

css_file = Path('F:/Infrastructure-Roadmap/css/main.css')
content = css_file.read_text(encoding='utf-8')

new_styles = '''
/* ==================== TOPOLOGY CANVAS ==================== */
.topology-container {
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.topology-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  padding: 10px 14px;
}
.topology-workspace-wrapper {
  display: grid;
  grid-template-columns: 1fr 320px;
  gap: 14px;
}
@media (max-width: 960px) {
  .topology-workspace-wrapper {
    grid-template-columns: 1fr;
  }
}
.topology-canvas-wrap {
  position: relative;
  background: var(--surface-2);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  overflow: hidden;
  height: 600px;
  cursor: grab;
  user-select: none;
}
.topology-canvas-wrap:active {
  cursor: grabbing;
}
.topology-canvas-svg {
  width: 100%;
  height: 100%;
  display: block;
}
.topology-node {
  cursor: pointer;
  transition: transform 0.1s ease;
}
.topology-node:hover circle {
  stroke-width: 3.5px;
}
.topology-node.selected circle {
  stroke: var(--cyan) !important;
  stroke-width: 4px;
}
.topology-link {
  stroke: var(--muted);
  stroke-width: 2.5px;
  transition: stroke 0.15s ease;
  cursor: pointer;
}
.topology-link:hover, .topology-link.selected {
  stroke: var(--primary) !important;
  stroke-width: 4px;
}
.topology-side-panel {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

/* ==================== EXAM SIMULATOR ==================== */
.exam-layout {
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.exam-selector-cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: 14px;
}
.exam-card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  padding: 20px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  box-shadow: var(--shadow);
  transition: transform 0.15s ease, border-color 0.15s ease;
}
.exam-card:hover {
  transform: translateY(-2px);
  border-color: var(--primary);
}
.exam-timer-pill {
  font-family: monospace;
  font-size: 16px;
  font-weight: 800;
  padding: 6px 14px;
  border-radius: 999px;
  background: var(--primary-soft);
  color: var(--primary);
}
.exam-question-card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  padding: 24px;
  display: flex;
  flex-direction: column;
  gap: 16px;
  box-shadow: var(--shadow);
}
.exam-option-item {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 12px 16px;
  background: var(--surface-2);
  border: 1.5px solid var(--border);
  border-radius: 10px;
  cursor: pointer;
  transition: all 0.15s ease;
}
.exam-option-item:hover {
  background: var(--primary-soft);
  border-color: var(--primary);
}
.exam-option-item.selected {
  background: var(--primary-soft);
  border-color: var(--primary);
  font-weight: 600;
}
.exam-option-item.correct {
  background: var(--emerald-soft) !important;
  border-color: var(--emerald) !important;
  color: var(--emerald);
}
.exam-option-item.incorrect {
  background: rgba(239, 68, 68, 0.15) !important;
  border-color: var(--danger) !important;
}
.exam-explanation-box {
  background: var(--surface-3);
  border-left: 4px solid var(--primary);
  border-radius: 8px;
  padding: 14px 18px;
}
[dir="rtl"] .exam-explanation-box {
  border-left: none;
  border-right: 4px solid var(--primary);
}
.exam-palette-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(36px, 1fr));
  gap: 6px;
}
.exam-palette-btn {
  height: 36px;
  border-radius: 8px;
  border: 1px solid var(--border);
  background: var(--surface-2);
  color: var(--text);
  font-weight: 700;
  font-size: 13px;
  cursor: pointer;
}
.exam-palette-btn.current {
  border-color: var(--primary);
  box-shadow: 0 0 0 2px var(--primary-soft);
}
.exam-palette-btn.answered {
  background: var(--primary);
  color: white;
  border-color: var(--primary);
}
.exam-palette-btn.flagged {
  border-color: var(--warning);
  background: rgba(245, 158, 11, 0.2);
}

/* ==================== SSH VERIFIER & WORKSPACES ==================== */
.terminal-output {
  background: var(--code-bg);
  color: #38bdf8;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace;
  font-size: 13px;
  line-height: 1.5;
  padding: 16px;
  border-radius: var(--radius);
  max-height: 320px;
  overflow-y: auto;
  border: 1px solid var(--border);
  white-space: pre-wrap;
  word-break: break-all;
}
.workspace-switcher {
  display: flex;
  align-items: center;
  gap: 10px;
}
'''

if '/* ==================== TOPOLOGY CANVAS ==================== */' not in content:
    content += "\n" + new_styles
    css_file.write_text(content, encoding='utf-8')
    print("Appended new styles to css/main.css!")
else:
    print("Styles already present.")

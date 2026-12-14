import type { PluginLayoutTab, PluginWorkspaceLayoutState } from "@getpaseo/plugin/client";
import type { PageTarget } from "./target-actions";

function agentId(tab: PluginLayoutTab): string | null {
  const id = tab.params.agentId;
  return tab.panelId === "paseo/agent" && typeof id === "string" && id ? id : null;
}

export function focusedPage(layout: PluginWorkspaceLayoutState): PageTarget | null {
  const pane = layout.panes.find(({ id, kind }) => id === layout.focusedPaneId && kind === "main");
  if (!pane?.activeTabId || pane.activeTabId !== layout.focusedTabId) return null;

  const tab = layout.tabs.find(({ id, paneId }) => id === pane.activeTabId && paneId === pane.id);
  if (!tab) return null;
  const agent = agentId(tab);
  if (agent) return { kind: "agent", id: agent };

  const terminal = tab.params.terminalId;
  if (tab.panelId === "paseo/terminal" && typeof terminal === "string" && terminal) {
    return { kind: "terminal", id: terminal };
  }
  return null;
}

export function visibleWorkspaceAgents(layout: PluginWorkspaceLayoutState): string[] {
  const tabs = new Map(layout.tabs.map((tab) => [tab.id, tab]));
  const ids = new Set<string>();
  for (const pane of layout.panes) {
    if (!pane.activeTabId) continue;
    const tab = tabs.get(pane.activeTabId);
    if (!tab || tab.paneId !== pane.id) continue;
    const id = agentId(tab);
    if (id) ids.add(id);
  }
  return [...ids];
}

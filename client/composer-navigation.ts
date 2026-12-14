import type { PluginClientContext, PluginWorkspaceLayout } from "@getpaseo/plugin/client";

type Platform = string | undefined;

export function isMobilePlatform(platform: Platform): boolean {
  return platform === "ios" || platform === "android";
}

export function openSnippetsInExplorer(layout: PluginWorkspaceLayout): void {
  const tab = layout.open({ panelId: "snippets" }, { intent: "background", placement: { type: "explorer" } });
  layout.move(tab.tabId, { type: "explorer" });
  layout.explorer.show();
  layout.focus(tab.tabId);
}

export function openSnippetsFromComposer(
  client: Pick<PluginClientContext, "openScreen" | "workspaceLayout">,
  workspaceId: string, platform: Platform,
): void {
  if (isMobilePlatform(platform)) {
    client.openScreen({ screenId: "snippets-library" });
    return;
  }
  openSnippetsInExplorer(client.workspaceLayout(workspaceId));
}

export function openSnippetsFromSidebar(
  client: Pick<PluginClientContext, "openScreen" | "workspaceLayout">,
  workspaceId: string | null, platform: Platform,
): void {
  if (isMobilePlatform(platform) || !workspaceId) client.openScreen({ screenId: "snippets-library" });
  else openSnippetsInExplorer(client.workspaceLayout(workspaceId));
}

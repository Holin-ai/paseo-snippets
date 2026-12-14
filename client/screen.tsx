import { useWorkspace, useWorkspaces, type PluginClientContext, type PluginScreenProps, type PluginSidebarItemProps, type WorkspaceRef } from "@getpaseo/plugin/client";
import { SidebarRow } from "@getpaseo/plugin/client/ui";
import { Pressable, ScrollView, Text } from "react-native";
import { isMobilePlatform, openSnippetsFromSidebar, openSnippetsInExplorer } from "./composer-navigation";
import { currentWorkspaceId } from "./web";
import { SnippetsPanel } from "./panel";

type ClientProps = { client: PluginClientContext };

function WorkspaceChoice({ workspace, onPress, theme }: {
  workspace: WorkspaceRef; onPress(): void; theme: PluginScreenProps["theme"];
}) {
  const name = useWorkspace(workspace, (entry) => entry.name);
  return <Pressable accessibilityRole="button" onPress={onPress}
    style={{ padding: 14, borderBottomWidth: 1, borderBottomColor: theme.colors.border }}>
    <Text style={{ color: theme.colors.foreground }}>{name ?? workspace.id}</Text>
  </Pressable>;
}

function DesktopWorkspacePicker({ theme, navigation, client }: PluginScreenProps & ClientProps) {
  const workspaces = useWorkspaces();
  return <ScrollView style={{ flex: 1, backgroundColor: theme.colors.surface0 }}>
    <Text style={{ color: theme.colors.foreground, padding: 16 }}>
      {navigation ? "选择工作区，在右侧边栏打开片段" : "请先进入工作区，再点击上方 {} 在右侧边栏打开片段"}
    </Text>
    {navigation && workspaces.map((workspace) => <WorkspaceChoice key={workspace.key}
      workspace={workspace} theme={theme} onPress={() => {
        openSnippetsInExplorer(client.workspaceLayout(workspace.id));
        navigation.openWorkspace({ workspaceId: workspace.id });
      }} />)}
  </ScrollView>;
}

export function SnippetsScreen(props: PluginScreenProps & ClientProps) {
  if (isMobilePlatform(props.layout.platform)) {
    return <SnippetsPanel theme={props.theme} layout={props.layout} mode="library" />;
  }
  return <DesktopWorkspacePicker {...props} />;
}

export function SnippetsSidebarItem({ currentScreen, openScreen, client, layout }: PluginSidebarItemProps & ClientProps) {
  return <SidebarRow icon="Braces" label="片段" active={currentScreen?.screenId === "snippets-library"}
    onPress={() => {
      const workspaceId = currentWorkspaceId();
      const workspaceIsKnown = workspaceId && client.workspaceLayout(workspaceId).get().panes.length > 0;
      openSnippetsFromSidebar({
        openScreen, workspaceLayout: (id) => client.workspaceLayout(id),
      }, workspaceIsKnown ? workspaceId : null, layout.platform);
    }} />;
}

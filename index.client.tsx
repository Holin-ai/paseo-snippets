import type { PluginClientContext, PluginScreenProps, PluginSidebarItemProps, PluginWorkspacePanelProps } from "@getpaseo/plugin/client";
import { Platform } from "react-native";
import { SnippetsPanel } from "./client/panel";
import { SnippetsScreen, SnippetsSidebarItem } from "./client/screen";
import { registerSnippetsHeaderButtons } from "./client/header-buttons";
import { registerSnippetsComposerPills } from "./client/composer-pills";
import { isMobilePlatform, openSnippetsInExplorer } from "./client/composer-navigation";

export default function contribute(client: PluginClientContext) {
  const Screen = (props: PluginScreenProps) => <SnippetsScreen {...props} client={client} />;
  const SidebarItem = (props: PluginSidebarItemProps) => <SnippetsSidebarItem {...props} client={client} />;
  const Panel = (props: PluginWorkspacePanelProps) => <SnippetsPanel {...props} client={client} />;
  const removePanel = client.addWorkspacePanel({
    id: "snippets",
    title: "Snippets",
    icon: "Braces",
    context: "workspace",
    locations: isMobilePlatform(Platform.OS) ? ["explorer", "workspace"] : ["explorer"],
    Component: Panel,
  });
  const removeCommand = client.addCommandCenterItem({
    id: "open-snippets",
    title: "打开快捷命令片段",
    icon: "Braces",
    keywords: ["片段", "快捷命令", "snippets"],
    context: "workspace",
    onSelect({ workspaceLayout, openPanel }) {
      if (!isMobilePlatform(Platform.OS)) openSnippetsInExplorer(workspaceLayout);
      else openPanel("snippets", { location: "explorer" });
    },
  });
  const removeScreen = client.addScreen({ id: "snippets-library", title: isMobilePlatform(Platform.OS) ? "片段库" : "选择工作区", Component: Screen });
  const removeSidebar = client.addSidebarHeaderItem({
    id: "snippets-library", title: "片段", Component: SidebarItem,
  });
  const removeHeaderButtons = registerSnippetsHeaderButtons(client);
  const removeComposerPills = registerSnippetsComposerPills(client);
  return () => {
    removeComposerPills();
    removeHeaderButtons();
    removeSidebar();
    removeScreen();
    removeCommand();
    removePanel();
  };
}

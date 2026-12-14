import type { PluginIconProps, PluginClientContext, PluginComposerPillItemProps } from "@getpaseo/plugin/client";
import { ComposerPill, Icon } from "@getpaseo/plugin/client/ui";
import { View } from "react-native";
import { openSnippetsFromComposer } from "./composer-navigation";
import { composerBracesGeometry } from "./composer-icon-layout";

function CenteredBracesIcon({ size, color }: PluginIconProps) {
  const geometry = composerBracesGeometry(size);
  return (
    <View style={{ width: 16, height: 16 }}>
      <View style={{ position: "absolute", left: geometry.left, top: geometry.top }}>
        <Icon name="Braces" size={geometry.size} color={color} />
      </View>
    </View>
  );
}

export function registerSnippetsComposerPills(client: PluginClientContext): () => void {
  function SnippetsPill({ workspaceId, layout }: PluginComposerPillItemProps) {
    return <ComposerPill icon={CenteredBracesIcon} label={"\u200B"} title="打开片段库"
      onPress={() => openSnippetsFromComposer(client, workspaceId, layout.platform)} />;
  }

  return client.addComposerPillItem({
    id: "open-snippets-composer",
    title: "打开片段库",
    Component: SnippetsPill,
  });
}

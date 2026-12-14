import { Platform } from "react-native";

export function currentWorkspaceId(): string | null {
  if (Platform.OS !== "web") return null;
  const browser = globalThis as typeof globalThis & { location?: { pathname: string } };
  const match = /\/workspace\/([^/]+)/.exec(browser.location?.pathname ?? "");
  if (!match) return null;
  try {
    return decodeURIComponent(match[1]!);
  } catch {
    return null;
  }
}

export function relativePointer(event: { nativeEvent: { clientX: number; clientY: number }; currentTarget: unknown }): { x: number; y: number } | null {
  if (Platform.OS !== "web") return null;
  const target = event.currentTarget as { getBoundingClientRect?: () => { left: number; top: number; width: number; height: number } };
  const rect = target.getBoundingClientRect?.();
  if (!rect) return null;
  return {
    x: Math.max(4, Math.min(rect.width - 81, event.nativeEvent.clientX - rect.left + 12)),
    y: Math.max(4, Math.min(rect.height - 26, event.nativeEvent.clientY - rect.top + 11)),
  };
}

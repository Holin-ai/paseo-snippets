import assert from "node:assert/strict";
import test from "node:test";
import type { PluginClientContext, PluginWorkspaceLayout } from "@getpaseo/plugin/client";
import { isMobilePlatform, openSnippetsFromComposer, openSnippetsFromSidebar, openSnippetsInExplorer } from "../client/composer-navigation";

function navigationHarness(existingPaneId = "explorer") {
  const calls: unknown[] = [];
  const layout: PluginWorkspaceLayout = {
    workspaceId: "ws",
    open(target, options) {
      calls.push(["open", target, options]);
      return { tabId: "snippets-tab", paneId: existingPaneId };
    },
    move(tabId, placement) {
      calls.push(["move", tabId, placement]);
      return { tabId, paneId: "explorer" };
    },
    focus(tabId) { calls.push(["focus", tabId]); },
    close() {},
    closePane() {},
    explorer: {
      show() { calls.push(["show"]); },
      hide() {},
      toggle() {},
    },
    get() {
      return { panes: [], tabs: [], focusedPaneId: null, focusedTabId: null, explorer: { visible: false } };
    },
    subscribe() { return () => {}; },
  };
  const client: Pick<PluginClientContext, "openScreen" | "workspaceLayout"> = {
    openScreen(input: unknown) { calls.push(["screen", input]); },
    workspaceLayout(workspaceId) {
      calls.push(["workspace", workspaceId]);
      return layout;
    },
  };
  return { calls, client, layout };
}

const explorerCalls = [
  ["open", { panelId: "snippets" }, { intent: "background", placement: { type: "explorer" } }],
  ["move", "snippets-tab", { type: "explorer" }],
  ["show"],
  ["focus", "snippets-tab"],
];

test("电脑端输入框按钮打开右侧标签，不依赖窗口宽度，不打开整页片段库", () => {
  const { calls, client } = navigationHarness();
  openSnippetsFromComposer(client, "ws", "web");
  assert.deepEqual(calls, [["workspace", "ws"], ...explorerCalls]);
});

for (const desktopPlatform of ["web", "windows", "macos", undefined] as const) {
  test(`${desktopPlatform} 电脑端平台不误判为手机并使用右侧栏`, () => {
    const { calls, client } = navigationHarness();
    assert.equal(isMobilePlatform(desktopPlatform), false);
    openSnippetsFromComposer(client, "ws", desktopPlatform);
    assert.deepEqual(calls, [["workspace", "ws"], ...explorerCalls]);
  });
}

test("左侧片段快捷入口在当前工作区直接展开右栏，不打开整页", () => {
  const { calls, client } = navigationHarness();
  openSnippetsFromSidebar(client, "ws", "web");
  assert.deepEqual(calls, [["workspace", "ws"], ...explorerCalls]);
});

test("左侧入口没有当前工作区时先选择工作区，不猜测目标", () => {
  const { calls, client } = navigationHarness();
  openSnippetsFromSidebar(client, null, "web");
  assert.deepEqual(calls, [["screen", { screenId: "snippets-library" }]]);
});

for (const platform of ["ios", "android"] as const) {
  test(`${platform} 输入框入口保留独立片段页，不改为 Explorer`, () => {
    const { calls, client } = navigationHarness();
    openSnippetsFromComposer(client, "ws", platform);
    assert.deepEqual(calls, [["screen", { screenId: "snippets-library" }]]);
  });

  for (const workspaceId of ["ws", null]) {
    test(`${platform} 左侧入口保留独立片段页（当前工作区 ${workspaceId}）`, () => {
      const { calls, client } = navigationHarness();
      openSnippetsFromSidebar(client, workspaceId, platform);
      assert.deepEqual(calls, [["screen", { screenId: "snippets-library" }]]);
    });
  }
}

test("右侧栏隐藏时展开并激活 Snippets，顶部按钮和命令中心共用此逻辑", () => {
  const { calls, layout } = navigationHarness();
  openSnippetsInExplorer(layout);
  assert.deepEqual(calls, explorerCalls);
});

test("复用原有中间标签时将它移到 Explorer，而不是只设置新标签位置", () => {
  const { calls, layout } = navigationHarness("main");
  openSnippetsInExplorer(layout);
  assert.deepEqual(calls, explorerCalls);
});

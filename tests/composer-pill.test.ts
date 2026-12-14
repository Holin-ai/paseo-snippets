import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { URL } from "node:url";
import { runInNewContext } from "node:vm";
import ts from "typescript";
import type { PluginClientContext, PluginComposerPillItemProps } from "@getpaseo/plugin/client";

type Pill = { props: { label: string; title: string; onPress(): void } };
type Registration = { id: string; Component(props: PluginComposerPillItemProps): Pill };

function renderPill(platform: "web" | "ios" | "android", compact: boolean) {
  const calls: unknown[] = [];
  let registration: Registration | undefined;
  const exports: { registerSnippetsComposerPills?: (client: PluginClientContext) => () => void } = {};
  const dependencies: Record<string, unknown> = {
    "react/jsx-runtime": { jsx: (type: unknown, props: unknown) => ({ type, props }) },
    "@getpaseo/plugin/client/ui": { ComposerPill: "ComposerPill", Icon: "Icon" },
    "react-native": { View: "View" },
    "./composer-navigation": {
      openSnippetsFromComposer: (...args: unknown[]) => calls.push(args.slice(1)),
    },
    "./composer-icon-layout": {},
  };
  const source = readFileSync(new URL("../client/composer-pills.tsx", import.meta.url), "utf8");
  const compiled = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
  });
  runInNewContext(compiled.outputText, {
    exports,
    require(name: string) {
      assert.ok(name in dependencies, `Unexpected dependency: ${name}`);
      return dependencies[name];
    },
  });
  const client = {
    addComposerPillItem(item: Registration) {
      registration = item;
      return () => calls.push("removed");
    },
  } as unknown as PluginClientContext;
  assert.ok(exports.registerSnippetsComposerPills);
  const remove = exports.registerSnippetsComposerPills(client);
  assert.ok(registration);
  const pill = registration.Component({
    workspaceId: "ws", agentId: "agent", layout: { platform, compact },
  } as PluginComposerPillItemProps);
  return { pill, calls, remove };
}

test("输入框图标不显示字面量转义文字，并保留无障碍标题", () => {
  const { pill, remove, calls } = renderPill("web", false);
  assert.equal(pill.props.label, "\u200B");
  assert.equal(pill.props.title, "打开片段库");
  remove();
  assert.deepEqual(calls, ["removed"]);
});

for (const platform of ["web", "ios", "android"] as const) {
  for (const compact of [true, false]) {
    test(`${platform} 输入框按钮传递真实平台而非窗口宽度（compact=${compact}）`, () => {
      const { pill, calls } = renderPill(platform, compact);
      pill.props.onPress();
      assert.deepEqual(calls, [["ws", platform]]);
    });
  }
}

import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import { SnippetStore } from "../server/store";
import { groupSnippets, sortSnippets, type Snippet } from "../shared/snippets";

const at = (iso: string) => new Date(iso).toISOString();

function snippet(patch: Partial<Snippet> & Pick<Snippet, "id" | "name">): Snippet {
  return {
    command: `echo ${patch.name}`,
    tags: [],
    createdAt: at("2026-11-01T00:00:00Z"),
    updatedAt: at("2026-11-01T00:00:00Z"),
    ...patch,
  };
}

test("最近使用排序：lastUsedAt 优先，其次使用次数，未使用按创建时间靠后", () => {
  const items = [
    snippet({ id: "00000000-0000-4000-8000-000000000001", name: "A" }),
    snippet({ id: "00000000-0000-4000-8000-000000000002", name: "B",
      lastUsedAt: at("2026-12-01T00:00:00Z"), useCount: 2 }),
    snippet({ id: "00000000-0000-4000-8000-000000000003", name: "C",
      lastUsedAt: at("2026-12-01T00:00:00Z"), useCount: 9 }),
  ];
  assert.deepEqual(sortSnippets(items, "recent").map((item) => item.name), ["C", "B", "A"]);
});

test("最近使用排序把未分类分组排到最后", () => {
  const items = [
    snippet({ id: "00000000-0000-4000-8000-000000000004", name: "散", tags: [],
      lastUsedAt: at("2026-12-05T00:00:00Z") }),
    snippet({ id: "00000000-0000-4000-8000-000000000005", name: "组", tags: ["跳板"],
      lastUsedAt: at("2026-11-01T00:00:00Z") }),
  ];
  assert.deepEqual(groupSnippets(items, "recent").map(([group]) => group), ["跳板", "未分类"]);
});

test("touch 累加使用次数并写回文件，缺失 id 报错", async () => {
  const directory = await mkdtemp(path.join(tmpdir(), "paseo-snippets-touch-"));
  try {
    const filename = path.join(directory, "snippets.json");
    const store = new SnippetStore(filename);
    const created = await store.create({ name: "贴板", command: "nc -lvnp {{port}}", tags: ["跳板"] });
    assert.equal(created.useCount, undefined);
    const once = await store.touch(created.id);
    const twice = await store.touch(created.id);
    assert.equal(once.useCount, 1);
    assert.equal(twice.useCount, 2);
    assert.ok(twice.lastUsedAt && twice.lastUsedAt >= once.lastUsedAt!);
    const saved = JSON.parse(await readFile(filename, "utf8")).snippets[0];
    assert.equal(saved.useCount, 2);
    await assert.rejects(() => store.touch("00000000-0000-4000-8000-00000000ffff"), /不存在/);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("导出结构可原样导回，同 id 覆盖、同名同命令跳过", async () => {
  const directory = await mkdtemp(path.join(tmpdir(), "paseo-snippets-io-"));
  try {
    const store = new SnippetStore(path.join(directory, "snippets.json"));
    const first = await store.create({ name: "扫段", command: "nmap -sV {{cidr}}", tags: ["侦察"] });
    const second = await store.create({ name: "漏洞查询", command: "redteam op=pocSearch q={{q}}", tags: ["侦察"] });
    await store.touch(second.id);

    const exported = await store.exportAll();
    assert.equal(exported.version, 1);
    assert.equal(exported.snippets.length, 2);
    assert.equal(exported.snippets.find((item) => item.id === second.id)?.useCount, 1);

    const empty = new SnippetStore(path.join(directory, "imported.json"));
    const restored = await empty.importMany(exported.snippets);
    assert.deepEqual(restored, { added: 2, updated: 0, skipped: 0 });
    const after = await empty.list();
    assert.equal(after.find((item) => item.id === second.id)?.useCount, 1);

    const sameAgain = await empty.importMany(exported.snippets);
    assert.deepEqual(sameAgain, { added: 0, updated: 2, skipped: 0 });

    const duplicated = await empty.importMany([
      { name: "扫段", command: "nmap -sV {{cidr}}", tags: ["侦察"] },
      { name: "新命令", command: "whoami", tags: [] },
    ]);
    assert.deepEqual(duplicated, { added: 1, updated: 0, skipped: 1 });
    assert.equal((await empty.list()).length, 3);
    assert.equal((await empty.list()).filter((item) => item.id === first.id).length, 1);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("导入保留更大使用次数与最近使用时间", async () => {
  const directory = await mkdtemp(path.join(tmpdir(), "paseo-snippets-merge-"));
  try {
    const store = new SnippetStore(path.join(directory, "snippets.json"));
    const created = await store.create({ name: "复用", command: "curl {{url}}", tags: [] });
    await store.touch(created.id);
    const incoming = [{ id: created.id, name: "复用", command: "curl -i {{url}}", tags: ["Web"],
      lastUsedAt: at("2026-12-09T10:00:00Z"), useCount: 7 }];
    const result = await store.importMany(incoming);
    assert.deepEqual(result, { added: 0, updated: 1, skipped: 0 });
    const merged = (await store.list())[0]!;
    assert.equal(merged.command, "curl -i {{url}}");
    assert.deepEqual(merged.tags, ["Web"]);
    assert.equal(merged.useCount, 7);
    assert.equal(merged.lastUsedAt, at("2026-12-09T10:00:00Z"));
    assert.equal(merged.createdAt, created.createdAt);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("导入拒绝空名称与超长命令", async () => {
  const directory = await mkdtemp(path.join(tmpdir(), "paseo-snippets-bad-"));
  try {
    const store = new SnippetStore(path.join(directory, "snippets.json"));
    const rejects = async (entry: unknown): Promise<boolean> => {
      try { await store.importMany([entry]); return false; } catch { return true; }
    };
    assert.equal(await rejects({ name: "  ", command: "ls" }), true);
    assert.equal(await rejects({ name: "x", command: "" }), true);
    assert.equal(await rejects({ name: "x", command: "a".repeat(65_537) }), true);
    assert.deepEqual(await store.list(), []);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

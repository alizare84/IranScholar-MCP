import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

const directory = await mkdtemp(join(tmpdir(), "iranscholar-test-"));
const entry = fileURLToPath(new URL("../dist/index.js", import.meta.url));
const fixture = fileURLToPath(new URL("./fixtures/offline-fetch.mjs", import.meta.url));

async function withClient(run, useFixtures = true) {
  const client = new Client({ name: "iranscholar-offline-test", version: "1.0.0" });
  const args = useFixtures ? ["--import", fixture, entry] : [entry];
  const transport = new StdioClientTransport({
    ...(process.env.IRANSCHOLAR_TEST_PIPE_BRIDGE === "1"
      ? { command: "sh", args: ["-c", 'cat | "$@" | cat', "sh", process.execPath, ...args] }
      : { command: process.execPath, args }),
    env: { IRANSCHOLAR_COLLECTION_PATH: join(directory, "collection.json") },
  });

  try {
    await client.connect(transport);
    await run(client, async (name, args = {}) => {
      const result = await client.callTool({ name, arguments: args }, undefined, { timeout: 5_000 });
      assert.equal(result.isError, undefined, JSON.stringify(result.content));
      return JSON.parse(result.content[0].text);
    });
  } finally {
    await client.close();
  }
}

try {
  let snapshot;
  await withClient(async (client, call) => {
    const { tools } = await client.listTools();
    assert.equal(tools.length, 6);
    assert.equal((await call("list_sources")).sources.length, 11);

    const search = await call("search_sources", {
      query: "مدیریت دانش",
      sources: ["irandoc", "noormags", "sid", "isc", "ketab"],
      timeout_ms: 500,
    });
    const [ganj, noormags, sid, isc, ketab] = search.results;
    assert.deepEqual(search.results.map(({ outcome }) => outcome),
      ["ok", "ok", "unavailable", "timeout", "manual"]);
    assert.equal(sid.hits.length + isc.hits.length + ketab.hits.length, 0);
    snapshot = ganj.hits[0].record;
    assert.deepEqual((await call("get_record", { source: "irandoc", id: snapshot.id })).record, snapshot);
    assert.equal((await call("get_record", { source: "noormags", id: noormags.hits[0].id })).record.title,
      "مقاله آزمایشی");

    const civilica = await call("search_sources", { query: "احمد پورامینی", sources: ["civilica"] });
    assert.equal(civilica.results[0].outcome, "ok");
    assert.deepEqual(civilica.results[0].hits[0].authors, ["احمد‌ پورامینی"]);

    const emptyWithFailedProxy = await call("search_sources", {
      query: "empty ssr proxy fail", sources: ["civilica"],
    });
    assert.equal(emptyWithFailedProxy.results[0].outcome, "no_results");
    const emptyWithMalformedProxy = await call("search_sources", {
      query: "empty ssr proxy malformed", sources: ["civilica"],
    });
    assert.equal(emptyWithMalformedProxy.results[0].outcome, "no_results");

    const malformedWithFailedProxy = await call("search_sources", {
      query: "malformed ssr proxy fail", sources: ["civilica"],
    });
    assert.equal(malformedWithFailedProxy.results[0].outcome, "unavailable");
    const malformedWithSuccessfulProxy = await call("search_sources", {
      query: "malformed ssr proxy success", sources: ["civilica"],
    });
    assert.equal(malformedWithSuccessfulProxy.results[0].outcome, "ok");
    assert.equal(malformedWithSuccessfulProxy.results[0].hits[0].id, "98766");

    const empty = await call("search_sources", { query: "empty", sources: ["noormags"] });
    assert.equal(empty.results[0].outcome, "no_results");
  });

  await withClient(async (_client, call) => {
    const citation = await call("export_citation", { style: "bibtex", record: snapshot });
    assert.match(citation.citation, /پایان‌نامه آزمایشی/);
    await call("save_collection_item", { record: snapshot });
    const collection = await call("list_collection");
    assert.equal(collection.count, 1);
    assert.deepEqual(collection.items[0].record, snapshot);
  }, false);

  console.log("Offline MCP checks passed");
} finally {
  await rm(directory, { recursive: true, force: true });
}

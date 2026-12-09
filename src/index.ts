#!/usr/bin/env node
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { exportCitation } from "./lib/citations.js";
import { failureOutcome, requestScope } from "./lib/http.js";
import { listCollection, saveCollectionItem } from "./lib/collection.js";
import { SOURCE_IDS, getAdapter, listAdapters, resolveSources } from "./sources/index.js";
import type { ScholarRecord, SearchResult } from "./types.js";

const sourceEnum = z.enum([
  "irandoc",
  "noormags",
  "civilica",
  "sid",
  "nlai",
  "elmnet",
  "ensani",
  "noordoc",
  "isc",
  "magiran",
  "ketab",
]);

const recordSchema = z.object({
  source: sourceEnum,
  id: z.string().min(1),
  title: z.string().min(1),
  authors: z.array(z.string()),
  url: z.string().url(),
  titleEn: z.string().optional(),
  year: z.string().optional(),
  date: z.string().optional(),
  journal: z.string().optional(),
  volume: z.string().optional(),
  issue: z.string().optional(),
  pages: z.string().optional(),
  abstract: z.string().optional(),
  keywords: z.array(z.string()).optional(),
  language: z.string().optional(),
  pdfUrl: z.string().optional(),
  doi: z.string().optional(),
  extra: z.record(z.string()).optional(),
}).passthrough();

async function resolveRecord(input: {
  record?: ScholarRecord;
  source?: ScholarRecord["source"];
  id?: string;
}): Promise<ScholarRecord> {
  if (input.record) return input.record;
  if (input.source && input.id) return getAdapter(input.source).getRecord(input.id);
  throw new Error("Provide either `record` or both `source` and `id`.");
}

function jsonText(data: unknown) {
  return {
    content: [
      {
        type: "text" as const,
        text: JSON.stringify(data, null, 2),
      },
    ],
  };
}

function errorText(err: unknown) {
  const message = err instanceof Error ? err.message : String(err);
  return {
    isError: true as const,
    content: [{ type: "text" as const, text: message }],
  };
}

const DEFAULT_SEARCH_TIMEOUT_MS = 15_000;

const server = new McpServer({
  name: "iranscholar-mcp",
  version: "0.1.0",
});

server.registerTool(
  "list_sources",
  {
    title: "List academic sources",
    description:
      "List configured Persian academic sources with live/partial/stubbed status and capabilities.",
  },
  async () => {
    return jsonText({
      sources: listAdapters().map((a) => a.info),
    });
  },
);

server.registerTool(
  "search_sources",
  {
    title: "Search academic sources",
    description:
      "Search Persian academic sources with a shared time budget and per-source outcomes. Irandoc hits include a record you can pass directly to export_citation or save_collection_item.",
    inputSchema: {
      query: z.string().trim().min(1).describe("Search query (Persian or English)"),
      sources: z
        .array(sourceEnum)
        .optional()
        .describe("Optional subset of sources; default = all"),
      limit: z
        .number()
        .int()
        .min(1)
        .max(50)
        .optional()
        .describe("Max hits per source (default 10)"),
      timeout_ms: z.number().int().min(100).max(55_000).optional()
        .describe("Time budget for the entire search in milliseconds (default 15000)"),
    },
  },
  async ({ query, sources, limit = 10, timeout_ms = DEFAULT_SEARCH_TIMEOUT_MS }, extra) => {
    const controller = new AbortController();
    const signal = AbortSignal.any([controller.signal, extra.signal]);
    const timer = setTimeout(() => controller.abort(), timeout_ms);
    let onAbort: () => void;
    const deadline = new Promise<void>((resolve) => {
      onAbort = () => resolve();
      if (signal.aborted) resolve();
      else signal.addEventListener("abort", onAbort, { once: true });
    });

    try {
      const results = await Promise.all(resolveSources(sources).map(async (adapter) => {
        const { id: source, status } = adapter.info;
        const search = requestScope.run(signal, async (): Promise<SearchResult> => {
          try {
            const result = await adapter.search(query, limit);
            return { ...result, outcome: result.outcome ?? (result.hits.length ? "ok" : "no_results") };
          } catch (err) {
            return {
              source, status, query, hits: [],
              outcome: failureOutcome(err),
              note: `Search failed: ${err instanceof Error ? err.message : String(err)}`,
            };
          }
        });
        const result = await Promise.race([search, deadline]);
        return result ?? {
          source, status, query, hits: [],
          outcome: "timeout",
          note: "The search time budget expired before this source finished.",
        };
      }));
      return jsonText({ query, limit, timeout_ms, results });
    } catch (err) {
      return errorText(err);
    } finally {
      clearTimeout(timer);
      signal.removeEventListener("abort", onAbort!);
    }
  },
);

server.registerTool(
  "get_record",
  {
    title: "Get full record metadata",
    description:
      "Fetch full metadata for a record by source + id or URL (e.g. Noormags article id, Civilica /doc/{id}/).",
    inputSchema: {
      source: sourceEnum.describe("Source id"),
      id: z
        .string()
        .min(1)
        .describe("Record id or public URL on that source"),
    },
  },
  async ({ source, id }) => {
    try {
      const record = await getAdapter(source).getRecord(id);
      return jsonText({ record });
    } catch (err) {
      return errorText(err);
    }
  },
);

server.registerTool(
  "export_citation",
  {
    title: "Export citation",
    description:
      "Format a ScholarRecord (or fetch by source+id) as APA, Vancouver, or BibTeX-ish text suitable for Persian metadata.",
    inputSchema: {
      style: z
        .enum(["apa", "vancouver", "bibtex"])
        .describe("Citation style"),
      source: sourceEnum
        .optional()
        .describe("If set with id, fetch record first"),
      id: z.string().optional().describe("Record id/URL when fetching"),
      record: recordSchema
        .optional()
        .describe("Inline ScholarRecord object if already available"),
    },
  },
  async ({ style, source, id, record }) => {
    try {
      const resolved = await resolveRecord({ record, source, id });
      const citation = exportCitation(resolved, style);
      return jsonText({ style, citation, record: resolved });
    } catch (err) {
      return errorText(err);
    }
  },
);

server.registerTool(
  "save_collection_item",
  {
    title: "Save to local collection",
    description:
      "Save a record into the local JSON bibliography collection (data/collection.json or IRANSCHOLAR_COLLECTION_PATH).",
    inputSchema: {
      source: sourceEnum.optional(),
      id: z.string().optional(),
      note: z.string().optional(),
      record: recordSchema.optional(),
    },
  },
  async ({ source, id, note, record }) => {
    try {
      const resolved = await resolveRecord({ record, source, id });
      const item = await saveCollectionItem(resolved, note);
      return jsonText({ saved: true, item });
    } catch (err) {
      return errorText(err);
    }
  },
);

server.registerTool(
  "list_collection",
  {
    title: "List local collection",
    description: "List items saved in the local thesis bibliography JSON file.",
  },
  async () => {
    try {
      return jsonText(await listCollection());
    } catch (err) {
      return errorText(err);
    }
  },
);

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  // stderr only — stdout is MCP JSON-RPC
  console.error(
    `iranscholar-mcp 0.1.0 ready (sources: ${SOURCE_IDS.join(", ")})`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

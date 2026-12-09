import { failureOutcome, requestScope } from "../src/lib/http.js";
import { getAdapter, listAdapters } from "../src/sources/index.js";
import type { SourceId } from "../src/types.js";

const queries: Record<SourceId, string> = {
  noormags: "علم داده",
  civilica: "مدیریت دانش",
  irandoc: "مدیریت دانش",
  ensani: "تحول دیجیتال",
  noordoc: "مدیریت دانش",
  sid: "مدیریت دانش",
  nlai: "مدیریت دانش",
  elmnet: "مدیریت دانش",
  isc: "علوم انسانی",
  magiran: "علم داده",
  ketab: "مدیریت دانش",
};

const requested = process.argv.slice(2);
const adapters = requested.length
  ? requested.map((id) => getAdapter(id as SourceId))
  : listAdapters();

const results = await Promise.all(adapters.map(async (adapter) => {
  const { id, status } = adapter.info;
  try {
    return await requestScope.run(AbortSignal.timeout(45_000), async () => {
      const result = await adapter.search(queries[id], 3);
      const first = result.hits[0];
      if (!first) {
        return {
          id, status, hits: 0,
          outcome: result.outcome ?? "no_results",
          note: result.note,
          failed: status === "live",
        };
      }
      const record = await adapter.getRecord(first.id);
      if (!record.title) throw new Error("Expected a record title");
      return { id, status, hits: result.hits.length, outcome: "ok", title: record.title, failed: false };
    });
  } catch (error) {
    return { id, status, outcome: failureOutcome(error), note: String(error), failed: true };
  }
}));

for (const { failed, ...result } of results) console.log(JSON.stringify(result));
if (results.some((result) => result.failed)) process.exitCode = 1;

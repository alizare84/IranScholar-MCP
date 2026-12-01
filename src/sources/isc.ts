import { load } from "cheerio";
import { fetchText } from "../lib/http.js";
import type { SearchHit } from "../types.js";
import type { SourceAdapter } from "./base.js";

const BASE = "https://ecc.isc.ac";
const JOURNAL_PATH = /^\/showJournal\/(\d+)\/?$/i;

function recordId(input: string): string | undefined {
  if (/^\d+$/.test(input)) return input;
  try {
    const url = new URL(input, BASE);
    if (url.origin === BASE) return url.pathname.match(JOURNAL_PATH)?.[1];
  } catch {
    return undefined;
  }
}

export const iscAdapter: SourceAdapter = {
  info: {
    id: "isc",
    nameFa: "پایگاه استنادی علوم جهان اسلام",
    nameEn: "ISC E-journals (Persian catalog)",
    homepage: BASE,
    kinds: ["journal", "conference"],
    capabilities: ["search", "get_record"],
    status: "live",
    notes: "Searches Persian journal and conference titles. Records link to the public archive.",
  },

  async search(query, limit) {
    // The catalog's Persian form uses Arabic yeh and kaf in its search URLs.
    const term = query.trim().replace(/ی/g, "ي").replace(/ک/g, "ك");
    const hits: SearchHit[] = [];
    if (!term || term === "." || term === "..") {
      return { source: "isc", status: "live", query, hits };
    }

    const html = await fetchText(
      `${BASE}/searchEjournalsByName/${encodeURIComponent(term)}`,
      {},
      25_000,
      0,
    );
    const $ = load(html);
    const seen = new Set<string>();

    $("span[id$='_lblJ_title'] a").each((_, link) => {
      if (hits.length >= limit) return false;
      const id = recordId($(link).attr("href") ?? "");
      const title = $(link).text().trim();
      if (!id || !title || seen.has(id)) return;
      seen.add(id);

      const row = $(link).closest("table");
      const publisher = row.find("tr[id='pub'] td").last().text().trim();
      hits.push({
        source: "isc",
        id,
        title,
        url: `${BASE}/showJournal/${id}`,
        snippet: publisher || undefined,
      });
    });

    return {
      source: "isc",
      status: "live",
      query,
      hits,
      note: hits.length ? undefined : "No journal or conference titles found in the Persian catalog.",
    };
  },

  async getRecord(idOrUrl) {
    const id = recordId(idOrUrl.trim());
    if (!id) throw new Error("ISC expects a numeric ID or a /showJournal/{id} URL.");

    const url = `${BASE}/showJournal/${id}`;
    const $ = load(await fetchText(url, {}, 15_000, 0));
    const title = $("span[id$='_lblJournalTitle']").text().trim();
    if (!title) throw new Error(`ISC did not return a title for record ${id}.`);

    return { source: "isc", id, title, authors: [], url };
  },
};

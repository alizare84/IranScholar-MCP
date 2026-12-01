import { notImplementedRecord, stubSearch, type SourceAdapter } from "./base.js";

function manualCatalog(
  info: SourceAdapter["info"],
  searchUrl: string,
): SourceAdapter {
  const note = `${info.notes} Manual search: ${searchUrl}`;
  return {
    info: { ...info, notes: note },
    async search(query) {
      return stubSearch(info.id, query, note);
    },
    async getRecord(idOrUrl) {
      return notImplementedRecord(info.id, idOrUrl, note);
    },
  };
}

export const magiranAdapter = manualCatalog({
  id: "magiran",
  nameFa: "مگیران",
  nameEn: "Magiran",
  homepage: "https://www.magiran.com/",
  kinds: ["article"],
  capabilities: [],
  status: "stubbed",
  notes: "Automated access could not be verified because Magiran returned an IP block.",
}, "https://www.magiran.com/paperadvancedsearch");

export const ketabAdapter = manualCatalog({
  id: "ketab",
  nameFa: "خانهٔ کتاب و ادبیات ایران",
  nameEn: "Iran Book and Literature House",
  homepage: "https://ketab.ir/",
  kinds: ["book"],
  capabilities: [],
  status: "stubbed",
  notes: "Automated access could not be verified because the public catalog returned a redirect loop.",
}, "https://ketab.ir/advanced-search");

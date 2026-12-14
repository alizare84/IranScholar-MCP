const ganjId = "0123456789abcdef0123456789abcdef";
const noormagsSearch = '<a href="/view/fa/articlepage/42">مقاله آزمایشی</a>';
const noormagsRecord = `
<meta name="citation_title" content="مقاله آزمایشی">
<meta name="citation_author" content="پژوهشگر آزمایشی">
<meta name="citation_publication_date" content="2024">
`;

globalThis.fetch = async (input, { signal } = {}) => {
  const url = new URL(input);
  signal?.throwIfAborted();

  if (url.hostname === "search.irandoc.ac.ir" && url.pathname === "/api/ganj/search") {
    return Response.json({
      results: [{
        uuid: ganjId,
        title: "پایان‌نامه آزمایشی",
        ja_pub_yyyy: 1403,
        contributions: [{ researcher: { full_name_fa: "پژوهشگر آزمایشی" } }],
        subjects: [{ title_fa: "مدیریت دانش" }],
      }],
    });
  }

  if (url.hostname === "www.noormags.ir") {
    if (url.pathname === "/view/fa/search") {
      return new Response(url.searchParams.get("q") === "empty" ? "" : noormagsSearch);
    }
    if (url.pathname === "/view/fa/articlepage/42") return new Response(noormagsRecord);
  }

  if (url.hostname === "civilica.com") {
    const query = decodeURIComponent(url.pathname);
    const records = query.includes("empty") ? [] : [{ _source: {
      id: 98765,
      title: "نمونهٔ مستقل برای آزمون جست‌وجوی نویسنده",
      year: 1402,
      Authors: [{ fname: "  احمد ", lname: "  پورامینی " }],
    } }];
    return new Response(`<script>window.__INITAL_FROM_SERVER__ = ${JSON.stringify({ records, recordCount: records.length })};</script>`);
  }

  if (url.hostname === "www.sid.ir" || url.hostname === "sid.ir") {
    return new Response("Blocked", { status: 403 });
  }

  if (url.hostname === "ecc.isc.ac") {
    return new Promise((_, reject) => {
      signal.addEventListener("abort", () => reject(signal.reason), { once: true });
    });
  }

  throw new Error(`Unexpected fixture request: ${url}`);
};

# IranScholar MCP

<p align="center">
  <strong>جست‌وجوی یکپارچه منابع علمی فارسی داخل Cursor</strong><br/>
  مقاله · پایان‌نامه · کتاب — بدون جابه‌جایی بین ده‌ها تب مرورگر
</p>

<p align="center">
  stdio <a href="https://modelcontextprotocol.io">MCP</a> server for Persian academic discovery.<br/>
  Search Iranian catalogs, fetch metadata, export citations, keep a local thesis bibliography.
</p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-green.svg" alt="MIT" /></a>
  <a href="https://nodejs.org"><img src="https://img.shields.io/badge/node-%3E%3D20.18.1-brightgreen" alt="Node 20.18.1+" /></a>
  <a href="https://modelcontextprotocol.io"><img src="https://img.shields.io/badge/MCP-stdio-blue" alt="MCP" /></a>
  <img src="https://img.shields.io/badge/sources-11-informational" alt="11 sources" />
</p>

**مخزن:** [github.com/alizare84/IranScholar-MCP](https://github.com/alizare84/IranScholar-MCP)

---

## چرا این پروژه؟

پژوهشگر فارسی‌زبان معمولاً باید جداگانه در نورمگز، سیویلیکا، گنج ایرانداک و بقیه جستجو کند، لینک و متادیتا را دستی کپی کند و استناد را جدا بسازد. **IranScholar MCP** این مسیر را به چند ابزار MCP داخل ادیتور تبدیل می‌کند:

1. یک کوئری → چند منبع  
2. گرفتن رکورد کامل (عنوان، نویسندگان، چکیده، سال، نشانی)  
3. خروجی استناد APA / Vancouver / BibTeX  
4. ذخیره در کالکشن محلی JSON برای پایان‌نامه

---

## منابع (Sources)

| Source | فارسی | Status | چه می‌کند |
|--------|--------|--------|-----------|
| **Noormags** | نورمگز | **live** | جست‌وجوی HTML + متادیتای استناد روی صفحه مقاله |
| **Civilica** | سیویلیکا | **live** | جست‌وجوی عمومی مقاله (از جمله عبارت نام نویسنده) + `/doc/{id}/`؛ در صورت قطع → پروکسی ایرانداک |
| **Irandoc / Ganj** | ایرانداک (گنج) | **live** | API پایان‌نامه/پیشنهاده؛ متادیتای آمادهٔ ذخیره و استناد در نتیجهٔ جست‌وجو |
| **Ensani** | پرتال جامع علوم انسانی | **live** | جست‌وجوی مقاله HTML + `/fa/article/{id}` |
| **Noordoc** | نوردوک | **live** | API پایان‌نامه (`SearchThesis`) + thesis/author |
| **SID** | جهاد دانشگاهی | **partial** | پارسر HTML — روی **خروجی ایران**؛ از کلود اغلب Waiting Room |
| **Elmnet** | علم‌نت | **partial** | `/search?q=` + `/doc/{id}` — روی **ایران**؛ ArvanCloud Waiting Room از بسیاری IPهای کلود |
| **NLAI** | کتابخانه ملی | **partial** | OPAC — روی **ایران**؛ از کلود خارجی TLS اغلب قطع می‌شود |
| **ISC** | پایگاه استنادی علوم جهان اسلام | **live** | جست‌وجوی عنوان نشریه و همایش در بخش فارسی و بازیابی رکورد آرشیو |
| **Magiran** | مگیران | **stubbed** | [جست‌وجوی دستی مقاله](https://www.magiran.com/paperadvancedsearch)؛ دسترسی خودکار از محیط آزمایش مسدود بود |
| **Ketab** | خانهٔ کتاب و ادبیات ایران | **stubbed** | [جست‌وجوی دستی کتاب](https://ketab.ir/advanced-search)؛ دسترسی خودکار در محیط آزمایش به حلقهٔ تغییرمسیر رسید |

**وضعیت‌ها:** `live` = معمولاً از اکثر محیط‌ها جواب می‌دهد · `partial` = پارسر آماده؛ برای نتیجه واقعی MCP را روی ماشین/پروکسی با دسترسی ایران اجرا کنید · `stubbed` = معرفی منبع و لینک جست‌وجوی دستی.

### محدودیت جست‌وجوی نویسنده در Civilica

Civilica عبارت واردشده را در جست‌وجوی عمومی مقاله می‌پذیرد، اما این آداپتر فیلتر اختصاصی نویسنده یا صفحه نمایهٔ پژوهشگر را پیمایش نمی‌کند. تطبیق نام به شیوهٔ نمایه‌سازی خود Civilica وابسته است؛ فاصله، نیم‌فاصله، ترتیب نام و املای فارسی/لاتین می‌توانند پوشش را تغییر دهند. نتیجهٔ خالی فقط وقتی `no_results` است که پاسخ جست‌وجو ساختار معتبر داشته باشد؛ شکست شبکه یا پاسخ غیرقابل‌خواندن به‌عنوان خطای منبع گزارش می‌شود. نام‌های `fname` و `lname` در نتایج به‌صورت جداگانه پاک‌سازی و سپس به یک نام متصل می‌شوند. هیچ شناسهٔ هویتی برای رفع ابهام هم‌نام‌ها در این منبع در دسترس آداپتر نیست.

**دسترسی ایران:** `npm start` روی ISP/VPN ایران، یا `HTTPS_PROXY` / `HTTP_PROXY` + **`NODE_USE_ENV_PROXY=1`**. اختیاری: `IRANSCHOLAR_COOKIE` فقط برای **sid.ir / elmnet.ir / nlai.ir**.

---

## ابزارهای MCP (Tools)

| Tool | کار |
|------|-----|
| `list_sources` | فهرست منابع، قابلیت‌ها و وضعیت live/partial |
| `search_sources` | `query` + اختیاری `sources[]`، `limit` و `timeout_ms` |
| `get_record` | متادیتای یک رکورد با `source` + `id` / `url` |
| `export_citation` | `apa` \| `vancouver` \| `bibtex` |
| `save_collection_item` | ذخیره در کتاب‌شناسی محلی JSON |
| `list_collection` | فهرست آیتم‌های ذخیره‌شده |

### رفتار جست‌وجو

مهلت کل جست‌وجو به‌صورت پیش‌فرض ۱۵ ثانیه است. با `timeout_ms` می‌توان آن را بین ۱۰۰ تا ۵۵٬۰۰۰ میلی‌ثانیه تنظیم کرد. نتیجهٔ منابعی که در این مهلت پاسخ داده‌اند برمی‌گردد. هر منبع علاوه بر وضعیت پشتیبانی `status`، نتیجهٔ همان درخواست را در `outcome` گزارش می‌کند.

| outcome | معنی |
|---|---|
| `ok` | نتیجه پیدا شد |
| `no_results` | جست‌وجو انجام شد و نتیجه‌ای استخراج نشد |
| `unavailable` | خطای دسترسی، HTTP یا شبکه |
| `timeout` | مهلت جست‌وجو یا درخواست HTTP تمام شد |
| `error` | خطای دیگر هنگام جست‌وجو |
| `manual` | منبع فقط لینک جست‌وجوی دستی دارد |

در نتایج ایرانداک، شیء `hits[].record` را می‌توان مستقیم به `export_citation` یا `save_collection_item` داد. این شیء متادیتای موجود در پاسخ جست‌وجو را دارد و بعد از راه‌اندازی مجدد هم قابل استفاده است. بازیابی با شناسه از طریق `get_record` همچنان به کش همان فرایند یا پاسخ جست‌وجوی عمومی ایرانداک بستگی دارد.

### نمونه جریان کار

```
list_sources
  → search_sources  query=«مهدی شامی زنجانی»  sources=["noormags","irandoc"]
  → get_record      source=noormags  id=1809667
  → export_citation style=apa  source=noormags  id=1809667
  → save_collection_item …
```

---

## نصب و اجرا

نیازمندی: **Node.js 20.18.1+**

```bash
git clone https://github.com/alizare84/IranScholar-MCP.git
cd IranScholar-MCP
npm install
npm run build
npm start          # stdio MCP — Cursor این پروسس را spawn می‌کند

# با پروکسی ایران:
# NODE_USE_ENV_PROXY=1 HTTPS_PROXY=http://127.0.0.1:7890 npm start
# یا: node --use-env-proxy dist/index.js
```

تست آفلاین مسیر MCP روی stdio با دادهٔ نمونه و کالکشن موقت

```bash
npm test
```

تست زنده برای همهٔ منابع یا چند منبع انتخابی. گزارش هر منبع مستقل است و در کالکشن چیزی ذخیره نمی‌شود.

```bash
npm run smoke
npm run smoke -- noormags irandoc isc
```

---

## تنظیم در Cursor

**Settings → MCP** (یا `mcp.json`). مسیر `args` باید **مطلق** به `dist/index.js` باشد:

```json
{
  "mcpServers": {
    "iranscholar": {
      "command": "node",
      "args": ["/ABSOLUTE/PATH/TO/IranScholar-MCP/dist/index.js"],
      "env": {
        "NODE_USE_ENV_PROXY": "1"
      }
    }
  }
}
```

- macOS/Linux: `"/Users/you/src/IranScholar-MCP/dist/index.js"`
- Windows: `"C:\\\\Users\\\\you\\\\src\\\\IranScholar-MCP\\\\dist\\\\index.js"`

بعد از `git pull` دوباره `npm run build` بزنید.

### متغیرهای محیطی

| Variable | معنی |
|----------|------|
| `IRANSCHOLAR_COLLECTION_PATH` | مسیر JSON کالکشن (پیش‌فرض `data/collection.json`) |
| `IRANSCHOLAR_COOKIE` | فقط برای `*.sid.ir` / `*.elmnet.ir` / `*.nlai.ir` |
| `HTTPS_PROXY` / `HTTP_PROXY` | پروکسی ایران — با **`NODE_USE_ENV_PROXY=1`** یا `node --use-env-proxy` |
| `NODE_USE_ENV_PROXY` | `1` تا `fetch` پروکسی محیطی را رعایت کند |

---

## ساختار پروژه

```
src/           سرور MCP + آداپترها
scripts/       offline MCP tests, fixtures, and live smoke checks
data/          کالکشن محلی (gitignored)
dist/          خروجی build
```

---

## غیرهدف‌های v1

- دور زدن paywall PDF یا Waiting Room CDN  
- SSO دانشگاه / اتوماسیون VPN  
- بات Hosted Agent SDK (این یک سرور MCP مستقل است)

---

## مشارکت

پیشنهاد برای بهبود پوشش منابع، گزارش باگ و PR خوشحال‌کننده است. اگر مفید بود، ستاره بزنید.

## License

MIT

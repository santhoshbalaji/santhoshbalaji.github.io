// Draws the product overviews (assets/projects/*-features.webp) from the real screens in features/.
// Each overview uses that product's own design system: typeface, colours, corners, labels and background,
// taken from tarkso.com, fimra.cloud, nammatn.in and oriv.dev on 31 December 2026.
// `npm run features`. Runs headless in the installed Chrome.
import { chromium } from "@playwright/test";
import { readFile } from "node:fs/promises";
import sharp from "sharp";

const data = async (file, type) => `data:${type};base64,${(await readFile(file)).toString("base64")}`;
const shot = (name) => data(`features/${name}.webp`, "image/webp");
const art = (name) => data(`features/brand/${name}.webp`, "image/webp");
const face = async (family, file, weight) => `@font-face{font-family:"${family}";font-weight:${weight};src:url(${await data(`features/brand/${file}.woff2`, "font/woff2")})}`;

// Areas are "column / row / column / row" on a 12 × 12 grid.
const LAYOUT = { brand: "1/1/5/5", wide: "5/1/13/8", tall: "1/5/5/13", low: "5/8/10/13", one: "10/8/13/11", two: "10/11/13/13" };
const MIRROR = { brand: "9/1/13/5", wide: "1/1/9/8", tall: "9/5/13/13", low: "4/8/9/13", one: "1/8/4/11", two: "1/11/4/13" };
const products = {
  tarkso: {
    name: "Tarkso", line: "Maps, analysis and field work in one place", layout: LAYOUT,
    wide: ["tarkso-map", "Make a map", "Style layers and see the change at once", "0 0", "© OpenMapTiles, © OpenStreetMap contributors"],
    tall: ["tarkso-field", "Tarkso Field", "Record a visit on the phone, also without a signal", "50% 0"],
    low: ["tarkso-dashboard", "Publish a dashboard", "Totals, charts and maps from the same layers", "50% 0"],
    one: ["Your files", "CSV, GeoJSON, zipped Shapefile or a live feed"], two: ["For developers", "API, webhooks and MCP"],
    // Inter, warm paper, green for the brand, brown for actions, and the river landscape.
    fonts: [["Inter", "inter", "100 900"]],
    css: async () => `body{background:#f7f4ef;color:#1a1613;font-family:Inter}section{background:#fff;border-radius:14px;box-shadow:0 0 0 1px #e1dad0}
      h1{font-weight:660;letter-spacing:-.05em}h2{font-weight:640;letter-spacing:-.035em}p{color:#4e4740}
      .brand{background:linear-gradient(#fcf6efd9 62%,#fcf6ef00 84%),url(${await art("tarkso")}) 62% 34%/150%;justify-content:flex-start}
      .brand h1{margin-top:20px}.brand p{color:#1a1613;font-weight:500}.brand>img{border-radius:12px}
      .tall h2{color:#0e6b46}.one{background:#0e6b46;box-shadow:none}.one h2,.one p{color:#fff}.two{background:#fcf6ef}.two h2{color:#87420d}
      .frame{border-radius:9px;box-shadow:0 0 0 1px #e1dad0}`,
  },
  fimra: {
    name: "Open FIMRA", line: "A public forest fire map for India", layout: MIRROR,
    wide: ["fimra-map", "Possible fires in the last 24 hours", "Seen by satellites, not confirmed", "0 0", "Boundaries: Survey of India. Tree cover: ESA WorldCover 2021"],
    tall: ["fimra-state", "Every state and district", "With its own page and history", "50% 0"],
    low: ["fimra-season", "The season, day by day", "Compared fairly with last year", "50% 0"],
    one: ["Open data", "Daily and monthly files, free to reuse with credit"], two: ["Open source", "AGPL 3.0 licence"],
    // IBM Plex Sans, white, thin lines, small corners and near-black. Red stays with the fires on the map.
    fonts: [["Plex", "plex", "100 700"]],
    css: async () => `body{background:#f3f5f7;color:#10181f;font-family:Plex}section{background:#fff;border-radius:10px;box-shadow:0 0 0 1px #e2e7eb}
      h1{font-weight:600;letter-spacing:-.03em}h2{font-weight:600;letter-spacing:-.015em}p{color:#53616d}
      .brand{background:#0d1318;box-shadow:none}.brand h1{color:#eef3f7}.brand p{color:#a3b3c0}
      .frame{border-radius:6px;box-shadow:0 0 0 1px #e2e7eb}.tall .frame{border-radius:10px 10px 0 0}`,
  },
  nammatn: {
    name: "NammaTN", line: "Report a local issue. Follow it in public.", layout: LAYOUT,
    wide: ["nammatn-issues", "The issues board", "Every report is tied to a place in Tamil Nadu", "100% 0"],
    tall: ["nammatn-benefits", "Which benefits can I get?", "Your answers stay on your device", "50% 0"],
    low: ["nammatn-explore", "Know your government", "Departments, budget, services and jobs", "100% 0"],
    one: ["Verified by neighbours", "Three people nearby confirm a report, and a fix"], two: ["தமிழ் and English", "One switch for the whole site"],
    // Plus Jakarta Sans with Noto Sans Tamil, maroon, white cards with thin borders, and the heritage drawing.
    fonts: [["Jakarta", "jakarta-400", "400"], ["Jakarta", "jakarta-800", "800"], ["Tamil", "tamil-700", "700 800"]],
    css: async () => `body{background:#f3f1ee;color:#25282c;font-family:Jakarta,Tamil}section{background:#fff;border-radius:14.4px;box-shadow:0 0 0 1px #e5e7eb,0 8px 24px -8px #1112161c}
      h1{font-weight:800;letter-spacing:-.03em}h2{font-weight:800;letter-spacing:-.025em}p{color:#696e77}
      .brand{background:linear-gradient(90deg,#fcfcfde6,#fcfcfd80),url(${await art("nammatn")}) 100% 60%/cover}.brand h1{color:#7a0000}.brand p{color:#25282c}
      .one{background:#7a0000;box-shadow:none}.one h2{color:#fff}.one p{color:#fadede}.two h2{color:#a00000}
      .frame{border-radius:11px;box-shadow:0 0 0 1px #e5e7eb}`,
  },
  oriv: {
    name: "Oriv", line: "A private browser for Mac and iPhone", layout: MIRROR,
    wide: ["oriv-split", "Two pages side by side", "Each profile keeps its own logins", "0 0"],
    tall: ["oriv-iphone", "On iPhone", "In testing, before the App Store", "50% 0"],
    low: ["oriv-agent", "Agents ask first", "You allow each website, for a limited time", "50% 100%"],
    one: ["Blocks ads and trackers", "On this device, with exceptions for any site"], two: ["Free and open source", "MIT licence"],
    // Manrope and DM Sans, the sea, petrol ink, pale blue bands and large round corners.
    fonts: [["Manrope", "manrope", "200 800"], ["DM", "dm-sans", "100 900"]],
    css: async () => `body{background:#dcebef;color:#102f39;font-family:DM}section{background:#f8faf8;border-radius:28px}
      h1,h2{font-family:Manrope}h1{font-weight:760;letter-spacing:-.055em}h2{font-weight:700;letter-spacing:-.035em}p{color:#3d5963}
      .brand{background:url(${await art("oriv")}) 50% 0/182%;justify-content:flex-start}.brand h1{margin-top:18px}.brand p{color:#102f39;font-weight:560}
      .one{background:#104457}.one h2,.one p{color:#edf7f7}
      .frame{border-radius:14px;box-shadow:0 0 0 1px #102f391f,0 16px 30px -16px #06212840}`,
  },
};

const browser = await chromium.launch({ channel: "chrome", headless: true });
try {
  await Promise.all(Object.entries(products).map(async ([id, p]) => {
    const page = await browser.newPage({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 1.5 });
    const picture = async (kind) => {
      const [file, title, text, position, credit] = p[kind];
      return `<section class="shot ${kind}" style="grid-area:${area(p.layout[kind])}"><header><h2>${title}</h2><p>${text}</p></header><div class="frame"><img src="${await shot(file)}" style="object-position:${position}">${credit ? `<small>${credit}</small>` : ""}</div></section>`;
    };
    const words = (kind) => `<section class="words ${kind}" style="grid-area:${area(p.layout[kind])}"><h2>${p[kind][0]}</h2><p>${p[kind][1]}</p></section>`;
    const logo = await data(`assets/logos/${id}.svg`, "image/svg+xml");
    await page.setContent(`<!doctype html><meta charset="utf-8"><style>${(await Promise.all(p.fonts.map((f) => face(...f)))).join("")}
      *{box-sizing:border-box;margin:0}body{width:1600px;height:1000px;padding:28px;display:grid;grid-template:repeat(12,minmax(0,1fr))/repeat(12,minmax(0,1fr));gap:16px;-webkit-font-smoothing:antialiased}
      section{overflow:hidden;min-width:0;min-height:0}h1{font-size:62px;line-height:1}h2{font-size:27px;line-height:1.2}p{font-size:19px;line-height:1.35}
      .brand{padding:32px;display:flex;flex-direction:column;justify-content:space-between}.brand img{width:76px;height:76px;border-radius:18px}.brand p{font-size:21px;margin-top:12px}
      .shot{display:flex;flex-direction:column}.shot header{padding:22px 26px 16px}.shot p{margin-top:4px}
      .frame{position:relative;flex:1;min-height:0;margin:0 18px 18px;overflow:hidden}.frame img{display:block;width:100%;height:100%;object-fit:cover}
      .tall .frame{margin:0 42px;border-radius:26px 26px 0 0}
      .frame small{position:absolute;right:0;bottom:0;padding:5px 10px;background:#ffffffe6;color:#4b545c;font-size:13px;border-top-left-radius:8px}
      .words{padding:22px 26px;display:flex;flex-direction:column;justify-content:flex-end}.words p{margin-top:6px}
      ${await p.css()}
    </style><section class="brand" style="grid-area:${area(p.layout.brand)}"><img src="${logo}"><div><h1>${p.name}</h1><p>${p.line}</p></div></section>${await picture("wide")}${await picture("tall")}${await picture("low")}${words("one")}${words("two")}`);
    await page.evaluate(() => Promise.all([document.fonts.ready, ...[...document.images].map((image) => image.decode())]));
    const [cut, missing] = await page.evaluate(() => [
      [...document.querySelectorAll("section")].filter((s) => s.scrollHeight > s.clientHeight + 1 || s.scrollWidth > s.clientWidth + 1).map((s) => s.innerText),
      [...document.fonts].filter((f) => f.status !== "loaded").map((f) => `${f.family} ${f.weight}`),
    ]);
    if (cut.length) throw new Error(`${id}: text does not fit: ${cut.join(" | ")}`);
    if (missing.length) throw new Error(`${id}: typeface not used: ${missing.join(", ")}`);
    await sharp(await page.screenshot()).webp({ quality: 84 }).toFile(`assets/projects/${id}-features.webp`);
    console.log(`Drew ${id}.`);
    await page.close();
  }));
} finally { await browser.close(); }

// "column/row/column/row" to CSS order "row / column / row / column".
function area(text) { const [c1, r1, c2, r2] = text.split("/"); return `${r1}/${c1}/${r2}/${c2}`; }

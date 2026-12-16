// Shared file reading for Overdue pages: CSV, Excel (.xlsx), and Indian-style dates.
// No libraries: .xlsx is a zip of XML files, unzipped with the browser's own DecompressionStream.

function parseCSV(text) {
  const rows = []; let row = [], cell = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"' && text[i+1] === '"') { cell += '"'; i++; } else if (c === '"') q = false; else cell += c; }
    else if (c === '"') q = true;
    else if (c === ",") { row.push(cell); cell = ""; }
    else if (c === "\n" || c === "\r") { if (c === "\r" && text[i+1] === "\n") i++; row.push(cell); rows.push(row); row = []; cell = ""; }
    else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows.filter(r => r.some(x => String(x).trim()));
}

// Read a zip archive into { path: Uint8Array }.
async function unzip(buf) {
  const v = new DataView(buf), u8 = new Uint8Array(buf), files = {};
  let eocd = -1;
  for (let i = buf.byteLength - 22; i >= Math.max(0, buf.byteLength - 65557); i--)
    if (v.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
  if (eocd < 0) throw new Error("not a zip");
  let p = v.getUint32(eocd + 16, true);
  const count = v.getUint16(eocd + 10, true), dec = new TextDecoder();
  for (let k = 0; k < count; k++) {
    const method = v.getUint16(p + 10, true), size = v.getUint32(p + 20, true);
    const nLen = v.getUint16(p + 28, true), xLen = v.getUint16(p + 30, true), cLen = v.getUint16(p + 32, true);
    const name = dec.decode(u8.subarray(p + 46, p + 46 + nLen)), off = v.getUint32(p + 42, true);
    const start = off + 30 + v.getUint16(off + 26, true) + v.getUint16(off + 28, true);
    const data = u8.subarray(start, start + size);
    files[name] = method === 0 ? data
      : new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).arrayBuffer());
    p += 46 + nLen + xLen + cLen;
  }
  return files;
}

// First worksheet of an .xlsx as an array of rows (arrays of strings).
async function parseXLSX(buf) {
  const files = await unzip(buf), dec = new TextDecoder(), xml = s => new DOMParser().parseFromString(s, "application/xml");
  const shared = files["xl/sharedStrings.xml"]
    ? [...xml(dec.decode(files["xl/sharedStrings.xml"])).getElementsByTagName("si")].map(si => [...si.getElementsByTagName("t")].map(t => t.textContent).join(""))
    : [];
  // Find the first sheet in workbook order.
  let sheet = Object.keys(files).filter(f => /^xl\/worksheets\/sheet\d+\.xml$/.test(f)).sort((a, b) => parseInt(a.match(/\d+/)) - parseInt(b.match(/\d+/)))[0];
  try {
    const wb = xml(dec.decode(files["xl/workbook.xml"])), rels = xml(dec.decode(files["xl/_rels/workbook.xml.rels"]));
    const rid = wb.getElementsByTagName("sheet")[0].getAttribute("r:id");
    const target = [...rels.getElementsByTagName("Relationship")].find(r => r.getAttribute("Id") === rid).getAttribute("Target");
    const path = target.startsWith("/") ? target.slice(1) : "xl/" + target;
    if (files[path]) sheet = path;
  } catch {}
  if (!sheet) throw new Error("no worksheet");
  const col = ref => [...ref.replace(/\d+/g, "")].reduce((n, ch) => n * 26 + ch.charCodeAt(0) - 64, 0) - 1;
  const rows = [];
  for (const r of xml(dec.decode(files[sheet])).getElementsByTagName("row")) {
    const row = [];
    for (const c of r.getElementsByTagName("c")) {
      const t = c.getAttribute("t"), vEl = c.getElementsByTagName("v")[0];
      let val = vEl ? vEl.textContent : "";
      if (t === "s") val = shared[+val] ?? "";
      else if (t === "inlineStr") val = [...c.getElementsByTagName("t")].map(x => x.textContent).join("");
      row[col(c.getAttribute("r"))] = val;
    }
    rows.push(Array.from(row, x => x ?? ""));
  }
  return rows.filter(r => r.some(x => String(x).trim()));
}

// Turn a File into rows, whatever its type.
async function readRows(file) {
  if (/\.xls$/i.test(file.name)) throw new Error("Old .xls format: in Excel use File → Save As → Excel Workbook (.xlsx) or CSV, then upload that.");
  if (/\.xlsx$/i.test(file.name)) return parseXLSX(await file.arrayBuffer());
  return parseCSV(await file.text());
}

// Dates the way Indian businesses write them.
// 2026-12-05 (ISO), 05/12/2026 or 05-12-26 (DAY first, as Tally and Indian Excel do), 5-Dec-2026, and Excel serial numbers.
const MONTHS = { jan:0, feb:1, mar:2, apr:3, may:4, jun:5, jul:6, aug:7, sep:8, oct:9, nov:10, dec:11 };
function toDate(v) {
  const s = String(v ?? "").trim();
  if (!s) return new Date(NaN);
  if (/^\d+(\.\d+)?$/.test(s)) { const n = +s; if (n > 20000 && n < 80000) return new Date(Math.round((n - 25569) * 864e5) + new Date().getTimezoneOffset() * 6e4); }
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) return new Date(+m[1], m[2] - 1, +m[3]);
  m = s.match(/^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{2,4})$/);
  if (m) { const y = +m[3] < 100 ? 2000 + +m[3] : +m[3]; return new Date(y, m[2] - 1, +m[1]); }
  m = s.match(/^(\d{1,2})[\s\-\/]([A-Za-z]{3})[A-Za-z]*[\s\-\/,]+(\d{2,4})$/);
  if (m && MONTHS[m[2].toLowerCase()] != null) { const y = +m[3] < 100 ? 2000 + +m[3] : +m[3]; return new Date(y, MONTHS[m[2].toLowerCase()], +m[1]); }
  return new Date(s);
}

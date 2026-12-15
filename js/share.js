// Boodschappenlijst delen: als tekst (kopiëren/delen) of als PDF.
// groups: [{ name, icon, items: [{ qty: '500 g', name: 'Gehakt', note: '' }] }]

export function listText(groups, title) {
  const lines = [title, ''];
  for (const g of groups) {
    lines.push(`${g.icon} ${g.name}`);
    for (const it of g.items) lines.push(`• ${it.qty ? `${it.qty} ` : ''}${it.name}${it.note ? ` (${it.note})` : ''}`);
    lines.push('');
  }
  return lines.join('\n').trim();
}

// ---------- Kleine PDF-maker (A4, Helvetica, zonder bibliotheek) ----------

const W = 595.28;
const H = 841.89;
const M = 50;

// Tekens buiten Latin-1 omzetten naar WinAnsi; emoji en dergelijke vallen weg.
const WIN = { '€': 0x80, '‚': 0x82, '„': 0x84, '…': 0x85, '‘': 0x91, '’': 0x92, '“': 0x93, '”': 0x94, '•': 0x95, '–': 0x96, '—': 0x97, '½': 0xbd, '¼': 0xbc, '¾': 0xbe };
function ansi(s) {
  let out = '';
  for (const ch of String(s).normalize('NFC')) {
    const c = ch.codePointAt(0);
    if (WIN[ch]) out += String.fromCharCode(WIN[ch]);
    else if (c >= 0x20 && c <= 0x7e) out += ch;
    else if (c >= 0xa0 && c <= 0xff) out += ch;
    else if (/\s/.test(ch)) out += ' ';
  }
  return out.replace(/\s+/g, ' ').trim();
}
const pdfStr = (s) => `(${s.replace(/[\\()]/g, (c) => `\\${c}`)})`;

// Ruwe breedte van Helvetica (gemiddeld ~0,52 em; hoofdletters en m/w breder).
function width(s, size) {
  let w = 0;
  for (const ch of s) w += /[A-Z]|[mwMW@%]/.test(ch) ? 0.68 : /[ilj.,:;'|!I ]/.test(ch) ? 0.28 : 0.52;
  return w * size;
}
function wrap(s, size, max) {
  const words = s.split(' ');
  const lines = [];
  let cur = '';
  for (const w of words) {
    const next = cur ? `${cur} ${w}` : w;
    if (cur && width(next, size) > max) { lines.push(cur); cur = w; } else cur = next;
  }
  if (cur) lines.push(cur);
  return lines;
}

export function listPdf(groups, title, subtitle) {
  const pages = [];
  let ops = [];
  let y = H - M;
  const newPage = () => { if (ops.length) pages.push(ops.join('\n')); ops = []; y = H - M; };
  const need = (h) => { if (y - h < M) newPage(); };
  const text = (s, x, yy, size, bold = false, gray = 0) => ops.push(`BT /${bold ? 'F2' : 'F1'} ${size} Tf ${gray} g ${x.toFixed(1)} ${yy.toFixed(1)} Td ${pdfStr(s)} Tj ET`);

  text(ansi(title), M, y - 22, 22, true);
  y -= 30;
  if (subtitle) { text(ansi(subtitle), M, y - 12, 11, false, 0.4); y -= 20; }
  y -= 6;

  const box = 9;
  const indent = M + box + 9;
  for (const g of groups) {
    need(22 + 20);
    y -= 14;
    text(ansi(g.name), M, y - 13, 13, true, 0.15);
    ops.push(`0.8 G 0.5 w ${M} ${(y - 18).toFixed(1)} m ${W - M} ${(y - 18).toFixed(1)} l S`);
    y -= 24;
    for (const it of g.items) {
      const label = ansi(`${it.qty ? `${it.qty} ` : ''}${it.name}`);
      const note = it.note ? ansi(it.note) : '';
      const lines = wrap(label, 12, W - indent - M);
      const noteLines = note ? wrap(note, 10, W - indent - M) : [];
      need(lines.length * 16 + noteLines.length * 13 + 4);
      ops.push(`0 G 0.9 w ${M.toFixed(1)} ${(y - 11).toFixed(1)} ${box} ${box} re S`);
      lines.forEach((l, i) => text(l, indent, y - 10 - i * 16, 12));
      y -= lines.length * 16;
      noteLines.forEach((l, i) => text(l, indent, y - 7 - i * 13, 10, false, 0.45));
      y -= noteLines.length * 13 + 4;
    }
  }
  newPage();

  // Objecten: 1 catalogus, 2 pagina's, 3-4 lettertypen, daarna per pagina een pagina + inhoud.
  const objs = [];
  const kids = pages.map((_, i) => `${5 + i * 2} 0 R`).join(' ');
  objs[1] = '<< /Type /Catalog /Pages 2 0 R >>';
  objs[2] = `<< /Type /Pages /Kids [${kids}] /Count ${pages.length} >>`;
  objs[3] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>';
  objs[4] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>';
  pages.forEach((content, i) => {
    const p = 5 + i * 2;
    objs[p] = `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${p + 1} 0 R >>`;
    objs[p + 1] = `<< /Length ${content.length} >>\nstream\n${content}\nendstream`;
  });
  let out = '%PDF-1.4\n%\xe2\xe3\xcf\xd3\n';
  const offsets = [];
  for (let i = 1; i < objs.length; i++) {
    offsets[i] = out.length;
    out += `${i} 0 obj\n${objs[i]}\nendobj\n`;
  }
  const xref = out.length;
  out += `xref\n0 ${objs.length}\n0000000000 65535 f \n`;
  for (let i = 1; i < objs.length; i++) out += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  out += `trailer\n<< /Size ${objs.length} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  const bytes = new Uint8Array(out.length);
  for (let i = 0; i < out.length; i++) bytes[i] = out.charCodeAt(i) & 0xff;
  return new Blob([bytes], { type: 'application/pdf' });
}

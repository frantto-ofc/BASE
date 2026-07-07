import type { AppData } from '../types';
import { fileStore } from '../storage';
import { store } from '../store/store';
import {
  installmentPaid,
  installmentStatus,
  projectFinance,
} from '../store/selectors';
import type { TFunction, Formatters } from '../store/hooks';
import type { TranslationKey } from '../i18n';

// ---- Download helpers ------------------------------------------------------

export function downloadBlob(filename: string, blob: Blob): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

function stamp(): string {
  return new Date().toISOString().slice(0, 10);
}

// ---- Full JSON backup (data + binary attachments) -----------------------------

interface BackupFileEntry {
  type: string;
  base64: string;
}

interface BackupPayload {
  app: 'studio-finance';
  exportedAt: string;
  data: AppData;
  files: Record<string, BackupFileEntry>;
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const url = reader.result as string;
      resolve(url.slice(url.indexOf(',') + 1));
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

function base64ToBlob(base64: string, type: string): Blob {
  const bin = atob(base64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Blob([bytes], { type });
}

export async function exportBackup(data: AppData): Promise<void> {
  await store.flush();
  const files: Record<string, BackupFileEntry> = {};
  for (const id of await fileStore.keys()) {
    const blob = await fileStore.get(id);
    if (blob) files[id] = { type: blob.type, base64: await blobToBase64(blob) };
  }
  const payload: BackupPayload = {
    app: 'studio-finance',
    exportedAt: new Date().toISOString(),
    data,
    files,
  };
  downloadBlob(
    `studio-finance-backup-${stamp()}.json`,
    new Blob([JSON.stringify(payload)], { type: 'application/json' }),
  );
}

/** Restores a backup file. Throws on invalid payloads (caller shows a toast). */
export async function importBackup(file: File): Promise<void> {
  const payload = JSON.parse(await file.text()) as Partial<BackupPayload>;
  if (payload.app !== 'studio-finance' || !payload.data) {
    throw new Error('invalid backup');
  }
  await fileStore.clear();
  for (const [id, entry] of Object.entries(payload.files ?? {})) {
    await fileStore.put(id, base64ToBlob(entry.base64, entry.type));
  }
  store.replaceAll(payload.data);
}

// ---- Tabular datasets shared by CSV / Excel / PDF --------------------------------

export interface Sheet {
  name: string;
  header: string[];
  rows: (string | number)[][];
}

/** Builds every module's dataset with human-readable, translated values. */
export function buildSheets(data: AppData, t: TFunction): Sheet[] {
  const clientName = (id: string | null) => data.clients.find((c) => c.id === id)?.name ?? '';
  const projectName = (id: string | null) => data.projects.find((p) => p.id === id)?.name ?? '';
  const tk = (key: string) => t(key as TranslationKey);

  return [
    {
      name: tk('nav.clients'),
      header: [
        tk('clients.name'),
        tk('clients.company'),
        tk('clients.email'),
        tk('clients.phone'),
        tk('clients.whatsapp'),
        tk('clients.taxId'),
        tk('clients.address'),
        tk('clients.notes'),
      ],
      rows: data.clients.map((c) => [
        c.name,
        c.company,
        c.email,
        c.phone,
        c.whatsapp,
        c.taxId,
        c.address,
        c.notes,
      ]),
    },
    {
      name: tk('nav.projects'),
      header: [
        tk('projects.name'),
        tk('projects.client'),
        tk('projects.status'),
        tk('projects.category'),
        tk('projects.owner'),
        tk('projects.startDate'),
        tk('projects.dueDate'),
        tk('projects.progress'),
        tk('projects.totalValue'),
        tk('projects.received'),
        tk('projects.pending'),
        tk('projects.costs'),
        tk('projects.profit'),
        tk('projects.profitMargin'),
      ],
      rows: data.projects.map((p) => {
        const f = projectFinance(data, p.id);
        return [
          p.name,
          clientName(p.clientId),
          tk(`status.${p.status}`),
          p.category,
          p.owner,
          p.startDate,
          p.dueDate,
          `${p.progress}%`,
          f.total,
          f.received,
          f.pending,
          f.costs,
          f.profit,
          `${f.margin.toFixed(1)}%`,
        ];
      }),
    },
    {
      name: tk('projects.installments'),
      header: [
        tk('projects.client'),
        tk('revenues.project'),
        tk('inst.description'),
        tk('inst.amount'),
        tk('inst.paidAmount'),
        tk('inst.dueDate'),
        tk('projects.status'),
      ],
      rows: data.installments.map((i) => {
        const project = data.projects.find((p) => p.id === i.projectId);
        return [
          clientName(project?.clientId ?? null),
          project?.name ?? '',
          i.description,
          i.amount,
          installmentPaid(i),
          i.dueDate,
          tk(`inst.${installmentStatus(i)}`),
        ];
      }),
    },
    {
      name: tk('nav.expenses'),
      header: [
        tk('expenses.kind'),
        tk('expenses.category'),
        tk('expenses.description'),
        tk('expenses.amount'),
        tk('expenses.date'),
        tk('pay.method'),
        tk('expenses.project'),
        tk('expenses.notes'),
      ],
      rows: data.expenses.map((e) => [
        tk(`expenses.kind.${e.kind}`),
        tk(`expcat.${e.category}`),
        e.description,
        e.amount,
        e.date,
        tk(`pay.${e.paymentMethod}`),
        projectName(e.projectId),
        e.notes,
      ]),
    },
    {
      name: tk('nav.revenues'),
      header: [
        tk('revenues.description'),
        tk('revenues.client'),
        tk('revenues.project'),
        tk('revenues.category'),
        tk('revenues.amount'),
        tk('revenues.date'),
        tk('revenues.status'),
      ],
      rows: data.revenues.map((r) => [
        r.description,
        clientName(r.clientId),
        projectName(r.projectId),
        tk(`revcat.${r.category}`),
        r.amount,
        r.date,
        r.status === 'received' ? tk('revenues.received') : tk('revenues.pending'),
      ]),
    },
  ];
}

// ---- CSV ---------------------------------------------------------------------------

function csvEscape(v: string | number): string {
  const s = String(v ?? '');
  return /[",\n;]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
}

export function sheetToCSV(sheet: Sheet): string {
  const lines = [sheet.header, ...sheet.rows].map((row) => row.map(csvEscape).join(','));
  // BOM so Excel opens UTF-8 accents correctly.
  return `﻿${lines.join('\r\n')}`;
}

export function exportCSV(data: AppData, t: TFunction): void {
  for (const sheet of buildSheets(data, t)) {
    const safe = sheet.name.toLowerCase().replaceAll(/[^\p{L}\d]+/gu, '-');
    downloadBlob(
      `studio-finance-${safe}-${stamp()}.csv`,
      new Blob([sheetToCSV(sheet)], { type: 'text/csv;charset=utf-8' }),
    );
  }
}

// ---- Excel (SpreadsheetML 2003 — multi-worksheet, opens natively in Excel) ------------

function xmlEscape(v: string | number): string {
  return String(v ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function sheetToXml(sheet: Sheet): string {
  const headerCells = sheet.header
    .map((h) => `<Cell ss:StyleID="hd"><Data ss:Type="String">${xmlEscape(h)}</Data></Cell>`)
    .join('');
  const bodyRows = sheet.rows
    .map(
      (row) =>
        `<Row>${row
          .map((cell) =>
            typeof cell === 'number'
              ? `<Cell><Data ss:Type="Number">${cell}</Data></Cell>`
              : `<Cell><Data ss:Type="String">${xmlEscape(cell)}</Data></Cell>`,
          )
          .join('')}</Row>`,
    )
    .join('');
  // Worksheet names: max 31 chars, no special chars.
  const name = xmlEscape(sheet.name.replaceAll(/[\\/?*[\]:]/g, ' ').slice(0, 31));
  return `<Worksheet ss:Name="${name}"><Table><Row>${headerCells}</Row>${bodyRows}</Table></Worksheet>`;
}

export function exportExcel(data: AppData, t: TFunction): void {
  const sheets = buildSheets(data, t).map(sheetToXml).join('');
  const xml =
    `<?xml version="1.0" encoding="UTF-8"?>` +
    `<?mso-application progid="Excel.Sheet"?>` +
    `<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" ` +
    `xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">` +
    `<Styles><Style ss:ID="hd"><Font ss:Bold="1"/></Style></Styles>` +
    sheets +
    `</Workbook>`;
  downloadBlob(
    `studio-finance-${stamp()}.xls`,
    new Blob([xml], { type: 'application/vnd.ms-excel' }),
  );
}

// ---- PDF (styled print window — user saves as PDF) --------------------------------------

export function exportPDF(data: AppData, t: TFunction, fmt: Formatters, title: string): void {
  const sheets = buildSheets(data, t);
  const tables = sheets
    .map(
      (sheet) => `
        <h2>${xmlEscape(sheet.name)}</h2>
        <table>
          <thead><tr>${sheet.header.map((h) => `<th>${xmlEscape(h)}</th>`).join('')}</tr></thead>
          <tbody>
            ${sheet.rows
              .map(
                (row) =>
                  `<tr>${row
                    .map((c) =>
                      typeof c === 'number'
                        ? `<td class="num">${xmlEscape(fmt.money(c))}</td>`
                        : `<td>${xmlEscape(c)}</td>`,
                    )
                    .join('')}</tr>`,
              )
              .join('')}
          </tbody>
        </table>`,
    )
    .join('');

  printHtml(`
    <h1>${xmlEscape(title)}</h1>
    <p class="sub">${xmlEscape(data.settings.studioName)} · ${new Date().toLocaleDateString()}</p>
    ${tables}
  `);
}

/** Opens a print-ready window with the given body HTML (report exports). */
export function printHtml(body: string): void {
  const win = window.open('', '_blank', 'width=1000,height=800');
  if (!win) return;
  win.document.write(`<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<title>Studio Finance</title>
<style>
  body { font-family: system-ui, -apple-system, 'Segoe UI', sans-serif; color: #111; margin: 32px; font-size: 12px; }
  h1 { font-size: 20px; margin: 0 0 2px; }
  h2 { font-size: 14px; margin: 22px 0 8px; }
  .sub { color: #666; margin: 0 0 8px; }
  table { width: 100%; border-collapse: collapse; margin-bottom: 12px; }
  th { text-align: left; font-size: 10px; text-transform: uppercase; letter-spacing: .04em; color: #666; border-bottom: 1px solid #ccc; padding: 6px 8px; }
  td { padding: 6px 8px; border-bottom: 1px solid #eee; vertical-align: top; }
  td.num { text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; }
  @media print { body { margin: 12mm; } }
</style>
</head>
<body>${body}</body>
</html>`);
  win.document.close();
  win.focus();
  // Give the window a tick to render before the print dialog.
  setTimeout(() => win.print(), 300);
}

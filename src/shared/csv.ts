// Utilidad CSV escrita a mano (sin librerías): exporta e importa datos.
// Formato: primera fila = encabezados, filas siguientes = valores.
// Soporta comillas dobles, comas y saltos de línea dentro de un campo (RFC 4180 básico).

export type CsvRow = Record<string, string>;

/** Escapa un valor para CSV. Si trae coma, comilla o salto de línea, se envuelve en comillas. */
function escapeCell(value: unknown): string {
  const text = value === null || value === undefined ? '' : String(value);
  if (/[",\n\r]/.test(text)) {
    // Las comillas dobles se duplican dentro de un campo entrecomillado.
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

/** Convierte objetos a texto CSV usando las columnas indicadas (en ese orden). */
export function toCsv(rows: readonly CsvRow[], columns: readonly string[]): string {
  const header = columns.map(escapeCell).join(',');
  const lines = rows.map((row) => columns.map((col) => escapeCell(row[col] ?? '')).join(','));
  return [header, ...lines].join('\r\n') + '\r\n';
}

/**
 * Parsea un CSV a filas (objetos). La primera fila define los encabezados.
 * Implementa un pequeño autómata para respetar comillas y comas dentro de campos.
 */
export function parseCsv(text: string): CsvRow[] {
  // Normalizo saltos de línea y quito BOM si viene de Excel.
  const input = text.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const rows: string[][] = [];
  let current = '';
  let row: string[] = [];
  let inQuotes = false;

  for (let i = 0; i < input.length; i++) {
    const ch = input[i] as string;
    if (inQuotes) {
      if (ch === '"' && input[i + 1] === '"') {
        // Comilla escapada ("") dentro de un campo entrecomillado.
        current += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false; // cierra comillas
      } else {
        current += ch; // cualquier cosa dentro de comillas es literal
      }
    } else {
      if (ch === '"') {
        inQuotes = true; // abre comillas
      } else if (ch === ',') {
        row.push(current);
        current = '';
      } else if (ch === '\n') {
        row.push(current);
        // Ignoro filas completamente vacías (por ejemplo salto de línea final).
        if (!(row.length === 1 && row[0] === '')) rows.push(row);
        row = [];
        current = '';
      } else {
        current += ch;
      }
    }
  }
  // Última celda/fila si el archivo no termina en salto de línea.
  if (current.length > 0 || row.length > 0) {
    row.push(current);
    if (!(row.length === 1 && row[0] === '')) rows.push(row);
  }

  if (rows.length === 0) return [];
  const headers = (rows[0] as string[]).map((h) => h.trim());
  const result: CsvRow[] = [];
  for (let i = 1; i < rows.length; i++) {
    const values = rows[i] as string[];
    const obj: CsvRow = {};
    for (let c = 0; c < headers.length; c++) {
      const key = headers[c] as string;
      if (key) obj[key] = values[c] ?? '';
    }
    result.push(obj);
  }
  return result;
}

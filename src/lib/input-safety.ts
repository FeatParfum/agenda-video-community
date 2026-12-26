export function safeHttpUrl(value: string | null | undefined): string | undefined {
  if (!value) return undefined;
  try {
    const url = new URL(value);
    if ((url.protocol === "https:" || url.protocol === "http:") && !url.username && !url.password) return url.href;
  } catch { /* invalid URL */ }
  return undefined;
}

export function csvCell(value: string | number | null | undefined): string {
  let str = value === null || value === undefined ? "" : String(value);
  // Spreadsheet applications may evaluate formulas even inside CSV quotes.
  if (typeof value === "string" && /^(?:\s*[=+\-@]|\t|\r|\n)/.test(str)) str = "'" + str;
  return /[";\n\r]/.test(str) ? '"' + str.replace(/"/g, '""') + '"' : str;
}


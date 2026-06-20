export type CsvEmail = {
  sender?: string;
  subject?: string;
  body: string;
  timestamp?: string;
};

function parseLine(line: string) {
  const values: string[] = [];
  let current = "";
  let quoted = false;
  for (let index = 0; index < line.length; index += 1) {
    const char = line[index];
    if (char === '"' && quoted && line[index + 1] === '"') {
      current += '"';
      index += 1;
    } else if (char === '"') quoted = !quoted;
    else if (char === "," && !quoted) {
      values.push(current.trim());
      current = "";
    } else current += char;
  }
  values.push(current.trim());
  return values;
}

export function parseEmailCsv(text: string): CsvEmail[] {
  const lines = text.replace(/^\uFEFF/, "").split(/\r?\n/).filter((line) => line.trim());
  if (lines.length < 2) return [];
  const headers = parseLine(lines[0]).map((value) => value.toLowerCase());
  const bodyIndex = headers.indexOf("body");
  if (bodyIndex === -1) throw new Error("CSV must include a body column.");
  return lines.slice(1).map((line) => {
    const values = parseLine(line);
    const read = (name: string) => values[headers.indexOf(name)] || undefined;
    return { sender: read("sender"), subject: read("subject"), body: values[bodyIndex] || "", timestamp: read("timestamp") };
  }).filter((row) => row.body.trim());
}

export function classifiedToCsv(rows: Record<string, unknown>[]) {
  if (!rows.length) return "";
  const headers = ["timestamp", "sender", "subject", "body", "category", "confidence", "priority", "sentiment", "reason", "suggested_action", "suggested_reply", "run_id"];
  const escape = (value: unknown) => `"${String(value ?? "").replaceAll('"', '""')}"`;
  return [headers.join(","), ...rows.map((row) => headers.map((header) => escape(row[header])).join(","))].join("\n");
}

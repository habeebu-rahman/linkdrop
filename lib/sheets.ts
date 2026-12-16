export type LinkItem = {
  title: string;
  url: string;
  description: string;
  category: string;
  isVisible: boolean;
  badge: string;
};

function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;

  for (let i = 0; i < text.length; i++) {
    const char = text[i];

    if (char === '"') {
      if (quoted && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else {
        quoted = !quoted;
      }
    } else if (char === "," && !quoted) {
      row.push(cell.trim());
      cell = "";
    } else if ((char === "\n" || char === "\r") && !quoted) {
      if (char === "\r" && text[i + 1] === "\n") i++;
      row.push(cell.trim());
      if (row.some(Boolean)) rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += char;
    }
  }

  row.push(cell.trim());
  if (row.some(Boolean)) rows.push(row);
  return rows;
}

function normalizeHeader(value: string) {
  return value
    .replace(/^\uFEFF/, "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "_");
}

function parseBoolean(value: string) {
  return ["true", "1", "yes", "y"].includes(value.trim().toLowerCase());
}

export function parseSheetCsv(csv: string): LinkItem[] {
  const rows = parseCsv(csv.replace(/^\uFEFF/, ""));
  if (rows.length < 2) return [];

  const headers = rows[0].map(normalizeHeader);
  const get = (row: string[], key: string) => {
    const index = headers.indexOf(key);
    return index >= 0 ? (row[index] || "").trim() : "";
  };

  return rows
    .slice(1)
    .map((row) => ({
      title: get(row, "title"),
      url: get(row, "url"),
      description: get(row, "description"),
      category: get(row, "category") || "General",
      isVisible: parseBoolean(get(row, "isvisible")),
      badge: get(row, "badge"),
    }))
    .filter((item) => item.title && isSafeUrl(item.url));
}

export function isSafeUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

export const demoLinks: LinkItem[] = [
  {
    title: "New video: AI is changing everything",
    url: "https://www.youtube.com/",
    description: "Watch the latest breakdown and see what is happening behind the scenes.",
    category: "Latest",
    isVisible: true,
    badge: "NEW",
  },
  {
    title: "Get the project resources",
    url: "https://github.com/",
    description: "Source code, references and useful resources from the latest post.",
    category: "Resources",
    isVisible: true,
    badge: "FREE",
  },
  {
    title: "Community updates",
    url: "https://www.instagram.com/",
    description: "Follow along for updates, quick tips and new releases.",
    category: "Community",
    isVisible: true,
    badge: "",
  },
];

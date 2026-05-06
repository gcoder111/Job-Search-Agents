function splitMarkdownRow(line) {
  return line
    .trim()
    .replace(/^\||\|$/g, "")
    .split("|")
    .map((cell) => cell.trim());
}

function isSeparatorRow(line) {
  if (!line.includes("|")) {
    return false;
  }

  const cells = splitMarkdownRow(line);
  return cells.length > 0 && cells.every((cell) => /^:?-{3,}:?$/.test(cell));
}

export function parseMarkdownTables(markdown) {
  const lines = markdown.split(/\r?\n/);
  const tables = [];

  for (let index = 0; index < lines.length - 1; index += 1) {
    const headerLine = lines[index];
    const separatorLine = lines[index + 1];

    if (!headerLine.includes("|") || !isSeparatorRow(separatorLine)) {
      continue;
    }

    const headers = splitMarkdownRow(headerLine);
    const rows = [];
    index += 2;

    while (index < lines.length && lines[index].includes("|")) {
      const cells = splitMarkdownRow(lines[index]);
      if (cells.length === headers.length) {
        rows.push(
          Object.fromEntries(headers.map((header, cellIndex) => [header, cells[cellIndex]]))
        );
      }
      index += 1;
    }

    tables.push({ headers, rows });
  }

  return tables;
}

export function renderMarkdownTable(headers, rows) {
  const headerLine = `| ${headers.join(" | ")} |`;
  const separatorLine = `| ${headers.map(() => "---").join(" | ")} |`;
  const bodyLines = rows.map((row) => `| ${row.join(" | ")} |`);
  return [headerLine, separatorLine, ...bodyLines].join("\n");
}

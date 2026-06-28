import fs from "fs";
import path from "path";

export interface WikiDoc {
  name: string;
  title: string;
  content: string;
  section: string;
}

export interface WikiConfig {
  sectionMap?: Record<string, string>;
  sectionDefault?: string;
}

function extractTitle(content: string, fallback: string): string {
  const match = content.match(/^#\s+(.+)$/m);
  return match?.[1]?.trim() ?? fallback;
}

function deriveSection(relPath: string, config: WikiConfig): string {
  const root = relPath.split("/")[0];
  return config.sectionMap?.[root] ?? config.sectionDefault ?? root;
}

export function collectDocs(docsDir: string, config: WikiConfig = {}): WikiDoc[] {
  const docs: WikiDoc[] = [];

  if (!fs.existsSync(docsDir)) return docs;

  function walk(dir: string) {
    let entries: fs.Dirent[];
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }

    for (const entry of entries) {
      if (entry.isDirectory()) {
        walk(path.join(dir, entry.name));
      } else if (entry.name.endsWith(".md")) {
        const content = fs.readFileSync(path.join(dir, entry.name), "utf-8");
        const nameWithoutExt = entry.name.slice(0, -3);
        const relativeDir = path.relative(docsDir, dir).replace(/\\/g, "/");
        const name = relativeDir ? `${relativeDir}/${nameWithoutExt}` : nameWithoutExt;

        docs.push({
          name,
          title: extractTitle(content, nameWithoutExt),
          content,
          section: deriveSection(name, config),
        });
      }
    }
  }

  walk(docsDir);

  return docs.sort(
    (a, b) =>
      a.section.localeCompare(b.section) || a.title.localeCompare(b.title),
  );
}

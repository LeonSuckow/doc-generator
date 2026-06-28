import path from "path";
import { collectDocs } from "@/server";
import WikiPage from "@/components/wiki-page";

export default function WikiPageServer() {
  const docsDir = path.join(process.cwd(), "docs");
  const docs = collectDocs(docsDir, {
    sectionMap: {
      index: "Visão Geral",
      inicio: "Início Rápido",
      api: "Referência",
    },
  });

  return <WikiPage docs={docs} />;
}

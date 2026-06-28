"use client";

import { ChevronRight, Palette, Search, X } from "lucide-react";
import React, {
  startTransition,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "./collapsible";
import { ScrollArea } from "./scroll-area";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarProvider,
} from "./sidebar";

import type { WikiDoc } from "../server";

// Alterar aqui para mudar a senha de acesso à wiki
const WIKI_PASSWORD = "wiki123";

const SESSION_KEY = "wiki_authenticated";

// ── TOC ──────────────────────────────────────────────────

interface TocItem {
  id: string;
  text: string;
  level: 2 | 3;
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^\w\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .trim();
}

function extractToc(content: string): TocItem[] {
  const items: TocItem[] = [];
  for (const rawLine of content.split("\n")) {
    const line = rawLine.trimEnd();
    if (line.startsWith("### ")) {
      const text = line.slice(4).trim();
      items.push({ id: slugify(text), text, level: 3 });
    } else if (line.startsWith("## ")) {
      const text = line.slice(3).trim();
      items.push({ id: slugify(text), text, level: 2 });
    }
  }
  return items;
}

function headingText(children: React.ReactNode): string {
  if (typeof children === "string") return children;
  if (Array.isArray(children)) return children.map(headingText).join("");
  if (React.isValidElement(children))
    return headingText(
      (children.props as { children?: React.ReactNode }).children,
    );
  return "";
}

// ── Tree ─────────────────────────────────────────────────

interface TreeNode {
  segment: string;
  featurePath: string;
  doc: WikiDoc | null;
  children: TreeNode[];
}

function buildTree(docs: WikiDoc[], rootToStrip = ""): TreeNode[] {
  const root: TreeNode = {
    segment: "",
    featurePath: "",
    doc: null,
    children: [],
  };
  const rootLeaves: TreeNode[] = [];

  for (const doc of docs) {
    let featurePath = doc.name;

    if (rootToStrip) {
      if (featurePath === rootToStrip) featurePath = "";
      else if (featurePath.startsWith(rootToStrip + "/"))
        featurePath = featurePath.slice(rootToStrip.length + 1);
    }

    const allSegments = featurePath.split("/").filter(Boolean);

    // "index" as the last segment means this file is the parent folder's page,
    // not a child of its own — strip it so the doc attaches to the parent node.
    const isIndexFile =
      allSegments.length > 0 && allSegments[allSegments.length - 1] === "index";
    const effectiveSegments = isIndexFile
      ? allSegments.slice(0, -1)
      : allSegments;

    const segments = effectiveSegments.filter((seg, i) => {
      const isDynamic = seg.startsWith("[") && seg.endsWith("]");
      const isIntermediate = i < effectiveSegments.length - 1;
      return !(isDynamic && isIntermediate);
    });

    if (segments.length === 0) {
      rootLeaves.push({
        segment: "",
        featurePath: doc.name,
        doc,
        children: [],
      });
      continue;
    }

    let current = root;
    for (let i = 0; i < segments.length; i++) {
      const pathSoFar = segments.slice(0, i + 1).join("/");
      let child = current.children.find((c) => c.featurePath === pathSoFar);
      if (!child) {
        child = {
          segment: segments[i],
          featurePath: pathSoFar,
          doc: null,
          children: [],
        };
        current.children.push(child);
      }
      if (i === segments.length - 1) child.doc = doc;
      current = child;
    }
  }

  return [...rootLeaves, ...root.children];
}

// ── Markdown theme ────────────────────────────────────────

const PRESET_KEY = "wiki_theme_preset";
const CUSTOM_KEY = "wiki_theme_custom";

type ThemePreset = "dark" | "light" | "custom";

interface MarkdownTheme {
  // Markdown
  h1: string;
  h2: string;
  h3: string;
  h4: string;
  text: string;
  strong: string;
  blockquote: string;
  link: string;
  code: string;
  th: string;
  td: string;
  // UI
  sidebarBg: string;
  sidebarFg: string;
  sidebarActiveFg: string;
  sidebarBorder: string;
  sidebarAccent: string;
  insetBg: string;
  cardBg: string;
  cardBorder: string;
  codeSurface: string;
  codeBlockSurface: string;
}

const DARK_THEME: MarkdownTheme = {
  h1: "#f1f5f9",
  h2: "#e2e8f0",
  h3: "#cbd5e1",
  h4: "#94a3b8",
  text: "#94a3b8",
  strong: "#e2e8f0",
  blockquote: "#64748b",
  link: "#38bdf8",
  code: "#6ee7b7",
  th: "#94a3b8",
  td: "#cbd5e1",
  sidebarBg: "#0f172a",
  sidebarFg: "#94a3b8",
  sidebarActiveFg: "#f1f5f9",
  sidebarBorder: "#1e293b",
  sidebarAccent: "#1e293b",
  insetBg: "#020617",
  cardBg: "#0f172a",
  cardBorder: "#334155",
  codeSurface: "#1e293b",
  codeBlockSurface: "#020617",
};

const LIGHT_THEME: MarkdownTheme = {
  h1: "#0f172a",
  h2: "#1e293b",
  h3: "#334155",
  h4: "#475569",
  text: "#4b5563",
  strong: "#111827",
  blockquote: "#6b7280",
  link: "#0284c7",
  code: "#047857",
  th: "#374151",
  td: "#374151",
  sidebarBg: "#ffffff",
  sidebarFg: "#374151",
  sidebarActiveFg: "#0f172a",
  sidebarBorder: "#e5e7eb",
  sidebarAccent: "#f3f4f6",
  insetBg: "#f3f4f6",
  cardBg: "#ffffff",
  cardBorder: "#e5e7eb",
  codeSurface: "#e5e7eb",
  codeBlockSurface: "#f3f4f6",
};

const PRESET_THEMES: Record<Exclude<ThemePreset, "custom">, MarkdownTheme> = {
  dark: DARK_THEME,
  light: LIGHT_THEME,
};

const THEME_GROUPS: { label: string; keys: (keyof MarkdownTheme)[] }[] = [
  { label: "Interface", keys: ["sidebarBg", "sidebarFg", "insetBg", "cardBg"] },
  { label: "Títulos", keys: ["h1", "h2", "h3", "h4"] },
  { label: "Texto", keys: ["text", "strong", "blockquote"] },
  { label: "Links e código", keys: ["link", "code"] },
  { label: "Tabela", keys: ["th", "td"] },
];

const THEME_LABELS: Record<keyof MarkdownTheme, string> = {
  h1: "H1",
  h2: "H2",
  h3: "H3",
  h4: "H4",
  text: "Parágrafo",
  strong: "Negrito",
  blockquote: "Citação",
  link: "Link",
  code: "Código",
  th: "Cabeçalho",
  td: "Célula",
  sidebarBg: "Sidebar",
  sidebarFg: "Texto sidebar",
  sidebarActiveFg: "Texto ativo",
  sidebarBorder: "Borda sidebar",
  sidebarAccent: "Hover sidebar",
  insetBg: "Fundo",
  cardBg: "Card",
  cardBorder: "Borda card",
  codeSurface: "Fundo código",
  codeBlockSurface: "Fundo bloco",
};

interface ThemePanelProps {
  preset: ThemePreset;
  hasCustom: boolean;
  customTheme: MarkdownTheme;
  onSelectPreset: (p: ThemePreset) => void;
  onUpdateCustom: (key: keyof MarkdownTheme, value: string) => void;
  onReset: () => void;
  onClose: () => void;
}

function ThemePanel({
  preset,
  hasCustom,
  customTheme,
  onSelectPreset,
  onUpdateCustom,
  onReset,
  onClose,
}: ThemePanelProps) {
  const [showCustomizer, setShowCustomizer] = useState(preset === "custom");

  const presetButtons: { key: ThemePreset; label: string }[] = [
    { key: "dark", label: "Dark" },
    { key: "light", label: "Light" },
    ...(hasCustom
      ? [{ key: "custom" as ThemePreset, label: "Customizado" }]
      : []),
  ];

  return (
    <div className="fixed bottom-20 right-6 z-50 w-72 rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl">
      <div className="flex items-center justify-between border-b border-slate-700/60 px-4 py-3">
        <span className="text-sm font-semibold text-slate-200">Tema</span>
        <button
          onClick={onClose}
          className="text-slate-500 transition-colors hover:text-slate-300"
        >
          <X className="size-4" />
        </button>
      </div>

      <div className="flex gap-2 p-4 pb-3">
        {presetButtons.map(({ key, label }) => (
          <button
            key={key}
            onClick={() => onSelectPreset(key)}
            className={`flex-1 rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
              preset === key
                ? "border-sky-500/60 bg-sky-500/10 text-sky-400"
                : "border-slate-700 text-slate-400 hover:border-slate-500 hover:text-slate-300"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="px-4 pb-3">
        <button
          onClick={() => setShowCustomizer((v) => !v)}
          className="flex w-full items-center justify-between text-xs text-slate-500 transition-colors hover:text-slate-400"
        >
          <span>Customizar</span>
          <ChevronRight
            className={`size-3.5 transition-transform duration-200 ${showCustomizer ? "rotate-90" : ""}`}
          />
        </button>
      </div>

      {showCustomizer && (
        <>
          <div className="space-y-4 border-t border-slate-700/60 p-4">
            {THEME_GROUPS.map((group) => (
              <div key={group.label}>
                <p className="mb-2 text-xs font-medium uppercase tracking-wider text-slate-500">
                  {group.label}
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {group.keys.map((key) => (
                    <label
                      key={key}
                      className="group flex cursor-pointer items-center gap-2"
                    >
                      <input
                        type="color"
                        value={customTheme[key]}
                        onChange={(e) => onUpdateCustom(key, e.target.value)}
                        className="size-6 cursor-pointer rounded border-0 bg-transparent p-0"
                      />
                      <span className="text-xs text-slate-400 transition-colors group-hover:text-slate-300">
                        {THEME_LABELS[key]}
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <div className="border-t border-slate-700/60 px-4 py-3">
            <button
              onClick={onReset}
              className="w-full rounded-lg border border-slate-700 px-3 py-1.5 text-xs text-slate-400 transition-colors hover:border-slate-500 hover:text-slate-300"
            >
              Restaurar padrão
            </button>
          </div>
        </>
      )}
    </div>
  );
}

// ── Wiki link resolution ──────────────────────────────────

function resolveWikiLink(
  href: string,
  currentDocName: string,
  docsMap: Map<string, WikiDoc>,
): WikiDoc | null {
  if (!href) return null;
  if (
    href.startsWith("http://") ||
    href.startsWith("https://") ||
    href.startsWith("mailto:") ||
    href.startsWith("#")
  )
    return null;

  let candidate: string;

  if (href.startsWith("/")) {
    candidate = href.slice(1);
  } else {
    const dir = currentDocName.includes("/")
      ? currentDocName.slice(0, currentDocName.lastIndexOf("/") + 1)
      : "";
    const cleanHref = href.endsWith(".md") ? href.slice(0, -3) : href;
    const parts = (dir + cleanHref).split("/");
    const resolved: string[] = [];
    for (const part of parts) {
      if (part === "..") resolved.pop();
      else if (part !== ".") resolved.push(part);
    }
    candidate = resolved.join("/");
  }

  return docsMap.get(candidate) ?? docsMap.get(`${candidate}/index`) ?? null;
}

function docNameToFeaturePath(name: string): string {
  return name.endsWith("/index") ? name.slice(0, -6) : name;
}

// ── Prefix stripping for child labels ────────────────────

function stripParentPrefix(childTitle: string, parentTitle: string): string {
  const parentBase = parentTitle.split(" — ")[0].trim();
  for (const candidate of [parentTitle, parentBase]) {
    for (const sep of [" — ", " - ", ": "]) {
      const prefix = candidate + sep;
      if (childTitle.toLowerCase().startsWith(prefix.toLowerCase())) {
        const result = childTitle.slice(prefix.length).trim();
        return result || childTitle;
      }
    }
  }
  return childTitle;
}

// ── SidebarTreeNode ───────────────────────────────────────

interface TreeNodeProps {
  node: TreeNode;
  depth: number;
  selectedDoc: WikiDoc | null;
  expandedPaths: Set<string>;
  onToggle: (path: string) => void;
  onSelect: (doc: WikiDoc, featurePath: string) => void;
  parentTitle?: string;
}

const SidebarTreeNode = React.memo(function SidebarTreeNode({
  node,
  depth,
  selectedDoc,
  expandedPaths,
  onToggle,
  onSelect,
  parentTitle,
}: TreeNodeProps) {
  const hasChildren = node.children.length > 0;
  const isExpanded = expandedPaths.has(node.featurePath);

  // When a folder has an index.md (node.doc + children), the doc is exposed
  // via a virtual "Início" child — the folder button only expands/collapses.
  const hasIndexDoc = hasChildren && !!node.doc;
  const isSelected =
    !hasIndexDoc && !!node.doc && selectedDoc?.name === node.doc.name;

  const rawLabel = node.doc?.title ?? node.segment;
  const label = parentTitle
    ? stripParentPrefix(rawLabel, parentTitle)
    : rawLabel;

  const chevron = (
    <ChevronRight className="ml-auto size-4 shrink-0 transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90" />
  );

  // Virtual "Início" sub-item rendered when the folder has an index.md
  const inicioItem = hasIndexDoc ? (
    <SidebarMenuSubItem key="__index">
      <SidebarMenuSubButton
        isActive={selectedDoc?.name === node.doc!.name}
        onClick={() => onSelect(node.doc!, node.featurePath)}
      >
        Início
      </SidebarMenuSubButton>
    </SidebarMenuSubItem>
  ) : null;

  const children = hasChildren && (
    <CollapsibleContent>
      <SidebarMenuSub>
        {inicioItem}
        {node.children.map((child) => (
          <SidebarTreeNode
            key={child.featurePath}
            node={child}
            depth={depth + 1}
            selectedDoc={selectedDoc}
            expandedPaths={expandedPaths}
            onToggle={onToggle}
            onSelect={onSelect}
            parentTitle={label}
          />
        ))}
      </SidebarMenuSub>
    </CollapsibleContent>
  );

  // ── Depth 0 ──
  if (depth === 0) {
    if (!hasChildren) {
      return (
        <SidebarMenuItem>
          <SidebarMenuButton
            isActive={isSelected}
            onClick={() => node.doc && onSelect(node.doc, node.featurePath)}
          >
            {label}
          </SidebarMenuButton>
        </SidebarMenuItem>
      );
    }

    return (
      <Collapsible
        open={isExpanded}
        onOpenChange={() => onToggle(node.featurePath)}
        className="group/collapsible"
      >
        <SidebarMenuItem>
          <CollapsibleTrigger asChild>
            <SidebarMenuButton
              isActive={isSelected}
              onClick={() => node.doc && onSelect(node.doc, node.featurePath)}
            >
              {label}
              {chevron}
            </SidebarMenuButton>
          </CollapsibleTrigger>
          {children}
        </SidebarMenuItem>
      </Collapsible>
    );
  }

  // ── Depth ≥ 1 ──
  if (!hasChildren) {
    return (
      <SidebarMenuSubItem>
        <SidebarMenuSubButton
          isActive={isSelected}
          onClick={() => node.doc && onSelect(node.doc, node.featurePath)}
        >
          {label}
        </SidebarMenuSubButton>
      </SidebarMenuSubItem>
    );
  }

  return (
    <Collapsible
      open={isExpanded}
      onOpenChange={() => onToggle(node.featurePath)}
      className="group/collapsible"
    >
      <SidebarMenuSubItem>
        <CollapsibleTrigger asChild>
          <SidebarMenuSubButton
            isActive={isSelected}
            onClick={() => node.doc && onSelect(node.doc, node.featurePath)}
          >
            {label}
            {chevron}
          </SidebarMenuSubButton>
        </CollapsibleTrigger>
        {children}
      </SidebarMenuSubItem>
    </Collapsible>
  );
});

// ── Main ─────────────────────────────────────────────────

interface WikiPageProps {
  docs: WikiDoc[];
}

export default function WikiPage({ docs }: WikiPageProps) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [selectedDoc, setSelectedDoc] = useState<WikiDoc | null>(
    docs.find((d) => d.name === "index") ?? docs[0] ?? null,
  );
  const [expandedPaths, setExpandedPaths] = useState<Set<string>>(
    () => new Set(),
  );
  const [preset, setPreset] = useState<ThemePreset>("dark");
  const [customTheme, setCustomTheme] = useState<MarkdownTheme>({
    ...DARK_THEME,
  });
  const [hasCustom, setHasCustom] = useState(false);
  const [showThemePanel, setShowThemePanel] = useState(false);
  const [search, setSearch] = useState("");
  const [activeId, setActiveId] = useState<string>("");
  const contentRef = useRef<HTMLDivElement>(null);
  const tocItems = useMemo(
    () => (selectedDoc ? extractToc(selectedDoc.content) : []),
    [selectedDoc],
  );

  const docsMap = useMemo(
    () => new Map(docs.map((d) => [d.name, d])),
    [docs],
  );

  const trees = useMemo(() => {
    const grouped = docs.reduce<Record<string, WikiDoc[]>>((acc, doc) => {
      (acc[doc.section] ??= []).push(doc);
      return acc;
    }, {});
    return Object.fromEntries(
      Object.entries(grouped).map(([section, sectionDocs]) => {
        const hasRootIndex = sectionDocs.some(
          (d) => d.name === `${section}/index`,
        );
        const roots = new Set(
          sectionDocs
            .map((d) => (d.name === "index" ? "" : d.name).split("/")[0])
            .filter(Boolean),
        );
        const rootToStrip =
          hasRootIndex || roots.size !== 1 ? "" : [...roots][0];
        return [section, buildTree(sectionDocs, rootToStrip)];
      }),
    );
  }, [docs]);

  useEffect(() => {
    startTransition(() => {
      if (sessionStorage.getItem(SESSION_KEY) === "true") {
        setIsAuthenticated(true);
      }
      try {
        const savedPreset = localStorage.getItem(
          PRESET_KEY,
        ) as ThemePreset | null;
        if (savedPreset) setPreset(savedPreset);
        const savedCustom = localStorage.getItem(CUSTOM_KEY);
        if (savedCustom) {
          setCustomTheme({ ...DARK_THEME, ...JSON.parse(savedCustom) });
          setHasCustom(true);
        }
      } catch {}
    });
  }, []);

  useEffect(() => {
    if (!isAuthenticated) return;
    const params = new URLSearchParams(window.location.search);
    const docParam = params.get("doc");
    if (!docParam) return;
    const found = docs.find((d) => d.name === docParam);
    if (!found) return;

    function findInTree(nodes: TreeNode[]): string | null {
      for (const node of nodes) {
        if (node.doc?.name === docParam) return node.featurePath;
        const hit = findInTree(node.children);
        if (hit) return hit;
      }
      return null;
    }

    let fp: string | null = null;
    for (const tree of Object.values(trees)) {
      fp = findInTree(tree);
      if (fp) break;
    }
    if (!fp) fp = docNameToFeaturePath(found.name);

    const segments = fp.split("/").filter(Boolean);
    startTransition(() => {
      setSelectedDoc(found);
      setExpandedPaths(() => {
        const next = new Set<string>();
        for (let i = 1; i <= segments.length; i++) {
          next.add(segments.slice(0, i).join("/"));
        }
        return next;
      });
    });
  }, [isAuthenticated, docs]);

  useEffect(() => {
    startTransition(() => setActiveId(""));
  }, [selectedDoc]);

  useEffect(() => {
    if (!tocItems.length) return;
    const container = contentRef.current;
    if (!container) return;

    function updateActive() {
      const containerTop = container!.getBoundingClientRect().top;
      let active = tocItems[0]?.id ?? "";
      for (const item of tocItems) {
        const el = document.getElementById(item.id);
        if (!el) continue;
        if (el.getBoundingClientRect().top - containerTop <= 120) active = item.id;
      }
      setActiveId(active);
    }

    let rafId = 0;
    function onScroll() {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(updateActive);
    }

    updateActive();
    container.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      container.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(rafId);
    };
  }, [tocItems]);

  const theme = preset === "custom" ? customTheme : PRESET_THEMES[preset];

  const wikiVars = useMemo(
    () => ({
      "--sidebar": theme.sidebarBg,
      "--sidebar-foreground": theme.sidebarFg,
      "--sidebar-border": theme.sidebarBorder,
      "--sidebar-accent": theme.sidebarAccent,
      "--sidebar-accent-foreground": theme.sidebarActiveFg,
      "--sidebar-primary": theme.sidebarAccent,
      "--sidebar-primary-foreground": theme.sidebarActiveFg,
      "--sidebar-ring": theme.sidebarBorder,
    }),
    [theme],
  );

  const searchResults = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return null;
    return docs.filter(
      (d) =>
        d.title.toLowerCase().includes(q) ||
        d.name.toLowerCase().includes(q),
    );
  }, [docs, search]);

  function selectPreset(p: ThemePreset) {
    setPreset(p);
    try {
      localStorage.setItem(PRESET_KEY, p);
    } catch {}
  }

  function updateCustomColor(key: keyof MarkdownTheme, value: string) {
    const next = { ...customTheme, [key]: value };
    setCustomTheme(next);
    setPreset("custom");
    setHasCustom(true);
    try {
      localStorage.setItem(PRESET_KEY, "custom");
      localStorage.setItem(CUSTOM_KEY, JSON.stringify(next));
    } catch {}
  }

  function resetTheme() {
    setCustomTheme({ ...DARK_THEME });
    setPreset("dark");
    setHasCustom(false);
    try {
      localStorage.setItem(PRESET_KEY, "dark");
      localStorage.removeItem(CUSTOM_KEY);
    } catch {}
  }

  const togglePath = useCallback((path: string) => {
    setExpandedPaths((prev) => {
      const next = new Set(prev);
      const clickedRoot = path.split("/")[0];
      if (!path.includes("/")) {
        for (const existing of next) {
          if (existing.split("/")[0] !== clickedRoot) next.delete(existing);
        }
      }
      if (next.has(path)) next.delete(path);
      else next.add(path);
      return next;
    });
  }, []);

  const handleSelect = useCallback((doc: WikiDoc, featurePath: string) => {
    setSelectedDoc(doc);
    contentRef.current?.scrollTo({ top: 0 });
    window.history.replaceState(null, "", `/wiki?doc=${encodeURIComponent(doc.name)}`);
    const segments = featurePath.split("/").filter(Boolean);
    const selectedRoot = segments[0] ?? "";
    setExpandedPaths((prev) => {
      const next = new Set<string>();
      for (const existing of prev) {
        if (existing.split("/")[0] === selectedRoot) next.add(existing);
      }
      for (let i = 1; i < segments.length; i++) {
        next.add(segments.slice(0, i).join("/"));
      }
      return next;
    });
  }, []);

  const markdownComponents = useMemo(
    () => ({
      h1: ({ children }: { children?: React.ReactNode }) => (
        <h1 className="mb-6 border-b border-slate-700/60 pb-4 text-3xl font-bold" style={{ color: theme.h1 }}>
          {children}
        </h1>
      ),
      h2: ({ children }: { children?: React.ReactNode }) => {
        const id = slugify(headingText(children));
        return (
          <h2 id={id} className="mb-3 mt-10 scroll-mt-6 text-xl font-semibold" style={{ color: theme.h2 }}>
            {children}
          </h2>
        );
      },
      h3: ({ children }: { children?: React.ReactNode }) => {
        const id = slugify(headingText(children));
        return (
          <h3 id={id} className="mb-2 mt-6 scroll-mt-6 text-base font-semibold" style={{ color: theme.h3 }}>
            {children}
          </h3>
        );
      },
      h4: ({ children }: { children?: React.ReactNode }) => (
        <h4 className="mb-2 mt-4 text-sm font-semibold" style={{ color: theme.h4 }}>{children}</h4>
      ),
      p: ({ children }: { children?: React.ReactNode }) => (
        <p className="mb-4 leading-relaxed" style={{ color: theme.text }}>{children}</p>
      ),
      ul: ({ children }: { children?: React.ReactNode }) => (
        <ul className="mb-4 list-disc pl-5" style={{ color: theme.text }}>{children}</ul>
      ),
      ol: ({ children }: { children?: React.ReactNode }) => (
        <ol className="mb-4 list-decimal pl-5" style={{ color: theme.text }}>{children}</ol>
      ),
      li: ({ children }: { children?: React.ReactNode }) => (
        <li className="mb-1 leading-relaxed">{children}</li>
      ),
      a: ({ href, children }: { href?: string; children?: React.ReactNode }) => {
        const isRouteChip = String(children).startsWith("→") && href?.startsWith("/");
        if (isRouteChip) {
          return (
            <a href={href} target="_blank" rel="noopener noreferrer"
              className="ml-1 inline-flex items-center rounded-full border border-slate-600 px-2 py-0.5 text-xs font-medium text-sky-400 transition-colors hover:border-sky-500/60 hover:text-sky-300">
              {children}
            </a>
          );
        }
        if (href && selectedDoc) {
          const wikiDoc = resolveWikiLink(href, selectedDoc.name, docsMap);
          if (wikiDoc) {
            return (
              <button onClick={() => handleSelect(wikiDoc, docNameToFeaturePath(wikiDoc.name))}
                className="cursor-pointer underline underline-offset-2" style={{ color: theme.link }}>
                {children}
              </button>
            );
          }
        }
        return (
          <a href={href} className="underline underline-offset-2" style={{ color: theme.link }}
            target="_blank" rel="noopener noreferrer">{children}</a>
        );
      },
      pre: ({ children }: { children?: React.ReactNode }) => (
        <pre className="mb-4 overflow-x-auto rounded-xl border p-4 text-sm [&_code]:bg-transparent [&_code]:p-0 [&_code]:border-0"
          style={{ backgroundColor: theme.codeBlockSurface, borderColor: theme.cardBorder }}>
          {children}
        </pre>
      ),
      code: ({ children }: { children?: React.ReactNode }) => (
        <code className="rounded-md border px-1.5 py-0.5 font-mono text-xs"
          style={{ backgroundColor: theme.codeSurface, borderColor: theme.cardBorder, color: theme.code }}>
          {children}
        </code>
      ),
      table: ({ children }: { children?: React.ReactNode }) => (
        <div className="mb-6 overflow-x-auto rounded-xl border border-slate-700/60">
          <table className="min-w-full border-collapse text-sm">{children}</table>
        </div>
      ),
      thead: ({ children }: { children?: React.ReactNode }) => (
        <thead style={{ backgroundColor: theme.sidebarAccent }}>{children}</thead>
      ),
      tbody: ({ children }: { children?: React.ReactNode }) => <tbody>{children}</tbody>,
      tr: ({ children }: { children?: React.ReactNode }) => (
        <tr className="border-b" style={{ borderColor: theme.cardBorder }}>{children}</tr>
      ),
      th: ({ children }: { children?: React.ReactNode }) => (
        <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider" style={{ color: theme.th }}>
          {children}
        </th>
      ),
      td: ({ children }: { children?: React.ReactNode }) => (
        <td className="px-4 py-3" style={{ color: theme.td }}>{children}</td>
      ),
      blockquote: ({ children }: { children?: React.ReactNode }) => (
        <blockquote className="mb-4 border-l-4 border-slate-600 pl-4 italic" style={{ color: theme.blockquote }}>
          {children}
        </blockquote>
      ),
      hr: () => <hr className="my-8 border-slate-700/60" />,
      strong: ({ children }: { children?: React.ReactNode }) => (
        <strong className="font-semibold" style={{ color: theme.strong }}>{children}</strong>
      ),
    }),
    [theme, selectedDoc, docsMap, handleSelect],
  );

  function handleSubmit(e: React.SyntheticEvent) {
    e.preventDefault();
    if (password === WIKI_PASSWORD) {
      sessionStorage.setItem(SESSION_KEY, "true");
      setIsAuthenticated(true);
      setError("");
    } else {
      setError("Senha incorreta");
      setPassword("");
    }
  }

  if (!isAuthenticated) {
    return (
      <div className="flex h-full items-center justify-center bg-slate-950">
        <div className="w-full max-w-sm rounded-2xl border border-slate-700 bg-slate-900 p-8 shadow-2xl">
          <div className="mb-6 text-center">
            <div className="mb-3 text-4xl">📖</div>
            <h1 className="text-2xl font-bold text-slate-100">Wiki</h1>
            <p className="mt-1 text-sm text-slate-400">
              Documentação interna do projeto
            </p>
          </div>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-300">
                Senha de acesso
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-lg border border-slate-600 bg-slate-800 px-3 py-2 text-sm text-slate-100 placeholder-slate-500 outline-none transition-colors focus:border-slate-400 focus:ring-2 focus:ring-slate-600"
                placeholder="••••••••"
                autoFocus
              />
              {error && <p className="mt-1.5 text-xs text-red-400">{error}</p>}
            </div>
            <button
              type="submit"
              className="w-full rounded-lg bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-900 transition-colors hover:bg-white"
            >
              Entrar
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <SidebarProvider
      style={wikiVars as React.CSSProperties}
      className="h-full min-h-0"
    >
      <Sidebar variant="sidebar" collapsible="none">
        <SidebarHeader className="border-b border-sidebar-border px-4 py-4 gap-3">
          <div className="flex items-center gap-2.5">
            <span className="text-xl">📖</span>
            <div>
              <p
                className="text-sm font-bold"
                style={{ color: theme.sidebarActiveFg }}
              >
                Wiki
              </p>
              <p
                className="text-xs"
                style={{ color: theme.sidebarFg, opacity: 0.7 }}
              >
                Documentação interna
              </p>
            </div>
          </div>
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2"
              style={{ color: theme.sidebarFg, opacity: 0.5 }}
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar..."
              className="w-full rounded-lg border py-1.5 pl-8 pr-8 text-xs outline-none transition-colors"
              style={{
                backgroundColor: theme.sidebarAccent,
                borderColor: theme.sidebarBorder,
                color: theme.sidebarFg,
              }}
            />
            {search && (
              <button
                onClick={() => setSearch("")}
                className="absolute right-2 top-1/2 -translate-y-1/2 transition-opacity hover:opacity-100"
                style={{ color: theme.sidebarFg, opacity: 0.5 }}
              >
                <X className="size-3.5" />
              </button>
            )}
          </div>
        </SidebarHeader>

        <SidebarContent className="overflow-hidden">
          <ScrollArea className="h-full">
            {docs.length === 0 ? (
              <p
                className="px-4 py-3 text-xs"
                style={{ color: theme.sidebarFg, opacity: 0.5 }}
              >
                Nenhuma documentação encontrada
              </p>
            ) : searchResults !== null ? (
              searchResults.length === 0 ? (
                <p
                  className="px-4 py-3 text-xs"
                  style={{ color: theme.sidebarFg, opacity: 0.5 }}
                >
                  Nenhum resultado para &quot;{search}&quot;
                </p>
              ) : (
                <div className="py-2">
                  {Object.entries(
                    searchResults.reduce<Record<string, WikiDoc[]>>(
                      (acc, doc) => {
                        (acc[doc.section] ??= []).push(doc);
                        return acc;
                      },
                      {},
                    ),
                  ).map(([section, sectionDocs]) => (
                    <div key={section}>
                      <p
                        className="px-4 py-1.5 text-[10px] font-semibold uppercase tracking-wider"
                        style={{ color: theme.sidebarFg, opacity: 0.6 }}
                      >
                        {section}
                      </p>
                      {sectionDocs.map((doc) => (
                        <button
                          key={doc.name}
                          onClick={() => {
                            handleSelect(doc, doc.name);
                            setSearch("");
                          }}
                          className="w-full py-1.5 pl-7 pr-4 text-left text-xs transition-opacity hover:opacity-100"
                          style={{
                            color:
                              selectedDoc?.name === doc.name
                                ? theme.sidebarActiveFg
                                : theme.sidebarFg,
                            opacity: selectedDoc?.name === doc.name ? 1 : 0.8,
                          }}
                        >
                          {doc.title}
                        </button>
                      ))}
                    </div>
                  ))}
                </div>
              )
            ) : (
              Object.entries(trees).map(([section, tree]) => (
                <SidebarGroup key={section}>
                  <SidebarGroupLabel className="text-slate-500 uppercase">
                    {section}
                  </SidebarGroupLabel>
                  <SidebarGroupContent>
                    <SidebarMenu>
                      {tree.map((node) => (
                        <SidebarTreeNode
                          key={node.featurePath}
                          node={node}
                          depth={0}
                          selectedDoc={selectedDoc}
                          expandedPaths={expandedPaths}
                          onToggle={togglePath}
                          onSelect={handleSelect}
                        />
                      ))}
                    </SidebarMenu>
                  </SidebarGroupContent>
                </SidebarGroup>
              ))
            )}
          </ScrollArea>
        </SidebarContent>
      </Sidebar>

      <SidebarInset
        ref={contentRef}
        className="overflow-y-auto"
        style={{ backgroundColor: theme.insetBg }}
      >
        {selectedDoc ? (
          <div className="px-6 py-8">
            <div className="mx-auto flex max-w-5xl items-start gap-8">
              <div className="min-w-0 flex-1">
                <div
                  className="rounded-2xl border px-10 py-10"
                  style={{
                    backgroundColor: theme.cardBg,
                    borderColor: theme.cardBorder,
                  }}
                >
                  <ReactMarkdown remarkPlugins={[remarkGfm]} components={markdownComponents}>
                    {selectedDoc.content}
                  </ReactMarkdown>
                </div>
              </div>

              {tocItems.length > 0 && (
                <div className="hidden lg:block w-52 shrink-0 sticky top-8">
                  <p
                    className="mb-3 text-[11px] font-semibold uppercase tracking-wider"
                    style={{ color: theme.sidebarFg, opacity: 0.6 }}
                  >
                    Nesta página
                  </p>
                  <nav className="space-y-1">
                    {tocItems.map((item) => (
                      <button
                        key={item.id}
                        onClick={() =>
                          document.getElementById(item.id)?.scrollIntoView({
                            behavior: "smooth",
                            block: "start",
                          })
                        }
                        className="block w-full py-1 text-left text-xs leading-snug transition-colors"
                        style={{
                          paddingLeft: item.level === 3 ? "0.75rem" : undefined,
                          color:
                            activeId === item.id ? theme.link : theme.sidebarFg,
                          opacity: activeId === item.id ? 1 : 0.65,
                          fontWeight: activeId === item.id ? 500 : undefined,
                        }}
                      >
                        {item.text}
                      </button>
                    ))}
                  </nav>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="flex h-full items-center justify-center">
            <p className="text-sm text-slate-500">
              Selecione uma documentação na barra lateral
            </p>
          </div>
        )}
      </SidebarInset>

      {showThemePanel && (
        <ThemePanel
          preset={preset}
          hasCustom={hasCustom}
          customTheme={customTheme}
          onSelectPreset={selectPreset}
          onUpdateCustom={updateCustomColor}
          onReset={resetTheme}
          onClose={() => setShowThemePanel(false)}
        />
      )}

      <button
        onClick={() => setShowThemePanel((v) => !v)}
        className="fixed bottom-6 right-6 z-50 flex size-11 items-center justify-center rounded-full border border-slate-700 bg-slate-800 text-slate-400 shadow-lg transition-colors hover:border-slate-500 hover:text-slate-200"
        title="Customizar cores"
      >
        <Palette className="size-5" />
      </button>
    </SidebarProvider>
  );
}

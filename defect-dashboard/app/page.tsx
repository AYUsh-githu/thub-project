"use client";

import axios from "axios";
import { useCallback, useMemo, useState } from "react";

import { Menu } from "lucide-react";
import DiagnosticsSidebar, { type DefectItem } from "@/components/DiagnosticsSidebar";
import HeroScanBar from "@/components/HeroScanBar";
import DefectGraph, { type GraphLink, type GraphNode } from "@/components/DefectGraph";
import ChatWidget from "@/components/ChatWidget";

type ScanApiResponse = {
  nodes?: unknown;
  links?: unknown;
  defects?: unknown;
};

function getEndpointId(v: unknown): string {
  if (typeof v === "string" || typeof v === "number") return String(v);
  if (v && typeof v === "object" && "id" in v) return String((v as { id?: unknown }).id ?? "");
  return String(v ?? "");
}

export default function Home() {
  const [isScanning, setIsScanning] = useState<boolean>(false);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [showSidebar, setShowSidebar] = useState<boolean>(true);
  const [scanStatus, setScanStatus] = useState<number | null>(null);

  const [nodes, setNodes] = useState<GraphNode[]>([]);
  const [links, setLinks] = useState<GraphLink[]>([]);
  const [defects, setDefects] = useState<DefectItem[]>([]);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);

  const derivedDefects = useMemo<DefectItem[]>(
    () =>
      nodes
        .filter((n) => n.kind === "error")
        .map((n) => ({
          id: n.id,
          title: n.label ?? n.id,
          detail: "Detected error node",
          status: typeof n.status === 'number' ? n.status : undefined,
          url: n.id
        })),
    [nodes]
  );

  // Combine defects for sidebar display
  const displayDefects = useMemo(() => {
    // 1. If no node selected, show all defects
    if (!selectedNodeId) return defects.length ? defects : derivedDefects;

    // 2. Identify selected node
    const node = nodes.find(n => n.id === selectedNodeId);
    if (!node) return []; // Should not happen

    // Helper: Normalize URL
    const normalize = (u: string) => {
      try { return u.trim().toLowerCase().replace(/\/+$/, ""); } catch (e) { return u; }
    };
    const normId = normalize(node.id);

    // 3. Find defects matching this node URL
    const matchingDefects = defects.filter(d => d.url && normalize(d.url) === normId);

    // 4. Return matches if found
    if (matchingDefects.length > 0) return matchingDefects;

    // 5. Fallback for non-defect nodes or unknown errors
    const healthyNode: DefectItem = {
      id: node.id,
      title: node.id,
      detail: node.kind === 'error' ? "Error accessing page" : "System Nominal. No vulnerabilities detected.",
      type: node.kind === 'error' ? "error" : "secure",
      screenshot: undefined,
      ai_fix: undefined,
      status: typeof node.status === 'number' ? node.status : (node.kind === 'error' ? 500 : 200)
    };

    return [healthyNode];
  }, [defects, derivedDefects, selectedNodeId, nodes]);

  const handleNodeClick = (node: any) => {
    console.log("🖱️ Handling Click for ID:", node.id);
    setSelectedNodeId(node.id);
    setShowSidebar(true);
  };

  const handleScan = useCallback(async (url: string) => {
    if (!url) {
      setErrorText("Enter a URL to scan.");
      return;
    }

    setErrorText(null);
    setIsScanning(true);
    setShowSidebar(false);
    setScanStatus(null);
    setSelectedNodeId(null); // Reset selection on new scan

    try {
      const res = await axios.post<ScanApiResponse & { status?: unknown }>("http://127.0.0.1:8000/scan", { url });

      // Capture scan status code if available
      const statusVal = (res.data as any).status;
      if (typeof statusVal === 'number') {
        setScanStatus(statusVal);
      } else {
        setScanStatus(200); // Default if missing
      }

      const rawNodes = Array.isArray(res.data.nodes) ? res.data.nodes : [];
      const rawLinks = Array.isArray(res.data.links) ? res.data.links : [];

      // Helper: Normalize URL for comparison
      const normalize = (u: string) => {
        try {
          return u.trim().toLowerCase().replace(/\/+$/, "");
        } catch (e) {
          return u;
        }
      };

      // FIX: Identify all pages with defects using normalized URLs
      const defectUrls = new Set(((res.data.defects as any[]) || []).map((d: any) => normalize(d.url)));
      console.log(`🔍 Graph Matching: Found ${defectUrls.size} unique defect locations.`);

      const nextNodes: GraphNode[] = rawNodes.map((n, i) => {
        const obj = n as { id?: unknown; kind?: unknown; label?: unknown; type?: unknown; status?: unknown };
        const id = String(obj.id ?? i);

        // Check if this node is a known defect location
        const isDefectLocation = defectUrls.has(normalize(id));

        // Map backend 'type' or use 'kind' fallback
        let type = obj.type ? String(obj.type) : (obj.kind === "error" ? "error" : "page");

        // Force 'defect' type if known vulnerable
        if (isDefectLocation) {
          type = "defect";
        }

        const kind: GraphNode["kind"] = (type === "error" || type === "bug" || type === "defect") ? "error" : "url";
        const label = obj.label == null ? undefined : String(obj.label);
        const status = typeof obj.status === 'number' ? obj.status : undefined;

        return { id, kind, type, label, status };
      });

      const nextLinks: GraphLink[] = rawLinks.map((l) => {
        const obj = l as { source?: unknown; target?: unknown };
        return { source: getEndpointId(obj.source), target: getEndpointId(obj.target) };
      });

      setNodes(nextNodes);
      setLinks(nextLinks);

      // defects: prefer explicit API defects, otherwise derive from error/bug nodes
      if (Array.isArray(res.data.defects) && res.data.defects.length > 0) {
        const nextDefects: DefectItem[] = res.data.defects.map((d, i) => {
          const obj = d as { id?: unknown; title?: unknown; detail?: unknown; message?: unknown; ai_fix?: unknown; screenshot?: unknown; url?: unknown };
          return {
            id: String(obj.id ?? i),
            title: String(obj.title ?? obj.message ?? "Defect"),
            detail: obj.detail == null ? undefined : String(obj.detail),
            ai_fix: obj.ai_fix ? String(obj.ai_fix) : undefined,
            screenshot: obj.screenshot ? String(obj.screenshot) : undefined,
            url: obj.url ? String(obj.url) : undefined,
            // Store raw message for matching if needed, though title/detail usually covers it
            message: obj.message ? String(obj.message) : undefined
          } as DefectItem & { message?: string };
        });
        setDefects(nextDefects);
      } else {
        // Fallback: derive defects from nodes with type bug/defect/error
        const derived = nextNodes
          .filter((n) => n.type === "bug" || n.type === "defect" || n.kind === "error")
          .map((n) => ({
            id: n.id,
            title: n.label ?? n.id,
            detail: "Detected issue from graph node"
          }));
        setDefects(derived);
      }

      // Open sidebar on success
      setShowSidebar(true);

    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Scan failed. Please try again.";
      setErrorText(message);
      setNodes([]);
      setLinks([]);
      setDefects([]);
      setScanStatus(null);
    } finally {
      setIsScanning(false);
    }
  }, []);

  const handleLoadHistory = (scan: any) => {
    // Reconstruct Graph from Saved Scan
    const pageId = scan.url;

    // 1. Nodes
    const pageNode: GraphNode = { id: pageId, kind: "url", type: "page", label: "Scanned Page" };
    const defectNodes: GraphNode[] = (scan.defects || []).map((d: any, i: number) => ({
      id: d.message || `defect-${i}`,
      kind: "error",
      type: d.type === 'security' ? 'defect' : (d.type === 'secure' ? 'secure' : 'bug'), // Map DB type to graph type
      label: d.message ? (d.message.length > 30 ? d.message.substring(0, 30) + "..." : d.message) : "Defect"
    }));

    // 2. Links (Page -> Defects)
    // Since we don't save external links in this DB schema phase, we only link page to defects
    const defectLinks: GraphLink[] = defectNodes.map(dn => ({ source: pageId, target: dn.id }));

    setNodes([pageNode, ...defectNodes]);
    setLinks(defectLinks);

    // 3. Defects
    const loadedDefects: DefectItem[] = (scan.defects || []).map((d: any) => ({
      id: d.message || String(d.id),
      title: d.message,
      detail: d.message,
      ai_fix: d.ai_suggestion,
      screenshot: d.screenshot,
      type: d.type
    }));
    setDefects(loadedDefects);

    setScanStatus(scan.status === 'completed' ? 200 : 500);
    setShowSidebar(true);
    setSelectedNodeId(null);
  };

  return (
    <div className="relative min-h-screen bg-[#0a0a0a] text-zinc-100">
      <DefectGraph
        data={{ nodes, links }}
        onNodeClick={handleNodeClick}
        selectedNodeId={selectedNodeId || undefined}
      />
      <div className="pointer-events-none absolute inset-0 opacity-40 [background:radial-gradient(800px_circle_at_50%_0%,rgba(34,211,238,0.18),transparent_55%),radial-gradient(900px_circle_at_20%_30%,rgba(59,130,246,0.10),transparent_60%),radial-gradient(900px_circle_at_80%_40%,rgba(239,68,68,0.08),transparent_60%)]" />

      <HeroScanBar onScan={handleScan} isScanning={isScanning} errorText={errorText} isSidebarOpen={showSidebar} />

      {/* Button to re-open sidebar if closed */}
      {!showSidebar && (
        <button
          onClick={() => setShowSidebar(true)}
          className="fixed right-6 top-6 z-50 rounded-xl border border-cyan-500/20 bg-black/50 p-2 text-cyan-400 backdrop-blur-md transition-all hover:bg-emerald-500/10 hover:text-emerald-400 hover:shadow-[0_0_15px_rgba(16,185,129,0.3)]"
          title="Open Diagnostics Panel"
        >
          <Menu className="h-6 w-6" />
        </button>
      )}

      <DiagnosticsSidebar
        isOpen={showSidebar}
        onClose={() => {
          setShowSidebar(false);
          setSelectedNodeId(null);
        }}
        status={scanStatus}
        linksCount={links.length}
        defects={displayDefects}
        totalDefectCount={defects.length}
        onLoadHistory={handleLoadHistory}
      />

      <div className="relative mx-auto max-w-6xl px-6 pt-28 pb-10">
        <div className="glass-panel rounded-2xl p-6">
          <div className="font-[var(--font-jetbrains-mono)] text-xs uppercase tracking-[0.22em] text-cyan-300/80">
            Defect Knowledge Graph
          </div>
          <div className="mt-2 text-2xl font-semibold text-zinc-100">
            Cyberpunk Professional Dashboard
          </div>
          <div className="mt-2 text-sm text-zinc-400">
            {nodes.length > 0 ? "Visualization active. Click red nodes to view details." : "Enter a URL to begin analysis."}
          </div>
        </div>
      </div>

      <ChatWidget selectedDefect={displayDefects.length === 1 ? displayDefects[0] : null} />
    </div>
  );
}

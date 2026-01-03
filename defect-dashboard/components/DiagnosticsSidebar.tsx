"use client";

import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, Bug, CheckCircle, Globe, X, History, FileText } from "lucide-react";
import { jsPDF } from "jspdf";
import { useEffect, useState } from "react";


import PoCModal from "./PoCModal";

export type DefectItem = {
  id: string;
  title: string;
  detail?: string;
  ai_fix?: string;
  screenshot?: string;
  type?: string;
  url?: string;
  risk_score?: number;
  message?: string;
  status?: number;
};

export type DiagnosticsSidebarProps = {
  isOpen: boolean;
  onClose: () => void;
  status: number | null;
  linksCount: number;
  defects: DefectItem[];
  totalDefectCount: number;
  onLoadHistory?: (scan: any) => void;
};

export default function DiagnosticsSidebar({
  isOpen,
  onClose,
  status,
  linksCount,
  defects,
  totalDefectCount,
  onLoadHistory,
}: DiagnosticsSidebarProps) {
  // Determine relevant status: Use specific node status if available, fallback to global scan status
  const displayStatus = (defects.length === 1 && defects[0].status) ?? status;

  const isEcSuccess = displayStatus === 200;
  const statusColor = isEcSuccess ? "text-emerald-400" : "text-red-500";
  const statusBg = isEcSuccess ? "bg-emerald-500/10" : "bg-red-500/10";
  const statusBorder = isEcSuccess ? "border-emerald-500/20" : "border-red-500/20";

  const [history, setHistory] = useState<any[]>([]);
  const [pocUrl, setPocUrl] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      const fetchHistory = async () => {
        try {
          // FORCE 127.0.0.1 to match the Python server explicitly
          const response = await fetch("http://127.0.0.1:8000/history", {
            method: "GET",
            headers: {
              "Content-Type": "application/json",
            },
          });
          if (!response.ok) {
            console.warn("History fetch failed:", response.status);
            return;
          }
          const data = await response.json();
          console.log("✅ History Loaded:", data.length, "scans");
          setHistory(Array.isArray(data) ? data.reverse() : []);
        } catch (error) {
          // Graceful failure - don't crash the UI, just log it
          console.error("⚠️ Could not connect to History API (Is backend running?):", error);
        }
      };
      fetchHistory();
    }
  }, [isOpen]);

  const handleDownloadReport = () => {
    // Open the backend endpoint to download the professional PDF
    window.open('http://127.0.0.1:8000/report/download', '_blank');
  };
  const handleDownloadPatch = async (remediation: string) => {
    try {
      const response = await fetch("http://127.0.0.1:8000/fix/download", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ remediation }),
      });
      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        const contentDisp = response.headers.get("Content-Disposition");
        let filename = "security_patch.txt";
        if (contentDisp && contentDisp.includes("filename=")) {
          filename = contentDisp.split("filename=")[1].replace(/"/g, "");
        }
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
      }
    } catch (error) {
      console.error("Patch download failed:", error);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="sidebar"
          initial={{ x: "100%" }}
          animate={{ x: 0 }}
          exit={{ x: "100%" }}
          transition={{ type: "spring", stiffness: 300, damping: 30 }}
          className="fixed right-0 top-0 z-50 h-full w-96 border-l border-cyan-500/30 bg-black/90 p-6 shadow-2xl backdrop-blur-md flex flex-col"
        >
          {/* Header */}
          <div className="mb-6 flex items-center justify-between">
            <h2 className="font-[var(--font-jetbrains-mono)] text-lg font-bold tracking-widest text-cyan-400">
              SYSTEM DIAGNOSTICS
            </h2>
            <button
              onClick={onClose}
              className="rounded-full p-1 text-zinc-400 hover:bg-white/10 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* History Section: Mission Log */}
          {onLoadHistory && (
            <div className="mb-6 p-4 bg-gray-900/50 border border-gray-700 rounded-lg backdrop-blur-sm shrink-0">
              <h3 className="text-xs font-bold text-emerald-500 uppercase tracking-widest mb-3 flex items-center gap-2">
                💾 Mission Log
              </h3>
              <div className="max-h-40 overflow-y-auto space-y-2 pr-1 scrollbar-thin scrollbar-thumb-zinc-700">
                {history.length === 0 ? (
                  <div className="text-xs text-gray-500 italic">No previous missions.</div>
                ) : (
                  history.map((scan: any, i) => (
                    <div
                      key={scan.id || i}
                      onClick={() => onLoadHistory(scan)}
                      className="cursor-pointer p-2 bg-black/40 border border-gray-800 hover:border-emerald-500/50 hover:bg-emerald-900/10 rounded transition-all group"
                    >
                      <div className="flex justify-between items-center mb-1">
                        <span className="text-[10px] text-gray-500 font-mono group-hover:text-emerald-400">
                          {new Date(scan.timestamp).toLocaleTimeString()}
                        </span>
                        <span className={`text-[9px] px-1 rounded ${scan.status === 'completed' ? 'bg-emerald-900 text-emerald-300' : 'bg-red-900 text-red-300'}`}>
                          {scan.status}
                        </span>
                      </div>
                      <div className="text-xs text-gray-300 truncate font-medium">{scan.url}</div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* Score Card */}
          <div className={`mb-6 rounded-xl border ${statusBorder} ${statusBg} p-4`}>
            <div className="flex items-center gap-3">
              {isEcSuccess ? (
                <CheckCircle className={`h-6 w-6 ${statusColor}`} />
              ) : (
                <AlertTriangle className={`h-6 w-6 ${statusColor}`} />
              )}
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                  HTTP Status
                </div>
                <div className={`font-mono text-xl font-bold ${statusColor}`}>
                  {displayStatus ? `${displayStatus} ${isEcSuccess ? "OK" : "ERROR"}` : "waiting..."}
                </div>
              </div>
            </div>
          </div>

          {/* Metrics Grid */}
          <div className="mb-6 grid grid-cols-2 gap-4">
            <div className="rounded-xl border border-cyan-500/20 bg-cyan-500/5 p-3">
              <div className="flex items-center gap-2 text-cyan-300">
                <Globe className="h-4 w-4" />
                <span className="text-xs font-bold uppercase tracking-wider">Links</span>
              </div>
              <div className="mt-1 font-mono text-2xl font-bold text-zinc-100">
                {linksCount}
              </div>
            </div>
            <div className="rounded-xl border border-red-500/20 bg-red-500/5 p-3">
              <div className="flex items-center gap-2 text-red-300">
                <Bug className="h-4 w-4" />
                <span className="text-xs font-bold uppercase tracking-wider">Defects</span>
              </div>
              <div className="mt-1 font-mono text-2xl font-bold text-zinc-100">
                {totalDefectCount}
              </div>
            </div>
          </div>

          {/* Defect Stream */}
          <div className="flex flex-1 flex-col overflow-hidden min-h-0">
            <div className={`mb-2 font-[var(--font-jetbrains-mono)] text-xs uppercase tracking-widest ${statusColor.replace('text-emerald-400', 'text-emerald-500').replace('text-red-500', 'text-red-500')} text-zinc-500`}>
              {status === 200 && defects.length === 1 && defects[0].type === 'secure' ? "System Status" : "Anomaly Stream"}
            </div>
            <div className="flex-1 overflow-y-auto pr-1 scrollbar-thin scrollbar-track-transparent scrollbar-thumb-zinc-700">
              {defects.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center text-center text-zinc-500 p-4">
                  {status === null ? (
                    <>
                      <Globe className="mb-3 h-10 w-10 opacity-20 text-cyan-500" />
                      <p className="text-sm font-bold text-zinc-400">READY TO SCAN</p>
                      <p className="text-xs text-zinc-600 mt-1">Enter a URL or select a Mission Log.</p>
                    </>
                  ) : (
                    <>
                      <CheckCircle className="mb-2 h-8 w-8 opacity-20" />
                      <p className="text-sm">No defects detected.</p>
                    </>
                  )}
                </div>
              ) : (
                <div className="space-y-3">
                  {defects.map((defect) => {
                    const isSecure = defect.type === "secure";
                    const borderColor = isSecure ? "border-emerald-500" : "border-red-500";
                    const bgColor = isSecure ? "bg-emerald-500/5" : "bg-red-500/5";
                    const hoverBg = isSecure ? "hover:bg-emerald-500/10" : "hover:bg-red-500/10";
                    const textColor = isSecure ? "text-emerald-400" : "text-red-400";

                    return (
                      <div
                        key={defect.id}
                        className={`relative border-l-2 ${borderColor} ${bgColor} p-3 pl-4 transition-colors ${hoverBg}`}
                      >
                        <div className={`font-[var(--font-jetbrains-mono)] text-sm font-bold ${textColor} flex items-center gap-2`}>
                          {isSecure && <span className="text-xs bg-emerald-500/20 px-1 rounded">✅ 200 OK</span>}
                          {defect.title}
                        </div>
                        {defect.detail && (
                          <div className={`mt-1 text-xs ${isSecure ? "text-emerald-300/70" : "text-red-300/70"} line-clamp-2`}>
                            {defect.detail}
                          </div>
                        )}

                        {/* VISUAL EVIDENCE SECTION */}
                        {defect.screenshot && (
                          <div className="mt-3 mb-3 border border-gray-700 rounded overflow-hidden">
                            <div className="bg-gray-800 text-[10px] px-2 py-1 text-gray-400 uppercase tracking-wider">
                              📸 Visual Evidence
                            </div>
                            {/* Note: Hardcoded backend URL for hackathon speed */}
                            <img
                              src={`http://127.0.0.1:8000${defect.screenshot}`}
                              alt="Defect Evidence"
                              className="w-full h-auto object-cover opacity-90 hover:opacity-100 transition-opacity"
                            />
                          </div>
                        )}

                        {/* AI REMEDIATION SECTION */}
                        {defect.ai_fix && !isSecure && (
                          <div className="mt-2 p-2 bg-green-900/20 border border-green-500/30 rounded text-xs">
                            <span className="text-green-400 font-bold">🤖 AI REMEDIATION:</span>
                            <p className="text-green-300 mt-1">{defect.ai_fix}</p>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDownloadPatch(defect.ai_fix!);
                              }}
                              className="mt-3 w-full py-1.5 bg-green-900/30 hover:bg-green-900/50 border border-green-500/50 text-green-400 text-[10px] font-mono font-bold tracking-widest rounded flex items-center justify-center gap-2 transition-all hover:scale-[1.02] uppercase"
                            >
                              <FileText className="w-3 h-3" />
                              🛠️ DOWNLOAD PATCH FILE
                            </button>
                          </div>
                        )}

                        {/* POC VIEWER BUTTON */}
                        {(defect.title.includes("Clickjacking") || defect.message?.includes("Clickjacking") || defect.detail?.includes("X-Frame-Options")) && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setPocUrl(defect.url || "#");
                            }}
                            className="mt-3 w-full py-2 bg-cyan-600/20 hover:bg-cyan-600/40 border border-cyan-500/50 text-cyan-400 text-xs font-mono font-bold tracking-widest rounded flex items-center justify-center gap-2 transition-all hover:scale-[1.02]"
                          >
                            <span className="relative flex h-2 w-2">
                              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75"></span>
                              <span className="relative inline-flex rounded-full h-2 w-2 bg-cyan-500"></span>
                            </span>
                            LAUNCH POC VIEWER
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
          {/* Footer with Report Button */}
          {defects.length > 0 && defects[0].type !== 'secure' && (
            <div className="mt-4 shrink-0">
              <button
                onClick={handleDownloadReport}
                className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 text-black font-bold uppercase tracking-widest text-xs rounded transition-all flex items-center justify-center gap-2"
              >
                📄 Download Executive Report
              </button>
            </div>
          )}

        </motion.div>
      )}
      <PoCModal
        isOpen={!!pocUrl}
        onClose={() => setPocUrl(null)}
        targetUrl={pocUrl || ""}
      />
    </AnimatePresence>
  );
}

"use client";

import { motion } from "framer-motion";
import { Radar, Search, Zap } from "lucide-react";
import { useEffect, useState } from "react";

export type HeroScanBarProps = {
  onScan: (url: string) => void;
  isScanning?: boolean;
  errorText?: string | null;
  isSidebarOpen?: boolean;
};

function RadarLoader() {
  return (
    <span className="relative inline-flex h-4 w-4 items-center justify-center">
      <span className="absolute inset-0 rounded-full border border-cyan-300/30" />
      <span className="absolute inset-0 rounded-full bg-[conic-gradient(from_90deg,rgba(34,211,238,0),rgba(34,211,238,0.65),rgba(34,211,238,0))] animate-spin" />
      <span className="absolute h-1.5 w-1.5 rounded-full bg-cyan-200 shadow-[0_0_14px_rgba(34,211,238,0.8)]" />
    </span>
  );
}

export default function HeroScanBar({
  onScan,
  isScanning = false,
  errorText = null,
  isSidebarOpen = false,
}: HeroScanBarProps) {
  const [url, setUrl] = useState<string>("");

  useEffect(() => {
    // allow quick re-scan after a run
    if (!isScanning) return;
  }, [isScanning]);

  const handleClick = () => {
    if (isScanning) return;
    onScan(url.trim());
  };

  return (
    <motion.div
      initial={{ y: -50, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ type: "spring", stiffness: 160, damping: 18 }}
      className="fixed inset-x-0 top-5 z-50 px-4"
    >
      <div className="mx-auto w-full max-w-6xl">
        <div className={`glass-panel rounded-2xl px-4 py-3 transition-all duration-500 ease-in-out ${isSidebarOpen ? "w-[calc(100%-26rem)]" : "w-full"}`}>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/5">
              {isScanning ? (
                <Radar className="h-5 w-5 text-cyan-300 drop-shadow-[0_0_10px_rgba(34,211,238,0.45)]" />
              ) : (
                <Search className="h-5 w-5 text-cyan-300" />
              )}
            </div>

            <div className="flex min-w-0 flex-1 items-center gap-3">
              <label className="sr-only" htmlFor="scan-url">
                URL to scan
              </label>
              <input
                id="scan-url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://target.site/path"
                className="w-full bg-transparent font-[var(--font-jetbrains-mono)] text-[14px] text-zinc-100 placeholder:text-zinc-500 outline-none disabled:opacity-60"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                disabled={isScanning}
              />

              <motion.button
                type="button"
                onClick={handleClick}
                disabled={isScanning}
                whileTap={!isScanning ? { scale: 0.98 } : undefined}
                animate={
                  isScanning
                    ? {
                      boxShadow: [
                        "0 0 0px rgba(34,211,238,0.0)",
                        "0 0 26px rgba(34,211,238,0.25)",
                        "0 0 0px rgba(34,211,238,0.0)",
                      ],
                    }
                    : undefined
                }
                transition={isScanning ? { duration: 1.2, repeat: Infinity } : undefined}
                className="group relative inline-flex shrink-0 items-center gap-2 rounded-xl border border-cyan-500/30 bg-cyan-500/10 px-4 py-2 font-[var(--font-inter)] text-sm font-semibold text-cyan-200 transition hover:border-cyan-400/50 hover:bg-cyan-500/15 disabled:cursor-not-allowed disabled:opacity-70"
              >
                {isScanning ? <RadarLoader /> : <Zap className="h-4 w-4 text-cyan-300" />}
                {isScanning ? "Scanning..." : "Scan"}
                <span className="pointer-events-none absolute inset-0 rounded-xl opacity-0 shadow-[0_0_30px_rgba(34,211,238,0.35)] transition group-hover:opacity-100" />
              </motion.button>
            </div>
          </div>

          {errorText ? (
            <div className="mt-2 rounded-xl border border-red-500/20 bg-red-500/10 px-3 py-2 text-xs text-red-200">
              {errorText}
            </div>
          ) : null}
        </div>
      </div>
    </motion.div>
  );
}

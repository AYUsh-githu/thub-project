import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, ShieldAlert, Layers, MousePointer, Lock, AlertTriangle } from 'lucide-react';

interface PoCModalProps {
    isOpen: boolean;
    onClose: () => void;
    targetUrl: string;
}

const PoCModal: React.FC<PoCModalProps> = ({ isOpen, onClose, targetUrl }) => {
    const [opacity, setOpacity] = useState(0.5);

    if (!isOpen) return null;

    return (
        <AnimatePresence>
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-sm p-4"
            >
                <div className="w-full max-w-6xl h-[85vh] bg-[#0a0f1c]/95 backdrop-blur-md border border-cyan-500/30 rounded-xl overflow-hidden shadow-[0_0_50px_rgba(6,182,212,0.15)] flex flex-col">

                    {/* Header */}
                    <div className="h-16 border-b border-cyan-500/20 flex items-center justify-between px-6 bg-[#0f111a]">
                        <div className="flex items-center gap-3">
                            <ShieldAlert className="w-6 h-6 text-red-500 animate-pulse" />
                            <div>
                                <h2 className="text-lg font-bold text-cyan-400 tracking-wider">ENTERPRISE POC VIEWER</h2>
                                <p className="text-xs text-cyan-500/50 font-mono">SIMULATION // CLICKJACKING_V1</p>
                            </div>
                        </div>
                        <button
                            onClick={onClose}
                            className="p-2 hover:bg-white/5 rounded-lg transition-colors text-gray-400 hover:text-white"
                        >
                            <X className="w-6 h-6" />
                        </button>
                    </div>

                    <div className="flex-1 flex overflow-hidden">
                        {/* Left Panel: Attack Simulation */}
                        <div className="flex-[2] border-r border-cyan-500/20 flex flex-col bg-[#050508] relative">
                            {/* Toolbar */}
                            <div className="h-14 border-b border-cyan-500/20 flex items-center px-6 gap-4 bg-[#0a0a0f]/80 backdrop-blur">
                                <Layers className="w-5 h-5 text-cyan-500" />
                                <span className="text-sm font-mono text-cyan-300">LAYER_OPACITY:</span>
                                <input
                                    type="range"
                                    min="0"
                                    max="1"
                                    step="0.1"
                                    value={opacity}
                                    onChange={(e) => setOpacity(parseFloat(e.target.value))}
                                    className="flex-1 h-1 bg-cyan-900 rounded-lg appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:bg-cyan-500 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:shadow-[0_0_10px_cyan]"
                                />
                                <span className="text-xs font-mono text-cyan-500 w-8">{Math.round(opacity * 100)}%</span>
                            </div>

                            {/* Canvas */}
                            <div className="flex-1 relative overflow-hidden flex items-center justify-center bg-[#0a0f1c]">
                                <div className="absolute top-4 left-4 z-50 pointer-events-none">
                                    <div className="bg-red-500/10 border border-red-500/50 px-3 py-1 rounded text-red-400 text-xs font-mono font-bold">
                                        ATTACK_FRAME_ACTIVE
                                    </div>
                                </div>

                                {/* LAYER 1: DECOY (Bottom - What the user thinks they are reading) */}
                                <div className="absolute inset-0 flex flex-col items-center justify-center z-0 pt-32">
                                    <div className="bg-[#1a1f2e] p-8 rounded-2xl border border-gray-700 shadow-2xl flex flex-col items-center gap-6 max-w-md w-full">
                                        <div className="w-16 h-16 bg-blue-500/20 rounded-full flex items-center justify-center">
                                            <Lock className="w-8 h-8 text-blue-400" />
                                        </div>
                                        <div className="text-center">
                                            <h3 className="text-xl font-bold text-gray-200">System Security Update</h3>
                                            <p className="text-gray-400 text-sm mt-2">Critical security patches are available. Please confirm installation.</p>
                                        </div>
                                        <button className="w-full bg-blue-600 hover:bg-blue-500 text-white px-6 py-4 rounded-xl shadow-lg font-bold text-lg transition-all transform hover:scale-105 active:scale-95 border-b-4 border-blue-800">
                                            CONFIRM UPDATE
                                        </button>
                                        <p className="text-[10px] text-gray-600 font-mono text-center">
                                            ID: 884-292-992 // VERIFIED SECURE
                                        </p>
                                    </div>
                                </div>

                                {/* LAYER 2: VICTIM (Top - The Invisible Frame) */}
                                {/* This frame sits ON TOP (higher z-index) but can be made transparent */}
                                <div
                                    className="absolute inset-0 z-20 flex items-center justify-center"
                                    style={{ opacity: opacity }} // Controlled by slider
                                >
                                    <iframe
                                        src={targetUrl}
                                        className="w-full h-full bg-white shadow-[0_0_100px_rgba(0,0,0,0.5)]"
                                        title="Target Site"
                                    />
                                </div>

                                {/* Guide Overlay (Always on top for explanation) */}
                                <div className="absolute bottom-6 right-6 z-30 max-w-xs bg-black/80 backdrop-blur p-4 rounded border border-white/10 pointer-events-none">
                                    <h4 className="text-xs font-bold text-cyan-400 mb-1">SIMULATION GUIDE</h4>
                                    <p className="text-[10px] text-gray-400">
                                        The <span className="text-white">Invisible Iframe (Layer 2)</span> is positioned over the <span className="text-blue-400">Decoy Button (Layer 1)</span>.
                                        Clicking the button actually triggers an action on the target site.
                                    </p>
                                </div>
                            </div>
                        </div>

                        {/* Right Panel: Diagnostics */}
                        <div className="flex-1 bg-[#0a0f1c] p-6 overflow-y-auto">
                            <div className="space-y-6">

                                {/* Status Card */}
                                <div className="bg-red-500/5 border border-red-500/20 p-4 rounded-lg">
                                    <h3 className="text-red-400 font-bold mb-2 flex items-center gap-2">
                                        <AlertTriangle className="w-5 h-5" />
                                        VULNERABILITY DETECTED
                                    </h3>
                                    <div className="text-2xl font-mono text-white mb-1">Clickjacking</div>
                                    <div className="text-xs text-red-300 font-mono opacity-70">SEVERITY: HIGH // CWE-1021</div>
                                </div>

                                {/* Technical Details */}
                                <div className="bg-cyan-950/10 border border-cyan-500/20 p-4 rounded-lg space-y-3">
                                    <h4 className="text-cyan-400 font-bold text-sm uppercase tracking-wider">Root Cause Analysis</h4>

                                    <div className="flex items-start gap-3 text-sm text-gray-400">
                                        <X className="w-4 h-4 text-red-500 mt-1 shrink-0" />
                                        <div>
                                            <span className="text-gray-300 font-bold block">Missing X-Frame-Options</span>
                                            Header not found. The server does not explicitly deny framing.
                                        </div>
                                    </div>

                                    <div className="flex items-start gap-3 text-sm text-gray-400">
                                        <X className="w-4 h-4 text-red-500 mt-1 shrink-0" />
                                        <div>
                                            <span className="text-gray-300 font-bold block">CSP frame-ancestors Missing</span>
                                            Content-Security-Policy does not restrict embedding sources.
                                        </div>
                                    </div>
                                </div>

                                {/* Target Info */}
                                <div className="bg-gray-900/50 p-4 rounded-lg border border-white/5">
                                    <div className="text-xs text-gray-500 uppercase font-bold mb-2">Target Origin</div>
                                    <div className="font-mono text-cyan-300 text-sm break-all">{targetUrl}</div>
                                </div>

                                {/* Explanation */}
                                <div className="text-sm text-gray-400 leading-relaxed">
                                    <p className="mb-2">
                                        <strong className="text-white">How this works:</strong> Attackers overlay a transparent iframe of your site (controlled via the slider) on top of a decoy site.
                                    </p>
                                    <p>
                                        When a user clicks the "Decoy Button", they are actually clicking the hidden elements on your site (e.g., 'Delete Account' or 'Transfer Funds').
                                    </p>
                                </div>

                                {/* Mitigation */}
                                <div className="mt-4 pt-4 border-t border-white/10">
                                    <h4 className="text-green-400 font-bold text-sm mb-2 flex items-center gap-2">
                                        <Lock className="w-4 h-4" /> Recommended Fix
                                    </h4>
                                    <code className="block bg-black p-3 rounded text-xs font-mono text-green-300 border border-green-500/20">
                                        X-Frame-Options: DENY
                                    </code>
                                </div>

                            </div>
                        </div>
                    </div>
                </div>
            </motion.div>
        </AnimatePresence>
    );
};

export default PoCModal;

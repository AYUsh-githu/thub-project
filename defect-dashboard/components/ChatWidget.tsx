"use client";

import { useState, useEffect, useRef } from "react";
import { MessageSquare, X, Send, Bot, User, Loader2 } from "lucide-react";
import axios from "axios";
import { motion, AnimatePresence } from "framer-motion";
import { type DefectItem } from "@/components/DiagnosticsSidebar";

interface ChatMessage {
    role: "user" | "ai";
    content: string;
}

interface ChatWidgetProps {
    selectedDefect: DefectItem | null;
}

export default function ChatWidget({ selectedDefect }: ChatWidgetProps) {
    const [isOpen, setIsOpen] = useState(false);
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [input, setInput] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const messagesEndRef = useRef<HTMLDivElement>(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages, isLoading]);

    useEffect(() => {
        // RESTRICTION: Do not spam history if the user hasn't opened the chat
        if (!isOpen) return;

        // If a valid defect is selected, notify the user
        if (selectedDefect && selectedDefect.title) {
            setMessages((prev) => {
                // prevent duplicates
                if (prev.length > 0 && prev[prev.length - 1].content.includes(selectedDefect.title)) {
                    return prev;
                }

                // 🛡️ Construct the "Max Details" Report
                const detailReport = `🛡️ **SYSTEM ANALYSIS REPORT**
      
🔴 **THREAT:** ${selectedDefect.title}
🌐 **TARGET:** ${selectedDefect.url || 'Current Page'}
⚠️ **RISK LEVEL:** ${selectedDefect.risk_score || 'Unknown'} / 100
🛠️ **SUGGESTED FIX:** >   ${selectedDefect.ai_fix || 'Analysis pending...'}
*I am ready to explain the remediation code or technical impact. Just ask.*`;

                return [...prev, { role: 'ai', content: detailReport }];
            });
        }
    }, [selectedDefect, isOpen]);

    const handleSend = async () => {
        if (!input.trim()) return;

        const userMsg = input.trim();
        setInput("");
        setMessages((prev) => [...prev, { role: "user", content: userMsg }]);
        setIsLoading(true);

        try {
            const response = await fetch("http://127.0.0.1:8000/chat", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    user_message: userMsg,
                    context: selectedDefect
                        ? `User is viewing defect: ${JSON.stringify(selectedDefect)}`
                        : "User is viewing the main dashboard."
                }),
            });

            if (!response.ok) {
                throw new Error(`Server error: ${response.status}`);
            }

            const data = await response.json();
            setMessages((prev) => [...prev, { role: 'ai', content: data.reply }]);
        } catch (error) {
            console.error("Chat Error:", error);
            setMessages((prev) => [
                ...prev,
                { role: "ai", content: "I'm having trouble connecting to the server. Please check your connection." },
            ]);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <>
            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        initial={{ opacity: 0, y: 20, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 20, scale: 0.95 }}
                        className="fixed bottom-24 right-6 w-96 h-[500px] z-[100] flex flex-col rounded-2xl border border-cyan-500/30 bg-black/90 shadow-[0_0_50px_rgba(34,211,238,0.15)] backdrop-blur-xl overflow-hidden"
                    >
                        {/* Header */}
                        <div className="flex items-center justify-between border-b border-white/10 p-4 bg-white/5">
                            <div className="flex items-center gap-3">
                                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-cyan-500/20 text-cyan-400">
                                    <Bot className="h-5 w-5" />
                                </div>
                                <div>
                                    <h3 className="font-semibold text-zinc-100">Sentinel AI</h3>
                                    <p className="text-xs text-cyan-400">
                                        {selectedDefect ? "Context Active: " + selectedDefect.title.substring(0, 20) + "..." : "Online • Ready"}
                                    </p>
                                </div>
                            </div>
                            <button
                                onClick={() => setIsOpen(false)}
                                className="rounded-lg p-1 text-zinc-400 hover:bg-white/10 hover:text-white transition-colors"
                                title="Close Chat"
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        {/* Messages */}
                        <div className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-thin scrollbar-thumb-white/10 scrollbar-track-transparent">
                            {messages.length === 0 && (
                                <div className="flex flex-col items-center justify-center h-full text-center text-zinc-500 space-y-2">
                                    <Bot className="h-10 w-10 opacity-50" />
                                    <p className="text-sm">
                                        Hello! I'm Sentinel.<br />
                                        Select a defect to ask specific questions,<br />
                                        or ask me anything about security.
                                    </p>
                                </div>
                            )}

                            {messages.map((msg, i) => (
                                <div
                                    key={i}
                                    className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                                >
                                    <div
                                        className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed shadow-sm whitespace-pre-wrap ${msg.role === "user"
                                            ? "bg-cyan-600 text-white rounded-br-none"
                                            : "bg-zinc-800 text-zinc-200 rounded-bl-none border border-white/5"
                                            }`}
                                    >
                                        {msg.content}
                                    </div>
                                </div>
                            ))}

                            {isLoading && (
                                <div className="flex justify-start">
                                    <div className="bg-zinc-800 rounded-2xl rounded-bl-none px-4 py-3 border border-white/5">
                                        <Loader2 className="h-4 w-4 animate-spin text-cyan-400" />
                                    </div>
                                </div>
                            )}
                            <div ref={messagesEndRef} />
                        </div>

                        {/* Input */}
                        <div className="p-4 border-t border-white/10 bg-white/5">
                            <div className="relative flex items-center gap-2">
                                <input
                                    type="text"
                                    value={input}
                                    onChange={(e) => setInput(e.target.value)}
                                    onKeyDown={(e) => e.key === "Enter" && handleSend()}
                                    placeholder="Ask Sentinel..."
                                    className="flex-1 bg-black/50 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/50 transition-all"
                                />
                                <button
                                    onClick={handleSend}
                                    disabled={!input.trim() || isLoading}
                                    className="p-2.5 rounded-xl bg-cyan-600 text-white hover:bg-cyan-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-lg shadow-cyan-900/20"
                                >
                                    <Send className="h-4 w-4" />
                                </button>
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            <button
                onClick={() => setIsOpen((prev) => !prev)}
                className={`fixed bottom-6 right-6 z-[100] flex h-14 w-14 items-center justify-center rounded-full shadow-[0_0_30px_rgba(34,211,238,0.3)] transition-all hover:scale-105 active:scale-95 ${isOpen ? "bg-zinc-800 text-cyan-400 border border-cyan-500/30" : "bg-cyan-500 text-white hover:bg-cyan-400"
                    }`}
                title={isOpen ? "Close Chat" : "Open Sentinel AI"}
            >
                {isOpen ? <X className="h-6 w-6" /> : <MessageSquare className="h-6 w-6" />}
            </button>
        </>
    );
}

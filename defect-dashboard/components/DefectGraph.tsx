"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useRef, useState } from "react";
import type { ForceGraphMethods } from "react-force-graph-2d";

const ForceGraph2D = dynamic(
    () => import("react-force-graph-2d").then((m) => m.default),
    { ssr: false }
);

export type GraphNode = {
    id: string;
    type?: string;
    kind?: string;
    label?: string;
    [key: string]: any;
};

export type GraphLink = {
    source: string;
    target: string;
};

export interface DefectGraphProps {
    data: {
        nodes: GraphNode[];
        links: GraphLink[];
    };
    onNodeClick: (node: any) => void;
    selectedNodeId?: string;
}

type PositionedNode = GraphNode & { x?: number; y?: number };
type PositionedLink = { source: string; target: string };

export default function DefectGraph({ data, onNodeClick, selectedNodeId }: DefectGraphProps) {
    const fgRef = useRef<ForceGraphMethods | undefined>(undefined);
    const [size, setSize] = useState<{ w: number; h: number }>({ w: 800, h: 600 });

    useEffect(() => {
        const update = () => setSize({ w: window.innerWidth, h: window.innerHeight });
        update();
        window.addEventListener("resize", update);
        return () => window.removeEventListener("resize", update);
    }, []);

    const graphData = useMemo<{ nodes: PositionedNode[]; links: PositionedLink[] }>(() => {
        return {
            nodes: data.nodes.map((n) => ({ ...n })),
            links: data.links.map((l) => ({ source: l.source, target: l.target })),
        };
    }, [data]);

    useEffect(() => {
        const fg = fgRef.current;
        if (!fg) return;

        // physics tuning
        fg.d3Force("charge")?.strength(-180);
        fg.d3Force("link")?.distance(95);

        fg.d3ReheatSimulation();

        // slight delay so canvas has dimensions, then frame nicely
        const t = window.setTimeout(() => {
            fg.zoomToFit(450, 40);
        }, 50);

        return () => window.clearTimeout(t);
    }, [graphData]);

    return (
        <div className="fixed inset-0 -z-0">
            <ForceGraph2D
                ref={fgRef}
                width={size.w}
                height={size.h}
                graphData={graphData}
                backgroundColor="rgba(0,0,0,0)"
                onNodeClick={(node) => {
                    console.log("🔴 Node Clicked:", node);
                    onNodeClick(node);
                }}
                cooldownTicks={120}
                warmupTicks={40}
                enableNodeDrag={false}
                linkColor={() => "rgba(255,255,255,0.2)"}
                linkWidth={1}
                linkDirectionalParticles={2}
                linkDirectionalParticleSpeed={0.005}
                linkDirectionalParticleWidth={2}
                linkDirectionalParticleColor={() => "rgba(34,211,238,0.55)"}
                nodeRelSize={5}
                nodeLabel="id"
                nodeCanvasObject={(node, ctx, globalScale) => {
                    const n = node as PositionedNode;

                    // Determine Node Type and Style
                    let color = "#3B82F6"; // Default Blue
                    let radius = 5;
                    let glowColor = "rgba(59,130,246,0.35)"; // Default Blue Glow
                    let glowBlur = 10;

                    const nodeType = n.type || n.kind || "";

                    if (n.id === selectedNodeId) {
                        // SELECTED NODE (Orange - Highest Priority)
                        color = "#F97316";
                        radius = 10;
                        glowColor = "rgba(249, 115, 22, 0.6)";
                        glowBlur = 20;
                    } else if (nodeType === "bug" || nodeType === "defect" || nodeType === "error") {
                        // DEFECT NODE (Red)
                        color = "#EF4444";
                        radius = 6;
                        glowColor = "rgba(239, 68, 68, 0.6)";
                        glowBlur = 15;
                    } else if (nodeType === "page" || nodeType === "url") {
                        // PAGE NODE (Yellow)
                        color = "#FCD34D";
                        radius = 8;
                        glowColor = "rgba(252, 211, 77, 0.5)";
                        glowBlur = 15;
                    } else if (nodeType === "link") {
                        color = "#06B6D4";
                        radius = 3.5;
                        glowColor = "rgba(6, 182, 212, 0.2)";
                        glowBlur = 5;
                    }

                    // Glow Halo
                    ctx.beginPath();
                    ctx.arc(n.x ?? 0, n.y ?? 0, radius * 2.5, 0, 2 * Math.PI, false);
                    ctx.fillStyle = glowColor;
                    ctx.shadowColor = glowColor;
                    ctx.shadowBlur = glowBlur;
                    ctx.fill();

                    // Core Dot
                    ctx.beginPath();
                    ctx.arc(n.x ?? 0, n.y ?? 0, radius, 0, 2 * Math.PI, false);
                    ctx.fillStyle = color;
                    ctx.shadowColor = color;
                    ctx.shadowBlur = 5;
                    ctx.fill();

                    // Label
                    const label = n.label ?? n.id;
                    const fontSize = 10 / globalScale;
                    if (fontSize > 3.2 || radius > 5) {
                        ctx.shadowBlur = 0;
                        ctx.font = `${fontSize}px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace`;
                        ctx.fillStyle = "rgba(244,244,245,0.7)";
                        ctx.fillText(label, (n.x ?? 0) + (radius * 1.5), (n.y ?? 0) + (radius * 0.5));
                    }
                }}
            />
            <div className="pointer-events-none absolute inset-0 [background:radial-gradient(900px_circle_at_50%_10%,transparent_45%,rgba(0,0,0,0.55)_85%)]" />
        </div>
    );
}


import React, { useEffect, useRef, useState } from 'react';

interface Node {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  group: number;
}

interface Link {
  source: string;
  target: string;
  label?: string;
}

interface ForceGraphProps {
  data: { nodes: string[], links: Link[] };
  width?: number;
  height?: number;
}

export const ForceGraph: React.FC<ForceGraphProps> = ({ data, width = 600, height = 400 }) => {
  const [nodes, setNodes] = useState<Node[]>([]);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const requestRef = useRef<number>(0);

  // Initialize Simulation
  useEffect(() => {
    if (!data.nodes.length) return;

    // Initial random positions
    const initialNodes: Node[] = data.nodes.map((id, index) => ({
      id,
      x: Math.random() * width,
      y: Math.random() * height,
      vx: 0,
      vy: 0,
      group: index
    }));

    setNodes(initialNodes);
  }, [data, width, height]);

  // Animation Loop
  useEffect(() => {
    if (nodes.length === 0) return;

    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const animate = () => {
      ctx.clearRect(0, 0, width, height);
      
      // Physics Constants
      const repulsion = 1000;
      const springLength = 100;
      const springStrength = 0.05;
      const damping = 0.9;
      const centerStrength = 0.02;

      // 1. Calculate Forces
      nodes.forEach(node => {
        let fx = 0;
        let fy = 0;

        // Repulsion (Node vs Node)
        nodes.forEach(other => {
          if (node.id === other.id) return;
          const dx = node.x - other.x;
          const dy = node.y - other.y;
          const distSq = dx * dx + dy * dy;
          if (distSq > 0) {
             const force = repulsion / distSq;
             const angle = Math.atan2(dy, dx);
             fx += Math.cos(angle) * force;
             fy += Math.sin(angle) * force;
          }
        });

        // Attraction (Links)
        data.links.forEach(link => {
           let targetId: string | null = null;
           if (link.source === node.id) targetId = link.target;
           if (link.target === node.id) targetId = link.source;

           if (targetId) {
               const targetNode = nodes.find(n => n.id === targetId);
               if (targetNode) {
                   const dx = targetNode.x - node.x;
                   const dy = targetNode.y - node.y;
                   const dist = Math.sqrt(dx*dx + dy*dy);
                   const force = (dist - springLength) * springStrength;
                   const angle = Math.atan2(dy, dx);
                   fx += Math.cos(angle) * force;
                   fy += Math.sin(angle) * force;
               }
           }
        });

        // Center Gravity
        const cx = width / 2;
        const cy = height / 2;
        fx += (cx - node.x) * centerStrength;
        fy += (cy - node.y) * centerStrength;

        // Apply Velocity
        node.vx = (node.vx + fx) * damping;
        node.vy = (node.vy + fy) * damping;
      });

      // 2. Update Positions
      nodes.forEach(node => {
          node.x += node.vx;
          node.y += node.vy;

          // Boundary check
          if(node.x < 20) node.x = 20;
          if(node.x > width - 20) node.x = width - 20;
          if(node.y < 20) node.y = 20;
          if(node.y > height - 20) node.y = height - 20;
      });

      // 3. Draw Links
      ctx.strokeStyle = '#4b5563'; // gray-600
      ctx.lineWidth = 1;
      data.links.forEach(link => {
          const source = nodes.find(n => n.id === link.source);
          const target = nodes.find(n => n.id === link.target);
          if (source && target) {
              ctx.beginPath();
              ctx.moveTo(source.x, source.y);
              ctx.lineTo(target.x, target.y);
              ctx.stroke();
              
              // Label (optional)
              if (link.label) {
                  const mx = (source.x + target.x) / 2;
                  const my = (source.y + target.y) / 2;
                  ctx.fillStyle = '#9ca3af'; // gray-400
                  ctx.font = '10px sans-serif';
                  ctx.fillText(link.label, mx, my);
              }
          }
      });

      // 4. Draw Nodes
      nodes.forEach(node => {
          ctx.beginPath();
          ctx.arc(node.x, node.y, 15, 0, Math.PI * 2);
          ctx.fillStyle = '#4f46e5'; // indigo-600
          ctx.fill();
          ctx.strokeStyle = '#e0e7ff'; // indigo-100
          ctx.lineWidth = 2;
          ctx.stroke();

          // Text
          ctx.fillStyle = '#f3f4f6'; // gray-100
          ctx.font = '12px "Noto Sans TC", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(node.id.substring(0, 4), node.x, node.y);
          
          // Full name below
          ctx.fillStyle = '#9ca3af';
          ctx.font = '10px sans-serif';
          ctx.fillText(node.id, node.x, node.y + 25);
      });

      requestRef.current = requestAnimationFrame(animate);
    };

    requestRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(requestRef.current);
  }, [nodes, data, width, height]);

  return (
    <div className="flex justify-center items-center bg-gray-900 rounded-lg border border-gray-800 overflow-hidden">
        <canvas ref={canvasRef} width={width} height={height} className="cursor-move" />
    </div>
  );
};

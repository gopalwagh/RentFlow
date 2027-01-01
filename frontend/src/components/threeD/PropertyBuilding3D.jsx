import { useEffect, useRef, useState } from "react";
import { RotateCcw, Sun, Moon, Move3d } from "lucide-react";

/**
 * Interactive 3D isometric/perspective architectural building rendered on HiDPI Canvas.
 * Supports mouse drag and touch swipe to orbit in 3D, auto-rotation, and live occupancy window states.
 */
export default function PropertyBuilding3D({
  occupiedRooms = 6,
  vacantRooms = 3,
  maintenanceRooms = 1,
  totalRooms = 10,
  heightClass = "h-[300px] sm:h-[360px] lg:h-[420px]",
  showControls = true,
  initialTheme = "night",
  badgeText = "Interactive 3D Property Model",
}) {
  const canvasRef = useRef(null);
  const containerRef = useRef(null);

  const [lighting, setLighting] = useState(initialTheme);
  const [autoRotate, setAutoRotate] = useState(true);
  const [isDragging, setIsDragging] = useState(false);

  const stateRef = useRef({
    yaw: -0.62,
    pitch: 0.44,
    velYaw: 0,
    velPitch: 0,
    dragging: false,
    lastX: 0,
    lastY: 0,
    autoRotate: true,
    lighting: initialTheme,
    time: 0,
  });

  useEffect(() => {
    stateRef.current.autoRotate = autoRotate;
  }, [autoRotate]);

  useEffect(() => {
    stateRef.current.lighting = lighting;
  }, [lighting]);

  const resetView = () => {
    stateRef.current.yaw = -0.62;
    stateRef.current.pitch = 0.44;
    stateRef.current.velYaw = 0;
    stateRef.current.velPitch = 0;
    setAutoRotate(true);
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animationId = 0;
    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    // Build window status palette from room counts
    const total = Math.max(1, totalRooms || occupiedRooms + vacantRooms + maintenanceRooms || 12);
    const occRatio = occupiedRooms / total;
    const vacRatio = vacantRooms / total;

    const getWindowState = (index) => {
      const ratio = (index % 12) / 12;
      if (ratio < occRatio) return "occupied";
      if (ratio < occRatio + vacRatio) return "vacant";
      return "maintenance";
    };

    // 3D math helpers
    const project = (x, y, z, yaw, pitch, cx, cy, scale) => {
      const cosY = Math.cos(yaw);
      const sinY = Math.sin(yaw);
      const x1 = x * cosY - z * sinY;
      const z1 = x * sinY + z * cosY;

      const cosP = Math.cos(pitch);
      const sinP = Math.sin(pitch);
      const y2 = y * cosP - z1 * sinP;
      const z2 = y * sinP + z1 * cosP;

      const cameraDist = 7.2;
      const factor = (cameraDist / (cameraDist + z2)) * scale;

      return {
        x: cx + x1 * factor,
        y: cy - y2 * factor,
        z: z2,
        factor,
      };
    };

    const createBoxFaces = (cx, cy, cz, w, h, d, palette, tag = "body") => {
      const hw = w / 2;
      const hh = h / 2;
      const hd = d / 2;

      const v = [
        [cx - hw, cy - hh, cz + hd], // 0 front-bottom-left
        [cx + hw, cy - hh, cz + hd], // 1 front-bottom-right
        [cx + hw, cy + hh, cz + hd], // 2 front-top-right
        [cx - hw, cy + hh, cz + hd], // 3 front-top-left
        [cx - hw, cy - hh, cz - hd], // 4 back-bottom-left
        [cx + hw, cy - hh, cz - hd], // 5 back-bottom-right
        [cx + hw, cy + hh, cz - hd], // 6 back-top-right
        [cx - hw, cy + hh, cz - hd], // 7 back-top-left
      ];

      return [
        { indices: [0, 1, 2, 3], color: palette.front, normal: [0, 0, 1], tag },
        { indices: [5, 4, 7, 6], color: palette.back, normal: [0, 0, -1], tag },
        { indices: [1, 5, 6, 2], color: palette.right, normal: [1, 0, 0], tag },
        { indices: [4, 0, 3, 7], color: palette.left, normal: [-1, 0, 0], tag },
        { indices: [3, 2, 6, 7], color: palette.top, normal: [0, 1, 0], tag },
        { indices: [4, 5, 1, 0], color: palette.bottom, normal: [0, -1, 0], tag },
      ].map((f) => ({
        verts: f.indices.map((idx) => v[idx]),
        color: f.color,
        normal: f.normal,
        tag: f.tag,
      }));
    };

    const drawScene = () => {
      const rect = container.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = Math.max(240, Math.floor(rect.width));
      const height = Math.max(220, Math.floor(rect.height));

      if (canvas.width !== width * dpr || canvas.height !== height * dpr) {
        canvas.width = width * dpr;
        canvas.height = height * dpr;
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      const st = stateRef.current;
      const isNight = st.lighting === "night";

      if (!st.dragging) {
        st.yaw += st.velYaw;
        st.pitch += st.velPitch;
        st.velYaw *= 0.92;
        st.velPitch *= 0.92;

        if (st.autoRotate && !prefersReducedMotion) {
          st.yaw += 0.0042;
        }
      }
      st.pitch = Math.max(0.14, Math.min(0.88, st.pitch));
      st.time += 0.025;

      const cx = width / 2;
      const cy = height * 0.56;
      const scale = Math.min(width, height) * 0.255;

      // Ambient glow behind tower
      const radial = ctx.createRadialGradient(
        cx,
        cy - scale * 0.3,
        scale * 0.1,
        cx,
        cy,
        scale * 2.1
      );
      if (isNight) {
        radial.addColorStop(0, "rgba(56, 189, 248, 0.26)");
        radial.addColorStop(0.55, "rgba(37, 99, 235, 0.12)");
        radial.addColorStop(1, "rgba(15, 23, 42, 0)");
      } else {
        radial.addColorStop(0, "rgba(59, 130, 246, 0.22)");
        radial.addColorStop(0.6, "rgba(14, 165, 233, 0.09)");
        radial.addColorStop(1, "rgba(255, 255, 255, 0)");
      }
      ctx.fillStyle = radial;
      ctx.fillRect(0, 0, width, height);

      // Floating orbital ring (back half then front half)
      const ringPoints = [];
      const ringCount = 56;
      for (let i = 0; i < ringCount; i++) {
        const a = (i / ringCount) * Math.PI * 2;
        const r = 1.95;
        const yOff = Math.sin(a * 2 + st.time * 0.9) * 0.05 - 0.55;
        ringPoints.push(
          project(Math.cos(a) * r, yOff, Math.sin(a) * r, st.yaw, st.pitch, cx, cy, scale)
        );
      }

      // Draw back ring segments
      ctx.lineWidth = 1.5;
      for (let i = 0; i < ringCount; i++) {
        const p1 = ringPoints[i];
        const p2 = ringPoints[(i + 1) % ringCount];
        if (p1.z > 0.1) {
          ctx.strokeStyle = isNight
            ? "rgba(56, 189, 248, 0.24)"
            : "rgba(37, 99, 235, 0.2)";
          ctx.beginPath();
          ctx.moveTo(p1.x, p1.y);
          ctx.lineTo(p2.x, p2.y);
          ctx.stroke();
        }
      }

      const floatY = prefersReducedMotion ? 0 : Math.sin(st.time * 0.8) * 0.04;

      const palettes = isNight
        ? {
            base: {
              front: "#1e3a8a",
              back: "#172554",
              right: "#1e40af",
              left: "#1d4ed8",
              top: "#3b82f6",
              bottom: "#0f172a",
            },
            tower: {
              front: "#e2e8f0",
              back: "#94a3b8",
              right: "#cbd5e1",
              left: "#f1f5f9",
              top: "#ffffff",
              bottom: "#64748b",
            },
            accent: {
              front: "#2563eb",
              back: "#1e3a8a",
              right: "#1d4ed8",
              left: "#3b82f6",
              top: "#60a5fa",
              bottom: "#172554",
            },
            wing: {
              front: "#dbeafe",
              back: "#93c5fd",
              right: "#bfdbfe",
              left: "#eff6ff",
              top: "#f8fafc",
              bottom: "#64748b",
            },
          }
        : {
            base: {
              front: "#2563eb",
              back: "#1e40af",
              right: "#1d4ed8",
              left: "#3b82f6",
              top: "#60a5fa",
              bottom: "#1e3a8a",
            },
            tower: {
              front: "#f8fafc",
              back: "#cbd5e1",
              right: "#e2e8f0",
              left: "#ffffff",
              top: "#ffffff",
              bottom: "#94a3b8",
            },
            accent: {
              front: "#0284c7",
              back: "#075985",
              right: "#0369a1",
              left: "#0ea5e9",
              top: "#38bdf8",
              bottom: "#0c4a6e",
            },
            wing: {
              front: "#eff6ff",
              back: "#bfdbfe",
              right: "#dbeafe",
              left: "#ffffff",
              top: "#ffffff",
              bottom: "#94a3b8",
            },
          };

      // Assemble 3D architectural geometry
      const faces = [
        // Pedestal base
        ...createBoxFaces(0, -0.85 + floatY * 0.3, 0, 2.35, 0.18, 2.35, palettes.base),
        // Ground lobby podium
        ...createBoxFaces(0, -0.58 + floatY, 0, 1.85, 0.34, 1.65, palettes.accent),
        // Main residential tower
        ...createBoxFaces(-0.12, 0.38 + floatY, 0, 1.25, 1.58, 1.18, palettes.tower, "main"),
        // Side balcony / penthouse wing
        ...createBoxFaces(0.68, 0.04 + floatY, 0.12, 0.62, 0.92, 0.86, palettes.wing, "wing"),
        // Roof deck cap
        ...createBoxFaces(-0.12, 1.21 + floatY, 0, 1.34, 0.1, 1.28, palettes.accent),
        // Rooftop solar/penthouse pod
        ...createBoxFaces(-0.22, 1.38 + floatY, -0.1, 0.56, 0.24, 0.48, palettes.tower),
        // Rooftop beacon pillar
        ...createBoxFaces(0.24, 1.44 + floatY, 0.22, 0.12, 0.36, 0.12, palettes.accent),
      ];

      // Add glowing 3D window panes on main tower faces
      const winColors = {
        occupied: isNight ? "#34d399" : "#10b981",
        vacant: isNight ? "#38bdf8" : "#0ea5e9",
        maintenance: isNight ? "#fbbf24" : "#f59e0b",
      };

      const rows = 4;
      const cols = 3;
      let winIdx = 0;

      for (let r = 0; r < rows; r++) {
        const wy = -0.16 + r * 0.36 + floatY;
        for (let c = 0; c < cols; c++) {
          const wx = -0.46 + c * 0.34;
          const status = getWindowState(winIdx++);
          const col = winColors[status];
          const hw = 0.1;
          const hh = 0.11;

          // Front windows (+Z face of main tower at z = 0.591)
          faces.push({
            verts: [
              [wx - hw, wy - hh, 0.595],
              [wx + hw, wy - hh, 0.595],
              [wx + hw, wy + hh, 0.595],
              [wx - hw, wy + hh, 0.595],
            ],
            color: col,
            normal: [0, 0, 1],
            tag: "window",
            status,
          });

          // Back windows (-Z face of main tower at z = -0.591)
          faces.push({
            verts: [
              [wx + hw, wy - hh, -0.595],
              [wx - hw, wy - hh, -0.595],
              [wx - hw, wy + hh, -0.595],
              [wx + hw, wy + hh, -0.595],
            ],
            color: col,
            normal: [0, 0, -1],
            tag: "window",
            status,
          });
        }

        // Left side windows (-X face of main tower at x = -0.746)
        for (let c = 0; c < 2; c++) {
          const wz = -0.26 + c * 0.46;
          const status = getWindowState(winIdx++);
          const col = winColors[status];
          const hd = 0.12;
          const hh = 0.11;

          faces.push({
            verts: [
              [-0.75, wy - hh, wz - hd],
              [-0.75, wy - hh, wz + hd],
              [-0.75, wy + hh, wz + hd],
              [-0.75, wy + hh, wz - hd],
            ],
            color: col,
            normal: [-1, 0, 0],
            tag: "window",
            status,
          });
        }
      }

      // Wing windows (front + right)
      for (let r = 0; r < 2; r++) {
        const wy = -0.14 + r * 0.34 + floatY;
        const status = getWindowState(winIdx++);
        const col = winColors[status];

        faces.push({
          verts: [
            [0.54, wy - 0.1, 0.556],
            [0.82, wy - 0.1, 0.556],
            [0.82, wy + 0.1, 0.556],
            [0.54, wy + 0.1, 0.556],
          ],
          color: col,
          normal: [0, 0, 1],
          tag: "window",
          status,
        });

        faces.push({
          verts: [
            [0.996, wy - 0.1, 0.32],
            [0.996, wy - 0.1, -0.08],
            [0.996, wy + 0.1, -0.08],
            [0.996, wy + 0.1, 0.32],
          ],
          color: col,
          normal: [1, 0, 0],
          tag: "window",
          status,
        });
      }

      // Rotate normals & project faces, filter backfaces, painter's sort
      const cosY = Math.cos(st.yaw);
      const sinY = Math.sin(st.yaw);
      const cosP = Math.cos(st.pitch);
      const sinP = Math.sin(st.pitch);

      const projectedFaces = [];

      for (const face of faces) {
        const nx1 = face.normal[0] * cosY - face.normal[2] * sinY;
        const nz1 = face.normal[0] * sinY + face.normal[2] * cosY;
        const nz2 = face.normal[1] * sinP + nz1 * cosP;

        // Back-face culling (camera looks along +Z toward origin)
        if (nz2 >= 0.08) continue;

        const pts = face.verts.map(([x, y, z]) =>
          project(x, y, z, st.yaw, st.pitch, cx, cy, scale)
        );
        const avgZ = pts.reduce((acc, p) => acc + p.z, 0) / pts.length;

        projectedFaces.push({
          pts,
          avgZ,
          color: face.color,
          tag: face.tag,
          status: face.status,
          nx1,
        });
      }

      projectedFaces.sort((a, b) => b.avgZ - a.avgZ);

      for (const face of projectedFaces) {
        ctx.beginPath();
        ctx.moveTo(face.pts[0].x, face.pts[0].y);
        for (let i = 1; i < face.pts.length; i++) {
          ctx.lineTo(face.pts[i].x, face.pts[i].y);
        }
        ctx.closePath();

        if (face.tag === "window") {
          ctx.save();
          ctx.fillStyle = face.color;
          if (isNight) {
            ctx.shadowColor = face.color;
            ctx.shadowBlur = 10;
          }
          ctx.fill();
          ctx.restore();
          ctx.strokeStyle = isNight
            ? "rgba(255,255,255,0.28)"
            : "rgba(15,23,42,0.12)";
          ctx.lineWidth = 0.8;
          ctx.stroke();
        } else {
          ctx.fillStyle = face.color;
          ctx.fill();
          ctx.strokeStyle = isNight
            ? "rgba(148, 163, 184, 0.22)"
            : "rgba(148, 163, 184, 0.35)";
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      }

      // Draw front orbital ring segments
      ctx.lineWidth = 1.8;
      for (let i = 0; i < ringCount; i++) {
        const p1 = ringPoints[i];
        const p2 = ringPoints[(i + 1) % ringCount];
        if (p1.z <= 0.1) {
          ctx.strokeStyle = isNight
            ? "rgba(56, 189, 248, 0.52)"
            : "rgba(37, 99, 235, 0.4)";
          ctx.beginPath();
          ctx.moveTo(p1.x, p1.y);
          ctx.lineTo(p2.x, p2.y);
          ctx.stroke();
        }
      }

      // Floating 3D beacon particles
      for (let i = 0; i < 6; i++) {
        const angle = st.time * 0.65 + (i * Math.PI * 2) / 6;
        const radius = 1.55 + (i % 2) * 0.32;
        const py = -0.2 + ((i * 0.37) % 1.4) + Math.sin(st.time + i) * 0.08;
        const pt = project(
          Math.cos(angle) * radius,
          py,
          Math.sin(angle) * radius,
          st.yaw,
          st.pitch,
          cx,
          cy,
          scale
        );
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, i % 2 === 0 ? 3.2 : 2.3, 0, Math.PI * 2);
        ctx.fillStyle =
          i % 3 === 0
            ? "#34d399"
            : i % 3 === 1
              ? "#38bdf8"
              : "#60a5fa";
        ctx.fill();
      }

      animationId = requestAnimationFrame(drawScene);
    };

    animationId = requestAnimationFrame(drawScene);

    return () => cancelAnimationFrame(animationId);
  }, [occupiedRooms, vacantRooms, maintenanceRooms, totalRooms]);

  const handlePointerDown = (e) => {
    stateRef.current.dragging = true;
    stateRef.current.lastX = e.clientX;
    stateRef.current.lastY = e.clientY;
    setIsDragging(true);
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const handlePointerMove = (e) => {
    if (!stateRef.current.dragging) return;
    const dx = e.clientX - stateRef.current.lastX;
    const dy = e.clientY - stateRef.current.lastY;
    stateRef.current.lastX = e.clientX;
    stateRef.current.lastY = e.clientY;

    stateRef.current.yaw += dx * 0.011;
    stateRef.current.pitch = Math.max(
      0.14,
      Math.min(0.88, stateRef.current.pitch + dy * 0.008)
    );
    stateRef.current.velYaw = dx * 0.004;
    stateRef.current.velPitch = dy * 0.003;
  };

  const handlePointerUp = (e) => {
    stateRef.current.dragging = false;
    setIsDragging(false);
    e.currentTarget.releasePointerCapture?.(e.pointerId);
  };

  return (
    <div
      ref={containerRef}
      className={`relative w-full select-none overflow-hidden ${heightClass}`}
    >
      {/* Badge */}
      <div className="pointer-events-none absolute left-3 top-3 z-10 inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-slate-950/45 px-3 py-1 text-[11px] font-semibold text-sky-100 backdrop-blur-md">
        <Move3d size={13} className="text-cyan-300" />
        <span>{badgeText}</span>
      </div>

      {/* Interactive Controls */}
      {showControls && (
        <div className="absolute right-3 top-3 z-10 flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setLighting((l) => (l === "night" ? "day" : "night"))}
            title="Toggle 3D lighting"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-slate-950/45 text-sky-100 backdrop-blur-md transition hover:bg-slate-900/70"
          >
            {lighting === "night" ? <Sun size={14} /> : <Moon size={14} />}
          </button>

          <button
            type="button"
            onClick={() => setAutoRotate((v) => !v)}
            title={autoRotate ? "Pause auto-orbit" : "Resume auto-orbit"}
            className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold backdrop-blur-md transition ${
              autoRotate
                ? "border-cyan-400/40 bg-cyan-500/20 text-cyan-100"
                : "border-white/20 bg-slate-950/45 text-slate-200"
            }`}
          >
            {autoRotate ? "360° Auto" : "Paused"}
          </button>

          <button
            type="button"
            onClick={resetView}
            title="Reset 3D angle"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-slate-950/45 text-sky-100 backdrop-blur-md transition hover:bg-slate-900/70"
          >
            <RotateCcw size={13} />
          </button>
        </div>
      )}

      {/* Drag / Touch 3D Canvas */}
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className={`h-full w-full touch-none ${
          isDragging ? "cursor-grabbing" : "cursor-grab"
        }`}
      />

      {/* Legend + Hint */}
      <div className="pointer-events-none absolute bottom-3 left-3 right-3 z-10 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2.5 rounded-full border border-white/15 bg-slate-950/45 px-3 py-1 text-[11px] font-medium text-slate-100 backdrop-blur-md">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
            Occupied
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-sky-400 shadow-[0_0_8px_#38bdf8]" />
            Vacant
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-amber-400 shadow-[0_0_8px_#fbbf24]" />
            Maint.
          </span>
        </div>

        <span className="hidden rounded-full border border-white/15 bg-slate-950/40 px-2.5 py-1 text-[10px] font-medium text-sky-200/90 backdrop-blur-md sm:inline-block">
          Drag or swipe to orbit
        </span>
      </div>
    </div>
  );
}

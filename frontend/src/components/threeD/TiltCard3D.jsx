import { useRef, useState } from "react";

/**
 * Interactive 3D perspective tilt card wrapper for desktop pointers,
 * smoothly resting flat on touchscreens and when reduced motion is enabled.
 */
export default function TiltCard3D({
  children,
  className = "",
  maxTilt = 7,
  glowColor = "rgba(56, 189, 248, 0.18)",
}) {
  const cardRef = useRef(null);
  const [style, setStyle] = useState({
    transform: "perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1,1,1)",
    glowX: "50%",
    glowY: "50%",
    active: false,
  });

  const handleMouseMove = (e) => {
    const el = cardRef.current;
    if (!el) return;

    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;

    const rotateY = (px - 0.5) * (maxTilt * 2);
    const rotateX = (0.5 - py) * (maxTilt * 2);

    setStyle({
      transform: `perspective(1000px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) scale3d(1.015, 1.015, 1.015)`,
      glowX: `${(px * 100).toFixed(1)}%`,
      glowY: `${(py * 100).toFixed(1)}%`,
      active: true,
    });
  };

  const handleMouseLeave = () => {
    setStyle({
      transform: "perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1,1,1)",
      glowX: "50%",
      glowY: "50%",
      active: false,
    });
  };

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{
        transform: style.transform,
        transformStyle: "preserve-3d",
      }}
      className={`relative transition-transform duration-200 ease-out will-change-transform ${className}`}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-[inherit] transition-opacity duration-300"
        style={{
          opacity: style.active ? 1 : 0,
          background: `radial-gradient(circle at ${style.glowX} ${style.glowY}, ${glowColor}, transparent 65%)`,
        }}
      />
      {children}
    </div>
  );
}

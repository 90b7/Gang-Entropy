
import React, { useEffect, useRef } from "react";
import "./entropy-effects.css";

export default function EntropyEffects() {
  const glowRef = useRef(null);

  useEffect(() => {
    const glow = glowRef.current;
    if (!glow) return;

    let frame;

    const handleMove = (event) => {
      cancelAnimationFrame(frame);

      frame = requestAnimationFrame(() => {
        glow.style.setProperty("--mouse-x", `${event.clientX}px`);
        glow.style.setProperty("--mouse-y", `${event.clientY}px`);
        glow.classList.add("active");
      });
    };

    const handleLeave = () => {
      glow.classList.remove("active");
    };

    window.addEventListener("pointermove", handleMove);
    document.addEventListener("mouseleave", handleLeave);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", handleMove);
      document.removeEventListener("mouseleave", handleLeave);
    };
  }, []);

  return <div ref={glowRef} className="entropy-cursor-glow" />;
}

export function EntropyLogo({ className = "" }) {
  return (
    <div className={`entropy-logo ${className}`}>
      <img
        src="/images/entropy-logo.png"
        alt="Gang Entropy"
      />
    </div>
  );
}


import React, { useEffect, useRef, useState } from "react";
import "./StatCard.css";

function parseNumericDisplay(val) {
  if (typeof val === "number" && Number.isFinite(val)) {
    return { num: val, decimals: Number.isInteger(val) ? 0 : 1, suffix: "", prefix: "" };
  }
  if (typeof val !== "string") return null;
  const match = val.trim().match(/^([^\d.-]*)([\d,]+(?:\.\d+)?)(.*)$/);
  if (!match) return null;
  const rawNum = Number(match[2].replaceAll(",", ""));
  if (!Number.isFinite(rawNum)) return null;
  const decPart = match[2].split(".")[1];
  return {
    num: rawNum,
    decimals: decPart ? decPart.length : 0,
    prefix: match[1] || "",
    suffix: match[3] || "",
  };
}

export default function StatCard({
  label,
  value,
  caption,
  tone = "neutral",
  accent = "blue",
  icon: Icon,
}) {
  const parsed = parseNumericDisplay(value);
  const [displayValue, setDisplayValue] = useState(value);
  const hasAnimatedRef = useRef(false);

  useEffect(() => {
    if (!parsed) {
      setDisplayValue(value);
      return;
    }

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;

    if (prefersReduced || hasAnimatedRef.current) {
      setDisplayValue(value);
      return;
    }

    hasAnimatedRef.current = true;
    const duration = 620;
    const start = performance.now();
    let rafId = 0;

    const tick = (now) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = parsed.num * eased;
      const formatted =
        parsed.decimals > 0
          ? current.toFixed(parsed.decimals)
          : Math.round(current).toLocaleString();
      setDisplayValue(`${parsed.prefix}${formatted}${parsed.suffix}`);
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        setDisplayValue(value);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [value]);

  return (
    <div className="stat-card">
      <div className={`stat-corner-wash ${accent}`} aria-hidden="true">
        {Icon && <Icon size={16} className="stat-corner-icon" />}
      </div>
      <div className="stat-label">{label}</div>
      <div className="stat-value tabular">{displayValue}</div>
      {caption && <div className={`stat-caption ${tone}`}>{caption}</div>}
    </div>
  );
}

import React from "react";
import SparklineChart from "./SparklineChart";
import "./StatPanel.css";

const LEVEL_COLORS = {
  normal: "#4fd1c5",
  elevated: "#f0a63a",
  critical: "#e5484d",
};

/**
 * One "gauge" on the bench: an eyebrow label, an LCD-style numeric
 * readout, a trend line, and a footnote with the raw detail.
 */
export default function StatPanel({ label, value, unit, footnote, history, max = 100 }) {
  const level = value >= 85 ? "critical" : value >= 60 ? "elevated" : "normal";

  return (
    <div className="stat-panel" data-level={level}>
      <div className="stat-panel__scanline" aria-hidden="true" />
      <div className="stat-panel__eyebrow">{label}</div>

      <div className="stat-panel__readout">
        <span className="stat-panel__digits">{value.toFixed(1)}</span>
        <span className="stat-panel__unit">{unit}</span>
      </div>

      <SparklineChart data={history} color={LEVEL_COLORS[level]} max={max} />

      <div className="stat-panel__footnote">{footnote}</div>
    </div>
  );
}

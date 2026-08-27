import React from "react";
import "./ProcessList.css";

export default function ProcessList({ processes }) {
  return (
    <div className="process-list">
      <div className="process-list__eyebrow">Top processes · by CPU</div>

      <table className="process-list__table">
        <thead>
          <tr>
            <th>PID</th>
            <th>Name</th>
            <th>CPU</th>
            <th>Mem</th>
          </tr>
        </thead>
        <tbody>
          {processes.length === 0 && (
            <tr>
              <td colSpan={4} className="process-list__empty">
                Waiting for data…
              </td>
            </tr>
          )}
          {processes.map((p) => (
            <tr key={p.pid}>
              <td className="mono">{p.pid}</td>
              <td>{p.name}</td>
              <td className="mono">{(p.cpu_percent ?? 0).toFixed(1)}%</td>
              <td className="mono">{(p.memory_percent ?? 0).toFixed(1)}%</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

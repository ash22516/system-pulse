import React from "react";
import "./Header.css";

export default function Header({ connected, systemInfo, clock }) {
  return (
    <header className="header">
      <div className="header__brand">
        <div className="header__mark" data-connected={connected} aria-hidden="true" />
        <div>
          <h1 className="header__title">System Pulse</h1>
          <p className="header__subtitle">Live hardware resource monitor</p>
        </div>
      </div>

      <div className="header__meta">
        <div className="header__meta-item">
          <span className="header__meta-label">Status</span>
          <span className="header__meta-value" data-connected={connected}>
            {connected ? "Streaming" : "Reconnecting…"}
          </span>
        </div>
        {systemInfo && (
          <>
            <div className="header__meta-item">
              <span className="header__meta-label">Cores</span>
              <span className="header__meta-value">
                {systemInfo.cpu_cores_physical} physical / {systemInfo.cpu_cores_logical} logical
              </span>
            </div>
            <div className="header__meta-item">
              <span className="header__meta-label">Boot</span>
              <span className="header__meta-value">{systemInfo.boot_time}</span>
            </div>
          </>
        )}
        <div className="header__meta-item">
          <span className="header__meta-label">Local time</span>
          <span className="header__meta-value">{clock}</span>
        </div>
      </div>
    </header>
  );
}

import React from "react";

export default function MaintenancePage() {
  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 24
      }}
    >
      <div
        style={{
          maxWidth: 520,
          textAlign: "center",
          padding: 24,
          borderRadius: 12,
          background: "#ffffff",
          boxShadow: "0 10px 30px rgba(0,0,0,0.08)"
        }}
      >
        <h1 style={{ margin: 0, fontSize: 22, fontWeight: 700 }}>
          System is under maintenance
        </h1>
        <p style={{ margin: "12px 0 0", color: "#555", lineHeight: 1.5 }}>
          Please come back later.
        </p>
      </div>
    </div>
  );
}


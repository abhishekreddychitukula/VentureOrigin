import React from "react";
import { initials } from "./utils";

export default function Avatar({ src, name = "Member", className = "" }) {
  if (src) {
    return (
      <span className={`ost-avatar ost-avatar--photo ${className}`}>
        <img src={src} alt={name} />
      </span>
    );
  }
  return <span className={`ost-avatar ${className}`}>{initials(name)}</span>;
}

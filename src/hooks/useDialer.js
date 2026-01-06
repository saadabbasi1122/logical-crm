// src/hooks/useDialer.js
import { useContext } from "react";
import { DialerContext } from "../context/DialerContext";

export function useDialer() {
  const context = useContext(DialerContext);
  if (context === undefined) {
    throw new Error("useDialer must be used within a DialerProvider");
  }
  return context;
}

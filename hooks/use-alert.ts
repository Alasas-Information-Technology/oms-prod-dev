"use client";

import { useState } from "react";

type AlertMessage = {
  tone: "success" | "error";
  title: string;
  description?: string;
};

export function useAlert() {
  const [alert, showAlert] = useState<AlertMessage | null>(null);

  return { alert, showAlert, dismissAlert: () => showAlert(null) };
}

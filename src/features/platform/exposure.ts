import type { View } from "../../config/types";

export const sandboxMode = import.meta.env.VITE_SANDBOX_MODE === "true";

const advancedViews: View[] = [
  "dashboard",
  "agenda",
  "finance",
  "customers",
  "pricing",
  "inventory",
  "ingredients",
  "store-settings",
];

export function exposesView(view: View) {
  if (view === "saved" || view === "welcome") return false;
  return sandboxMode || !advancedViews.includes(view);
}

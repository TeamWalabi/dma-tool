declare module "@/legacy/app.jsx" {
  import type { ComponentType, ReactNode } from "react";
  export const App: ComponentType;
  export const ErrorBoundary: ComponentType<{ children?: ReactNode }>;
}

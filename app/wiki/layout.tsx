import type { ReactNode } from "react";

export default function WikiLayout({ children }: { children: ReactNode }) {
  return (
    <div className="fixed inset-0 z-10 overflow-hidden bg-slate-950">
      {children}
    </div>
  );
}

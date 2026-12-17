import type { ReactNode } from "react";
import { HeroPreload } from "@/components/site/HeroPreload";
import "../route-page.css";

export default function TransfersLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <HeroPreload />
      {children}
    </>
  );
}

import HomePage from "@/components/HomePage";
import MobileHome from "@/components/MobileHome";
import { DesktopStripVideo } from "@/components/site/DesktopStripVideo";
import { HeroPreload } from "@/components/site/HeroPreload";

export default function Page() {
  return (
    <>
      <HeroPreload />
      <div className="desktop-home">
        <HomePage textUsNumber="" />
      </div>
      <DesktopStripVideo />
      <MobileHome />
    </>
  );
}

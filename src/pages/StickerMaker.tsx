import Header from "@/components/Header";
import Footer from "@/components/Footer";
import StickerMaker from "@/components/StickerMaker";
import { useSeo } from "@/lib/seo";

const StickerMakerPage = () => {
  useSeo({ page: "stickers", path: "/stickers" });

  return (
    <div className="min-h-screen bg-background app-backdrop">
      <Header />
      <main>
        <StickerMaker />
      </main>
      <Footer />
    </div>
  );
};

export default StickerMakerPage;

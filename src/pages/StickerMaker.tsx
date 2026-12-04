import Header from "@/components/Header";
import Footer from "@/components/Footer";
import StickerMaker from "@/components/StickerMaker";

const StickerMakerPage = () => (
  <div className="min-h-screen bg-background app-backdrop">
    <Header />
    <main>
      <StickerMaker />
    </main>
    <Footer />
  </div>
);

export default StickerMakerPage;

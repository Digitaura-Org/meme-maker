import Header from "@/components/Header";
import Footer from "@/components/Footer";
import MemeEditor from "@/components/MemeEditor";
import { useSeo } from "@/lib/seo";

const MemeGenerator = () => {
  useSeo({ page: "generator", path: "/generator" });

  return (
    <div className="min-h-screen bg-background app-backdrop">
      <Header />
      <main>
        <MemeEditor />
      </main>
      <Footer />
    </div>
  );
};

export default MemeGenerator;

import Header from "@/components/Header";
import Footer from "@/components/Footer";
import MemeEditor from "@/components/MemeEditor";

const MemeGenerator = () => (
  <div className="min-h-screen bg-background app-backdrop">
    <Header />
    <main>
      <MemeEditor />
    </main>
    <Footer />
  </div>
);

export default MemeGenerator;

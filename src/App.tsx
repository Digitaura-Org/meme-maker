import { lazy, Suspense } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import PageViews from "./components/PageViews";
import ScrollManager from "./components/ScrollManager";
import Index from "./pages/Index";
import MemePage from "./pages/MemePage";
import NotFound from "./pages/NotFound";
import { I18nProvider } from "./i18n/I18nProvider";

// Loaded on demand so browsing stays fast.
const MemeGenerator = lazy(() => import("./pages/MemeGenerator"));
const StickerMakerPage = lazy(() => import("./pages/StickerMaker"));
const Admin = lazy(() => import("./pages/Admin"));

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <BrowserRouter>
      <I18nProvider>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <ScrollManager />
          <PageViews />
          <Suspense fallback={<div className="min-h-screen bg-background app-backdrop" />}>
            <Routes>
              <Route path="/" element={<Index />} />
              <Route path="/memes/:categoryId/:subcategoryId?" element={<Index />} />
              <Route path="/meme/:id" element={<MemePage />} />
              <Route path="/generator" element={<MemeGenerator />} />
              <Route path="/stickers" element={<StickerMakerPage />} />
              <Route path="/admin/*" element={<Admin />} />
              {/* New public routes also need an entry in backend/src/seo/pages.ts, or they return 404. */}
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </TooltipProvider>
      </I18nProvider>
    </BrowserRouter>
  </QueryClientProvider>
);

export default App;

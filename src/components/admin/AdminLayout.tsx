import { useState, type ReactNode } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import {
  ExternalLink,
  Flag,
  FolderTree,
  Image,
  LayoutDashboard,
  LayoutGrid,
  LogOut,
  Menu,
  RefreshCw,
  Tags,
  Users,
  type LucideIcon,
} from "lucide-react";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import Logo from "@/components/Logo";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import { useI18n } from "@/i18n/I18nProvider";
import type { TranslationKey } from "@/i18n/translations";
import { cn } from "@/lib/utils";
import { useAdminData } from "./AdminData";

const NAV: { to: string; label: TranslationKey; icon: LucideIcon; end?: boolean; count?: "categories" | "subcategories" | "memes" | "templates" }[] = [
  { to: "/admin", label: "dash.overview", icon: LayoutDashboard, end: true },
  { to: "/admin/categories", label: "admin.tabCategories", icon: Tags, count: "categories" },
  { to: "/admin/subcategories", label: "admin.tabSubcategories", icon: FolderTree, count: "subcategories" },
  { to: "/admin/memes", label: "admin.tabMemes", icon: Image, count: "memes" },
  { to: "/admin/templates", label: "admin.tabTemplates", icon: LayoutGrid, count: "templates" },
  { to: "/admin/visitors", label: "visit.title", icon: Users },
  { to: "/admin/reports", label: "admin.tabReports", icon: Flag },
];

const SidebarContent = ({ onNavigate, onLogout }: { onNavigate?: () => void; onLogout: () => void }) => {
  const { t, formatNumber } = useI18n();
  const data = useAdminData();

  return (
    <div className="flex h-full flex-col bg-ink text-background">
      <div className="border-b border-background/15 px-5 py-5 [&_.text-muted-foreground]:text-background/60">
        <Logo />
        <p className="mt-3 inline-flex rounded-md bg-primary px-2 py-0.5 text-[11px] font-extrabold uppercase tracking-widest text-ink">
          {t("dash.panel")}
        </p>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {NAV.map(({ to, label, icon: Icon, end, count }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={onNavigate}
            className={({ isActive }) =>
              cn(
                "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors",
                isActive ? "bg-primary text-ink shadow-[3px_3px_0_0_hsl(var(--background)/0.25)]" : "text-background/75 hover:bg-background/10 hover:text-background",
              )
            }
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span className="flex-1">{t(label)}</span>
            {count && !data.loading && (
              <span className="rounded-full bg-background/15 px-2 py-0.5 text-[11px] font-bold tabular-nums">
                {formatNumber(data[count].length)}
              </span>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="space-y-2 border-t border-background/15 p-3">
        <Link
          to="/"
          className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-background/75 transition-colors hover:bg-background/10 hover:text-background"
        >
          <ExternalLink className="h-4 w-4" />
          {t("dash.viewSite")}
        </Link>
        <button
          onClick={onLogout}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-background/75 transition-colors hover:bg-destructive hover:text-white"
        >
          <LogOut className="h-4 w-4" />
          {t("admin.logout")}
        </button>
      </div>
    </div>
  );
};

const AdminLayout = ({ children, onLogout }: { children: ReactNode; onLogout: () => void }) => {
  const { t, dir } = useI18n();
  const { reload, loading, error } = useAdminData();
  const location = useLocation();
  const queryClient = useQueryClient();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const current = [...NAV].reverse().find((item) => (item.end ? location.pathname === item.to : location.pathname.startsWith(item.to)));

  const refresh = async () => {
    setRefreshing(true);
    await Promise.all([reload(), queryClient.invalidateQueries({ queryKey: ["activity"] })]);
    setRefreshing(false);
  };

  return (
    <div className="min-h-screen bg-background app-backdrop lg:ps-64">
      <aside className="fixed inset-y-0 start-0 z-40 hidden w-64 border-e-2 border-ink lg:block">
        <SidebarContent onLogout={onLogout} />
      </aside>

      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side={dir === "rtl" ? "right" : "left"} className="w-72 border-ink p-0 [&>button]:text-background">
          <SheetTitle className="sr-only">{t("dash.menu")}</SheetTitle>
          <SidebarContent onNavigate={() => setMobileOpen(false)} onLogout={onLogout} />
        </SheetContent>
      </Sheet>

      <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b-2 border-ink bg-background/90 px-4 backdrop-blur-md md:px-8">
        <button
          onClick={() => setMobileOpen(true)}
          className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-ink bg-card lg:hidden"
          aria-label={t("dash.menu")}
        >
          <Menu className="h-5 w-5" />
        </button>
        <div className="min-w-0 text-sm">
          <span className="text-muted-foreground">{t("dash.panel")}</span>
          <span className="mx-2 text-muted-foreground">/</span>
          <span className="font-bold">{current ? t(current.label) : ""}</span>
        </div>
        <div className="ms-auto flex items-center gap-2">
          <Button
            variant="outline"
            size="icon"
            className="h-10 w-10"
            onClick={() => void refresh()}
            aria-label={t("admin.refresh")}
            title={t("admin.refresh")}
          >
            <RefreshCw className={cn(refreshing && "animate-spin")} />
          </Button>
          <LanguageSwitcher />
          <span className="hidden h-10 items-center gap-2 rounded-xl border-2 border-ink bg-primary px-3 text-sm font-bold sm:flex">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-ink text-xs text-primary">A</span>
            admin
          </span>
        </div>
      </header>

      <main className="px-4 py-8 md:px-8">
        {error && !loading ? (
          <div className="brut mx-auto max-w-md p-8 text-center">
            <div className="mb-3 text-5xl">🫠</div>
            <p className="mb-5 font-semibold">{t("dash.loadFailed")}</p>
            <Button variant="gold" onClick={() => void refresh()}>
              <RefreshCw />
              {t("dash.retry")}
            </Button>
          </div>
        ) : (
          children
        )}
      </main>
    </div>
  );
};

export default AdminLayout;

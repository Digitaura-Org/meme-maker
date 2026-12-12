import { useEffect, useState, type FormEvent } from "react";
import { Search, Menu, X, Wand2, Sticker, Compass } from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import Logo from "@/components/Logo";
import { useI18n } from "@/i18n/I18nProvider";
import { cn } from "@/lib/utils";

interface HeaderProps {
  /** The search box's starting text (the search page passes its query). */
  searchQuery?: string;
}

const Header = ({ searchQuery }: HeaderProps) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [draft, setDraft] = useState(searchQuery ?? "");
  const location = useLocation();
  const navigate = useNavigate();
  const { t } = useI18n();

  useEffect(() => {
    if (searchQuery !== undefined) setDraft(searchQuery);
  }, [searchQuery]);

  useEffect(() => setMobileMenuOpen(false), [location.pathname]);

  const links = [
    { to: "/", label: t("nav.browse"), icon: Compass },
    { to: "/generator", label: t("nav.create"), icon: Wand2 },
    { to: "/stickers", label: t("nav.stickers"), icon: Sticker },
  ];

  // Searching opens /search?q=…, a page of its own that can be shared and bookmarked.
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const query = draft.trim();
    navigate(query ? `/search?q=${encodeURIComponent(query)}` : "/search");
  };

  const searchField = (
    <form onSubmit={submit} role="search" className="relative">
      <Search className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
      <input
        type="search"
        placeholder={t("search.placeholder")}
        aria-label={t("search.placeholder")}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        enterKeyHint="search"
        className="h-11 w-full rounded-xl border-2 border-ink bg-card pe-4 ps-10 text-foreground placeholder:text-muted-foreground transition-shadow focus:shadow-brut-sm focus:outline-none"
      />
    </form>
  );

  return (
    <header className="sticky top-0 z-50 w-full border-b-2 border-ink bg-background/90 backdrop-blur-md">
      <div className="container mx-auto px-4">
        <div className="flex flex-wrap items-center gap-3 py-3 md:h-[4.5rem] md:flex-nowrap md:py-0">
          <Logo />

          <div className="order-last w-full md:order-none md:max-w-md md:flex-1 lg:ms-4">{searchField}</div>

          <nav className="ms-auto hidden items-center gap-1 lg:flex">
            {links.map(({ to, label, icon: Icon }) => {
              const active = location.pathname === to;
              return (
                <Link
                  key={to}
                  to={to}
                  className={cn(
                    "inline-flex h-10 items-center gap-2 rounded-xl px-3 text-sm font-semibold transition-colors",
                    active ? "bg-ink text-background" : "hover:bg-secondary",
                  )}
                >
                  <Icon className="h-4 w-4" />
                  {label}
                </Link>
              );
            })}
          </nav>

          <div className="ms-auto flex items-center gap-2 lg:ms-2">
            <LanguageSwitcher />
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border-2 border-ink bg-card lg:hidden"
              aria-label={mobileMenuOpen ? t("nav.closeMenu") : t("nav.openMenu")}
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <nav className="animate-fade-in border-t-2 border-ink pb-4 lg:hidden">
            <div className="flex flex-col gap-2 pt-3">
              {links.map(({ to, label, icon: Icon }) => (
                <Link
                  key={to}
                  to={to}
                  className={cn(
                    "flex items-center gap-3 rounded-xl border-2 px-4 py-3 font-semibold",
                    location.pathname === to ? "border-ink bg-primary" : "border-transparent hover:bg-secondary",
                  )}
                >
                  <Icon className="h-4 w-4" />
                  {label}
                </Link>
              ))}
            </div>
          </nav>
        )}
      </div>
    </header>
  );
};

export default Header;

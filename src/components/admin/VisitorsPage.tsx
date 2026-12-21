import { useEffect, useState, type ReactNode } from "react";
import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Activity,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  Eye,
  Globe,
  Heart,
  ImagePlus,
  Languages,
  LayoutGrid,
  LogIn,
  MapPin,
  MessageCircle,
  Radio,
  Search,
  Share2,
  ShieldAlert,
  Sticker,
  Trash2,
  Users,
  Wand2,
  type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { useI18n } from "@/i18n/I18nProvider";
import { LANGUAGES, type TranslationKey } from "@/i18n/translations";
import {
  activityApi,
  type ActivityAction,
  type ActivityEvent,
  type ActivitySummary,
  type ActivityVisitor,
} from "@/lib/api";
import { cn } from "@/lib/utils";
import { useAdminData } from "./AdminData";
import { StatCard } from "./OverviewPage";
import { PageHeader, SearchInput, TablePanel, Toolbar, errorMessage, useConfirmDelete } from "./shared";

const PAGE_SIZE = 25;
const TIMELINE_SIZE = 100;
const REFRESH_MS = 15_000;
const DAY_MS = 86_400_000;

const ACTIONS: Record<ActivityAction, { icon: LucideIcon; label: TranslationKey }> = {
  page_view: { icon: Eye, label: "visit.page_view" },
  search: { icon: Search, label: "visit.search" },
  like: { icon: Heart, label: "visit.like" },
  download: { icon: Download, label: "visit.download" },
  share: { icon: Share2, label: "visit.share" },
  copy_link: { icon: Copy, label: "visit.copy_link" },
  whatsapp: { icon: MessageCircle, label: "visit.whatsapp" },
  language: { icon: Languages, label: "visit.language" },
  use_template: { icon: LayoutGrid, label: "visit.use_template" },
  open_photo: { icon: ImagePlus, label: "visit.open_photo" },
  create_meme: { icon: Wand2, label: "visit.create_meme" },
  create_sticker: { icon: Sticker, label: "visit.create_sticker" },
  admin_login: { icon: LogIn, label: "visit.admin_login" },
  admin_login_failed: { icon: ShieldAlert, label: "visit.admin_login_failed" },
};

const RANGES = [
  { days: 1, label: "visit.today" },
  { days: 7, label: "visit.last7" },
  { days: 30, label: "visit.last30" },
  { days: 90, label: "visit.last90" },
] as const;

/** Midnight, in the admin's time zone, at the start of a range ending today. */
function rangeStart(days: number) {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  date.setDate(date.getDate() - (days - 1));
  return date.getTime();
}

/** Turns stored codes, paths and times into text in the admin's language. */
function useDescribe() {
  const { t, lang, localized } = useI18n();
  const { memes, categoryById, subcategoryById } = useAdminData();
  const locale = lang === "ar" ? "ar-EG" : lang;
  const countries = new Intl.DisplayNames([locale], { type: "region" });
  const dateTime = new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "medium" });
  const dayFormat = new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", timeZone: "UTC" });

  const memeTitle = (id: string) => {
    const meme = memes.find((m) => m.id === id);
    return meme ? localized(meme.title, meme.titleAr) || meme.titleAr || t("admin.untitled") : id;
  };

  const country = (code: string) => {
    try {
      return countries.of(code) ?? code;
    } catch {
      return code;
    }
  };

  const page = (path: string) => {
    if (path === "/") return t("visit.home");
    if (path === "/generator") return t("footer.generator");
    if (path === "/stickers") return t("footer.stickerMaker");
    const [, root, id, subId] = path.split("/");
    if (root === "meme" && id) return memeTitle(id);
    const category = root === "memes" ? categoryById(id) : undefined;
    if (!category) return path;
    const name = localized(category.name, category.nameAr);
    const sub = subcategoryById(subId);
    return sub ? `${name} › ${localized(sub.name, sub.nameAr)}` : name;
  };

  const subject = ({ action, detail, path }: ActivityEvent) => {
    if (action === "page_view") return page(path);
    if (!detail) return "";
    if (["like", "download", "share", "copy_link", "whatsapp"].includes(action)) return memeTitle(detail);
    if (action === "language") return LANGUAGES.find((l) => l.code === detail)?.label ?? detail;
    return detail;
  };

  return {
    country,
    page,
    subject,
    place: (e: ActivityEvent) =>
      e.country
        ? [...new Set([e.city, e.region, country(e.country)])].filter(Boolean).join(", ")
        : t("visit.unknownPlace"),
    device: (e: ActivityEvent) => [e.device && t(`visit.${e.device}`), e.os, e.browser].filter(Boolean).join(" · "),
    time: (ms: number) => dateTime.format(ms),
    day: (day: number) => dayFormat.format(day * DAY_MS),
  };
}

const Panel = ({ title, className, children }: { title: string; className?: string; children: ReactNode }) => (
  <section className={cn("brut overflow-hidden", className)}>
    <h2 className="border-b-2 border-ink px-5 py-3 font-extrabold">{title}</h2>
    {children}
  </section>
);

const Empty = () => {
  const { t } = useI18n();
  return <p className="px-5 py-10 text-center text-sm text-muted-foreground">{t("dash.noData")}</p>;
};

const DailyVisitors = ({ summary, from, tz }: { summary?: ActivitySummary; from: number; tz: number }) => {
  const { t, formatNumber } = useI18n();
  const describe = useDescribe();
  const [hovered, setHovered] = useState<number | null>(null);

  const dayOf = (ms: number) => Math.floor((ms + tz * 60_000) / DAY_MS);
  const today = dayOf(Date.now());
  // Rounded, so a clock change inside the range doesn't shift the first day
  const first = Math.min(today, Math.round((from + tz * 60_000) / DAY_MS));
  const counts = new Map(summary?.days.map((d) => [d.day, d.visitors]));
  const days = Array.from({ length: today - first + 1 }, (_, i) => ({
    day: first + i,
    visitors: counts.get(first + i) ?? 0,
  }));
  const max = Math.max(1, ...days.map((d) => d.visitors));
  const shown = days.find((d) => d.day === hovered) ?? days[days.length - 1];

  return (
    <Panel title={t("visit.perDay")} className="lg:col-span-2">
      <div className="px-5 py-4">
        <p className="mb-4 text-sm text-muted-foreground">
          <span className="font-bold text-foreground">{formatNumber(shown.visitors)}</span> · {describe.day(shown.day)}
        </p>
        {/* Time always runs left to right, also in Arabic */}
        <div dir="ltr" className="flex h-40 items-stretch border-b-2 border-ink/20" onMouseLeave={() => setHovered(null)}>
          {days.map(({ day, visitors }) => (
            <div
              key={day}
              role="img"
              aria-label={`${describe.day(day)}: ${visitors}`}
              onMouseEnter={() => setHovered(day)}
              onClick={() => setHovered(day)}
              className="flex flex-1 items-end justify-center px-px"
            >
              <div
                className={cn("w-full max-w-6 rounded-t", day === hovered ? "bg-ink" : "bg-violet")}
                style={{ height: visitors ? `max(3px, ${(visitors / max) * 100}%)` : 0 }}
              />
            </div>
          ))}
        </div>
        <div dir="ltr" className="mt-2 flex justify-between text-xs text-muted-foreground">
          <span>{days.length > 1 && describe.day(first)}</span>
          <span>{describe.day(today)}</span>
        </div>
      </div>
    </Panel>
  );
};

const ActionCell = ({ event }: { event: ActivityEvent }) => {
  const { t } = useI18n();
  const describe = useDescribe();
  const { icon: Icon, label } = ACTIONS[event.action];
  const subject = describe.subject(event);
  return (
    <div className="flex items-start gap-2">
      <Icon className={cn("mt-0.5 h-4 w-4 shrink-0", event.action === "admin_login_failed" && "text-destructive")} />
      <p className="min-w-0 [overflow-wrap:anywhere]">
        <span className="font-bold">{t(label)}</span> {subject && <bdi className="text-muted-foreground">{subject}</bdi>}
      </p>
    </div>
  );
};

/** Side panel with one visitor's details and full history. */
const VisitorSheet = ({ visitor, onClose }: { visitor: ActivityEvent | null; onClose: () => void }) => {
  const { t, dir, formatNumber } = useI18n();
  const describe = useDescribe();
  const queryClient = useQueryClient();
  const { confirm, element } = useConfirmDelete();
  const id = visitor?.visitorId;

  const { data, isPending, isError } = useQuery({
    queryKey: ["activity", "timeline", id],
    queryFn: () => activityApi.events({ visitor: id, limit: TIMELINE_SIZE }),
    enabled: Boolean(id),
    refetchInterval: REFRESH_MS,
  });

  const remove = () => {
    if (!visitor) return;
    confirm({
      name: visitor.ip,
      description: t("visit.confirmDelete"),
      action: async () => {
        try {
          await activityApi.deleteVisitor(visitor.visitorId);
          toast.success(t("dash.deleted"));
          onClose();
          void queryClient.invalidateQueries({ queryKey: ["activity"] });
        } catch (error) {
          toast.error(errorMessage(error, t("dash.saveFailed")));
        }
      },
    });
  };

  const facts = visitor
    ? [
        { label: t("visit.location"), value: describe.place(visitor) },
        { label: t("visit.device"), value: describe.device(visitor) },
        { label: t("lang.label"), value: LANGUAGES.find((l) => l.code === visitor.lang)?.label },
        { label: t("visit.cameFrom"), value: data?.items.find((e) => e.referrer)?.referrer },
      ].filter((fact) => fact.value)
    : [];

  return (
    <>
      <Sheet open={visitor !== null} onOpenChange={(open) => !open && onClose()}>
        <SheetContent side={dir === "rtl" ? "left" : "right"} className="w-full overflow-y-auto border-ink sm:max-w-md">
          {visitor && (
            <>
              <SheetTitle className="pe-8 font-display text-2xl font-extrabold">
                <bdi dir="ltr" className="break-all">{visitor.ip}</bdi>
              </SheetTitle>
              <SheetDescription>{t("visit.sheetDesc")}</SheetDescription>

              <dl className="my-5 space-y-2 rounded-xl bg-secondary p-4 text-sm">
                {facts.map(({ label, value }) => (
                  <div key={label} className="flex justify-between gap-4">
                    <dt className="shrink-0 text-muted-foreground">{label}</dt>
                    <dd className="text-end font-semibold [overflow-wrap:anywhere]">{value}</dd>
                  </div>
                ))}
              </dl>

              <h3 className="mb-3 font-extrabold">
                {t("visit.history")} {data && <span className="text-muted-foreground">({formatNumber(data.total)})</span>}
              </h3>
              {isPending ? (
                <div className="h-40 animate-pulse rounded-xl bg-secondary" />
              ) : isError && !data ? (
                <p className="text-sm text-destructive">{t("dash.loadFailed")}</p>
              ) : (
                <ol className="space-y-4 border-s-2 border-ink/15 ps-4 text-sm">
                  {data.items.map((event) => (
                    <li key={event.id}>
                      <ActionCell event={event} />
                      <p className="mt-0.5 text-xs text-muted-foreground">{describe.time(event.time)}</p>
                    </li>
                  ))}
                </ol>
              )}
              {data && data.total > data.items.length && (
                <p className="mt-4 text-xs text-muted-foreground">
                  {t("visit.latestOnly", { count: formatNumber(TIMELINE_SIZE) })}
                </p>
              )}

              <Button variant="outline" className="mt-6 w-full" onClick={remove}>
                <Trash2 />
                {t("visit.deleteVisitor")}
              </Button>
            </>
          )}
        </SheetContent>
      </Sheet>
      {element}
    </>
  );
};

const VisitorsPage = () => {
  const { t, formatNumber } = useI18n();
  const describe = useDescribe();
  const [days, setDays] = useState(7);
  const [view, setView] = useState<"events" | "visitors">("events");
  const [action, setAction] = useState("all");
  const [country, setCountry] = useState("all");
  const [searchText, setSearchText] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState<ActivityEvent | null>(null);

  const from = rangeStart(days);
  const tz = -new Date().getTimezoneOffset();

  useEffect(() => {
    const timer = setTimeout(() => setSearch(searchText.trim()), 300);
    return () => clearTimeout(timer);
  }, [searchText]);

  useEffect(() => setPage(0), [days, view, action, country, search]);

  const summary = useQuery({
    queryKey: ["activity", "summary", from, tz],
    queryFn: () => activityApi.summary(from, tz),
    placeholderData: keepPreviousData,
    refetchInterval: REFRESH_MS,
  });

  const filters = {
    from,
    action: action === "all" ? undefined : action,
    country: country === "all" ? undefined : country,
    search: search || undefined,
    limit: PAGE_SIZE,
    offset: page * PAGE_SIZE,
  };
  const list = useQuery({
    queryKey: ["activity", view, filters],
    queryFn: (): Promise<{ items: (ActivityEvent | ActivityVisitor)[]; total: number }> =>
      view === "events" ? activityApi.events(filters) : activityApi.visitors(filters),
    // Keep the rows while paging, but not when switching view: the columns differ.
    placeholderData: (previous, query) => (query?.queryKey[1] === view ? previous : undefined),
    refetchInterval: REFRESH_MS,
  });

  const stats = summary.data;
  const fmt = (n?: number) => (n === undefined ? "—" : formatNumber(n));
  const items = list.data?.items ?? [];
  const total = list.data?.total ?? 0;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const maxCountry = Math.max(1, ...(stats?.countries ?? []).map((c) => c.visitors));
  // The chosen country stays listed even when the new range has no visitors from it
  const countryCodes = new Set(stats?.countries.map((c) => c.country));
  if (country !== "all") countryCodes.add(country);

  const segment = (active: boolean) =>
    cn("h-9 rounded-lg px-3 text-sm font-bold transition-colors", active ? "bg-ink text-background" : "hover:bg-secondary");

  if ((summary.isError && !stats) || (list.isError && !list.data)) {
    return (
      <div className="brut mx-auto max-w-md p-8 text-center">
        <p className="mb-5 font-semibold">{t("dash.loadFailed")}</p>
        <Button
          variant="gold"
          onClick={() => {
            void summary.refetch();
            void list.refetch();
          }}
        >
          {t("dash.retry")}
        </Button>
      </div>
    );
  }

  return (
    <>
      <PageHeader title={t("visit.title")} description={t("visit.desc")} />

      <div className="mb-6 inline-flex flex-wrap gap-1 rounded-xl border-2 border-ink bg-card p-1">
        {RANGES.map((range) => (
          <button
            key={range.days}
            onClick={() => setDays(range.days)}
            aria-pressed={days === range.days}
            className={segment(days === range.days)}
          >
            {t(range.label)}
          </button>
        ))}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label={t("visit.online")} value={fmt(stats?.online)} icon={Radio} tone="bg-mint" />
        <StatCard label={t("visit.title")} value={fmt(stats?.visitors)} icon={Users} tone="bg-violet text-white" />
        <StatCard label={t("visit.views")} value={fmt(stats?.views)} icon={Eye} tone="bg-sky" />
        <StatCard label={t("visit.actions")} value={fmt(stats?.events)} icon={Activity} tone="bg-primary" />
      </div>

      <div className="my-6 grid gap-6 lg:grid-cols-2 xl:grid-cols-4">
        <DailyVisitors summary={stats} from={from} tz={tz} />

        <Panel title={t("visit.countries")}>
          {!stats?.countries.length ? (
            <Empty />
          ) : (
            <ul className="max-h-60 space-y-1 overflow-y-auto p-3">
              {stats.countries.map((c) => (
                <li key={c.country}>
                  <button
                    onClick={() => setCountry(country === c.country ? "all" : c.country)}
                    aria-pressed={country === c.country}
                    className={cn(
                      "w-full rounded-lg px-2 py-1.5 text-start text-sm hover:bg-secondary",
                      country === c.country && "bg-secondary",
                    )}
                  >
                    <span className="mb-1 flex justify-between gap-2">
                      <span className="truncate font-semibold">{describe.country(c.country)}</span>
                      <span className="font-bold tabular-nums">{formatNumber(c.visitors)}</span>
                    </span>
                    <span
                      className="block h-1.5 rounded-full bg-violet"
                      style={{ width: `${(c.visitors / maxCountry) * 100}%` }}
                    />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title={t("visit.topPages")}>
          {!stats?.pages.length ? (
            <Empty />
          ) : (
            <ul className="space-y-3 px-5 py-4 text-sm">
              {stats.pages.map((p) => (
                <li key={p.path} className="flex justify-between gap-3">
                  <span className="truncate font-semibold" title={p.path}>{describe.page(p.path)}</span>
                  <span className="font-bold tabular-nums">{formatNumber(p.views)}</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <TablePanel
        loading={list.isPending}
        empty={items.length === 0}
        toolbar={
          <Toolbar count={total}>
            <div className="flex gap-1 rounded-xl border-2 border-ink p-0.5">
              <button onClick={() => setView("events")} aria-pressed={view === "events"} className={segment(view === "events")}>
                {t("visit.log")}
              </button>
              <button onClick={() => setView("visitors")} aria-pressed={view === "visitors"} className={segment(view === "visitors")}>
                {t("visit.title")}
              </button>
            </div>
            <SearchInput value={searchText} onChange={setSearchText} />
            <Select value={action} onValueChange={setAction}>
              <SelectTrigger className="h-10 w-auto min-w-36 border-2 border-ink" aria-label={t("visit.action")}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("visit.allActions")}</SelectItem>
                {Object.entries(ACTIONS).map(([key, { label }]) => (
                  <SelectItem key={key} value={key}>{t(label)}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={country} onValueChange={setCountry}>
              <SelectTrigger className="h-10 w-auto min-w-36 border-2 border-ink" aria-label={t("visit.countries")}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("visit.allCountries")}</SelectItem>
                {[...countryCodes].map((code) => (
                  <SelectItem key={code} value={code}>{describe.country(code)}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Toolbar>
        }
        head={
          <>
            <th>{view === "events" ? t("visit.time") : t("visit.lastSeen")}</th>
            <th>{view === "events" ? t("visit.action") : t("visit.lastAction")}</th>
            <th>{t("visit.location")}</th>
            <th>{t("visit.ip")}</th>
            <th>{t("visit.device")}</th>
            {view === "visitors" && <th>{t("visit.firstSeen")}</th>}
            {view === "visitors" && <th>{t("visit.actions")}</th>}
          </>
        }
      >
        {items.map((event) => (
          <tr key={event.id} onClick={() => setSelected(event)} className="cursor-pointer hover:bg-secondary/50">
            <td className="whitespace-nowrap text-muted-foreground">{describe.time(event.time)}</td>
            <td className="min-w-44 max-w-72"><ActionCell event={event} /></td>
            <td className="min-w-40">
              <span className="flex items-center gap-1.5">
                {event.country ? (
                  <MapPin className="h-4 w-4 shrink-0" />
                ) : (
                  <Globe className="h-4 w-4 shrink-0 text-muted-foreground" />
                )}
                {describe.place(event)}
              </span>
            </td>
            <td>
              {/* A real button, so the row can also be opened from the keyboard */}
              <button
                dir="ltr"
                title={t("visit.sheetDesc")}
                className="max-w-40 truncate rounded-md bg-secondary px-1.5 py-0.5 font-mono text-xs hover:bg-primary"
              >
                {event.ip}
              </button>
            </td>
            <td className="text-muted-foreground">{describe.device(event)}</td>
            {"events" in event && (
              <>
                <td className="whitespace-nowrap text-muted-foreground">{describe.time(event.firstSeen)}</td>
                <td className="font-bold tabular-nums">{formatNumber(event.events)}</td>
              </>
            )}
          </tr>
        ))}
      </TablePanel>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-muted-foreground">
        <p className="max-w-xl">
          {t("visit.accuracy")}{" "}
          {/* This link is required by the location data's licence */}
          <a href="https://db-ip.com" target="_blank" rel="noreferrer" className="underline">
            IP Geolocation by DB-IP
          </a>
        </p>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="icon"
            className="h-9 w-9"
            disabled={page === 0}
            onClick={() => setPage(page - 1)}
            aria-label={t("visit.previous")}
          >
            <ChevronLeft className="rtl:rotate-180" />
          </Button>
          <span className="font-bold text-foreground" dir="ltr">
            {page + 1} / {pages}
          </span>
          <Button
            variant="outline"
            size="icon"
            className="h-9 w-9"
            disabled={page + 1 >= pages}
            onClick={() => setPage(page + 1)}
            aria-label={t("visit.next")}
          >
            <ChevronRight className="rtl:rotate-180" />
          </Button>
        </div>
      </div>

      <VisitorSheet visitor={selected} onClose={() => setSelected(null)} />
    </>
  );
};

export default VisitorsPage;

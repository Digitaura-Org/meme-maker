import { Fragment } from "react";
import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import { useI18n } from "@/i18n/I18nProvider";

/** The last item is the current page; give the others a `to`. */
const Breadcrumbs = ({ items }: { items: { label: string; to?: string }[] }) => {
  const { t } = useI18n();
  return (
    <nav aria-label={t("nav.breadcrumb")} className="mb-5 flex flex-wrap items-center gap-1.5 text-sm font-medium text-muted-foreground">
      <Link to="/" className="hover:text-foreground hover:underline">
        {t("nav.browse")}
      </Link>
      {items.map((item) => (
        <Fragment key={item.label}>
          <ChevronRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
          {item.to ? (
            <Link to={item.to} className="hover:text-foreground hover:underline">
              {item.label}
            </Link>
          ) : (
            <span aria-current="page" className="text-foreground">
              {item.label}
            </span>
          )}
        </Fragment>
      ))}
    </nav>
  );
};

export default Breadcrumbs;

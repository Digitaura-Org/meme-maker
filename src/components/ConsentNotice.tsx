import { useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/i18n/I18nProvider";
import { getTrackingChoice, setTrackingChoice } from "@/lib/activity";

/** Tells visitors about the visit log once, and lets them switch it off. */
const ConsentNotice = () => {
  const { t } = useI18n();
  const [open, setOpen] = useState(() => getTrackingChoice() === null);
  if (!open) return null;

  const choose = (choice: "on" | "off") => {
    setTrackingChoice(choice);
    setOpen(false);
  };

  return (
    <div
      role="region"
      aria-label={t("consent.policy")}
      className="fixed inset-x-3 bottom-3 z-[60] mx-auto max-w-2xl animate-fade-in rounded-2xl border-2 border-ink bg-card p-4 shadow-brut-lg sm:inset-x-6"
    >
      <p className="text-sm">
        {t("consent.text")}{" "}
        <Link to="/privacy" className="font-semibold underline">
          {t("consent.policy")}
        </Link>
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button size="sm" variant="gold" onClick={() => choose("on")}>
          {t("consent.ok")}
        </Button>
        <Button size="sm" variant="outline" onClick={() => choose("off")}>
          {t("consent.decline")}
        </Button>
      </div>
    </div>
  );
};

export default ConsentNotice;

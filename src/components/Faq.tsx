import { Plus } from "lucide-react";
import { useI18n } from "@/i18n/I18nProvider";

const Faq = () => {
  const { t } = useI18n();
  const items = [
    { question: t("faq.freeQ"), answer: t("faq.freeA") },
    { question: t("faq.makeQ"), answer: t("faq.makeA") },
    { question: t("faq.stickerQ"), answer: t("faq.stickerA") },
    { question: t("faq.watermarkQ"), answer: t("faq.watermarkA") },
    { question: t("faq.privacyQ"), answer: t("faq.privacyA") },
    { question: t("faq.dataQ"), answer: t("faq.dataA") },
  ];

  return (
    <section className="container mx-auto max-w-3xl px-4 pt-14">
      <h2 className="mb-6 text-3xl font-extrabold tracking-tight md:text-4xl">{t("faq.title")}</h2>
      <div className="space-y-3">
        {items.map(({ question, answer }) => (
          <details key={question} className="brut group px-5 py-4">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-bold [&::-webkit-details-marker]:hidden">
              <h3 className="text-base">{question}</h3>
              <Plus className="h-5 w-5 shrink-0 transition-transform group-open:rotate-45" aria-hidden="true" />
            </summary>
            <p className="mt-3 text-muted-foreground">{answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
};

export default Faq;

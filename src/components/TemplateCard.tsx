import { Link } from "react-router-dom";
import { useI18n } from "@/i18n/I18nProvider";
import { templatePath } from "@/lib/seo";
import { templateName, type MemeTemplate } from "@/lib/templates";

/** A template thumbnail linking to its page. */
const TemplateCard = ({ template }: { template: MemeTemplate }) => {
  const { lang } = useI18n();
  const name = templateName(template, lang);
  return (
    <Link
      to={templatePath(template.id)}
      className="group block overflow-hidden rounded-2xl border-2 border-ink bg-card shadow-brut transition-all hover:-translate-y-1 hover:shadow-brut-lg"
    >
      <img src={template.image} alt={name} loading="lazy" className="aspect-[4/3] w-full border-b-2 border-ink object-cover" />
      <p className="line-clamp-2 p-3 text-sm font-bold">{name}</p>
    </Link>
  );
};

export default TemplateCard;

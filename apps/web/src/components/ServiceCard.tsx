import { Link } from "react-router-dom";

type Accent = "school" | "dost" | "ereport" | "default";

type ServiceCardProps = {
  to: string;
  icon: string;
  category: string;
  title: string;
  description: string;
  accent?: Accent;
};

export default function ServiceCard({
  to,
  icon,
  category,
  title,
  description,
  accent = "default",
}: ServiceCardProps) {
  const accentClass = accent !== "default" ? ` service-card--${accent}` : "";

  return (
    <Link to={to} className={`service-card${accentClass}`}>
      <div className="service-card__icon" aria-hidden="true">
        {icon}
      </div>
      <span className="service-card__category">{category}</span>
      <h3 className="service-card__title">{title}</h3>
      <p className="service-card__description">{description}</p>
    </Link>
  );
}

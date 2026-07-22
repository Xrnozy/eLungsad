import type { ReactNode } from "react";

type WelcomeCardProps = {
  name: string;
  email?: string;
  subtitle?: string;
  actions?: ReactNode;
};

export default function WelcomeCard({
  name,
  email,
  subtitle,
  actions,
}: WelcomeCardProps) {
  const initial = name.charAt(0).toUpperCase();

  return (
    <div className="welcome-card">
      <div className="welcome-card__profile">
        <div className="welcome-card__avatar" aria-hidden="true">
          {initial}
        </div>
        <div className="welcome-card__info">
          <h2>Welcome, {name}</h2>
          {email && <p>{email}</p>}
          {subtitle && <p className="welcome-card__subtitle">{subtitle}</p>}
        </div>
      </div>
      {actions && <div className="welcome-card__actions">{actions}</div>}
    </div>
  );
}

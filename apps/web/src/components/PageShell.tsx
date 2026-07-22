import type { ReactNode } from "react";
import AppFooter from "./AppFooter";
import Header from "./Header";
import WelcomeCard from "./WelcomeCard";

type Theme = "default" | "school" | "dost" | "ereport";

type PageShellProps = {
  children: ReactNode;
  theme?: Theme;
  welcome?: {
    name: string;
    email?: string;
    subtitle?: string;
    actions?: ReactNode;
  };
  showFooter?: boolean;
};

export default function PageShell({
  children,
  theme = "default",
  welcome,
  showFooter = true,
}: PageShellProps) {
  const themeClass = theme !== "default" ? ` page-shell--${theme}` : "";

  return (
    <div className={`page-shell${themeClass}`}>
      <Header />
      <main className="page-main">
        {welcome && (
          <WelcomeCard
            name={welcome.name}
            email={welcome.email}
            subtitle={welcome.subtitle}
            actions={welcome.actions}
          />
        )}
        {children}
      </main>
      {showFooter && <AppFooter />}
    </div>
  );
}

import { ReactNode } from "react";
import PageTypeBadge from "./PageTypeBadge";

interface PageHeaderProps {
  title: string;
  description?: string;
  actions?: ReactNode;
  pageType?: "action" | "insight";
}

export default function PageHeader({ title, description, actions, pageType }: PageHeaderProps) {
  return (
    <div className="page-header">
      <div>
        <div className="flex items-center gap-2.5">
          <h1 className="page-title">{title}</h1>
          {pageType && <PageTypeBadge type={pageType} />}
        </div>
        {description && <p className="page-description">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

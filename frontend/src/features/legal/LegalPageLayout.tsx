import type { ReactNode } from 'react';

interface LegalPageLayoutProps {
  title: string;
  updatedAt: string;
  intro: string;
  children: ReactNode;
}

export default function LegalPageLayout({
  title,
  updatedAt,
  intro,
  children,
}: LegalPageLayoutProps) {
  return (
    <div className="flex-1 overflow-y-auto bg-(--page) px-4 py-8 text-(--secondary) sm:px-6 lg:px-8">
      <section className="mx-auto w-full max-w-4xl rounded-lg border border-(--control-line) bg-(--panel) p-6 shadow-[0_20px_60px_rgba(0,0,0,0.25)] sm:p-8">
        <div className="mb-8 border-b border-(--control-line) pb-6">
          <p className="mb-3 text-sm font-medium text-(--accent)">Last updated: {updatedAt}</p>
          <h1 className="text-3xl font-bold text-white sm:text-4xl">{title}</h1>
          <p className="mt-4 max-w-3xl text-sm leading-6 text-(--secondary)/80 sm:text-base">
            {intro}
          </p>
        </div>

        <div className="space-y-7 text-sm leading-6 text-(--secondary)/85 sm:text-base sm:leading-7">
          {children}
        </div>
      </section>
    </div>
  );
}

import type { ReactNode } from 'react';

export interface LegalSection {
  id: string;
  title: string;
  label?: string;
  content: ReactNode;
}

interface LegalPageLayoutProps {
  page: 'terms' | 'privacy';
  updatedAt: string;
  intro: string;
  sections: LegalSection[];
}

const titles = { terms: 'Terms of Service', privacy: 'Privacy Policy' };

const contact: LegalSection = {
  id: 'contact',
  title: 'Contact',
  content: (
    <p>
      For questions about a specific NexTick site or its logs, contact the operator of that site.
      For general questions, reach the project maintainer through the{' '}
      <a href="https://github.com/iamzaneth/NexTick/issues" target="_blank" rel="noreferrer">
        NexTick GitHub issue tracker
      </a>
      . Issues are public. Ask for a private contact method before sharing personal data. Never post
      credentials or private keys.
    </p>
  ),
};

export default function LegalPageLayout({
  page,
  updatedAt,
  intro,
  sections,
}: LegalPageLayoutProps) {
  const chapters = [...sections, contact];

  return (
    <div className="flex-1 overflow-y-auto bg-(--page) px-4 py-8 text-(--secondary) sm:px-6 lg:px-8">
      <section className="mx-auto w-full max-w-4xl rounded-lg border border-(--control-line) bg-(--panel) p-6 shadow-[0_20px_60px_rgba(0,0,0,0.25)] sm:p-8">
        <div className="mb-8 border-b border-(--control-line) pb-6">
          <p className="mb-3 text-sm font-medium text-(--accent)">Last updated: {updatedAt}</p>
          <h1 className="text-3xl font-bold text-white sm:text-4xl">{titles[page]}</h1>
          <p className="mt-4 max-w-3xl text-sm leading-6 text-(--secondary)/80 sm:text-base">
            {intro}
          </p>
        </div>

        <div className="space-y-7 text-sm leading-6 text-(--secondary)/85 sm:text-base sm:leading-7">
          {chapters.map(({ id, title, content }, index) => (
            <section
              id={id}
              key={id}
              className="space-y-3 [&_a]:text-(--accent) [&_a]:underline [&_ul]:list-disc [&_ul]:pl-5"
            >
              <h2 className="text-xl font-semibold text-(--accent)">
                {index + 1}. {title}
              </h2>
              {content}
            </section>
          ))}
        </div>
      </section>
    </div>
  );
}

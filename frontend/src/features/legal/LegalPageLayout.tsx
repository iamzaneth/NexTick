import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import LegalArtwork from './LegalArtwork';
import './legal.css';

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

function Contents({ sections }: { sections: LegalSection[] }) {
  const nav = useRef<HTMLElement>(null);
  const list = useRef<HTMLOListElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const [expanded, setExpanded] = useState(false);
  const [active, setActive] = useState(sections[0].id);

  useLayoutEffect(() => {
    const scroller = nav.current?.closest('.legal-page');
    if (!scroller) {
      return;
    }
    const items = Array.from(scroller.querySelectorAll('article section'));
    const target = () => items.find((item) => item.id === window.location.hash.slice(1));
    const update = () => {
      const top = scroller.getBoundingClientRect().top;
      const atEnd = scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight < 2;
      // Several short sections may share the same final scroll position.
      if (atEnd) {
        const selected = target();
        setActive(
          selected && selected.getBoundingClientRect().top >= top
            ? selected.id
            : items[items.length - 1].id,
        );
        return;
      }
      const current = items.findLast((item) => item.getBoundingClientRect().top <= top + 90);
      setActive((current ?? items[0]).id);
    };

    // The initial fragment may be resolved before React mounts the document.
    target()?.scrollIntoView();
    update();
    scroller.addEventListener('scroll', update);
    window.addEventListener('hashchange', update);
    window.addEventListener('resize', update);
    return () => {
      scroller.removeEventListener('scroll', update);
      window.removeEventListener('hashchange', update);
      window.removeEventListener('resize', update);
    };
  }, []);

  useLayoutEffect(() => {
    const menu = list.current;
    const link = menu?.querySelector('[aria-current]');
    if (!menu?.clientHeight || !link) {
      return;
    }
    if (expanded) {
      menu.scrollIntoView({ block: 'nearest' });
    }
    const bounds = menu.getBoundingClientRect();
    const current = link.getBoundingClientRect();
    if (current.top < bounds.top) {
      menu.scrollTop += current.top - bounds.top;
    } else if (current.bottom > bounds.bottom) {
      menu.scrollTop += current.bottom - bounds.bottom;
    }
  }, [active, expanded]);

  useEffect(() => {
    if (!expanded) {
      return;
    }
    const closeOutside = (event: PointerEvent) => {
      if (!nav.current?.contains(event.target as Node)) {
        setExpanded(false);
      }
    };
    document.addEventListener('pointerdown', closeOutside);
    return () => document.removeEventListener('pointerdown', closeOutside);
  }, [expanded]);

  return (
    <nav
      className="legal-contents"
      aria-label="On this page"
      ref={nav}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && expanded) {
          setExpanded(false);
          toggle.current?.focus();
        }
      }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          setExpanded(false);
        }
      }}
    >
      <div className="legal-contents-label">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M8 5h13M8 12h13M8 19h13M3 5h.2M3 12h.2M3 19h.2" />
        </svg>
        On this page
        <button
          type="button"
          ref={toggle}
          aria-label="On this page"
          aria-expanded={expanded}
          aria-controls="legal-links"
          onClick={() => setExpanded(!expanded)}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="m6 9 6 6 6-6" />
          </svg>
        </button>
      </div>
      <ol id="legal-links" ref={list}>
        {sections.map(({ id, title, label }) => (
          <li key={id}>
            <a
              href={`#${id}`}
              aria-current={id === active ? 'location' : undefined}
              onClick={() => setExpanded(false)}
            >
              {label ?? title}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}

export default function LegalPageLayout({
  page,
  updatedAt,
  intro,
  sections,
}: LegalPageLayoutProps) {
  const other = page === 'terms' ? 'privacy' : 'terms';
  const chapters = [...sections, contact];

  useEffect(() => {
    const previous = document.title;
    document.title = `${titles[page]} · NexTick`;
    return () => {
      document.title = previous;
    };
  }, [page]);

  return (
    <div className="legal-page">
      <header className="legal-hero" id="top" tabIndex={-1}>
        <div className="legal-width">
          <LegalArtwork page={page} />
          <h1>{titles[page]}</h1>
          <p>{intro}</p>
          <div className="legal-meta">
            <span>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <rect x="3" y="5" width="18" height="16" rx="3" />
                <path d="M7 3v4m10-4v4M3 10h18" />
              </svg>
              Last updated {updatedAt}
            </span>
            <a href={`/${other}`}>
              {titles[other]}
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M4 12h16m-6-6 6 6-6 6" />
              </svg>
            </a>
          </div>
        </div>
      </header>

      <div className="legal-width legal-body">
        <Contents sections={chapters} />
        <article aria-label={titles[page]}>
          {chapters.map(({ id, title, content }, index) => (
            <section id={id} key={id} tabIndex={-1}>
              <h2>
                <span>{String(index + 1).padStart(2, '0')}</span>
                {title}
              </h2>
              {content}
            </section>
          ))}
          <a className="legal-top" href="#top">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 20V4m-7 7 7-7 7 7" />
            </svg>
            Back to top
          </a>
        </article>
      </div>
    </div>
  );
}

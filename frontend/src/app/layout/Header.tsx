const workspaces = [
  {
    href: '/',
    label: 'Trading',
    icon: 'M5 4v4m0 9v3M3 8h4v9H3zM12 2v2m0 10v4M10 4h4v10h-4zM19 6v5m0 7v4M17 11h4v7h-4z',
  },
  {
    href: '/pipeline',
    label: 'Pipeline',
    icon: 'M3 3h6v6H3zM15 15h6v6h-6zM6 9v6q0 3 3 3h6M9 6h6q3 0 3 3v2',
  },
];

export default function Header() {
  const path = window.location.pathname.replace(/\/$/, '') || '/';

  return (
    <header className="app-header">
      <a className="brand" href="/" aria-label="NexTick home">
        <img src="/logo.svg?v=5" alt="" width="32" height="32" />
        <h1>
          Nex<span>Tick</span>
        </h1>
      </a>
      <nav aria-label="Workspace">
        {workspaces.map(({ label, href, icon }) => (
          <a key={href} href={href} aria-current={path === href ? 'page' : undefined}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d={icon} />
            </svg>
            {label}
          </a>
        ))}
      </nav>
      <div className="reading-mode">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
          <circle cx="12" cy="12" r="3" />
        </svg>
        Read only
      </div>
    </header>
  );
}

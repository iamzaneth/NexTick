export default function Header() {
  return (
    <header className="fixed top-0 left-0 z-50 w-full h-20 bg-[#10141c]/75 backdrop-blur-md border-b border-[#3f4654] flex items-center justify-between px-6">
      <div className="flex items-center gap-3">
        <img
          src="/logo.png"
          alt="Logo"
          className="w-10 h-10 object-contain drop-shadow-[0_0_8px_rgba(37,99,235,0.5)]"
        />

        <h1 className="text-xl font-bold text-[#d1d4dc] tracking-wide">
          Nex<span className="text-blue-500">Tick</span>
        </h1>
      </div>
      <nav className="flex gap-1 text-sm" aria-label="Workspace">
        {['Trading', 'Pipeline'].map((label) => {
          const href = label === 'Trading' ? '/' : '/pipeline';
          const active = (window.location.pathname.replace(/\/$/, '') || '/') === href;
          return (
            <a
              key={label}
              href={href}
              aria-current={active ? 'page' : undefined}
              className={`rounded-md px-2 sm:px-4 py-2 ${active ? 'bg-blue-500/15 text-blue-400' : 'text-gray-400 hover:text-white'}`}
            >
              {label}
            </a>
          );
        })}
      </nav>
    </header>
  );
}

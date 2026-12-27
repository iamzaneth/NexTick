const shield = 'M0-77C21-61 46-53 68-49V-9Q68 48 0 81Q-68 48-68-9V-49C-46-53-21-61 0-77Z';

function Shield() {
  return (
    <>
      <path d={shield} fill="#0a2654" stroke="#346bd4" transform="translate(0 6)" />
      <path d={shield} fill="url(#glass)" stroke="url(#edge)" strokeWidth="2" />
      <path d={shield} transform="scale(.85)" fill="url(#inset)" stroke="#83bbff" />
      <path d="M0-64V68Q-57 40-57-8V-41Q-22-48 0-64" fill="#8abaff" opacity=".13" />
      <g stroke="url(#edge)" strokeWidth="7">
        <path d="M-17-6V-19a17 17 0 1 1 34 0V-6" />
      </g>
      <rect x="-29" y="-9" width="58" height="44" rx="8" fill="url(#ice)" />
      <path d="M0 10v11" stroke="#14408e" strokeWidth="5" strokeLinecap="round" />
      <circle cy="10" r="5.5" fill="#14408e" />
    </>
  );
}

function Document() {
  return (
    <>
      <rect
        x="-45"
        y="-67"
        width="111"
        height="141"
        rx="12"
        fill="url(#inset)"
        stroke="#4586ec"
        transform="rotate(10)"
      />
      <g transform="rotate(-10) translate(-8 -4)">
        <path
          d="M-44-72H20L55-37V59Q55 72 42 72H-44Q-56 72-56 60V-60Q-56-72-44-72Z"
          fill="url(#glass)"
          stroke="url(#edge)"
          strokeWidth="2"
        />
        <path d="M20-72V-48Q20-37 31-37H55" fill="url(#ice)" stroke="#bddeff" />
        <g strokeLinecap="round">
          <path d="M-33-41H-7" stroke="#e2f1ff" strokeWidth="6" />
          <path d="M-33-16H31M-33 0H31M-33 16H12" stroke="#a6cdff" strokeWidth="4" />
          <path d="M-36 46Q-12 27-17 40T-8 43Q-8 49 5 43" stroke="#c2e3ff" strokeWidth="3" />
        </g>
      </g>
      <circle cx="46" cy="46" r="29" fill="url(#inset)" stroke="url(#edge)" strokeWidth="2" />
      <path
        d="m34 46 8 8 16-17"
        stroke="#e3f3ff"
        strokeWidth="4.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </>
  );
}

export default function LegalArtwork({ page }: { page: 'terms' | 'privacy' }) {
  return (
    <svg className="legal-art" viewBox="-290 -130 580 260" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="glass" x2=".7" y2="1">
          <stop stopColor="#99ceff" />
          <stop offset=".27" stopColor="#458bff" />
          <stop offset=".63" stopColor="#184aa8" />
          <stop offset="1" stopColor="#102b55" />
        </linearGradient>
        <linearGradient id="edge" x2=".5" y2="1">
          <stop stopColor="#ecf8ff" />
          <stop offset=".52" stopColor="#77afff" />
          <stop offset="1" stopColor="#4b89ff" />
        </linearGradient>
        <linearGradient id="inset" x2=".35" y2="1">
          <stop stopColor="#174088" />
          <stop offset="1" stopColor="#286ef2" />
        </linearGradient>
        <linearGradient id="ice" x2=".3" y2="1">
          <stop stopColor="#fff" />
          <stop offset="1" stopColor="#93c7ff" />
        </linearGradient>
        <pattern id="squares" patternUnits="userSpaceOnUse" width="36" height="36">
          <path d="M36 0H0V36" stroke="#5188db" strokeOpacity=".28" />
        </pattern>
      </defs>
      <rect x="-290" y="-130" width="580" height="260" fill="url(#squares)" />
      <path
        d="m-290 48 68-33 32 12 46-27 32 17 95-61L66 8 108-36 140-13 180-72 222-56 290-95"
        stroke="#478cff"
        strokeOpacity=".5"
        strokeWidth="1.5"
      />
      <path
        d="m-290 97 69-26 41 1 56-30 34 19 110-71 59 34 65-24 36 32 70-53 40 5"
        stroke="#457bde"
        strokeOpacity=".48"
        strokeDasharray="4 5"
      />
      {[
        [-144, 0],
        [108, -36],
        [180, -72],
        [-180, 72],
        [144, 0],
      ].map(([x, y]) => (
        <g key={x} transform={`translate(${x} ${y})`}>
          <circle r="8" fill="#418cff" fillOpacity=".15" />
          <circle r="3" fill="#84bbff" />
        </g>
      ))}
      {page === 'terms' ? <Document /> : <Shield />}
    </svg>
  );
}

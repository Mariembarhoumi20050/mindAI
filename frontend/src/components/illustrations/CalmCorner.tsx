/**
 * Une étudiante sereine, assise en tailleur avec son ordinateur, devant une fenêtre en arc
 * qui donne sur la mer. Thé à la menthe, plante, petites étoiles. Illustration originale (SVG).
 */
export function CalmCorner({ className, label = 'Une étudiante sereine travaille sur son ordinateur devant une fenêtre donnant sur la mer' }: { className?: string; label?: string }) {
  return (
    <svg viewBox="0 0 400 360" className={className} role="img" aria-label={label}>
      <defs>
        <linearGradient id="cc-sea" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fde7d2" />
          <stop offset=".5" stopColor="#bfe0f8" />
          <stop offset=".52" stopColor="#6fb2e4" />
          <stop offset="1" stopColor="#2b78c4" />
        </linearGradient>
        <clipPath id="cc-arch">
          <path d="M120 250V120a80 80 0 0 1 160 0v130z" />
        </clipPath>
      </defs>

      {/* Fond doux */}
      <path d="M40 210c-20-90 40-170 150-176 110-6 190 60 180 160-8 86-80 150-180 150S56 286 40 210z" fill="#e6f2fc" />
      <circle cx="330" cy="70" r="26" fill="#ffe0b8" />

      {/* Fenêtre en arc sur la mer */}
      <path d="M110 256V120a90 90 0 0 1 180 0v136z" fill="#ffffff" />
      <g clipPath="url(#cc-arch)">
        <rect x="110" y="30" width="180" height="230" fill="url(#cc-sea)" />
        <circle cx="236" cy="128" r="18" fill="#ffd36b" />
        <g fill="#ffffff" opacity=".6">
          <rect x="140" y="170" width="26" height="3" rx="1.5" />
          <rect x="214" y="182" width="40" height="3" rx="1.5" />
          <rect x="170" y="200" width="30" height="3" rx="1.5" />
        </g>
      </g>
      <path d="M120 250V120a80 80 0 0 1 160 0v130" fill="none" stroke="#2f7bd0" strokeWidth="6" />
      <path d="M200 40v210M120 160h160" stroke="#2f7bd0" strokeWidth="3" opacity=".5" />
      <rect x="100" y="248" width="200" height="12" rx="6" fill="#dbe6f3" />

      {/* Plante */}
      <g transform="translate(320 250)">
        <path d="M-18 40h36l-5 34h-26z" fill="#d9825b" />
        <g fill="#3d9a6a">
          <path d="M0 40C-4 20-22 8-34 10c4 16 18 26 34 30z" />
          <path d="M0 40C4 16 20 0 34 0c-2 20-16 34-34 40z" />
          <path d="M0 40C-2 22 0 6 6-6c8 14 6 32-6 46z" fill="#4caf7a" />
        </g>
      </g>

      {/* Coussin */}
      <ellipse cx="200" cy="322" rx="104" ry="20" fill="#ffc29a" />
      <ellipse cx="200" cy="316" rx="96" ry="14" fill="#ffd1b0" />

      {/* Étudiante */}
      <g transform="translate(200 0)">
        {/* Jambes en tailleur */}
        <path d="M-78 304c0-22 36-30 78-30s78 8 78 30c0 10-30 14-78 14s-78-4-78-14z" fill="#1f3b63" />
        {/* Buste */}
        <path d="M-46 284c-4-62 14-104 46-104s50 42 46 104z" fill="#2f9e7a" />
        <path d="M-16 186c6 10 26 10 32 0" stroke="#24805f" strokeWidth="4" fill="none" strokeLinecap="round" />
        {/* Cou et tête */}
        <rect x="-10" y="160" width="20" height="24" rx="9" fill="#c98d6b" />
        <circle cx="0" cy="138" r="32" fill="#c98d6b" />
        <path d="M-34 140c-4-30 12-50 34-50s38 20 34 50c-6-18-18-28-34-28s-28 10-34 28z" fill="#2b1d16" />
        <circle cx="16" cy="96" r="13" fill="#2b1d16" />
        {/* Visage serein : yeux fermés, sourire */}
        <path d="M-15 140q5 4 10 0M5 140q5 4 10 0" stroke="#5a3a28" strokeWidth="2.6" fill="none" strokeLinecap="round" />
        <path d="M-7 154q7 6 14 0" stroke="#5a3a28" strokeWidth="2.6" fill="none" strokeLinecap="round" />
        <circle cx="-18" cy="150" r="5" fill="#e79a86" opacity=".55" />
        <circle cx="18" cy="150" r="5" fill="#e79a86" opacity=".55" />
        {/* Ordinateur portable */}
        <path d="M-58 286h116l-10 14H-48z" fill="#c9d6e6" />
        <rect x="-50" y="230" width="100" height="58" rx="7" fill="#e7eef7" />
        <path d="M-6 254c0-5 6-8 6-3 0-5 6-2 6 3 0 5-6 8-6 10 0-2-6-5-6-10z" fill="#ee5d92" />
        {/* Mains */}
        <circle cx="-54" cy="282" r="9" fill="#c98d6b" />
        <circle cx="54" cy="282" r="9" fill="#c98d6b" />
      </g>

      {/* Thé à la menthe */}
      <g transform="translate(82 296)">
        <path d="M-10 -6h20l-3 26H-7z" fill="#ffffff" opacity=".7" stroke="#cfdcec" strokeWidth="1.5" />
        <path d="M-9 2h18l-2 16H-7z" fill="#c8732a" opacity=".85" />
        <path d="M-5 0c2-7 9-8 12-4-4 4-8 4-12 4z" fill="#4caf6e" />
        <g className="motion-safe:animate-float" fill="none" stroke="#9fb6d2" strokeWidth="2" strokeLinecap="round">
          <path d="M-4 -12c-4-6 4-8 0-14" />
          <path d="M4 -14c-4-6 4-8 0-14" />
        </g>
      </g>

      {/* Petites étoiles */}
      <g fill="#ffc94d">
        <path d="M56 96l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" />
        <path d="M352 168l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" />
        <path d="M300 30l2 4 4 2-4 2-2 4-2-4-4-2 4-2z" />
      </g>
    </svg>
  )
}

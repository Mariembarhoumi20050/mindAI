/**
 * Terrasse de Sidi Bou Saïd au lever du soleil : la mer, une maison blanche aux portes bleues,
 * du bougainvillier et une étudiante qui prend un moment pour elle, un verre de thé à la menthe à côté.
 * Illustration originale (SVG), aucune image externe.
 */
export function MediterraneanScene({ className, compact = false }: { className?: string; compact?: boolean }) {
  // Fleurs de bougainvillier, positions pseudo-aléatoires déterministes
  let seed = 11
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const flowers = Array.from({ length: 58 }, () => {
    const a = Math.PI * (0.05 + rand() * 0.95)
    const r = 20 + rand() * 78
    return { x: 168 + Math.cos(a) * r * 1.25, y: 150 - Math.sin(a) * r * 0.6 + rand() * 30, s: 5 + rand() * 7, o: 0.7 + rand() * 0.3 }
  })
  const sparkles = Array.from({ length: 14 }, () => ({ x: 260 + rand() * 280, y: 250 + rand() * 80, w: 8 + rand() * 22 }))

  return (
    <svg
      viewBox={compact ? '150 150 410 240' : '0 0 560 440'}
      preserveAspectRatio={compact ? 'xMidYMid slice' : undefined}
      className={className}
      role="img"
      aria-label="Une terrasse de Sidi Bou Saïd face à la mer au lever du soleil, où une étudiante se détend avec un thé à la menthe"
    >
      <defs>
        <linearGradient id="ms-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#bfe0f8" />
          <stop offset=".55" stopColor="#fde9d6" />
          <stop offset="1" stopColor="#ffd3ae" />
        </linearGradient>
        <linearGradient id="ms-sea" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7cbde9" />
          <stop offset="1" stopColor="#1f6fb8" />
        </linearGradient>
        <radialGradient id="ms-sun" cx=".5" cy=".5" r=".5">
          <stop offset="0" stopColor="#fff4cf" />
          <stop offset=".55" stopColor="#ffd77e" />
          <stop offset="1" stopColor="#ffd77e" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="ms-wall" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="1" stopColor="#eef2f7" />
        </linearGradient>
        <linearGradient id="ms-door" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2f7bd0" />
          <stop offset="1" stopColor="#1a5197" />
        </linearGradient>
        <clipPath id="ms-frame">
          <rect width="560" height="440" rx="36" />
        </clipPath>
      </defs>

      <g clipPath="url(#ms-frame)">
        {/* Ciel et soleil */}
        <rect width="560" height="440" fill="url(#ms-sky)" />
        <circle cx="410" cy="196" r="96" fill="url(#ms-sun)" />
        <circle cx="410" cy="196" r="38" fill="#ffd36b" />
        <g fill="#ffffff" opacity=".85">
          <ellipse cx="300" cy="96" rx="46" ry="11" />
          <ellipse cx="330" cy="86" rx="28" ry="10" />
          <ellipse cx="486" cy="120" rx="36" ry="9" />
        </g>
        <g fill="none" stroke="#5a6b86" strokeWidth="2.2" strokeLinecap="round" opacity=".55">
          <path d="M350 136q6-6 12 0q6-6 12 0" />
          <path d="M380 116q4-4 8 0q4-4 8 0" />
          <path d="M462 160q5-5 10 0q5-5 10 0" />
        </g>

        {/* Cap au loin et mer */}
        <path d="M230 236c40-14 80-18 120-10 30 6 50 4 70-2v14H230z" fill="#9fc3e3" opacity=".75" />
        <rect y="236" width="560" height="204" fill="url(#ms-sea)" />
        <g fill="#ffe7b0" opacity=".9">
          <rect x="384" y="244" width="52" height="4" rx="2" />
          <rect x="372" y="256" width="76" height="4" rx="2" />
          <rect x="392" y="270" width="40" height="4" rx="2" />
          <rect x="378" y="286" width="64" height="4" rx="2" />
        </g>
        <g fill="#ffffff" opacity=".45">
          {sparkles.map((s, i) => (
            <rect key={i} x={s.x} y={s.y} width={s.w} height="2.5" rx="1.25" />
          ))}
        </g>
        {/* Petit voilier */}
        <g transform="translate(300 250)">
          <path d="M0 14h30l-5 7H5z" fill="#ffffff" />
          <path d="M15 -12v26M15 -12l12 24H15z" fill="#ffffff" stroke="#ffffff" strokeWidth="1.5" strokeLinejoin="round" />
        </g>

        {/* Maison blanche */}
        <path d="M0 150h150v290H0z" fill="url(#ms-wall)" />
        <path d="M150 210h88v230h-88z" fill="#f6f8fb" />
        <path d="M150 210h88v10h-88z" fill="#dfe7f1" />
        <path d="M70 150a40 40 0 0 1 80 0z" fill="#ffffff" />
        <path d="M84 150a26 26 0 0 1 52 0z" fill="#3f86d4" />
        {/* Porte en arc */}
        <path d="M30 440V300a44 44 0 0 1 88 0v140z" fill="#e3ebf5" />
        <path d="M40 440V302a34 34 0 0 1 68 0v138z" fill="url(#ms-door)" />
        <rect x="72.5" y="270" width="3" height="170" fill="#0e3a70" opacity=".35" />
        {Array.from({ length: 5 }, (_, r) =>
          [52, 64, 84, 96].map((x) => <circle key={`${r}-${x}`} cx={x} cy={318 + r * 22} r="2.2" fill="#0e3a70" opacity=".5" />),
        )}
        <circle cx="98" cy="372" r="4" fill="#f2c14e" />
        {/* Fenêtre à moucharabieh */}
        <rect x="168" y="244" width="52" height="64" rx="26" fill="#2f7bd0" />
        <g stroke="#cfe1f5" strokeWidth="2" opacity=".8">
          <path d="M178 262h32M178 276h32M178 290h32M186 252v52M194 250v56M202 252v52" />
        </g>

        {/* Bougainvillier */}
        <path d="M0 140c60-24 120-20 200 10" stroke="#3d7a52" strokeWidth="5" fill="none" strokeLinecap="round" />
        <path d="M150 176c30-10 60-8 90 6" stroke="#3d7a52" strokeWidth="4" fill="none" strokeLinecap="round" />
        {flowers.map((f, i) => (
          <g key={i} transform={`translate(${f.x} ${f.y})`} opacity={f.o}>
            <circle r={f.s} fill={i % 3 === 0 ? '#ee5d92' : i % 3 === 1 ? '#d6336c' : '#f27aa6'} />
            <circle r={f.s * 0.32} fill="#fde1ea" />
          </g>
        ))}

        {/* Terrasse */}
        <rect x="150" y="380" width="410" height="60" fill="#f3e3cc" />
        <path d="M150 380h410" stroke="#e2cba9" strokeWidth="3" />
        {/* Garde-corps bleu */}
        <g fill="#2f7bd0">
          <rect x="238" y="326" width="322" height="7" rx="3.5" />
          <rect x="238" y="372" width="322" height="5" rx="2.5" />
          {Array.from({ length: 14 }, (_, i) => (
            <rect key={i} x={250 + i * 23} y="333" width="4" height="40" rx="2" />
          ))}
        </g>

        {/* Étudiante assise, de dos, qui regarde la mer */}
        <g transform="translate(372 300)">
          <ellipse cx="0" cy="84" rx="58" ry="8" fill="#13233a" opacity=".12" />
          {/* Coussin */}
          <rect x="-50" y="62" width="100" height="22" rx="11" fill="#ffb98a" />
          {/* Corps (sweat) */}
          <path d="M-34 70c0-36 14-58 34-58s34 22 34 58z" fill="#2f9e7a" />
          <path d="M-12 18c4 6 20 6 24 0" stroke="#24805f" strokeWidth="3" fill="none" strokeLinecap="round" />
          {/* Cou et tête */}
          <rect x="-7" y="2" width="14" height="14" rx="6" fill="#c98d6b" />
          <circle cx="0" cy="-14" r="22" fill="#2b1d16" />
          <circle cx="0" cy="-38" r="10" fill="#2b1d16" />
          <path d="M-22 -10c4 8 10 12 22 12s18-4 22-12" fill="#3a2a20" />
          {/* Écouteurs */}
          <path d="M-22 -16a22 22 0 0 1 44 0" stroke="#ffffff" strokeWidth="3" fill="none" opacity=".9" />
          <circle cx="-22" cy="-12" r="5" fill="#ffffff" />
          <circle cx="22" cy="-12" r="5" fill="#ffffff" />
        </g>

        {/* Table basse et thé à la menthe */}
        <g transform="translate(470 352)">
          <rect x="-26" y="20" width="52" height="8" rx="4" fill="#c88a4a" />
          <rect x="-20" y="28" width="5" height="26" fill="#a96f35" />
          <rect x="15" y="28" width="5" height="26" fill="#a96f35" />
          <path d="M-11 0h14l-2 20H-9z" fill="#ffffff" opacity=".55" stroke="#ffffff" strokeWidth="1.5" />
          <path d="M-10 7h12l-1.4 12h-9.2z" fill="#c8732a" opacity=".85" />
          <path d="M-6 6c2-6 8-7 10-4-3 3-6 4-10 4z" fill="#4caf6e" />
          <g className="motion-safe:animate-float" fill="none" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" opacity=".85">
            <path d="M-6 -6c-4-6 4-8 0-14" />
            <path d="M1 -8c-4-6 4-8 0-14" />
          </g>
          <path d="M8 22a7 3 0 0 0 14 0z" fill="#e0b179" />
        </g>
      </g>
    </svg>
  )
}

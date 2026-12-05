/**
 * Illustration de la landing : une porte de Sidi Bou Saïd, un mur blanchi,
 * du bougainvillier, et des bulles de dialogue qui évoquent MindBot.
 */
export function DoorScene({ className }: { className?: string }) {
  // Clous décoratifs de la porte, disposés en arc
  const studs: Array<[number, number]> = []
  for (let row = 0; row < 6; row++) {
    for (let col = 0; col < 4; col++) studs.push([168 + col * 21, 236 + row * 30])
  }
  // Fleurs de bougainvillier, position pseudo-aléatoire déterministe
  let seed = 7
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const flowers = Array.from({ length: 46 }, () => {
    const a = rand() * Math.PI
    const r = 30 + rand() * 70
    return { x: 300 + Math.cos(a) * r * 1.2 - 20, y: 70 + Math.sin(a) * r * 0.75, s: 7 + rand() * 9, o: 0.65 + rand() * 0.35 }
  })

  return (
    <svg viewBox="0 0 420 460" className={className} role="img" aria-label="Une porte bleue de Sidi Bou Saïd sous un bougainvillier">
      <defs>
        <linearGradient id="wall" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="1" stopColor="#e7eef7" />
        </linearGradient>
        <linearGradient id="door" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2a6fc2" />
          <stop offset="1" stopColor="#1a5197" />
        </linearGradient>
        <clipPath id="arch">
          <path d="M140 430V230a70 70 0 0 1 140 0v200z" />
        </clipPath>
      </defs>

      {/* Mur */}
      <rect x="40" y="40" width="340" height="400" rx="28" fill="url(#wall)" />
      <path d="M40 360h340v52a28 28 0 0 1-28 28H68a28 28 0 0 1-28-28z" fill="#dbe6f3" opacity=".7" />

      {/* Encadrement */}
      <path d="M124 432V226a86 86 0 0 1 172 0v206z" fill="#f2f6fb" />
      <path d="M124 432V226a86 86 0 0 1 172 0v206" fill="none" stroke="#c9d8ea" strokeWidth="3" />

      {/* Porte */}
      <path d="M140 430V230a70 70 0 0 1 140 0v200z" fill="url(#door)" />
      <g clipPath="url(#arch)">
        <rect x="208" y="150" width="4" height="290" fill="#0e3a70" opacity=".35" />
        <path d="M140 230a70 70 0 0 1 70-70v270h-70z" fill="#ffffff" opacity=".07" />
        {/* Ombre portée du linteau */}
        <path d="M140 160h140v40c-40-14-100-14-140 0z" fill="#0e3a70" opacity=".25" />
      </g>
      {studs.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="3.2" fill="#0e3a70" opacity=".55" />
      ))}
      <circle cx="262" cy="330" r="6" fill="#f2c14e" />
      <circle cx="262" cy="330" r="2.4" fill="#c99a2e" />

      {/* Marche */}
      <rect x="112" y="428" width="196" height="16" rx="5" fill="#cfdcec" />

      {/* Bougainvillier */}
      <path d="M380 40c-60 10-90 40-120 70" stroke="#3d7a52" strokeWidth="5" fill="none" strokeLinecap="round" />
      <path d="M380 70c-40 0-70 20-95 50" stroke="#3d7a52" strokeWidth="4" fill="none" strokeLinecap="round" />
      {flowers.map((f, i) => (
        <g key={i} transform={`translate(${f.x} ${f.y})`} opacity={f.o}>
          <circle r={f.s} fill={i % 3 === 0 ? '#e0457b' : '#d6336c'} />
          <circle r={f.s * 0.35} fill="#f6b8cd" />
        </g>
      ))}

      {/* Bulles de dialogue */}
      <g className="motion-safe:animate-rise">
        <rect x="8" y="150" width="128" height="52" rx="18" fill="#ffffff" stroke="#dfe6ef" />
        <path d="M108 200l10 14 2-14z" fill="#ffffff" />
        <rect x="26" y="166" width="70" height="8" rx="4" fill="#b9d1ee" />
        <rect x="26" y="181" width="92" height="8" rx="4" fill="#dbe8f7" />
      </g>
      <g>
        <rect x="292" y="250" width="120" height="46" rx="16" fill="#2f9e7a" />
        <circle cx="322" cy="273" r="4.5" fill="#ffffff" />
        <circle cx="340" cy="273" r="4.5" fill="#ffffff" opacity=".75" />
        <circle cx="358" cy="273" r="4.5" fill="#ffffff" opacity=".5" />
      </g>
    </svg>
  )
}

// The hero drawing: a street of local shops with two creators filming them.
const INK = '#2b2350';
const SKIN = '#c98556';

function Shop({ x, width, top, wall, awning, sign, windows = [0.28, 0.72], children }) {
  const stripes = 6;
  const stripe = width / stripes;
  return (
    <g>
      <rect x={x} y={top} width={width} height={620 - top} fill={wall} />
      <rect x={x - 6} y={top - 14} width={width + 12} height="20" fill="#fff" />
      {windows.map((position) => {
        const centre = x + width * position;
        return (
          <g key={position}>
            <path d={`M${centre - 22} ${top + 110}v-34a22 22 0 0 1 44 0v34z`} fill={INK} />
            <path d={`M${centre - 28} ${top + 110}h56v8h-56z`} fill="#fff" />
          </g>
        );
      })}
      <rect x={x + 16} y="300" width={width - 32} height="46" rx="6" fill={INK} />
      <text x={x + width / 2} y="332" textAnchor="middle" className="font-display" fontWeight="700" fontSize="25" fill="#fff">
        {sign}
      </text>
      <rect x={x + 16} y="372" width={width - 32} height="228" fill="#ffe9b8" />
      {children}
      {Array.from({ length: stripes }, (_, index) => (
        <path
          key={index}
          d={`M${x + index * stripe} 360h${stripe}v44a${stripe / 2} ${stripe / 2} 0 0 1-${stripe} 0z`}
          fill={index % 2 === 0 ? '#fff' : awning}
        />
      ))}
    </g>
  );
}

function Shawl({ transform, light, dark }) {
  return (
    <g transform={transform}>
      <path d="M60 140 150 94l90 46" fill="none" stroke="#1b1b1b" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M74 134 150 96l76 38v196H74z" fill={light} />
      <path d="M150 96v234h76V134z" fill={dark} />
      <path
        d="M74 270h152v14H74zM74 296h152v8H74zM112 170l16 18-16 18-16-18zM188 170l16 18-16 18-16-18zM112 220l16 18-16 18-16-18zM188 220l16 18-16 18-16-18z"
        fill="#ffc83d"
      />
      <path
        d="M80 330v18M96 330v18M112 330v18M128 330v18M144 330v18M160 330v18M176 330v18M192 330v18M208 330v18M222 330v18"
        stroke={light}
        strokeWidth="5"
      />
    </g>
  );
}

function Chai() {
  return (
    <g transform="translate(365 392) scale(.6)">
      <ellipse cx="150" cy="322" rx="104" ry="20" fill="#fff" />
      <path d="M76 190h138v66c0 40-28 62-69 62s-69-22-69-62z" fill="#fff" />
      <path d="M212 206c40-6 44 62-6 62" fill="none" stroke="#c9a56a" strokeWidth="14" />
      <ellipse cx="145" cy="190" rx="69" ry="17" fill="#e9e2dc" />
      <ellipse cx="145" cy="191" rx="58" ry="12" fill="#a9592b" />
      <path
        d="M118 160c-16-22 16-34 0-58M150 156c-16-22 16-34 0-62M182 160c-16-22 16-34 0-58"
        fill="none"
        stroke="#c9a56a"
        strokeWidth="7"
        strokeLinecap="round"
      />
      <path d="M80 240h130v14H79z" fill="#0f8a8a" />
    </g>
  );
}

function Chappal({ transform }) {
  return (
    <g transform={transform}>
      <path d="M70 110c0-34 76-34 78 6 2 44-12 70-10 118 2 40 2 78-30 78s-32-38-32-78c0-48-6-80-6-124z" fill="#5a2f1b" />
      <path d="M80 116c0-24 56-24 58 4 2 42-12 68-10 114 2 36 0 66-20 66s-22-30-22-66c0-46-6-76-6-118z" fill="#d99a5b" />
      <path d="M64 132 150 196l-12 24-72-54zM152 132 72 200l12 22 70-58zM78 262h62v14H78z" fill="#2b1a12" />
    </g>
  );
}

function Creator({ transform, shirt }) {
  return (
    <g transform={transform}>
      <ellipse cx="60" cy="196" rx="62" ry="9" fill="#000" opacity=".15" />
      <path d="M34 110h52l-6 84H64l-4-52-4 52H40z" fill={INK} />
      <path d="M26 62c0-20 14-28 34-28s34 8 34 28l-4 56H30z" fill={shirt} />
      <path d="M88 60 124 40" stroke={shirt} strokeWidth="16" strokeLinecap="round" />
      <circle cx="126" cy="38" r="9" fill={SKIN} />
      <rect x="118" y="2" width="22" height="36" rx="4" fill="#111" />
      <circle cx="60" cy="14" r="20" fill={SKIN} />
      <path d="M39 14C36-16 84-16 81 14 72 2 50 2 39 14z" fill="#221510" />
    </g>
  );
}

const SWEET_COLOURS = ['#f28c28', '#fff', '#7bb661'];

export default function BazaarStreet({ className = '' }) {
  return (
    <svg
      viewBox="0 0 1280 660"
      role="img"
      aria-label="A street of bright local shops selling shawls, chai, chappals and sweets, with two creators filming on their phones"
      className={className}
    >
      <circle cx="1110" cy="90" r="52" fill="#fff3c4" />
      <path d="M0 420c160-120 300-60 420-130s250-10 380-60 300 40 480-40v430H0z" fill="#6cbde8" />
      <rect y="596" width="1280" height="64" fill="#e2b27c" />

      <Shop x={30} width={300} top={170} wall="#f26a4b" awning="#c2185b" sign="Shawls">
        <Shawl transform="translate(72 372) scale(.56)" light="#c2185b" dark="#a01049" />
        <Shawl transform="translate(170 372) scale(.56)" light="#16806f" dark="#0f6356" />
      </Shop>
      <Shop x={350} width={210} top={110} wall="#f7c948" awning="#16806f" sign="Chai" windows={[0.5]}>
        <Chai />
      </Shop>
      <Shop x={580} width={300} top={150} wall="#4f8f6b" awning="#2f62c9" sign="Chappals">
        <g transform="translate(598 378) scale(.58)">
          <Chappal transform="rotate(-14 110 230)" />
          <Chappal transform="translate(104 14) rotate(10 110 230)" />
        </g>
      </Shop>
      <Shop x={900} width={350} top={130} wall="#d9578a" awning="#f28c28" sign="Sweets">
        {[0, 1, 2].map((shelf) => (
          <g key={shelf}>
            <rect x="940" y={590 - shelf * 56} width="270" height="8" fill="#a36a35" />
            {Array.from({ length: 7 }, (_, index) => (
              <circle key={index} cx={962 + index * 36} cy={576 - shelf * 56} r="14" fill={SWEET_COLOURS[(index + shelf) % 3]} />
            ))}
          </g>
        ))}
      </Shop>

      <Creator transform="translate(290 440) scale(.98)" shirt="#f7c948" />
      <Creator transform="translate(900 440) scale(-.98 .98)" shirt="#fff" />
    </svg>
  );
}

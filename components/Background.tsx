import type { ReactNode } from "react";

/**
 * Ambient background layers:
 *  - <Blobs />    slow pastel mesh blobs (CSS keyframes, 22–30s loops)
 *  - <Grain />    faint SVG film grain at ~4% opacity
 *  - <Rooftops /> original line illustration of Paris rooftops (landing only)
 *  - <Toile />    original toile-de-Jouy-style pattern at ~3% (results only)
 * Everything is aria-hidden and pointer-events: none.
 */

export function Blobs() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-20 overflow-hidden">
      <div className="vista-blob vista-blob-a bg-blush top-[-12vh] left-[-10vw] h-[55vh] w-[55vw]" />
      <div className="vista-blob vista-blob-b bg-lavande top-[10vh] right-[-12vw] h-[50vh] w-[50vw]" />
      <div className="vista-blob vista-blob-c bg-bleu-poudre bottom-[-15vh] left-[20vw] h-[50vh] w-[60vw]" />
    </div>
  );
}

const grainSvg = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="220" height="220"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="3" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 0.18 0 0 0 0 0.16 0 0 0 0 0.2 0 0 0 1 0"/></filter><rect width="100%" height="100%" filter="url(#n)"/></svg>`,
);

export function Grain() {
  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 z-[60] opacity-[0.04]"
      style={{ backgroundImage: `url("data:image/svg+xml,${grainSvg}")` }}
    />
  );
}

/* ───────────────────────── Paris rooftops ───────────────────────── */

type Building = {
  x: number;
  w: number;
  roof: number; // y of the mansard top
  chimneys: number[]; // x offsets
  dormers: number;
  floors: number;
  cafe?: boolean;
};

const buildings: Building[] = [
  { x: 10, w: 230, roof: 118, chimneys: [40, 170], dormers: 3, floors: 3 },
  { x: 250, w: 190, roof: 150, chimneys: [120], dormers: 2, floors: 2, cafe: true },
  { x: 450, w: 250, roof: 100, chimneys: [30, 90, 200], dormers: 4, floors: 4 },
  { x: 710, w: 200, roof: 140, chimneys: [150], dormers: 3, floors: 3 },
  { x: 920, w: 160, roof: 165, chimneys: [40], dormers: 2, floors: 2 },
  { x: 1180, w: 250, roof: 128, chimneys: [60, 210], dormers: 3, floors: 3, cafe: true },
];

const GROUND = 318;

function BuildingLines({ b }: { b: Building }) {
  const eave = b.roof + 34; // mansard slope bottom
  const right = b.x + b.w;
  const floorH = (GROUND - 46 - eave) / b.floors;
  const cols = Math.max(2, Math.round(b.w / 52));
  const colW = b.w / cols;
  const parts: ReactNode[] = [];

  // Mansard roof + walls
  parts.push(
    <path
      key="roof"
      d={`M${b.x} ${GROUND} V${eave} L${b.x + 12} ${b.roof} H${right - 12} L${right} ${eave} V${GROUND}`}
    />,
    <path key="cornice" d={`M${b.x - 4} ${eave} H${right + 4}`} />,
  );

  // Chimneys with little pots
  b.chimneys.forEach((dx, i) => {
    const cx = b.x + dx;
    parts.push(
      <path key={`ch${i}`} d={`M${cx} ${b.roof} V${b.roof - 26} H${cx + 18} V${b.roof}`} />,
      <path key={`cp${i}`} d={`M${cx + 3} ${b.roof - 26} v-6 h4 v6 M${cx + 10} ${b.roof - 26} v-8 h4 v8`} />,
    );
  });

  // Dormer windows (small arches) on the mansard
  for (let i = 0; i < b.dormers; i++) {
    const dx = b.x + ((i + 0.5) * b.w) / b.dormers - 7;
    parts.push(<path key={`d${i}`} d={`M${dx} ${eave - 4} V${b.roof + 14} a7 7 0 0 1 14 0 V${eave - 4}`} />);
  }

  // Tall windows with Haussmann balconies on each floor
  for (let f = 0; f < b.floors; f++) {
    const top = eave + 10 + f * floorH;
    const h = floorH - 18;
    for (let c = 0; c < cols; c++) {
      const wx = b.x + c * colW + colW / 2 - 9;
      parts.push(<path key={`w${f}-${c}`} d={`M${wx} ${top + h} V${top + 6} a9 6 0 0 1 18 0 V${top + h}`} />);
      if (f % 2 === 0 || f === 0) {
        // balcony rail + balusters
        const by = top + h - 7;
        let bars = `M${wx - 5} ${by} H${wx + 23} M${wx - 5} ${top + h} H${wx + 23}`;
        for (let k = 0; k <= 7; k++) bars += ` M${wx - 5 + k * 4} ${by} V${top + h}`;
        parts.push(<path key={`b${f}-${c}`} d={bars} strokeWidth={0.8} />);
      }
    }
  }

  // Ground floor: café awning or shop doors
  if (b.cafe) {
    const ax = b.x + 14;
    const aw = b.w - 28;
    const ay = GROUND - 44;
    const scallops = 8;
    const sw = aw / scallops;
    let scallop = `M${ax} ${ay + 16}`;
    for (let s = 0; s < scallops; s++) scallop += ` q${sw / 2} 9 ${sw} 0`;
    let stripes = "";
    for (let s = 0; s <= scallops; s++) stripes += ` M${ax + s * sw} ${ay} V${ay + 16}`;
    parts.push(
      <path key="aw" d={`M${ax - 4} ${ay} H${ax + aw + 4} L${ax + aw} ${ay + 16} H${ax} Z`} />,
      <path key="awsc" d={scallop} />,
      <path key="awst" d={stripes} strokeWidth={0.8} />,
      // café table + chairs
      <path
        key="tbl"
        d={`M${ax + 30} ${GROUND - 14} h18 M${ax + 39} ${GROUND - 14} V${GROUND} M${ax + 22} ${GROUND} v-12 h6 v12 M${ax + 50} ${GROUND} v-12 h6 v12`}
      />,
      <path key="door" d={`M${ax + aw - 46} ${GROUND} V${ay + 26} h26 V${GROUND}`} />,
    );
  } else {
    for (let c = 0; c < cols; c += 2) {
      const dx = b.x + c * colW + colW / 2 - 11;
      parts.push(<path key={`gd${c}`} d={`M${dx} ${GROUND} V${GROUND - 30} a11 9 0 0 1 22 0 V${GROUND}`} />);
    }
  }

  return <g>{parts}</g>;
}

export function Rooftops({ className = "" }: { className?: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 1440 320"
      preserveAspectRatio="xMidYMax slice"
      className={`text-ink pointer-events-none w-full ${className}`}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.3}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {/* A faint Eiffel Tower silhouette in the distance */}
      <g opacity={0.45} strokeWidth={1}>
        <path d="M1098 318 C1110 250 1122 170 1128 70 M1158 318 C1146 250 1134 170 1128 70 M1128 70 V44" />
        <path d="M1104 270 H1152 M1114 200 H1142 M1121 140 H1135" />
        <path d="M1108 318 Q1128 284 1148 318" />
        <path
          d="M1104 270 L1142 200 M1152 270 L1114 200 M1114 200 L1135 140 M1142 200 L1121 140"
          strokeWidth={0.6}
        />
      </g>
      {buildings.map((b) => (
        <BuildingLines key={b.x} b={b} />
      ))}
      <path d={`M0 ${GROUND + 1} H1440`} />
    </svg>
  );
}

/* ───────────────────────── Toile pattern ───────────────────────── */

const toileSvg = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" fill="none" stroke="#2E2A33" stroke-width="1.2" stroke-linecap="round">
  <path d="M30 80c10-24 34-30 44-12s-6 34-20 30-12-20 0-22"/>
  <path d="M74 68c8-6 20-4 24 6M98 74c-6 12-20 16-30 10"/>
  <path d="M40 98c-4 14 2 26 14 30M54 128c10 2 18-6 16-16"/>
  <path d="M150 40l10 30h-20z M150 70v26 M138 96h24"/>
  <path d="M170 170c0-14 22-14 22 0v30h-22z M181 156v-8 M176 148h10"/>
  <path d="M60 190c14-10 34-10 46 2M66 200c10-6 22-6 32 2"/>
  <circle cx="200" cy="96" r="6"/><circle cx="214" cy="104" r="4"/><circle cx="196" cy="112" r="3"/>
  <path d="M120 150c-6-10-18-10-22 0 4 10 16 10 22 0z"/>
</svg>`,
);

export function Toile() {
  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 -z-10 opacity-[0.03]"
      style={{ backgroundImage: `url("data:image/svg+xml,${toileSvg}")`, backgroundSize: "240px 240px" }}
    />
  );
}

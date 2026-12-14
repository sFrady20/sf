import type { CSSProperties, ReactNode } from "react";

const range = (length: number) => Array.from({ length }, (_, i) => i);

function Type({ children, size = 58 }: { children: ReactNode; size?: number }) {
  return <text x="0" y={size * .35} fill="currentColor" stroke="none" textAnchor="middle"
    fontWeight="650" fontSize={size} letterSpacing="-.055em">{children}</text>;
}

function Frames({ children }: { children: ReactNode }) {
  return (
    <g transform="rotate(-9)">
      {range(5).map((i) => (
        <rect key={i} x={-53 + i * 4} y={-24 - i * 3} width="90" height="60" rx="7"
          opacity={.22 + .195 * i} fill="var(--paper)" />
      ))}
      <g transform="translate(8 -6)">{children}</g>
    </g>
  );
}

function Wave({ palette = false }: { palette?: boolean }) {
  return (
    <g strokeWidth="1.8" fill="none" transform="scale(1 .65)">
      {range(17).map((i) => {
        const dy = (i - 8) * 2;
        return <path key={i} d={`M-90 ${dy * .36} C-57 ${dy * .2} -62 ${-45 + dy * 3} -30 ${dy}
          S4 ${52 - dy * 5} 27 ${dy} S65 ${dy * 1.4} 90 ${dy * .42}`}
          stroke={palette ? `hsl(${i * 12 + 256} 88% 67%)` : undefined} opacity={.35 + i * .04} />;
      })}
    </g>
  );
}

function Picture({ id }: { id: string }) {
  switch (id) {
    case "convert":
      return <Frames>
        <circle cx="20" cy="-12" r="6" fill="currentColor" />
        <path d="M-36 19 -12 -11 7 11 16 2 33 19Z" fill="currentColor" />
        <path d="M-26 18 -11 0 4 18M-15 18 -10 11 -4 18" stroke="var(--paper)" />
      </Frames>;
    case "json-format":
      return <>
        <g strokeWidth="5" stroke="var(--color-foreground)">
          <path d="M-46 -33Q-59 -33 -59 -21V-12Q-59 0 -71 0Q-59 0 -59 12V21Q-59 33 -46 33" />
          <path d="M46 -33Q59 -33 59 -21V-12Q59 0 71 0Q59 0 59 12V21Q59 33 46 33" />
        </g>
        <g strokeWidth="6">
          <path d="M-30 -24h23M-16 -8h16M-16 8h28M-30 24h11" />
          <path d="M4 -24h15M12 -8h18M23 8h7M-7 24h20" opacity=".42" />
        </g>
      </>;
    case "color":
    case "hex-color":
      return <g transform="rotate(-28)" stroke="none">
        {range(36).map((i) => <rect key={i} transform={`rotate(${i * 10})`} x="-3.1" y="-46" width="6.2" height={id === "color" ? 24 : 10 + (i % 6) * 4} rx="1.3" fill={`hsl(${i * 10} 86% 64%)`} />)}
        <circle r="11" fill="var(--color-foreground)" />
      </g>;
    case "uppercase":
      return <g transform="rotate(-8)">
        {range(6).map((i) => <text key={i} x={-13 + i * 4} y={33 - i * 3}
          fontSize="72" fontWeight="700" textAnchor="middle" letterSpacing="-.08em"
          strokeWidth="1.4" opacity={.2 + i * .16} fill={i === 5 ? "currentColor" : "var(--paper)"}>Aa</text>)}
      </g>;
    case "audio": return <Wave />;
    case "palette": return <Wave palette />;
    case "password":
      return <>
        <rect x="-72" y="-23" width="144" height="46" rx="23" strokeWidth="2" />
        {[-44,-15,15,44].map((x) => <g key={x} transform={`translate(${x} 0)`} strokeWidth="3.5">
          <path d="M0 -9V9 M-8 -4.5 8 4.5 M-8 4.5 8 -4.5" />
        </g>)}
        <path d="M-44 -32v-6h88v6M-44 32v6h88v-6" opacity=".35" strokeDasharray="3 5" />
      </>;
    case "resize":
      return <>
        <path d="M-49 -32H49V32H-49Z" strokeDasharray="4 5" />
        <path d="M-32 -18H32V18H-32Z" fill="currentColor" fillOpacity=".2" />
        {[-49,49].map(x => [-32,32].map(y => <rect key={x + "," + y} x={x-4} y={y-4} width="8" height="8" fill="var(--paper)"/>))}
        <path d="M-19 9 19 -9H6M19 -9V3M-19 9V-3M-19 9H-6" strokeWidth="3" />
      </>;
    case "name":
      return <Frames>
        <circle cx="-21" cy="-6" r="8" fill="currentColor" />
        <path d="M-35 15Q-21 -4 -7 15Z" fill="currentColor" />
        <path d="M3 -8h30M3 4h22" strokeWidth="4" />
      </Frames>;
    case "email":
      return <g transform="rotate(-6)">
        <rect width="102" height="66" x="-51" y="-33" rx="6" fill="currentColor" fillOpacity=".12" />
        <path d="M-48 -28 0 8 48 -28 M-48 28 -19 -6 M48 28 19 -6"/>
        <circle cx="42" cy="-25" r="18" fill="var(--paper)" />
        <g transform="translate(42 -25)"><Type size={22}>@</Type></g>
      </g>;
    case "phone-number":
      return <g transform="rotate(12)">
        <rect x="-26" y="-44" width="52" height="88" rx="10" fill="currentColor" fillOpacity=".1" />
        <path d="M-7 -36h14M-6 37h12" strokeWidth="3" />
        {range(9).map(i => <circle key={i} cx={i%3 * 13 - 13} cy={Math.floor(i/3) * 13 - 12} r="3.4" stroke="none" fill="currentColor" />)}
      </g>;
    case "credit-card":
      return <Frames>
        <path d="M-44 -14H44" strokeWidth="9" />
        <path d="M-33 15h28M7 15h15" strokeWidth="4" />
      </Frames>;
    case "ip-address":
      return <g transform="rotate(-18)">
        <circle r="40" />
        {[12, 28].map(r => <ellipse key={r} rx={r} ry="40" />)}
        <path d="M-40 0H40 M-34 -21H34 M-34 21H34" />
        <circle cx="23" cy="-21" r="5" fill="currentColor"/>
      </g>;
    case "mac-address":
      return <>
        {range(24).map(i => <path key={i} d={`M${-68+i*6} -26v52`} strokeWidth={i%3+1} />)}
        <rect x="-45" y="-13" width="90" height="26" rx="4" fill="var(--paper)" stroke="none" />
        <Type size={18}>FF:2A:04</Type>
      </>;
    case "word-counter":
      return <><Type size={50}>123</Type><path d="M-59 -30H59M-59 30H59" strokeDasharray="3 6" /></>;
    case "sha256":
      return <g transform="rotate(-7)">
        {range(5).map(i => <g key={i} transform={`translate(${i*3} ${-i*3+6})`} opacity={.2+i*.2}>
          <Type size={85}>#</Type>
        </g>)}
      </g>;
    case "diff":
    case "trim-whitespace":
    case "lorem-ipsum":
      return <g strokeWidth="5">
        {[44,80,67,87,52].map((length, i) => (
          <g key={i} transform={`translate(-30 ${i * 14 - 28})`} opacity={i % 2 ? 1 : .45}>
            <path d={`M0 0h${length}`} />
            {id === "diff" ? <path d={i === 1 ? "M-29 0h12M-23 -6v12" : i === 3 ? "M-29 0h12" : ""} strokeWidth="3" />
             : <circle cx="-15" r="2" stroke="none" fill="currentColor" />}
          </g>
        ))}
      </g>;
    case "date":
      return <g transform="rotate(-6)">
        <rect x="-38" y="-32" width="76" height="68" rx="8" fill="currentColor" fillOpacity=".1" />
        <path d="M-38 -14H38M-23 -39v13M23 -39v13" strokeWidth="4" />
        <g transform="translate(0 10)"><Type size={35}>26</Type></g>
      </g>;
    case "timestamp":
    case "cron":
      return <>
        {range(48).map(i => <path key={i} transform={`rotate(${7.5*i})`} d={i%4 ? "M0 -39v3" : "M0 -41v8"} opacity={i%4 ? .5 : 1} />)}
        <path d={id === "cron" ? "M0 -23V0L18 11" : "M-20 -12 0 0 20 -18"} strokeWidth="4" />
        <circle r="3" fill="currentColor" />
      </>;
    case "icon-set":
      return <g transform="rotate(-10)">{range(9).map(i => <rect key={i} x={(i%3)*27-38} y={Math.floor(i/3)*27-38} width="22" height="22" rx="6" fill="currentColor" fillOpacity={i%4 === 0 ? .9 : .14} />)}</g>;
    case "shader-fn-lib":
    case "jwt":
      return <>{range(15).map(i => <ellipse key={i} rx="43" ry="19" transform={`rotate(${i*12})`} opacity=".74" strokeWidth="1.35" />)}</>;
    default: {
      const symbols: Record<string,string> = {
        base: "01", uuid: "v4", "hex-string": "0x", "app-name-generator": "Ab",
      };
      return <Frames><Type size={38}>{symbols[id] ?? "✳"}</Type></Frames>;
    }
  }
}

const inks = ["#a494ff", "#67d8c2", "#ed99c6", "#98cf71", "#74baff", "#f2c26c"];
const colors: Record<string, string> = {
  convert: "var(--signal)", "json-format": inks[1], uppercase: inks[0],
  password: inks[5], audio: inks[4], diff: inks[1], resize: inks[2],
  name: inks[2], "hex-string": inks[3], email: inks[5], "ip-address": inks[1],
  "mac-address": inks[2], "phone-number": inks[0], "credit-card": "var(--signal)",
};

export function ToolArt({ id }: { id: string }) {
  const ink = colors[id] ?? inks[id.length % inks.length];
  return (
    <span className="tool-art" aria-hidden="true" style={{ "--ink": ink } as CSSProperties}>
      <svg viewBox="-112 -60 224 120" fill="none" stroke="currentColor" strokeWidth="2.2"
        strokeLinejoin="round" strokeLinecap="round">
        <Picture id={id} />
      </svg>
    </span>
  );
}

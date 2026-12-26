'use client';
import { useEffect, useRef, useState } from 'react';
import { fmt, shortDate } from './ui';

type Point = { date: string; value: number };
const H = 170, TOP = 12, BOTTOM = 24, LEFT = 40, RIGHT = 12;

function ticks(min: number, max: number): number[] {
  const raw = (max - min || Math.abs(max) || 1) / 3;
  const unit = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((k) => k * unit).find((s) => s >= raw)!;
  const from = Math.floor(min / step) * step;
  const out = [from];
  while (out[out.length - 1] < max || out.length < 2) out.push(+(from + step * out.length).toFixed(6));
  return out;
}

/** Uma serie no tempo, com leitura do ponto ao tocar e tabela equivalente. `points` do mais antigo ao mais novo. */
export function LineChart({ label, unit, points, goal, zero }: { label: string; unit: string; points: Point[]; goal?: number | null; zero?: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(320);
  const [picked, setPicked] = useState<number | null>(null);
  useEffect(() => {
    const o = new ResizeObserver(([e]) => setWidth(e.contentRect.width));
    o.observe(box.current!);
    return () => o.disconnect();
  }, []);

  const values = [...points.map((p) => p.value), ...(goal ? [goal] : []), ...(zero ? [0] : [])];
  const y = ticks(Math.min(...values), Math.max(...values));
  const times = points.map((p) => Date.parse(p.date));
  const t0 = times[0], span = times[times.length - 1] - t0;
  const px = (i: number) => (span ? LEFT + ((times[i] - t0) / span) * (width - LEFT - RIGHT) : (LEFT + width - RIGHT) / 2);
  const py = (v: number) => TOP + (1 - (v - y[0]) / (y[y.length - 1] - y[0])) * (H - TOP - BOTTOM);
  const at = Math.min(picked ?? points.length - 1, points.length - 1);
  const pick = (clientX: number) => {
    const x = clientX - box.current!.getBoundingClientRect().left;
    setPicked(points.reduce((best, _, i) => (Math.abs(px(i) - x) < Math.abs(px(best) - x) ? i : best), 0));
  };

  return (
    <figure className="chart">
      <figcaption className="between"><span className="muted">{label} · {shortDate(points[at].date)}</span><b>{fmt(points[at].value)} {unit}</b></figcaption>
      <div ref={box}>
        <svg width={width} height={H} aria-hidden onPointerMove={(e) => pick(e.clientX)} onPointerDown={(e) => pick(e.clientX)} onPointerLeave={() => setPicked(null)}>
          {y.map((v) => <g key={v}><line x1={LEFT} x2={width - RIGHT} y1={py(v)} y2={py(v)} stroke="var(--c-border)" /><text x={LEFT - 8} y={py(v) + 4} textAnchor="end">{fmt(v)}</text></g>)}
          {goal ? <><line x1={LEFT} x2={width - RIGHT} y1={py(goal)} y2={py(goal)} stroke="var(--c-text-muted)" strokeDasharray="4 4" /><text x={LEFT + 4} y={py(goal) - 5}>Meta</text></> : null}
          <line x1={px(at)} x2={px(at)} y1={TOP} y2={H - BOTTOM} stroke="var(--c-border-input)" />
          <polyline points={points.map((p, i) => `${px(i)},${py(p.value)}`).join(' ')} fill="none" stroke="var(--c-accent)" strokeWidth={2} strokeLinejoin="round" />
          {points.length <= 12 && points.map((p, i) => <circle key={p.date} cx={px(i)} cy={py(p.value)} r={3} fill="var(--c-accent)" />)}
          <circle cx={px(at)} cy={py(points[at].value)} r={5} fill="var(--c-accent)" stroke="var(--c-surface)" strokeWidth={2} />
          <text x={span ? LEFT : px(0)} y={H - 6} textAnchor={span ? 'start' : 'middle'}>{shortDate(points[0].date)}</text>
          {span > 0 && <text x={width - RIGHT} y={H - 6} textAnchor="end">{shortDate(points[points.length - 1].date)}</text>}
        </svg>
      </div>
      <details><summary className="muted">Ver em tabela</summary>
        <table><thead><tr><th>Data</th><th>{label} ({unit})</th></tr></thead>
          <tbody>{[...points].reverse().map((p) => <tr key={p.date}><td>{shortDate(p.date)}</td><td>{fmt(p.value)}</td></tr>)}</tbody></table>
      </details>
    </figure>
  );
}

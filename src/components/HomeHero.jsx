import { useMemo } from 'react';
import { colorOf, money } from '../lib/biz.js';
import { fmt, parse, todayISO } from '../lib/dates.js';
import { plural } from '../lib/text.js';
import { CountUp } from './ui.jsx';

/**
 * The top of Home in Mist and Glow: what you've earned this month, how it compares, and how far along
 * your year goal is. Without a goal, the progress part compares with last month instead.
 */
export default function HomeHero({ skin, biz, month, last, year, y }) {
  const today = todayISO();
  const goal = Number(biz.s.yearGoal) || 0;
  const name = fmt(today, { month: 'long' });
  const lastName = fmt(prevFirst(today), { month: 'long' });
  const diff = month.gross - last.gross;
  const p = goal ? year.gross / goal : last.gross ? month.gross / last.gross : 0;
  const progress = goal
    ? { a: `${Math.round(p * 100)}% of goal`, b: p >= 1 ? 'Goal reached' : `${money(goal - year.gross)} to go` }
    : last.gross
      ? { a: `${Math.round(p * 100)}% of ${lastName}`, b: p >= 1 ? `Past ${lastName}` : `${money(last.gross - month.gross)} behind` }
      : null;
  const versus = last.gross > 0 && (
    <span className={diff >= 0 ? 'up' : 'down'}>{diff >= 0 ? '▲' : '▼'} {money(Math.abs(diff))} vs all of {lastName}</span>
  );
  const earned = `earned in ${name}${month.n ? `, ${plural(month.n, 'shoot')}` : ''}`;

  if (skin === 'glow') {
    const at = Math.max(0, Math.min(1, p));
    const [x, yy] = arcPoint(at, 226);
    return (
      <section className="hero-glow" aria-label="This month">
        <svg viewBox="0 -14 362 136" aria-hidden="true">
          <path d={ARC} className="hg-track" />
          <path d={ARC} className="hg-fill" pathLength="100" strokeDasharray={`${at * 100} 200`} />
          <path d="M-7 -6H7L0 6Z" className="hg-tip" transform={`translate(${x} ${yy}) rotate(${(-HALF + at * 2 * HALF) * (180 / Math.PI)})`} />
        </svg>
        <div className="hg-text">
          <b><CountUp value={month.gross} format={money} /></b>
          <span>{earned}</span>
          {progress && <small>{progress.a}, {progress.b.charAt(0).toLowerCase() + progress.b.slice(1)}</small>}
          {versus && <small className="hh-vs">{versus}</small>}
        </div>
      </section>
    );
  }
  return (
    <section className="card hero-mist" aria-label="This month">
      <div className="hm-top"><span>{name}</span>{versus && <span className="hh-vs">{versus}</span>}</div>
      <div>
        <div className="hm-title hh-big"><CountUp value={month.gross} format={money} /></div>
        <div className="hh-sub">{earned}</div>
      </div>
      {progress && (
        <div className="hm-pill">
          <i style={{ width: `${Math.max(38, Math.min(p >= 1 ? 62 : 58, p * 100))}%` }}>{progress.a}</i>
          <b aria-hidden="true" />
          <span>{progress.b}</span>
        </div>
      )}
      <YearStripes biz={biz} y={y} today={today} />
    </section>
  );
}

const prevFirst = (today) => {
  const [yr, m] = today.split('-').map(Number);
  return `${m === 1 ? yr - 1 : yr}-${String(m === 1 ? 12 : m - 1).padStart(2, '0')}-01`;
};

// The same arc as lifestyle+: a slice of a circle of radius 210, 350 wide.
const ARC = 'M6 116A210 210 0 0 1 356 116';
const HALF = Math.asin(175 / 210);
const arcPoint = (p, r) => {
  const a = -HALF + p * 2 * HALF;
  return [181 + r * Math.sin(a), 116 + 210 * Math.cos(HALF) - r * Math.cos(a)];
};

/** The year in weeks: a stripe per week, as tall as what it brought in, in the color of its biggest service. */
function YearStripes({ biz, y, today }) {
  const weeks = useMemo(() => {
    const start = parse(`${y}-01-01`);
    const out = Array.from({ length: 53 }, () => ({ v: 0, top: 0, c: null }));
    for (const b of biz.booked) {
      if (!b.date.startsWith(String(y))) continue;
      const w = out[Math.min(52, Math.floor((parse(b.date) - start) / (7 * 864e5)))];
      w.v += b.$.gross;
      if (b.$.gross > w.top) Object.assign(w, { top: b.$.gross, c: colorOf(biz, b) });
    }
    const max = Math.max(1, ...out.map((w) => w.v));
    const now = Math.min(52, Math.floor((parse(today) - start) / (7 * 864e5)));
    return out.map((w, i) => ({ h: w.v ? 14 + (w.v / max) * 82 : 7, c: w.c, now: i === now, ahead: i > now }));
  }, [biz, y, today]);
  const at = weeks.findIndex((w) => w.now);
  return (
    <div role="img" aria-label={`Income by week in ${y}`}>
      <div className="hm-day">
        {weeks.map((w, i) => <i key={i} className={w.c ? (w.ahead ? 'past' : '') : 'open'} style={{ height: `${w.h}%`, '--c': w.c || undefined }} />)}
        <b className="hm-now" style={{ left: `${((at + 0.5) / weeks.length) * 100}%` }} />
      </div>
      <div className="hh-months">{'JFMAMJJASOND'.split('').map((m, i) => <span key={i}>{m}</span>)}</div>
    </div>
  );
}

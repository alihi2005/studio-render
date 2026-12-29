/*
 * NightCardsTemplate: floating dark glass cards, 1080x1920, 30 fps (Remotion).
 * Style only. All content, colors and timing come from input props.
 *
 * INPUTS THE AGENT MUST PROVIDE
 *   backgroundColor  very dark color            accentColor  glow, chips, highlights
 *   elementColor     card surface               textColor    all text
 *   direction        "rtl" | "ltr"
 *   motif            SVG path inside a 400x400 box, chosen to fit the topic (faded background shape)
 *   scenes[]         { seconds, transition?, alertColor?, chip?, footer?, image?, blocks[] }
 *     transition     how the scene ENTERS: "drop" (default) | "whip" | "scan" | "ripple"
 *     alertColor     warning tint + glitch bars during the scene
 *     chip           short pill above the blocks (max 24 chars)
 *     footer         short pill below the blocks (max 24 chars)
 *     image          URL or staticFile() path, placed at the bottom behind the cards
 *     blocks[]       1 to 3 items, total height must fit the screen:
 *       {type:"header", title, value?}                      one-line card, big value on the far side
 *       {type:"checklist", title, items[2-5]}               items get ticked one by one
 *       {type:"table", title, tag?, rows[2-6], focus?}      row: {label, sub?, value?, spark?: number[]}
 *                                                           focus: row indexes to highlight, others dim
 *       {type:"strike", title, items[2-4]}                  items get crossed out; the last one stays
 *       {type:"toasts", items[2-3]}                         notifications sliding in from the top
 *       {type:"steps", count: 2-4, caption?}                tangled line resolves into a numbered stepper
 *       {type:"fan", title?, items[3]}                      three numbered cards flying in
 *       {type:"tabs", items[2-3], active, days?[5]}         tabs, big tile, optional {top,bottom} strip
 *       {type:"dial", value, caption?}                      clock dial with sweeping hand
 *       {type:"chart", title?, values[8-40], level?}        candles revealed by a light bar
 *       {type:"button", text, note?}                        card with a button that gets clicked
 *       {type:"cta", text}                                  glowing pill, text typed in
 *
 * Total length = sum of scene seconds (getDurationInFrames).
 *
 * EMPTY EXAMPLE
 * {"backgroundColor":"","accentColor":"","elementColor":"","textColor":"","direction":"rtl","motif":"",
 *  "scenes":[{"seconds":0,"chip":"","blocks":[{"type":"checklist","title":"","items":["",""]}]}]}
 *
 * NOT REPRODUCED: audio (the reference has a sound track; it was not analysed), the original font
 * (Estedad is used), and the reference's illustrations and 3D objects (content, not style).
 * Timings and sizes were estimated from extracted frames, so they are approximate.
 */
import React from 'react';
import {AbsoluteFill, Img, interpolate, random, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import '@fontsource-variable/estedad';

export type Row = {label: string; sub?: string; value?: string; spark?: number[]};
export type Block =
  | {type: 'header'; title: string; value?: string}
  | {type: 'checklist'; title: string; items: string[]}
  | {type: 'table'; title: string; tag?: string; rows: Row[]; focus?: number[]}
  | {type: 'strike'; title: string; items: string[]}
  | {type: 'toasts'; items: string[]}
  | {type: 'steps'; count: number; caption?: string}
  | {type: 'fan'; title?: string; items: string[]}
  | {type: 'tabs'; items: string[]; active: number; days?: {top: string; bottom: string}[]}
  | {type: 'dial'; value: string; caption?: string}
  | {type: 'chart'; title?: string; values: number[]; level?: number}
  | {type: 'button'; text: string; note?: string}
  | {type: 'cta'; text: string};
export type Scene = {seconds: number; transition?: 'drop' | 'whip' | 'scan' | 'ripple'; alertColor?: string; chip?: string; footer?: string; image?: string; blocks: Block[]};
export type Props = {backgroundColor: string; accentColor: string; elementColor: string; textColor: string; direction: 'rtl' | 'ltr'; motif?: string; scenes: Scene[]};

export const getDurationInFrames = (p: Props, fps = 30) => Math.max(1, p.scenes.reduce((a, s) => a + Math.round(s.seconds * fps), 0));

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const ramp = (f: number, a: number, b: number) => interpolate(f, [a, b], [0, 1], clamp);
const mix = (c: string, pct: number, other = 'transparent') => `color-mix(in srgb, ${c} ${pct}%, ${other})`;

type Theme = {accent: string; element: string; text: string};

const card = (t: Theme): React.CSSProperties => ({
  width: 920, boxSizing: 'border-box', padding: '38px 44px', borderRadius: 44,
  background: `radial-gradient(circle at 100% 100%, ${mix(t.accent, 34)}, transparent 55%), ${mix(t.element, 92)}`,
  border: `2px solid ${mix(t.accent, 24)}`, boxShadow: `0 40px 90px #0009, inset 0 1px 0 ${mix(t.text, 12)}`,
});
const pill = (t: Theme, solid: boolean): React.CSSProperties => ({
  padding: '18px 46px', borderRadius: 99, fontSize: 40, fontWeight: 800,
  background: solid ? t.accent : mix(t.element, 90), border: `2px solid ${mix(t.accent, 45)}`,
  boxShadow: solid ? `0 0 46px ${mix(t.accent, 55)}` : 'none',
});

const Title: React.FC<{t: Theme; title: string; side?: React.ReactNode}> = ({t, title, side}) => (
  <div style={{display: 'flex', alignItems: 'center', gap: 24, fontSize: 46, fontWeight: 800}}>
    <span style={{width: 62, height: 62, borderRadius: 18, background: mix(t.accent, 25), display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
      <span style={{width: 24, height: 24, borderRadius: 7, border: `5px solid ${t.accent}`}} />
    </span>
    <span style={{flex: 1}}>{title}</span>{side}
  </div>
);

const Spark: React.FC<{v: number[]; color: string; p: number}> = ({v, color, p}) => {
  const lo = Math.min(...v), span = Math.max(...v) - lo || 1;
  return <svg width={170} height={56} viewBox="0 0 170 56">
    <polyline fill="none" stroke={color} strokeWidth={5} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p}
      points={v.map((x, i) => `${(i * 170) / Math.max(1, v.length - 1)},${50 - ((x - lo) / span) * 44}`).join(' ')} />
  </svg>;
};

const View: React.FC<{b: Block; t: Theme; f: number; dur: number; rtl: boolean}> = ({b, t, f, dur, rtl}) => {
  const {fps} = useVideoConfig();
  const pop = (d: number) => spring({frame: f - d, fps, config: {damping: 15, stiffness: 140}});
  const at = (i: number, n: number) => 8 + (i * dur * 0.55) / Math.max(1, n);
  const rise = (q: number): React.CSSProperties => ({opacity: Math.min(1, q), transform: `translateY(${(1 - q) * 40}px)`});
  const sx = rtl ? -1 : 1;

  switch (b.type) {
    case 'header':
      return <div style={card(t)}><Title t={t} title={b.title} side={<span style={{fontSize: 80, color: f > dur * 0.6 ? t.accent : t.text}}>{b.value}</span>} /></div>;
    case 'checklist':
      return <div style={card(t)}><Title t={t} title={b.title} />
        {b.items.map((s, i) => { const d = at(i, b.items.length), q = pop(d + 6);
          return <div key={i} style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 34, fontSize: 42, ...rise(pop(4 + i * 2))}}>
            <span>{s}</span>
            <span style={{width: 58, height: 58, borderRadius: 29, background: q > 0.05 ? t.accent : 'transparent', border: `3px solid ${mix(t.accent, 50)}`, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${1 + Math.sin(Math.min(1, q) * Math.PI) * 0.25})`}}>
              <span style={{opacity: Math.min(1, q)}}>✓</span></span>
          </div>; })}
      </div>;
    case 'table':
      return <div style={card(t)}><Title t={t} title={b.title} side={b.tag ? <span style={{...pill(t, true), fontSize: 30, padding: '8px 26px'}}>{b.tag}</span> : null} />
        {b.rows.map((r, i) => {
          const focusOn = !!b.focus?.length && f > dur * 0.55, hit = !!b.focus?.includes(i);
          return <div key={i} style={{display: 'flex', alignItems: 'center', gap: 24, marginTop: 20, padding: '14px 18px', borderRadius: 24, ...rise(pop(6 + i * 4)),
            border: `3px solid ${focusOn && hit ? t.accent : 'transparent'}`, boxShadow: focusOn && hit ? `0 0 36px ${mix(t.accent, 45)}` : 'none',
            filter: focusOn && !hit ? 'blur(2px) opacity(0.3)' : 'none'}}>
            <div style={{flex: 1}}><div style={{fontSize: 40, fontWeight: 700}}>{r.label}</div>{r.sub && <div style={{fontSize: 28, opacity: 0.55}}>{r.sub}</div>}</div>
            {r.spark && <Spark v={r.spark} color={t.accent} p={ramp(f, 12 + i * 4, 34 + i * 4)} />}
            {r.value && <div style={{fontSize: 38, fontWeight: 700, minWidth: 180, textAlign: 'end'}}>{r.value}</div>}
          </div>; })}
      </div>;
    case 'strike':
      return <div style={card(t)}><Title t={t} title={b.title} />
        {b.items.map((s, i) => { const crossed = i < b.items.length - 1, q = ramp(f, at(i, b.items.length) + 10, at(i, b.items.length) + 20);
          return <div key={i} style={{marginTop: 34, fontSize: 44, ...rise(pop(4 + i * 4))}}>
            <span style={{position: 'relative', opacity: crossed ? 1 - q * 0.4 : 1}}>{s}
              {crossed && <span style={{position: 'absolute', top: '52%', insetInlineStart: 0, width: `${q * 100}%`, height: 6, background: t.accent}} />}</span>
          </div>; })}
      </div>;
    case 'toasts':
      return <div style={{display: 'flex', flexDirection: 'column', gap: 22}}>
        {b.items.map((s, i) => { const q = pop(at(i, b.items.length));
          return <div key={i} style={{...card(t), padding: '26px 40px', display: 'flex', alignItems: 'center', gap: 24, fontSize: 40, opacity: Math.min(1, q), transform: `translateY(${(q - 1) * 220}px)`}}>
            <span style={{width: 26, height: 26, borderRadius: 13, background: t.accent, boxShadow: `0 0 24px ${t.accent}`}} />{s}</div>; })}
      </div>;
    case 'steps': {
      const n = Math.max(2, Math.min(4, b.count)), tidy = ramp(f, dur * 0.3, dur * 0.5);
      return <div style={{width: 920, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 150}}>
        <div style={{position: 'relative', width: 760, height: 420}}>
          <svg viewBox="0 0 760 420" width={760} height={420} style={{position: 'absolute', opacity: 1 - tidy, transform: `scale(${1 - tidy * 0.6}, ${1 - tidy})`}}>
            {Array.from({length: 7}, (_, i) => <path key={i} fill="none" stroke={mix(t.text, 40)} strokeWidth={4} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - ramp(f, i, i + 16)}
              d={`M${random(`a${i}`) * 300} ${random(`b${i}`) * 420}C${random(`c${i}`) * 760} ${random(`d${i}`) * 420} ${random(`e${i}`) * 760} ${random(`g${i}`) * 420} ${460 + random(`h${i}`) * 300} ${random(`j${i}`) * 420}`} />)}
          </svg>
          <div style={{position: 'absolute', top: 207, insetInlineStart: 60, width: 640 * tidy, height: 7, background: t.accent}} />
          {Array.from({length: n}, (_, i) => <div key={i} style={{position: 'absolute', top: 150, [rtl ? 'right' : 'left']: (640 * i) / (n - 1), width: 120, height: 120, borderRadius: 60, background: t.accent, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 52, fontWeight: 800, boxShadow: `0 0 40px ${mix(t.accent, 60)}`, transform: `scale(${pop(dur * 0.4 + i * 5)})`}}>{(i + 1).toLocaleString(rtl ? 'fa-IR' : 'en-US')}</div>)}
        </div>
        {b.caption && <div style={{fontSize: 68, fontWeight: 800, ...rise(pop(dur * 0.6))}}>{b.caption}</div>}
      </div>;
    }
    case 'fan':
      return <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 60}}>
        {b.title && <div style={{fontSize: 38, fontWeight: 800, color: t.accent, letterSpacing: rtl ? 0 : 6}}>{b.title}</div>}
        <div style={{display: 'flex', gap: 24, perspective: 1400}}>
          {b.items.slice(0, 3).map((s, i) => { const q = pop(6 + i * 12);
            return <div key={i} style={{...card(t), width: 290, height: 440, padding: 34, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', opacity: Math.min(1, q),
              transform: `translate(${(1 - q) * -260 * sx}px, ${i === 1 ? -36 : 0}px) rotateY(${(1 - q) * 60 + (i - 1) * -9}deg) rotate(${(i - 1) * 5}deg)`}}>
              <div style={{fontSize: 96, fontWeight: 900, color: t.accent}}>{(i + 1).toLocaleString(rtl ? 'fa-IR' : 'en-US', {minimumIntegerDigits: 2})}</div>
              <div style={{fontSize: 40, fontWeight: 800}}>{s}</div>
            </div>; })}
        </div>
      </div>;
    case 'tabs':
      return <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 80}}>
        <div style={{display: 'flex', gap: 22}}>{b.items.map((s, i) => <div key={i} style={{...pill(t, i === b.active), ...rise(pop(i * 3))}}>{i < b.active ? '✓ ' : ''}{s}</div>)}</div>
        <div style={{width: 300, height: 300, borderRadius: 72, background: `linear-gradient(145deg, ${t.accent}, ${mix(t.accent, 55, t.element)})`, boxShadow: `0 40px 120px ${mix(t.accent, 60)}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 150, fontWeight: 900, transform: `scale(${pop(5)}) rotate(${(1 - pop(5)) * -20}deg)`}}>{(b.active + 1).toLocaleString(rtl ? 'fa-IR' : 'en-US')}</div>
        {b.days && <div style={{display: 'flex', gap: 18}}>{b.days.map((d, i) => { const on = i === Math.min(b.days!.length - 1, Math.floor(ramp(f, 10, dur * 0.7) * 3));
          return <div key={i} style={{...card(t), width: 165, padding: '26px 0', textAlign: 'center', background: on ? t.accent : mix(t.element, 90), ...rise(pop(10 + i * 3))}}>
            <div style={{fontSize: 30, opacity: 0.7}}>{d.top}</div><div style={{fontSize: 60, fontWeight: 900}}>{d.bottom}</div></div>; })}</div>}
      </div>;
    case 'dial': {
      const a = ramp(f, 4, dur * 0.8) * 300;
      return <div style={{position: 'relative', width: 820, height: 820, borderRadius: 410, border: `3px solid ${mix(t.accent, 45)}`, background: mix(t.element, 85), boxShadow: `0 0 90px ${mix(t.accent, 30)}`, transform: `scale(${0.7 + 0.3 * pop(0)})`}}>
        <div style={{position: 'absolute', inset: 40, borderRadius: 999, background: `conic-gradient(${mix(t.accent, 45)} ${a}deg, transparent 0)`}} />
        <svg viewBox="-410 -410 820 820" style={{position: 'absolute', inset: 0}}>
          {Array.from({length: 12}, (_, i) => <line key={i} x1={0} y1={-350} x2={0} y2={-305} stroke={t.text} strokeWidth={8} transform={`rotate(${i * 30})`} />)}
          <line x1={0} y1={0} x2={0} y2={-290} stroke={t.text} strokeWidth={14} strokeLinecap="round" transform={`rotate(${a})`} />
          <circle r={22} fill={t.accent} />
        </svg>
        <div style={{position: 'absolute', top: 470, width: '100%', textAlign: 'center'}}><div style={{fontSize: 150, fontWeight: 900, lineHeight: 1.1}}>{b.value}</div><div style={{fontSize: 36, color: t.accent}}>{b.caption}</div></div>
      </div>;
    }
    case 'chart': {
      const lo = Math.min(...b.values), span = Math.max(...b.values) - lo || 1, p = ramp(f, 4, dur * 0.7);
      const step = 820 / b.values.length, y = (v: number) => 420 - ((v - lo) / span) * 360;
      return <div style={card(t)}>{b.title && <Title t={t} title={b.title} />}
        <svg viewBox="0 0 832 460" width="100%" style={{marginTop: 24, direction: 'ltr'}}>
          {b.values.map((v, i) => { const prev = b.values[i - 1] ?? v, up = v >= prev, x = 6 + i * step;
            return i / b.values.length <= p && <g key={i} fill={up ? t.accent : mix(t.text, 70)}>
              <rect x={x + step * 0.42} y={Math.min(y(v), y(prev)) - 18} width={3} height={Math.abs(y(v) - y(prev)) + 36} />
              <rect x={x + step * 0.15} y={Math.min(y(v), y(prev))} width={step * 0.6} height={Math.max(10, Math.abs(y(v) - y(prev)))} rx={3} /></g>; })}
          {b.level !== undefined && <line x1={0} x2={832 * ramp(f, dur * 0.6, dur * 0.8)} y1={y(b.level)} y2={y(b.level)} stroke={t.accent} strokeWidth={4} strokeDasharray="16 12" />}
          {p < 1 && <rect x={p * 826} y={0} width={6} height={460} fill={t.text} style={{filter: `drop-shadow(0 0 18px ${t.accent})`}} />}
        </svg>
      </div>;
    }
    case 'button': {
      const c = ramp(f, dur * 0.4, dur * 0.7), hit = f - Math.round(dur * 0.72), press = hit >= 0 && hit < 9 ? Math.sin((hit / 9) * Math.PI) : 0;
      return <div style={{...card(t), height: 640, position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 40}}>
        {b.note && <div style={{fontSize: 40, opacity: 0.6}}>{b.note}</div>}
        <div style={{...pill(t, false), transform: `scale(${1 - press * 0.08})`, boxShadow: hit >= 0 ? `0 0 60px ${t.accent}` : 'none'}}>{b.text}</div>
        <svg width={64} height={80} viewBox="0 0 26 38" style={{position: 'absolute', left: 820 - 360 * c, top: 580 - 190 * c}}>
          <path d="M0 0V32L8 25L14 38L21 35L15 23H26Z" fill={t.text} stroke={t.element} strokeWidth={2} /></svg>
      </div>;
    }
    case 'cta': {
      const n = Math.ceil(ramp(f, 8, dur * 0.45) * b.text.length), grow = pop(0);
      return <div style={{...pill(t, false), fontSize: 68, minWidth: 440, textAlign: 'center', padding: '34px 80px', border: `4px solid ${t.accent}`, boxShadow: `0 0 ${50 + Math.sin(f / 6) * 20}px ${mix(t.accent, 70)}`, transform: `scale(${0.6 + 0.4 * grow})`}}>{b.text.slice(0, n) || '\u00a0'}</div>;
    }
  }
};

const SceneView: React.FC<{s: Scene; t: Theme; f: number; dur: number; rtl: boolean; last: boolean}> = ({s, t, f, dur, rtl, last}) => {
  const {fps} = useVideoConfig();
  const tr = s.transition ?? 'drop';
  const inn = spring({frame: f, fps, config: {damping: 18, stiffness: 120}});
  const out = last ? 0 : ramp(f, dur - 8, dur);
  const whip = tr === 'whip' ? 1 - ramp(f, 0, 8) : 0;
  const rtlSign = rtl ? -1 : 1;
  return <AbsoluteFill>
    {s.image && <Img src={s.image} style={{position: 'absolute', bottom: 0, width: '100%', maxHeight: 1100, objectFit: 'contain', opacity: (1 - out) * ramp(f, 0, 12), transform: `scale(${1 + 0.05 * (f / dur)})`}} />}
    <AbsoluteFill style={{alignItems: 'center', justifyContent: s.image ? 'flex-start' : 'center', paddingTop: s.image ? 220 : 0, gap: 36, perspective: 1800,
      opacity: Math.min(1, ramp(f, 0, 7)) * (1 - out), filter: `blur(${out * 18 + whip * 26}px)`,
      transform: `translate(${whip * 500 * rtlSign}px, ${out * 260 + (tr === 'drop' ? (1 - inn) * 90 : 0)}px) scale(${1 + 0.035 * (f / dur) - out * 0.08}, ${1 - whip * 0.3})`}}>
      {s.chip && <div style={pill(t, true)}>{s.chip}</div>}
      <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 34, transform: `rotateY(${Math.sin(f / 38) * 4 + (1 - inn) * 12}deg) rotateX(${Math.cos(f / 46) * 2.5}deg)`}}>
        {s.blocks.map((b, i) => <View key={i} b={b} t={t} f={f - i * 4} dur={dur} rtl={rtl} />)}
      </div>
      {s.footer && <div style={{...pill(t, false), opacity: ramp(f, dur * 0.55, dur * 0.65)}}>{s.footer}</div>}
    </AbsoluteFill>
    {tr === 'scan' && f < 18 && <div style={{position: 'absolute', top: 0, bottom: 0, left: ramp(f, 0, 18) * 1080, width: 8, background: t.accent, boxShadow: `0 0 90px 40px ${mix(t.accent, 55)}`}} />}
    {tr === 'ripple' && f < 24 && <AbsoluteFill style={{opacity: 1 - f / 24, backgroundImage: `radial-gradient(${t.accent} 3px, transparent 4px)`, backgroundSize: '26px 26px',
      WebkitMaskImage: `radial-gradient(circle at 50% 50%, transparent ${f * 55 - 130}px, #000 ${f * 55}px, transparent ${f * 55 + 150}px)`}} />}
    {s.alertColor && <AbsoluteFill style={{opacity: ramp(f, dur * 0.55, dur * 0.65) * (1 - out)}}>
      <AbsoluteFill style={{boxShadow: `inset 0 0 260px 80px ${s.alertColor}`}} />
      {Array.from({length: 7}, (_, i) => <div key={i} style={{position: 'absolute', left: 0, right: 0, top: random(`y${i}-${Math.floor(f / 3)}`) * 1920, height: 4 + random(`h${i}-${Math.floor(f / 3)}`) * 30, background: mix(s.alertColor!, 45)}} />)}
    </AbsoluteFill>}
  </AbsoluteFill>;
};

export const NightCardsTemplate: React.FC<Props> = (p) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t: Theme = {accent: p.accentColor, element: p.elementColor, text: p.textColor};
  const rtl = p.direction === 'rtl';
  let i = 0, start = 0;
  while (i < p.scenes.length - 1 && frame >= start + Math.round(p.scenes[i].seconds * fps)) start += Math.round(p.scenes[i++].seconds * fps);
  const s = p.scenes[i];
  return <AbsoluteFill style={{background: p.backgroundColor, color: p.textColor, direction: p.direction, fontFamily: "'Estedad Variable', sans-serif", overflow: 'hidden'}}>
    <AbsoluteFill style={{background: `radial-gradient(circle at ${82 + Math.sin(frame / 70) * 6}% ${16 + Math.cos(frame / 90) * 4}%, ${mix(p.accentColor, 34)}, transparent 48%), radial-gradient(circle at 8% 88%, ${mix(p.accentColor, 16)}, transparent 40%)`}} />
    {p.motif && <svg viewBox="0 0 400 400" style={{position: 'absolute', width: 1300, height: 1300, left: -110, top: 340, opacity: 0.07, filter: 'blur(3px)', transform: `rotate(${Math.sin(frame / 80) * 6}deg)`}}>
      <path d={p.motif} fill="none" stroke={p.accentColor} strokeWidth={5} /></svg>}
    {s && <SceneView key={i} s={s} t={t} f={frame - start} dur={Math.round(s.seconds * fps)} rtl={rtl} last={i === p.scenes.length - 1} />}
  </AbsoluteFill>;
};

export const emptyProps: Props = {backgroundColor: '', accentColor: '', elementColor: '', textColor: '', direction: 'rtl', scenes: []};

/*
 * PhoneFocusTemplate (Remotion, 1080x1920, 30 fps). Style only; all content comes from props.
 * LOOK: calm premium product demo. Near-black background with large soft accent light in the top-left and
 * bottom-right corners. A slim floating phone in the upper area, one short centred sentence below it.
 * MOTION: word-by-word soft fade with accent gradient on the last word; typed search; rows slide in; a touch dot travels and taps; chosen row lifts while others dim; bottom sheet rises; button
 * changes state; ends with the mark popping in, then name, pill button and note.
 * AGENT: derive every text and icon from the scenario. Draw each icon yourself as a simple filled SVG
 * path in a 24x24 box that fits the topic (never ask for images).
 * INPUTS: backgroundColor, accentColor, elementColor, textColor, direction, scenes[]
 *   {seconds, caption, big?, screen?}  screen (kept between scenes until a new one is given):
 *   {title, query, rows: {title, sub, icon}[], focus?: number, sheet?: {title, sub, icon, button, done}}
 *   or end scene: {seconds, caption:'', end:{mark, name, button, note}}
 * Length = getDurationInFrames(props). No audio.
 */
import React from 'react';
import {AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import '@fontsource/vazirmatn/400.css';
import '@fontsource/vazirmatn/900.css';

export type Row = {title: string; sub: string; icon: string};
export type Screen = {title: string; query: string; rows: Row[]; focus?: number; sheet?: Row & {button: string; done: string}};
export type Scene = {seconds: number; caption: string; big?: boolean; screen?: Screen; end?: {mark: string; name: string; button: string; note: string}};
export type Props = {backgroundColor: string; accentColor: string; elementColor: string; textColor: string; direction: 'rtl' | 'ltr'; scenes: Scene[]; glowStrength?: number /* 0..1, lower on light backgrounds */};
export const getDurationInFrames = (p: Props, fps = 30) => Math.max(1, p.scenes.reduce((a, s) => a + Math.round(s.seconds * fps), 0));

const ramp = (f: number, a: number, b: number) => interpolate(f, [a, b], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
const mix = (c: string, n: number) => `color-mix(in srgb, ${c} ${n}%, transparent)`;

export const PhoneFocusTemplate: React.FC<Props> = p => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const {accentColor: a, elementColor: el, textColor: tx} = p;
  let i = 0, start = 0;
  while (i < p.scenes.length - 1 && frame >= start + Math.round(p.scenes[i].seconds * fps)) start += Math.round(p.scenes[i++].seconds * fps);
  const s = p.scenes[i];
  if (!s) return <AbsoluteFill style={{background: p.backgroundColor}} />;
  const f = frame - start, dur = Math.max(10, Math.round(s.seconds * fps));
  let j = i; while (j > 0 && !p.scenes[j].screen) j--;
  const sc = p.scenes[j].screen;
  const fresh = j === i;                       // screen introduced in this scene
  const pop = (d: number) => spring({frame: f - d, fps, config: {damping: 16}});
  const firstScreen = j === 0 && fresh;
  const focus = sc?.focus;
  const focusP = focus === undefined ? 0 : fresh ? ramp(f, 8, 20) : 1;
  const sheetP = sc?.sheet ? (fresh ? spring({frame: f - 6, fps, config: {damping: 18}}) : 1) : 0;
  const tapAt = dur * 0.6, done = !!sc?.sheet && (!fresh || f > tapAt);
  const icon = (d: string, size: number, lit: boolean) => (
    <span style={{width: size, height: size, borderRadius: size * 0.26, background: lit ? a : mix(a, 45), display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0}}>
      <svg viewBox="0 0 24 24" width={size * 0.6} height={size * 0.6}><path d={d} fill="#fff" /></svg></span>);
  const row = (r: Row, lit: boolean) => <>{icon(r.icon, 76, lit)}<div style={{textAlign: 'start'}}>
    <div style={{fontSize: 30, fontWeight: 900}}>{r.title}</div><div style={{fontSize: 23, opacity: 0.55}}>{r.sub}</div></div></>;
  const words = s.caption.split(' ');
  // touch dot: drifts across rows, or moves to the sheet button and presses
  const tx0 = sc?.sheet ? 280 : 420 - ramp(f, 0, dur) * 230;
  const ty0 = sc?.sheet ? 1040 - 40 * ramp(f, 10, tapAt) : 330 + ramp(f, 0, dur) * 420;
  const press = sc?.sheet && f > tapAt - 4 && f < tapAt + 5 ? 0.75 : 1;
  return (
    <AbsoluteFill style={{background: p.backgroundColor, color: tx, direction: p.direction, fontFamily: 'Vazirmatn', textAlign: 'center'}}>
      <AbsoluteFill style={{opacity: p.glowStrength ?? 1, background: `radial-gradient(circle at ${Math.sin(frame / 60) * 8}% 12%, ${a}, transparent 48%), radial-gradient(circle at ${100 - Math.sin(frame / 50) * 8}% 88%, ${a}, transparent 52%)`}} />
      {!s.end && sc && <div style={{position: 'absolute', top: 190, left: 220, width: 640, height: 1180, borderRadius: 80, border: `3px solid ${mix(tx, 18)}`,
        background: mix(el, 85), overflow: 'hidden', boxShadow: '0 50px 120px #0009',
        opacity: firstScreen ? ramp(f, 0, 10) : 1, transform: `translateY(${(firstScreen ? (1 - pop(0)) * 120 : 0) + Math.sin(frame / 40) * 8}px)`}}>
        <div style={{width: 180, height: 44, borderRadius: 30, background: '#000', margin: '22px auto 30px'}} />
        <div style={{padding: '0 40px'}}>
          <div style={{fontSize: 46, fontWeight: 900, textAlign: 'start'}}>{sc.title}</div>
          <div style={{margin: '20px 0 30px', padding: '18px 28px', borderRadius: 24, background: mix(tx, 10), fontSize: 28, textAlign: 'start'}}>
            ⌕ {firstScreen ? sc.query.slice(0, Math.floor(ramp(f, 4, 26) * sc.query.length)) : sc.query}</div>
          {sc.rows.map((r, k) => { const q = firstScreen ? pop(28 + k * 5) : 1, lit = k === focus;
            return <div key={k} style={{display: 'flex', alignItems: 'center', gap: 22, marginBottom: 18, padding: 18, borderRadius: 26,
              background: mix(tx, 6), border: `3px solid ${lit ? mix(a, focusP * 100) : 'transparent'}`,
              opacity: Math.min(1, q) * (focus !== undefined && !lit ? 1 - focusP * 0.65 : 1),
              transform: `translateY(${(1 - q) * 50}px) scale(${lit ? 1 + focusP * 0.04 : 1})`}}>{row(r, lit || focus === undefined)}</div>; })}
        </div>
        {sc.sheet && <div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: 570, padding: 44, boxSizing: 'border-box', borderRadius: '56px 56px 0 0',
          background: el, borderTop: `2px solid ${mix(tx, 18)}`, transform: `translateY(${(1 - sheetP) * 100}%)`}}>
          <div style={{display: 'flex', alignItems: 'center', gap: 24, marginBottom: 190}}>{row(sc.sheet, true)}</div>
          <div style={{padding: 26, borderRadius: 30, background: a, color: '#fff', fontSize: 32, fontWeight: 900}}>{done ? `✓ ${sc.sheet.done}` : sc.sheet.button}</div>
        </div>}
        <div style={{position: 'absolute', left: tx0, top: ty0, width: 62, height: 62, borderRadius: 31, background: mix(tx, 35), border: `3px solid ${mix(tx, 70)}`, transform: `scale(${press})`}} />
      </div>}
      {!s.end && <div style={{position: 'absolute', top: 1470, left: 60, right: 60, display: 'flex', flexWrap: 'wrap', justifyContent: 'center', columnGap: 18,
        fontSize: s.big ? 130 : 66, fontWeight: 900, opacity: 1 - ramp(f, dur - 6, dur)}}>
        {words.map((w, k) => { const q = ramp(f, 2 + k * 5, 10 + k * 5), last = k === words.length - 1;
          return <span key={k} style={{opacity: q, filter: `blur(${(1 - q) * 8}px)`, color: last ? `color-mix(in srgb, ${a} 50%, ${tx})` : tx}}>{w}</span>; })}
      </div>}
      {s.end && <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', gap: 46}}>
        <div style={{display: 'flex', alignItems: 'center', gap: 30}}>
          <svg viewBox="0 0 24 24" width={150} height={150} style={{transform: `scale(${pop(0)}) rotate(${(1 - pop(0)) * -90}deg)`}}><path d={s.end.mark} fill={a} /></svg>
          <span style={{fontSize: 110, fontWeight: 900, opacity: ramp(f, 10, 20)}}>{s.end.name}</span></div>
        <div style={{padding: '22px 56px', borderRadius: 99, background: tx, color: a, fontSize: 40, fontWeight: 900, transform: `scale(${pop(18)})`}}>{s.end.button}</div>
        <div style={{fontSize: 40, opacity: ramp(f, 24, 34)}}>{s.end.note}</div>
      </AbsoluteFill>}
    </AbsoluteFill>
  );
};

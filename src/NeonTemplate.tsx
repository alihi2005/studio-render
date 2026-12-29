import React from 'react';
import {AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig, random} from 'remotion';
import '@fontsource/vazirmatn/400.css';
import '@fontsource/vazirmatn/900.css';

export type Panel =
  | {type: 'list'; items: string[]}
  | {type: 'input'; text: string}
  | {type: 'bars' | 'line'; values: number[]}
  | {type: 'ticks'; items: string[]; stamp?: string};
export type Scene = {
  seconds: number; line1: string; line2: string; panel?: Panel; caption?: string;
  image?: string;            // image url or staticFile()
  moodColor?: string;        // temporary hue for warning / save / CTA scenes
  motif?: string;            // SVG path (400x400 box) taken from the scenario subject
  impact?: boolean;
};
export type Props = {
  backgroundColor: string; accentColor: string; elementColor: string; textColor: string;
  direction: 'rtl' | 'ltr'; scenes: Scene[];
  backgroundImage?: string;  // optional css gradient over backgroundColor
  vignette?: string;         // edge shade, use 'transparent' on light backgrounds
};

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const ramp = (f: number, a: number, b: number) => interpolate(f, [a, b], [0, 1], clamp);
const N = (n: number) => Array.from({length: n}, (_, i) => i);
const glow = (c: string, s = 30) => `0 0 ${s}px ${c}, 0 0 ${s * 2.5}px ${c}66`;

// Headline: neon outline first, then fills from the reading side
const Title: React.FC<{t: string; size: number; color: string; bg: string; line: string; p: number; rtl: boolean; neon?: boolean}> =
  ({t, size, color, bg, line, p, rtl, neon}) => (
  <div style={{position: 'relative', fontSize: size, fontWeight: 900, lineHeight: 1.4}}>
    <span style={{WebkitTextStroke: `5px ${line}`, color: line, opacity: 0.7}}>{t}</span>
    <span style={{position: 'absolute', inset: 0, color: bg}}>{t}</span>
    <span style={{position: 'absolute', inset: 0, color, textShadow: neon ? glow(color, 24) : 'none',
      clipPath: `inset(-40% ${rtl ? -10 : 110 - p * 120}% -40% ${rtl ? 110 - p * 120 : -10}%)`}}>{t}</span>
  </div>
);

const PanelView: React.FC<{panel: Panel; accent: string; text: string; f: number; dur: number}> = ({panel, accent, text, f, dur}) => {
  const step = (n: number) => Math.max(3, (dur * 0.5) / Math.max(n, 1));
  if (panel.type === 'input') {
    const n = Math.floor(ramp(f, 8, dur * 0.7) * panel.text.length);
    return <div style={{fontSize: 48, minHeight: 200, textAlign: 'start'}}>{panel.text.slice(0, n)}
      <span style={{color: accent, opacity: f % 16 < 8 ? 1 : 0}}>|</span></div>;
  }
  if (panel.type === 'bars' || panel.type === 'line') {
    const max = Math.max(1, ...panel.values), v = panel.values, p = ramp(f, 8, dur * 0.7);
    return <svg viewBox="0 0 800 400" width="100%" style={{filter: `drop-shadow(0 0 14px ${accent})`}}>
      {panel.type === 'bars'
        ? v.map((x, i) => <rect key={i} x={i * 800 / v.length + 8} y={390 - x / max * 370 * p}
            width={800 / v.length - 16} height={x / max * 370 * p} rx={12} fill={accent} />)
        : <polyline points={v.map((x, i) => `${20 + i * 760 / Math.max(1, v.length - 1)},${380 - x / max * 350}`).join(' ')}
            fill="none" stroke={accent} strokeWidth={10} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} />}
    </svg>;
  }
  const items = panel.items, d = step(items.length);
  return <div style={{display: 'flex', flexDirection: 'column', gap: 26, textAlign: 'start'}}>
    {items.map((t, i) => { const p = ramp(f, 8 + i * d, 14 + i * d);
      return <div key={i} style={{fontSize: 46, display: 'flex', gap: 24, opacity: p, transform: `translateY(${(1 - p) * 50}px)`}}>
        <span style={{color: accent, textShadow: glow(accent, 12)}}>{panel.type === 'ticks' ? '✓' : i + 1}</span>
        <span style={{color: text}}>{t}</span></div>; })}
    {panel.type === 'ticks' && panel.stamp && f > 10 + items.length * d && (
      <div style={{alignSelf: 'flex-end', fontSize: 64, fontWeight: 900, color: accent, border: `8px solid ${accent}`,
        borderRadius: 20, padding: '0 36px', boxShadow: glow(accent, 18),
        transform: `rotate(-10deg) scale(${interpolate(f - 10 - items.length * d, [0, 6], [2.4, 1], clamp)})`}}>{panel.stamp}</div>)}
  </div>;
};

export const NeonTemplate: React.FC<Props> = props => {
  const frame = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();
  const {backgroundColor: bg, elementColor, textColor, direction, scenes} = props;
  const rtl = direction === 'rtl';
  let idx = 0, start = 0;
  while (idx < scenes.length - 1 && frame >= start + Math.round(scenes[idx].seconds * fps)) start += Math.round(scenes[idx++].seconds * fps);
  const sc = scenes[idx];
  if (!sc) return <AbsoluteFill style={{background: bg}} />;
  const dur = Math.round(sc.seconds * fps), f = frame - start;
  const accent = sc.moodColor ?? props.accentColor;
  const last = idx === scenes.length - 1;
  const enter = idx ? 1 - ramp(f, 0, 7) : 0;
  const exit = last ? ramp(frame, durationInFrames - 8, durationInFrames - 1) : ramp(f, dur - 6, dur);
  const zoom = spring({frame: f, fps, config: {damping: 13}});
  const words = sc.caption?.split(' ') ?? [];
  return (
    <AbsoluteFill style={{backgroundColor: bg, direction, fontFamily: 'Vazirmatn', color: textColor, textAlign: 'center', overflow: 'hidden'}}>
      {props.backgroundImage && <AbsoluteFill style={{background: props.backgroundImage}} />}
      <AbsoluteFill style={{background: `radial-gradient(circle at 50% 42%, ${accent}38, transparent 62%)`}} />
      <AbsoluteFill style={{boxShadow: `inset 0 0 320px 90px ${props.vignette ?? '#000C'}`}} />
      {sc.motif && <svg viewBox="0 0 1080 1920" style={{position: 'absolute', opacity: 0.08}}>
        {N(6).map(i => <path key={i} d={sc.motif} fill="none" stroke={accent} strokeWidth={6}
          transform={`translate(${(i % 2) * 620 + 20} ${i * 310 + Math.sin(frame / 40 + i) * 40}) rotate(${Math.sin(frame / 60 + i) * 8} 200 200)`} />)}
      </svg>}
      <div style={{position: 'absolute', top: 120, left: 90, right: 90, display: 'flex', gap: 16}}>
        {scenes.map((_, i) => <div key={i} style={{flex: 1, height: 12, borderRadius: 8,
          background: i <= idx ? accent : `color-mix(in srgb, ${textColor} 12%, transparent)`, boxShadow: i === idx ? glow(accent, 14) : 'none'}} />)}
      </div>
      {sc.impact && f < 24 && <>
        <AbsoluteFill style={{background: accent, opacity: interpolate(f, [0, 6], [0.5, 0], clamp)}} />
        <svg viewBox="0 0 1080 1920" style={{position: 'absolute', opacity: 1 - f / 24}}>
          {[0, 1].map(i => <circle key={i} cx={540} cy={800} r={f * 36 + i * 130} fill="none" stroke={accent} strokeWidth={8} />)}
          {N(40).map(i => { const a = random(`a${i}`) * 6.28, r = f * (10 + random(`r${i}`) * 34);
            return <circle key={i} cx={540 + Math.cos(a) * r} cy={800 + Math.sin(a) * r} r={4 + random(`s${i}`) * 9} fill={accent} />; })}
        </svg></>}
      <div style={{position: 'absolute', top: 220, bottom: 220, left: 80, right: 80, display: 'flex', flexDirection: 'column',
        justifyContent: 'center', alignItems: 'center', gap: 36, opacity: 1 - exit * 0.8,
        filter: `blur(${(enter + exit) * 24}px)`,
        transform: `scale(${(sc.impact ? 1.5 - 0.5 * zoom : 0.9 + 0.1 * zoom)}, ${1 + (enter + exit) * 0.22})`}}>
        <Title t={sc.line1} size={84} color={textColor} bg={bg} line={accent} p={ramp(f, 2, 12)} rtl={rtl} />
        <Title t={sc.line2} size={130} color={accent} bg={bg} line={accent} p={ramp(f, 9, 21)} rtl={rtl} neon />
        {sc.image && <img src={sc.image} style={{maxWidth: '100%', maxHeight: 520, borderRadius: 36}} />}
        {sc.panel && <div style={{width: '100%', boxSizing: 'border-box', padding: 46, borderRadius: 40, background: elementColor,
          border: `3px solid ${accent}88`, boxShadow: `0 0 50px ${accent}44`}}>
          <PanelView panel={sc.panel} accent={accent} text={textColor} f={f} dur={dur} /></div>}
        {words.length > 0 && <div style={{fontSize: 42, display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 14, opacity: 0.85}}>
          {words.map((w, i) => <span key={i} style={{opacity: ramp(f, 14 + i * 4, 18 + i * 4)}}>{w}</span>)}</div>}
      </div>
    </AbsoluteFill>
  );
};

// Empty placeholders only: replace with scenario data through inputProps
export const emptyProps: Props = {
  backgroundColor: '#05100C', accentColor: '#2EE88F', elementColor: '#0F1A17', textColor: '#F4F7F5', direction: 'rtl',
  scenes: [
    {seconds: 2.5, line1: '[سطر اول]', line2: '[سطر کلیدی]', caption: '[زیرنویس کوتاه]', impact: true},
    {seconds: 2.5, line1: '[سطر اول]', line2: '[سطر کلیدی]', panel: {type: 'ticks', items: ['[مورد ۱]', '[مورد ۲]', '[مورد ۳]'], stamp: '[مهر]'}},
  ],
};


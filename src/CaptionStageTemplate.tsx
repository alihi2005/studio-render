/*
 * CaptionStageTemplate (Remotion, 1080x1920, 30 fps). Style only; all content comes from props.
 * INPUTS: backgroundColor, accentColor, elementColor, textColor, direction, handle?, scenes[]
 * scene: {seconds, caption, visual?}
 *   caption: revealed word by word. *word* = accent color, ~word~ = struck through (one word per marker pair;
 *            mark each word separately)
 *   visual:  {type:'object', parts[], wave?, label?}   the hero: a glossy pseudo-3D object or mascot
 * HERO ART DIRECTION (agent: design it yourself from the scenario topic, never ask for an image)
 *   One friendly, rounded, toy-like object that stands for the scene (any subject). Build it from 4 to 10
 *   parts in a 600x600 box, back to front. Materials: 'body' (glossy shell, bodyColor), 'screen' (dark
 *   glass face or panel, screenColor), 'glow' (emissive details such as eyes or lights, glowColor).
 *   Big simple forms, large corner radius, symmetrical, small glow accents, no flat line art, no text.
 *            {type:'list', items[], cross?}           rows slide in, optionally struck with a cross
 *            {type:'lines', title?, lines[], frames?} code/script card, optional film strip
 *            {type:'meter', value, title?}            percentage card with filling bar
 *            {type:'chat', preview, message, done?}   preview card, typed request, bubble, check
 *            {type:'cta', word, comment, button}      big word and comment box
 * Total length = getDurationInFrames(props). Audio is not included.
 */
import React from 'react';
import {AbsoluteFill, Img, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import '@fontsource/vazirmatn/400.css';
import '@fontsource/vazirmatn/900.css';

export type Part = {material: 'body' | 'screen' | 'glow'} & (
  | {shape: 'ellipse'; cx: number; cy: number; rx: number; ry: number}
  | {shape: 'rect'; x: number; y: number; w: number; h: number; r: number}
  | {shape: 'path'; d: string});
export type Visual =
  | {type: 'object'; parts: Part[]; wave?: boolean; label?: string}
  | {type: 'list'; items: string[]; cross?: boolean}
  | {type: 'lines'; title?: string; lines: string[]; frames?: boolean}
  | {type: 'meter'; value: number; title?: string}
  | {type: 'chat'; preview: string; message: string; done?: boolean}
  | {type: 'cta'; word: string; comment: string; button: string};
export type Scene = {seconds: number; caption: string; visual?: Visual};
export type Props = {backgroundColor: string; accentColor: string; elementColor: string; textColor: string;
  direction: 'rtl' | 'ltr'; bodyColor: string; screenColor: string; glowColor: string; handle?: string; scenes: Scene[]};

export const getDurationInFrames = (p: Props, fps = 30) =>
  Math.max(1, p.scenes.reduce((a, s) => a + Math.round(s.seconds * fps), 0));

const ramp = (f: number, a: number, b: number) =>
  interpolate(f, [a, b], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
const N = (n: number) => Array.from({length: n}, (_, i) => i);

// Shared glossy-toy material: base color, shading toward the bottom edge, top-left highlight, soft shadow
const Hero: React.FC<{parts: Part[]; p: Props; f: number}> = ({parts, p, f}) => {
  const color = {body: p.bodyColor, screen: p.screenColor, glow: p.glowColor};
  const el = (q: Part, props: React.SVGProps<any>) =>
    q.shape === 'ellipse' ? <ellipse cx={q.cx} cy={q.cy} rx={q.rx} ry={q.ry} {...props} />
    : q.shape === 'rect' ? <rect x={q.x} y={q.y} width={q.w} height={q.h} rx={q.r} {...props} />
    : <path d={q.d} {...props} />;
  return (
    <svg viewBox="0 0 600 600" width={600} height={600} style={{overflow: 'visible'}}>
      <defs>
        <radialGradient id="shade" cx="0.38" cy="0.28" r="0.8">
          <stop offset="0" stopColor="#fff" stopOpacity="0.75" /><stop offset="0.35" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.65" stopColor="#000" stopOpacity="0.04" /><stop offset="1" stopColor="#000" stopOpacity="0.45" />
        </radialGradient>
      </defs>
      <ellipse cx={300} cy={610} rx={170 - Math.sin(f / 14) * 20} ry={22} fill="#000" opacity={0.4} style={{filter: 'blur(14px)'}} />
      <g transform={`translate(0 ${Math.sin(f / 14) * 16}) rotate(${Math.sin(f / 33) * 2} 300 300)`}>
        {parts.map((q, i) => <g key={i} style={{filter: q.material === 'glow'
          ? `drop-shadow(0 0 16px ${p.glowColor})` : 'drop-shadow(0 14px 18px #0007)'}}>
          {el(q, {fill: color[q.material]})}
          {q.material !== 'glow' && el(q, {fill: 'url(#shade)', opacity: q.material === 'screen' ? 0.45 : 1})}
        </g>)}
      </g>
    </svg>
  );
};

const Stage: React.FC<{v: Visual; p: Props; f: number; dur: number}> = ({v, p, f, dur}) => {
  const {fps} = useVideoConfig();
  const {accentColor: a, elementColor: el} = p;
  const pop = (d: number) => spring({frame: f - d, fps, config: {damping: 14}});
  const card: React.CSSProperties = {width: 820, boxSizing: 'border-box', padding: 44, borderRadius: 36, background: el,
    border: `2px solid color-mix(in srgb, ${p.textColor} 9%, transparent)`, boxShadow: '0 40px 90px #0008', textAlign: 'start'};
  const enter = (d: number): React.CSSProperties => ({opacity: Math.min(1, pop(d)), transform: `translateY(${(1 - pop(d)) * 60}px)`});
  const round = (s: number, c: string): React.CSSProperties => ({width: s, height: s, borderRadius: s, background: c, flexShrink: 0,
    display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff'});

  switch (v.type) {
    case 'object':
      return <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 50}}>
        <div style={{transform: `scale(${pop(0)})`}}><Hero parts={v.parts} p={p} f={f} /></div>
        {v.wave && <div style={{display: 'flex', alignItems: 'flex-end', gap: 10, height: 110}}>
          {N(26).map(i => <div key={i} style={{width: 16, borderRadius: 8, background: a, height: 22 + Math.abs(Math.sin(f / 4 + i * 1.7)) * 88}} />)}</div>}
        {v.label && <div style={{...card, width: 'auto', padding: '24px 44px', fontSize: 36, ...enter(12)}}>{v.label}</div>}
      </div>;
    case 'list':
      return <div style={{display: 'flex', flexDirection: 'column', gap: 26}}>
        {v.items.map((s, i) => { const q = ramp(f, 16 + i * 10, 24 + i * 10);
          return <div key={i} style={{...card, padding: '32px 44px', fontSize: 46, display: 'flex', justifyContent: 'space-between', alignItems: 'center', ...enter(i * 7)}}>
            <span style={{position: 'relative', opacity: v.cross ? 1 - q * 0.5 : 1}}>{s}
              {v.cross && <span style={{position: 'absolute', top: '55%', insetInlineStart: 0, height: 5, width: `${q * 100}%`, background: a}} />}</span>
            {v.cross && <span style={{...round(58, '#E5484D'), transform: `scale(${q})`}}>✕</span>}
          </div>; })}
      </div>;
    case 'lines':
      return <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 40}}>
        <div style={{...card, minHeight: 360, ...enter(0)}}>
          {v.title && <div style={{fontSize: 30, opacity: 0.55, marginBottom: 24}}>● {v.title}</div>}
          {v.lines.map((s, i) => <div key={i} style={{fontSize: 36, marginTop: 18, opacity: ramp(f, 8 + i * 8, 14 + i * 8)}}>
            <span style={{color: a, marginInlineEnd: 20}}>{i + 1}</span>{s}</div>)}
        </div>
        {v.frames && <div style={{display: 'flex', gap: 16, ...enter(20)}}>{N(7).map(i => <div key={i} style={{width: 100, height: 160, borderRadius: 16,
          background: el, border: `4px solid ${i === Math.floor(f / 4) % 7 ? a : 'transparent'}`}}>
          <div style={{height: 8, margin: 20, width: 30 + (i * 17) % 34, background: a}} /></div>)}</div>}
      </div>;
    case 'meter': {
      const n = Math.round(ramp(f, 6, dur * 0.7) * v.value);
      return <div style={{...card, ...enter(0)}}>
        {v.title && <div style={{fontSize: 32, opacity: 0.55}}>● {v.title}</div>}
        <div style={{fontSize: 150, fontWeight: 900}}>{n.toLocaleString(p.direction === 'rtl' ? 'fa-IR' : 'en-US')}٪</div>
        <div style={{height: 20, borderRadius: 10, background: `color-mix(in srgb, ${p.textColor} 12%, transparent)`}}><div style={{height: 20, borderRadius: 10, width: `${n}%`, background: a}} /></div>
      </div>;
    }
    case 'chat': {
      const typed = v.message.slice(0, Math.floor(ramp(f, 6, dur * 0.4) * v.message.length));
      const sent = f > dur * 0.48, changed = f > dur * 0.65;
      return <div style={{width: 820, display: 'flex', flexDirection: 'column', gap: 34}}>
        <div style={{...card, position: 'relative', textAlign: 'center', fontSize: 120, fontWeight: 900, padding: '90px 30px', color: changed ? a : p.textColor, ...enter(0)}}>
          {v.preview}
          {v.done && changed && <span style={{...round(90, '#2FBF71'), position: 'absolute', insetInlineEnd: -20, bottom: -30, fontSize: 48, transform: `scale(${pop(dur * 0.65)})`}}>✓</span>}
        </div>
        <div style={{alignSelf: 'flex-end', background: a, color: '#fff', borderRadius: 30, padding: '22px 36px', fontSize: 36, visibility: sent ? 'visible' : 'hidden', ...enter(dur * 0.48)}}>{v.message}</div>
        <div style={{...card, borderRadius: 60, padding: 20, display: 'flex', alignItems: 'center', gap: 20, fontSize: 38}}>
          <span style={{flex: 1, paddingInline: 24}}>{sent ? '' : typed}<span style={{color: a, opacity: f % 16 < 8 ? 1 : 0}}>|</span></span>
          <span style={{...round(80, a), fontSize: 44}}>↑</span>
        </div>
      </div>;
    }
    case 'cta':
      return <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 50}}>
        <div style={{fontSize: 180, fontWeight: 900, color: a, transform: `scale(${pop(4) * (1 + Math.sin(f / 9) * 0.03)})`}}>{v.word}</div>
        <div style={{...card, borderRadius: 60, padding: 24, display: 'flex', alignItems: 'center', gap: 24, fontSize: 40, ...enter(10)}}>
          <span style={round(72, a)} />
          <span style={{flex: 1}}>{v.comment.slice(0, Math.floor(ramp(f, 16, dur * 0.6) * v.comment.length))}</span>
          <span style={{color: a, fontWeight: 900}}>{v.button}</span>
        </div>
      </div>;
  }
};

export const CaptionStageTemplate: React.FC<Props> = p => {
  const frame = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();
  let i = 0, start = 0;
  while (i < p.scenes.length - 1 && frame >= start + Math.round(p.scenes[i].seconds * fps)) start += Math.round(p.scenes[i++].seconds * fps);
  const s = p.scenes[i];
  if (!s) return <AbsoluteFill style={{background: p.backgroundColor}} />;
  const f = frame - start, dur = Math.max(10, Math.round(s.seconds * fps));
  const out = i === p.scenes.length - 1 ? 0 : ramp(f, dur - 6, dur);
  const words = s.caption.split(' ');
  const gap = Math.min(6, (dur * 0.5) / words.length);
  return (
    <AbsoluteFill style={{background: p.backgroundColor, color: p.textColor, direction: p.direction, fontFamily: 'Vazirmatn', textAlign: 'center'}}>
      <AbsoluteFill style={{opacity: 0.22 + Math.sin(frame / 30) * 0.04, background: `radial-gradient(ellipse 60% 34% at 50% 55%, ${p.accentColor}, transparent)`}} />
      {p.handle && <div style={{position: 'absolute', top: 110, width: '100%', fontSize: 28, letterSpacing: p.direction === 'ltr' ? 8 : 0, opacity: 0.4}}>{p.handle}</div>}
      <AbsoluteFill style={{opacity: 1 - out, filter: `blur(${out * 20}px)`, transform: `scale(${1 + 0.03 * (f / dur)})`}}>
        <div style={{position: 'absolute', top: 250, left: 80, right: 80, fontSize: 74, fontWeight: 900, lineHeight: 1.45,
          display: 'flex', flexWrap: 'wrap', justifyContent: 'center', columnGap: 20}}>
          {words.map((w, k) => { const q = ramp(f, k * gap, k * gap + 6);
            const hi = w.includes('*'), strike = w.includes('~');
            return <span key={k} style={{position: 'relative', opacity: q, filter: `blur(${(1 - q) * 14}px)`, transform: `translateY(${(1 - q) * 24}px)`, color: hi ? p.accentColor : p.textColor}}>
              {w.replace(/[*~]/g, '')}
              {strike && <span style={{position: 'absolute', top: '55%', insetInlineStart: 0, height: 8, width: `${ramp(f, k * gap + 8, k * gap + 16) * 100}%`, background: p.accentColor}} />}
            </span>; })}
        </div>
        <div style={{position: 'absolute', top: 640, bottom: 280, left: 0, right: 0, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
          {s.visual && <Stage key={i} v={s.visual} p={p} f={f} dur={dur} />}
        </div>
      </AbsoluteFill>
      <div style={{position: 'absolute', bottom: 210, left: 80, right: 80, height: 6, background: `color-mix(in srgb, ${p.textColor} 10%, transparent)`, borderRadius: 3}}>
        <div style={{height: 6, borderRadius: 3, background: p.accentColor, width: `${(frame / Math.max(1, durationInFrames - 1)) * 100}%`}} />
      </div>
    </AbsoluteFill>
  );
};

/*
 * LiquidGlassTemplate: refractive glass shapes that merge, split and float. 1080x1920, 30 fps (Remotion).
 * Style only. All content, colors and timing come from input props.
 *
 * INPUTS THE AGENT MUST PROVIDE (colors are 6-digit hex)
 *   backgroundColor  page color        accentColor   soft color fields, active states
 *   elementColor     glass tint        textColor     all text (must contrast with the background)
 *   direction        "rtl" | "ltr"
 *   motif            SVG path inside a 400x400 box, chosen to fit the topic (faded, refracted by the glass)
 *   scenes[]         { seconds, chip?, caption?, panel }
 *     chip (max 20 chars) small label in the top corner; caption (max 40) line above the glass
 *     panel is one of:
 *       {type:"orb", image?}                         a single floating droplet
 *       {type:"actions", items[2-3], active?}        round buttons; items are 1-3 char symbols
 *       {type:"headline", word}                      huge word (max 12) read through a travelling lens
 *       {type:"media", title, subtitle?, image?}     solid player card with progress and equalizer
 *       {type:"tiles", items[2-6]:{title,sub?,on?}}  control tiles splitting out of one blob
 *       {type:"tabs", items[3-4], active}            tab bar, selection stretches to the active tab
 *       {type:"chart", title, subtitle?, values[3-7], labels?}
 *       {type:"search", query, results[1-3]}
 *       {type:"notifications", items[1-3]:{title,body?}}
 *       {type:"rows", items[3-6], active}            stacked glass rows, one glowing
 *       {type:"question", title, text?, choices[2]}  card with two buttons
 *       {type:"button", text}
 *
 * Total length = sum of scene seconds (getDurationInFrames).
 *
 * EMPTY EXAMPLE
 * {"backgroundColor":"","accentColor":"","elementColor":"","textColor":"","direction":"rtl","motif":"",
 *  "scenes":[{"seconds":0,"caption":"","panel":{"type":"headline","word":""}}]}
 *
 * RENDERING: needs WebGL2 (use --gl=swangle on a server without a GPU).
 * NOT REPRODUCED: sound and beat sync (no audio analysis), the original font (Estedad is used),
 * and the reference's icons and album art. Sizes and timings are estimated from extracted frames.
 */
import React, {useEffect, useLayoutEffect, useRef, useState} from 'react';
import {AbsoluteFill, Img, continueRender, delayRender, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import '@fontsource-variable/estedad';

export type Panel =
  | {type: 'orb'; image?: string}
  | {type: 'actions'; items: string[]; active?: number}
  | {type: 'headline'; word: string}
  | {type: 'media'; title: string; subtitle?: string; image?: string}
  | {type: 'tiles'; items: {title: string; sub?: string; on?: boolean}[]}
  | {type: 'tabs'; items: string[]; active: number}
  | {type: 'chart'; title: string; subtitle?: string; values: number[]; labels?: string[]}
  | {type: 'search'; query: string; results: string[]}
  | {type: 'notifications'; items: {title: string; body?: string}[]}
  | {type: 'rows'; items: string[]; active: number}
  | {type: 'question'; title: string; text?: string; choices: [string, string]}
  | {type: 'button'; text: string};
export type Scene = {seconds: number; chip?: string; caption?: string; panel: Panel};
export type Props = {backgroundColor2?: string; backgroundColor: string; accentColor: string; elementColor: string; textColor: string; direction: 'rtl' | 'ltr'; motif?: string; scenes: Scene[]};

export const getDurationInFrames = (p: Props, fps = 30) => Math.max(1, p.scenes.reduce((a, s) => a + Math.round(s.seconds * fps), 0));

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const ramp = (f: number, a: number, b: number) => interpolate(f, [a, b], [0, 1], clamp);
const mix = (c: string, pct: number) => `color-mix(in srgb, ${c} ${pct}%, transparent)`;
const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2) || '0', 16) / 255);
const N = 9;
const CY = 1060;

type Box = [x: number, y: number, w: number, h: number, radius: number, solid: number];

// where the glass pieces sit for each panel (mirrored for rtl by the caller's ordering)
const layout = (p: Panel, rtl: boolean): Box[] => {
  const col = (i: number, n: number, gap: number) => 540 + (i - (n - 1) / 2) * gap * (rtl ? -1 : 1);
  const stack = (n: number, w: number, h: number, gap: number): Box[] =>
    Array.from({length: n}, (_, i) => [540, CY + (i - (n - 1) / 2) * (h + gap), w, h, Math.min(h / 2, 70), 0]);
  switch (p.type) {
    case 'orb': return [[540, CY, 420, 420, 210, 0]];
    case 'actions': return p.items.slice(0, 3).map((_, i, a) => [col(i, a.length, 270), CY, 220, 220, 110, 0]);
    case 'headline': return [[540, CY, 330, 250, 125, 0]];
    case 'media': return [[540, CY, 900, 600, 90, 1]];
    case 'tiles': return p.items.slice(0, 6).map((_, i, a) => {
      const cols = a.length > 4 ? 3 : 2, rows = Math.ceil(a.length / cols);
      return [col(i % cols, cols, 315), CY + (Math.floor(i / cols) - (rows - 1) / 2) * 345, 290, 320, 70, 0];
    });
    case 'tabs': return [[540, CY, 960, 200, 100, 0]];
    case 'chart': return [[540, CY, 920, 820, 80, 0]];
    case 'search': return [[540, CY - 120, 920, 170 + p.results.length * 140, 75, 0]];
    case 'notifications': return stack(Math.min(3, p.items.length), 940, 210, 26);
    case 'rows': return stack(Math.min(6, p.items.length), 940, 140, 26);
    case 'question': return [[540, CY - 120, 920, 480, 80, 0], [col(0, 2, 440), CY + 260, 400, 150, 75, 0], [col(1, 2, 440), CY + 260, 400, 150, 75, 0]];
    case 'button': return [[540, CY, 660, 200, 100, 0]];
  }
};

const VS = `#version 300 es
void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}`;
const FS = `#version 300 es
precision highp float;out vec4 o;
uniform float t,k,wob,frost,mag,sheen;uniform vec4 R[9];uniform vec2 M[9];uniform vec3 BG,BG2,AC,EL,TX;uniform sampler2D T;
float blob(vec2 p,vec2 c,float r){vec2 d=(p-c)/r;return exp(-dot(d,d));}
vec3 scene(vec2 p){
 vec3 c=mix(BG,BG2,smoothstep(300.,1900.,p.y));
 c=mix(c,AC,.55*blob(p,vec2(120.+120.*sin(t*.5),260.+90.*cos(t*.4)),620.));
 c=mix(c,mix(AC,BG,.45),.8*blob(p,vec2(1000.+90.*cos(t*.35),760.+130.*sin(t*.45)),640.));
 c=mix(c,mix(AC,TX,.3),.3*blob(p,vec2(330.+150.*cos(t*.3),1700.),560.));
 float wave=sin(p.x*.0042+t*.7+2.2*sin(p.y*.0016));c=mix(c,EL,.3*smoothstep(.55,1.,sin(p.y*.0085+wave*1.6)));
 vec4 x=texture(T,p/vec2(1080.,1920.));return mix(c,x.rgb,x.a);}
float box(vec2 p,int i){vec4 b=R[i];if(b.z<2.)return 4000.;float r=min(M[i].x,min(b.z,b.w));vec2 q=abs(p-b.xy)-b.zw+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
float smin(float a,float b,float s){float h=clamp(.5+.5*(b-a)/s,0.,1.);return mix(b,a,h)-s*h*(1.-h);}
float sdf(vec2 p){p+=wob*30.*vec2(sin(p.y*.021+t*9.),cos(p.x*.021+t*8.));float d=4000.;for(int i=0;i<9;i++)d=smin(d,box(p,i),k);return d;}
void main(){
 vec2 p=vec2(gl_FragCoord.x,1920.-gl_FragCoord.y);float d=sdf(p);vec3 col=scene(p);
 float sh=max(sdf(p-vec2(0,34)),0.);col*=1.-.2*exp(-sh*sh/3600.)*smoothstep(-1.,2.,d);
 if(d<1.5){
  vec2 e=vec2(3,0);vec2 n=normalize(vec2(sdf(p+e.xy)-sdf(p-e.xy),sdf(p+e.yx)-sdf(p-e.yx))+1e-5);
  float edge=smoothstep(-70.,0.,d);float solid=0.,w=0.;vec2 c=vec2(0);
  for(int i=0;i<9;i++){float a=exp(-clamp(box(p,i),-40.,900.)/20.);w+=a;solid+=a*M[i].y;c+=a*R[i].xy;}
  solid=clamp(solid/max(w,1e-6),0.,1.);c/=max(w,1e-6);
  vec2 q=c+(p-c)*(1.-mag)-n*edge*edge*100.;
  vec3 g=vec3(0);for(int i=0;i<8;i++){float a=float(i)*.785;g+=scene(q+vec2(cos(a),sin(a))*frost);}g/=8.;
  g.r=mix(g.r,scene(q-n*edge*7.).r,edge*.7);g.b=mix(g.b,scene(q+n*edge*7.).b,edge*.7);
  g=mix(g,EL,.17);g=mix(g,TX,solid*.93);
  float l=dot(n,normalize(vec2(-.6,-.8)));float rim=smoothstep(-6.,-1.,d);
  g+=rim*(.22+.7*pow(max(l,0.),2.)+.4*pow(max(-l,0.),3.));
  g+=edge*.16*pow(max(l,0.),3.);
  g+=(1.-solid)*.16*exp(-pow((p.x+p.y*.45-sheen)/70.,2.));
  col=mix(col,g,smoothstep(1.5,-1.,d));}
 o=vec4(col,1);}`;

type GLState = {gl: WebGL2RenderingContext; u: (n: string) => WebGLUniformLocation | null};
const init = (c: HTMLCanvasElement): GLState => {
  const gl = c.getContext('webgl2', {preserveDrawingBuffer: true});
  if (!gl) throw new Error('WebGL2 is required (render with --gl=swangle)');
  const prog = gl.createProgram()!;
  for (const [src, type] of [[VS, gl.VERTEX_SHADER], [FS, gl.FRAGMENT_SHADER]] as const) {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? 'shader');
    gl.attachShader(prog, s);
  }
  gl.linkProgram(prog); gl.useProgram(prog);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  for (const w of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, w, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  return {gl, u: (n) => gl.getUniformLocation(prog, n)};
};

const fit = (s: string, base: number, max: number) => Math.min(base, max / (Math.max(1, s.length) * 0.54));

const Content: React.FC<{p: Panel; boxes: Box[]; drift: [number, number][]; f: number; dur: number; c: Props; rtl: boolean}> = ({p, boxes, drift, f, dur, c, rtl}) => {
  const {fps} = useVideoConfig();
  const pop = (d: number) => spring({frame: f - d, fps, config: {damping: 14, stiffness: 150}});
  const num = (n: number) => Math.round(n).toLocaleString(rtl ? 'fa-IR' : 'en-US');
  const at = (i: number, extra?: React.CSSProperties): React.CSSProperties => {
    const [x, y, w, h] = boxes[i];
    return {position: 'absolute', left: x - w / 2 + drift[i][0], top: y - h / 2 + drift[i][1], width: w, height: h, display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center', boxSizing: 'border-box', ...extra};
  };
  const glow = `0 0 46px ${mix(c.accentColor, 70)}`;

  switch (p.type) {
    case 'orb': return p.image ? <div style={at(0)}><Img src={p.image} style={{width: '70%', height: '70%', objectFit: 'contain'}} /></div> : null;
    case 'headline': return null;
    case 'actions': return <>{boxes.map((_, i) => <div key={i} style={at(i, {fontSize: 80, fontWeight: 800, color: i === p.active && f > dur * 0.45 ? c.accentColor : c.textColor, transform: `scale(${pop(3 + i * 3) * (i === p.active ? 1 + 0.2 * Math.sin(Math.PI * ramp(f, dur * 0.45, dur * 0.65)) : 1)})`})}>{p.items[i]}</div>)}</>;
    case 'media': {
      const g = ramp(f, 8, dur);
      return <div style={at(0, {padding: 56, color: c.backgroundColor, justifyContent: 'space-between', alignItems: 'stretch'})}>
        <div style={{display: 'flex', alignItems: 'center', gap: 34}}>
          <div style={{width: 190, height: 190, borderRadius: 48, overflow: 'hidden', background: `linear-gradient(140deg, ${c.accentColor}, ${mix(c.accentColor, 30)})`, transform: `scale(${pop(4)})`}}>
            {p.image && <Img src={p.image} style={{width: '100%', height: '100%', objectFit: 'cover'}} />}</div>
          <div style={{flex: 1}}><div style={{fontSize: fit(p.title, 58, 440), fontWeight: 800}}>{p.title}</div><div style={{fontSize: 38, opacity: 0.6}}>{p.subtitle}</div></div>
          <div style={{display: 'flex', alignItems: 'center', gap: 8, height: 110}}>{[0, 1, 2, 3, 4].map((i) => <div key={i} style={{width: 11, borderRadius: 6, background: c.accentColor, height: 22 + 80 * Math.abs(Math.sin(f / 4 + i * 1.3))}} />)}</div>
        </div>
        <div style={{height: 14, borderRadius: 7, background: mix(c.backgroundColor, 28)}}><div style={{height: '100%', width: `${18 + 60 * g}%`, borderRadius: 7, background: c.backgroundColor}} /></div>
        <div style={{display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 110, direction: 'ltr', fontSize: 70}}>
          <span style={{transform: 'scaleX(-1)'}}>▶▶</span><span style={{display: 'flex', gap: 22}}><i style={{width: 24, height: 80, borderRadius: 8, background: c.backgroundColor}} /><i style={{width: 24, height: 80, borderRadius: 8, background: c.backgroundColor}} /></span><span>▶▶</span>
        </div>
      </div>;
    }
    case 'tiles': return <>{boxes.map((_, i) => { const it = p.items[i], on = it.on && f > 14 + i * 4;
      return <div key={i} style={at(i, {padding: 34, borderRadius: 70, alignItems: 'flex-start', justifyContent: 'space-between', background: on ? c.accentColor : 'transparent', color: on ? c.backgroundColor : c.textColor, transform: `scale(${on ? 0.96 + 0.04 * pop(14 + i * 4) : 1})`})}>
        <span style={{width: 70, height: 70, borderRadius: 35, border: `9px solid ${on ? c.backgroundColor : c.textColor}`, boxSizing: 'border-box'}} />
        <div><div style={{fontSize: fit(it.title, 44, 220), fontWeight: 800}}>{it.title}</div><div style={{fontSize: 30, opacity: 0.65}}>{it.sub}</div></div>
      </div>; })}</>;
    case 'tabs': {
      const n = p.items.length, cell = 920 / n, go = (damping: number) => spring({frame: f - dur * 0.35, fps, config: {damping, stiffness: 160}}) * p.active;
      const a = go(13), b = go(22);
      return <div style={at(0)}><div style={{position: 'relative', width: 920, height: 160}}>
        <div style={{position: 'absolute', top: 0, height: 160, borderRadius: 80, background: mix(c.accentColor, 26), border: `3px solid ${mix(c.accentColor, 55)}`, width: cell + Math.abs(a - b) * cell, [rtl ? 'right' : 'left']: Math.min(a, b) * cell}} />
        {p.items.map((s, i) => { const near = Math.max(0, 1 - Math.abs(i - a));
          return <div key={i} style={{position: 'absolute', [rtl ? 'right' : 'left']: i * cell, width: cell, height: 160, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: fit(s, 42, cell - 30), fontWeight: 800, color: near > 0.5 ? c.accentColor : c.textColor, transform: `scale(${1 + near * 0.14})`}}>{s}</div>; })}
      </div></div>;
    }
    case 'chart': {
      const max = Math.max(1, ...p.values), top = p.values.indexOf(Math.max(...p.values)), total = p.values.reduce((s, v) => s + v, 0);
      return <div style={at(0, {padding: 60, alignItems: 'stretch', justifyContent: 'space-between'})}>
        <div style={{display: 'flex', justifyContent: 'space-between'}}>
          <div><div style={{fontSize: fit(p.title, 62, 480), fontWeight: 800}}>{p.title}</div><div style={{fontSize: 34, opacity: 0.6}}>{p.subtitle}</div></div>
          <div style={{fontSize: 66, fontWeight: 800}}>{num(total * ramp(f, 6, dur * 0.6))}</div>
        </div>
        <div style={{display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', height: 500}}>
          {p.values.map((v, i) => <div key={i} style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16}}>
            <div style={{width: 66, height: (v / max) * 420 * pop(6 + i * 3), borderRadius: 33, background: i === top && f > dur * 0.55 ? c.accentColor : c.textColor, boxShadow: i === top && f > dur * 0.55 ? glow : 'none'}} />
            <div style={{fontSize: 30, height: 40, opacity: 0.6}}>{p.labels?.[i]}</div></div>)}
        </div>
      </div>;
    }
    case 'search': {
      const n = Math.floor(ramp(f, 6, dur * 0.4) * p.query.length);
      return <div style={at(0, {padding: 24, alignItems: 'stretch', justifyContent: 'flex-start'})}>
        <div style={{height: 130, display: 'flex', alignItems: 'center', gap: 28, padding: '0 34px', fontSize: fit(p.query, 52, 700), fontWeight: 700}}>
          <span style={{width: 42, height: 42, borderRadius: 30, border: `8px solid ${c.textColor}`}} /><span>{p.query.slice(0, n)}<span style={{color: c.accentColor, opacity: f % 16 < 8 ? 1 : 0}}>|</span></span></div>
        {p.results.slice(0, 3).map((r, i) => { const q = pop(dur * 0.42 + i * 4), sel = i === 0 && f > dur * 0.72;
          return <div key={i} style={{height: 130, marginTop: 10, borderRadius: 48, display: 'flex', alignItems: 'center', padding: '0 34px', fontSize: fit(r, 44, 760), fontWeight: 700, background: sel ? c.accentColor : 'transparent', color: sel ? c.backgroundColor : c.textColor, opacity: Math.min(1, q), transform: `translateY(${(1 - q) * 50}px)`}}>{r}</div>; })}
      </div>;
    }
    case 'notifications': return <>{boxes.map((_, i) => { const it = p.items[i], q = pop(4 + i * 9);
      return <div key={i} style={at(i, {flexDirection: 'row', justifyContent: 'flex-start', gap: 30, padding: '0 46px', opacity: Math.min(1, q)})}>
        <span style={{width: 110, height: 110, borderRadius: 34, flexShrink: 0, background: c.accentColor, transform: `scale(${q})`}} />
        <div><div style={{fontSize: fit(it.title, 46, 650), fontWeight: 800}}>{it.title}</div><div style={{fontSize: 34, opacity: 0.65}}>{it.body}</div></div>
      </div>; })}</>;
    case 'rows': return <>{boxes.map((_, i) => { const on = i === Math.floor(p.active * ramp(f, 10, dur * 0.7) + 0.5);
      return <div key={i} style={at(i, {borderRadius: 70, fontSize: fit(p.items[i], 46, 800), fontWeight: 800, color: on ? c.accentColor : c.textColor, border: `4px solid ${on ? c.accentColor : 'transparent'}`, boxShadow: on ? glow : 'none'})}>{p.items[i]}</div>; })}</>;
    case 'question': return <>
      <div style={at(0, {gap: 30, padding: 60, textAlign: 'center'})}><div style={{fontSize: fit(p.title, 80, 780), fontWeight: 900}}>{p.title}</div><div style={{fontSize: 40, opacity: 0.65}}>{p.text}</div></div>
      {p.choices.map((s, i) => <div key={i} style={at(i + 1, {borderRadius: 75, fontSize: fit(s, 46, 330), fontWeight: 800, border: `4px solid ${mix(c.accentColor, 60)}`, transform: `scale(${1 + 0.05 * Math.sin(f / 5 + i * 3)})`})}>{s}</div>)}
    </>;
    case 'button': return <div style={at(0, {fontSize: fit(p.text, 68, 560), fontWeight: 900, transform: `scale(${1 + 0.1 * Math.sin(Math.PI * ramp(f, dur * 0.55, dur * 0.75))})`})}>{p.text}</div>;
  }
};

export const LiquidGlassTemplate: React.FC<Props> = (props) => {
  const {scenes, direction, textColor, accentColor} = props;
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const rtl = direction === 'rtl';
  const canvas = useRef<HTMLCanvasElement>(null);
  const glr = useRef<GLState | null>(null);
  const tex = useRef<HTMLCanvasElement | null>(null);
  const [handle] = useState(() => delayRender('font'));
  const [ready, setReady] = useState(false);
  useEffect(() => {
    document.fonts.load("900 100px 'Estedad Variable'", 'آa').finally(() => setReady(true));
  }, []);

  const starts = scenes.map((_, i) => scenes.slice(0, i).reduce((a, s) => a + Math.round(s.seconds * fps), 0));
  let idx = 0;
  while (idx < scenes.length - 1 && frame >= starts[idx + 1]) idx++;
  const scene = scenes[idx];
  const f = frame - (starts[idx] ?? 0), dur = Math.round((scene?.seconds ?? 1) * fps);
  const all = scenes.map((s) => layout(s.panel, rtl));
  const get = (s: number, j: number): Box => all[s][j] ?? [all[s][0][0], all[s][0][1], 0, 0, 60, all[s][0][5]];

  // each piece has its own spring per scene change, so pieces split and merge like droplets
  const shapes: Box[] = Array.from({length: scene ? N : 0}, (_, j) => {
    const v = [...get(0, j)] as Box;
    const born = spring({frame: frame - j * 2, fps, config: {damping: 13}});
    v[2] *= born; v[3] *= born;
    for (let s = 1; s < scenes.length; s++) {
      const d = frame - starts[s] + 4 - j;
      if (d <= 0) continue;
      const a = get(s - 1, j), b = get(s, j);
      for (let m = 0; m < 6; m++) v[m] += (b[m] - a[m]) * spring({frame: d, fps, config: {damping: m < 2 ? 16 : 13, stiffness: m === 3 ? 110 : 150, mass: 0.8}});
    }
    return v;
  });
  const drift: [number, number][] = shapes.map((_, j) => [Math.sin(frame / 23 + j * 2.1) * 7, Math.sin(frame / 17 + j * 1.4) * 13]);
  let bump = 0;
  for (let s = 1; s < scenes.length; s++) {
    const x = (frame - starts[s] + 5) / 22;
    if (x > 0 && x < 1) bump = Math.sin(Math.PI * x);
  }
  const headline = scene?.panel.type === 'headline' ? scene.panel.word : null;
  const lens = headline ? interpolate(f, [8, dur * 0.8], [rtl ? 330 : -330, rtl ? -330 : 330], clamp) * (1 - bump) : 0;

  useLayoutEffect(() => {
    if (!ready || !canvas.current || !scene) return;
    glr.current ??= init(canvas.current);
    const {gl, u} = glr.current;
    tex.current ??= document.createElement('canvas');
    const t = tex.current;
    t.width = 1080; t.height = 1920;
    const x = t.getContext('2d')!;
    if (props.motif) {
      x.save(); x.translate(540, CY); x.rotate(Math.sin(frame / 60) * 0.12); x.scale(2.7, 2.7); x.translate(-200, -200);
      x.globalAlpha = 0.11; x.strokeStyle = accentColor; x.lineWidth = 9; x.stroke(new Path2D(props.motif)); x.restore();
    }
    if (headline) {
      const w = ramp(f, 4, 18), out = ramp(f, dur - 8, dur - 2);
      x.save(); x.beginPath(); x.rect(rtl ? 1080 * (1 - w) : 0, 0, 1080 * w, 1920); x.clip();
      x.globalAlpha = 1 - out; x.direction = direction; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = textColor;
      x.font = `900 ${fit(headline, 270, 940)}px 'Estedad Variable'`;
      x.fillText(headline, 540, CY); x.restore();
    }
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, t);
    const R = shapes.flatMap((s, j) => [s[0] + drift[j][0] + (j === 0 ? lens : 0), s[1] + drift[j][1], Math.max(0, s[2]) / 2, Math.max(0, s[3]) / 2]);
    gl.uniform4fv(u('R'), R);
    gl.uniform2fv(u('M'), shapes.flatMap((s) => [s[4], Math.min(1, Math.max(0, s[5]))]));
    gl.uniform3fv(u('BG'), rgb(props.backgroundColor)); gl.uniform3fv(u('BG2'), rgb(props.backgroundColor2 || props.backgroundColor)); gl.uniform3fv(u('AC'), rgb(accentColor));
    gl.uniform3fv(u('EL'), rgb(props.elementColor)); gl.uniform3fv(u('TX'), rgb(textColor));
    gl.uniform1f(u('t'), frame / fps);
    gl.uniform1f(u('k'), 6 + 110 * bump);
    gl.uniform1f(u('wob'), bump);
    gl.uniform1f(u('frost'), headline ? 1.5 : 16);
    gl.uniform1f(u('mag'), headline ? 0.22 : 0);
    gl.uniform1f(u('sheen'), ramp(f, dur * 0.25, dur * 0.75) * 2600 - 300);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.finish();
    continueRender(handle);
  });

  const inn = idx ? ramp(f, 6, 14) : ramp(f, 3, 12);
  const out = idx < scenes.length - 1 ? ramp(f, dur - 9, dur - 3) : 0;
  const op = inn * (1 - out);
  const target = scene ? all[idx] : [];

  return (
    <AbsoluteFill style={{background: props.backgroundColor, color: textColor, direction, fontFamily: "'Estedad Variable', sans-serif", overflow: 'hidden'}}>
      <canvas ref={canvas} width={1080} height={1920} style={{width: 1080, height: 1920}} />
      {scene && <>
        {scene.chip && <div style={{position: 'absolute', top: 90, insetInlineStart: 70, fontSize: 34, fontWeight: 700, opacity: 0.65 * op}}>{scene.chip}</div>}
        {scene.caption && <div style={{position: 'absolute', top: 230, left: 80, right: 80, textAlign: 'center', fontSize: 74, fontWeight: 800, lineHeight: 1.5}}>
          {scene.caption.split(' ').map((w, i) => { const q = spring({frame: f - 4 - i * 3, fps, config: {damping: 15}});
            return <span key={`${idx}-${i}`} style={{display: 'inline-block', marginInline: 10, opacity: Math.min(1, q) * (1 - out), transform: `translateY(${(1 - q) * 44}px)`, filter: `blur(${Math.max(0, 1 - q) * 12}px)`}}>{w}</span>; })}
        </div>}
        <AbsoluteFill key={idx} style={{opacity: op, filter: `blur(${(1 - op) * 16}px)`, transform: `scale(${0.95 + 0.05 * inn})`, transformOrigin: `540px ${CY}px`}}>
          <Content p={scene.panel} boxes={target} drift={drift} f={f} dur={dur} c={props} rtl={rtl} />
        </AbsoluteFill>
        <div style={{position: 'absolute', bottom: 100, left: 0, right: 0, display: 'flex', justifyContent: 'center', gap: 14}}>
          {scenes.map((_, i) => <span key={i} style={{width: i === idx ? 44 : 14, height: 14, borderRadius: 7, background: textColor, opacity: i === idx ? 0.8 : 0.25}} />)}
        </div>
      </>}
    </AbsoluteFill>
  );
};

export const emptyProps: Props = {backgroundColor: '', accentColor: '', elementColor: '', textColor: '', direction: 'rtl', scenes: []};

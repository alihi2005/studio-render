// ورودی رندر: هر قالب با props همان ویدیو؛ طول از جمع ثانیه‌ی صحنه‌ها
import React from 'react';
import {AbsoluteFill, Composition, registerRoot} from 'remotion';
import {CaptionStageTemplate} from './CaptionStageTemplate';
import {LiquidGlassTemplate} from './LiquidGlassTemplate';
import {NeonTemplate} from './NeonTemplate';
import {NightCardsTemplate} from './NightCardsTemplate';
import {PhoneFocusTemplate} from './PhoneFocusTemplate';

const LIST: [string, React.FC<any>][] = [['nightcards', NightCardsTemplate], ['liquidglass', LiquidGlassTemplate],
  ['captionstage', CaptionStageTemplate], ['neon', NeonTemplate], ['phonefocus', PhoneFocusTemplate]];
// نام مجموعه، کوچک بالای همه‌ی قالب‌ها
const branded = (C: React.FC<any>): React.FC<any> => (props) => <AbsoluteFill><C {...props} />
  {props.brand?.name ? <AbsoluteFill style={{justifyContent: 'flex-start', alignItems: 'center', paddingTop: 44, pointerEvents: 'none'}}>
    <div dir="rtl" style={{background: 'rgba(0,0,0,.45)', color: '#fff', borderRadius: 28, padding: '8px 30px', textAlign: 'center', fontFamily: 'Vazirmatn, Estedad, sans-serif', lineHeight: 1.45}}>
      <div style={{fontSize: 38, fontWeight: 800}}>{props.brand.name}</div>
      {props.brand.sub ? <div style={{fontSize: 24}}>{props.brand.sub}</div> : null}
    </div>
  </AbsoluteFill> : null}
</AbsoluteFill>;
const WRAPPED = LIST.map(([id, C]) => [id, branded(C)] as const);
const frames = (p: any) => Math.max(1, (p.scenes || []).reduce((a: number, s: any) => a + Math.round(s.seconds * 30), 0));

registerRoot(() => <>{WRAPPED.map(([id, C]) => <Composition key={id} id={id} component={C} fps={30} width={1080} height={1920}
  durationInFrames={1} defaultProps={{scenes: []} as any}
  calculateMetadata={({props}) => ({durationInFrames: frames(props)})} />)}</>);

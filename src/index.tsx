// ورودی رندر: هر قالب با props همان ویدیو؛ طول از جمع ثانیه‌ی صحنه‌ها
import React from 'react';
import {Composition, registerRoot} from 'remotion';
import {CaptionStageTemplate} from './CaptionStageTemplate';
import {LiquidGlassTemplate} from './LiquidGlassTemplate';
import {NeonTemplate} from './NeonTemplate';
import {NightCardsTemplate} from './NightCardsTemplate';
import {PhoneFocusTemplate} from './PhoneFocusTemplate';

const LIST: [string, React.FC<any>][] = [['nightcards', NightCardsTemplate], ['liquidglass', LiquidGlassTemplate],
  ['captionstage', CaptionStageTemplate], ['neon', NeonTemplate], ['phonefocus', PhoneFocusTemplate]];
const frames = (p: any) => Math.max(1, (p.scenes || []).reduce((a: number, s: any) => a + Math.round(s.seconds * 30), 0));

registerRoot(() => <>{LIST.map(([id, C]) => <Composition key={id} id={id} component={C} fps={30} width={1080} height={1920}
  durationInFrames={1} defaultProps={{scenes: []} as any}
  calculateMetadata={({props}) => ({durationInFrames: frames(props)})} />)}</>);

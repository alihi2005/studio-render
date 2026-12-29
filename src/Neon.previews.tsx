// 24 previews of NeonTemplate: one music scenario, 6 colors x 4 backgrounds.
import React from 'react';
import {Composition, registerRoot} from 'remotion';
import {NeonTemplate, Props, Scene} from './NeonTemplate';

const COLORS = {orange: ['#FF6A3D', '#FFB38A'], blue: ['#2F6BFF', '#8FD0FF'], violet: ['#7B5CFF', '#C9B8FF'],
  green: ['#12A67A', '#8FE3C4'], pink: ['#E5397F', '#FFA8C9'], gold: ['#C8921E', '#F2D489']};
const BGS = ['white', 'cream', 'dark', 'gradient'] as const;
const note = 'M150 300a45 32 0 1 1 -1 -1M150 300V80L320 50V260M320 260a45 32 0 1 1 -1 -1M150 125L320 95';
const wave = 'M20 200Q60 60 100 200T180 200T260 200T340 200T390 200';

// Shows every panel type, the impact hit, the stamp and the mood color
const scenes: Scene[] = [
  {seconds: 2.6, line1: 'ریتمت', line2: 'بهم می‌ریزه؟', caption: 'تو تنها نیستی', motif: note, impact: true},
  {seconds: 3, line1: 'سه قدم', line2: 'تا نظم', motif: note, panel: {type: 'list', items: ['گرم کردن دست‌ها', 'روشن کردن مترونوم', 'شروع آروم']}},
  {seconds: 3, line1: 'از مربی', line2: 'بپرس', motif: wave, panel: {type: 'input', text: 'یک الگوی ریتم ساده برای تمرین امروز بده'}},
  {seconds: 2.8, line1: 'دقت', line2: 'ضرب‌ها', motif: wave, panel: {type: 'bars', values: [3, 5, 4, 7, 6, 9, 8, 10]}},
  {seconds: 2.8, line1: 'پیشرفت', line2: 'هر هفته', motif: wave, panel: {type: 'line', values: [20, 28, 25, 40, 52, 48, 70, 85]}},
  {seconds: 2.6, line1: 'یادت نره', line2: 'تند نزن', caption: 'اول دقت بعد سرعت', motif: note, moodColor: '#E5484D', impact: true},
  {seconds: 3.2, line1: 'تمرین امروز', line2: 'کامل شد', motif: note, panel: {type: 'ticks', items: ['گرم کردن', 'گام‌ها', 'ریتم'], stamp: 'عالی'}},
  {seconds: 2.6, line1: 'این رو', line2: 'ذخیره کن', caption: 'برای تمرین بعدی', motif: note, impact: true},
];

export const PREVIEWS = BGS.flatMap(bg => Object.entries(COLORS).map(([name, [main, light]]) => {
  const dark = bg === 'dark';
  const props: Props = {
    backgroundColor: bg === 'white' ? '#F6F7F7' : bg === 'cream' ? '#F4EFE6' : dark ? '#12141A' : '#FBFBFD',
    backgroundImage: bg === 'gradient' ? `linear-gradient(165deg, ${light} 0%, #FFFFFF 50%, ${light} 100%)` : undefined,
    vignette: dark ? '#000C' : 'transparent',
    accentColor: main, elementColor: dark ? '#1C1F29' : '#FFFFFF', textColor: dark ? '#F4F5F7' : '#171922',
    direction: 'rtl', scenes,
  };
  return {id: `neon-${name}-${bg}`, props};
}));
const frames = (p: Props) => p.scenes.reduce((a, s) => a + Math.round(s.seconds * 30), 0);

export const Previews = () => <>{PREVIEWS.map(v => <Composition key={v.id} id={v.id} component={NeonTemplate}
  defaultProps={v.props} fps={30} width={1080} height={1920} durationInFrames={frames(v.props)} />)}</>;
registerRoot(Previews);

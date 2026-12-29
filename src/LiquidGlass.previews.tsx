// 24 previews of LiquidGlassTemplate: one music scenario, 6 colors x 4 backgrounds.
// Render with: npx remotion render LiquidGlass.previews.tsx <id> out.mp4 --gl=swangle
import React from 'react';
import {Composition, registerRoot} from 'remotion';
import {LiquidGlassTemplate, getDurationInFrames, Props, Scene} from './LiquidGlassTemplate';

const COLORS = {orange: ['#FF6A3D', '#FFB38A'], blue: ['#2F6BFF', '#8FD0FF'], violet: ['#7B5CFF', '#C9B8FF'],
  green: ['#12A67A', '#8FE3C4'], pink: ['#E5397F', '#FFA8C9'], gold: ['#C8921E', '#F2D489']};
const BGS = ['white', 'cream', 'dark', 'gradient'] as const;
const note = 'M150 300a45 32 0 1 1 -1 -1M150 300V80L320 50V260M320 260a45 32 0 1 1 -1 -1M150 125L320 95';

// Shows every panel type of the template
const scenes: Scene[] = [
  {seconds: 2.2, chip: 'تمرین موسیقی', caption: 'امروز چی تمرین کنیم؟', panel: {type: 'orb'}},
  {seconds: 2.4, caption: 'همه‌چیز از اینه', panel: {type: 'headline', word: 'ریتم'}},
  {seconds: 2.4, caption: 'ابزارهای تمرین', panel: {type: 'actions', items: ['♪', '♫', '♯'], active: 1}},
  {seconds: 2.8, caption: 'قطعه‌ی امروز', panel: {type: 'media', title: 'اتود شماره یک', subtitle: 'تمرین گیتار'}},
  {seconds: 2.8, caption: 'بخش‌های تمرین', panel: {type: 'tiles', items: [{title: 'گام', sub: '۵ دقیقه', on: true}, {title: 'آکورد', sub: '۵ دقیقه'}, {title: 'ریتم', sub: '۳ دقیقه'}, {title: 'قطعه', sub: '۷ دقیقه', on: true}]}},
  {seconds: 2.4, caption: 'سطحت رو انتخاب کن', panel: {type: 'tabs', items: ['مبتدی', 'متوسط', 'حرفه‌ای'], active: 1}},
  {seconds: 2.8, caption: 'پیشرفتت', panel: {type: 'chart', title: 'دقیقه‌ی تمرین', subtitle: 'این هفته', values: [3, 5, 4, 7, 9], labels: ['ش', 'ی', 'د', 'س', 'چ']}},
  {seconds: 2.6, panel: {type: 'search', query: 'آکورد دو ماژور', results: ['شکل انگشت‌ها', 'تمرین تعویض', 'آهنگ نمونه']}},
  {seconds: 2.6, panel: {type: 'notifications', items: [{title: 'وقت تمرینه', body: 'ده دقیقه کافیه'}, {title: 'آفرین', body: 'سه روز پشت سر هم'}]}},
  {seconds: 2.6, caption: 'ترتیب تمرین', panel: {type: 'rows', items: ['گرم کردن', 'گام‌ها', 'ریتم', 'قطعه'], active: 2}},
  {seconds: 2.6, panel: {type: 'question', title: 'آماده‌ای؟', text: 'تمرین رو شروع کنیم', choices: ['شروع', 'بعداً']}},
  {seconds: 2.4, caption: 'برای تمرین بعدی', panel: {type: 'button', text: 'ذخیره‌اش کن'}},
];

export const PREVIEWS = BGS.flatMap(bg => Object.entries(COLORS).map(([name, [main, light]]) => {
  const dark = bg === 'dark';
  const props: Props = {
    backgroundColor: bg === 'white' ? '#F6F7F7' : bg === 'cream' ? '#F4EFE6' : dark ? '#12141A' : '#FBFBFD',
    backgroundColor2: bg === 'gradient' ? light : undefined,
    accentColor: main, elementColor: dark ? '#2A2E3A' : '#FFFFFF', textColor: dark ? '#F4F5F7' : '#171922',
    direction: 'rtl', motif: note, scenes,
  };
  return {id: `liquidglass-${name}-${bg}`, props};
}));

export const Previews = () => <>{PREVIEWS.map(v => <Composition key={v.id} id={v.id} component={LiquidGlassTemplate}
  defaultProps={v.props} fps={30} width={1080} height={1920} durationInFrames={getDurationInFrames(v.props)} />)}</>;
registerRoot(Previews);

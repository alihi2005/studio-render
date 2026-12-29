// 24 previews of NightCardsTemplate: one music scenario, 6 colors x 4 backgrounds.
import React from 'react';
import {Composition, registerRoot} from 'remotion';
import {NightCardsTemplate, getDurationInFrames, Props, Scene} from './NightCardsTemplate';

const COLORS = {orange: ['#FF6A3D', '#FFB38A'], blue: ['#2F6BFF', '#8FD0FF'], violet: ['#7B5CFF', '#C9B8FF'],
  green: ['#12A67A', '#8FE3C4'], pink: ['#E5397F', '#FFA8C9'], gold: ['#C8921E', '#F2D489']};
const BGS = ['white', 'cream', 'dark', 'gradient'] as const;
const note = 'M150 300a45 32 0 1 1 -1 -1M150 300V80L320 50V260M320 260a45 32 0 1 1 -1 -1M150 125L320 95';

// Shows every block type and transition of the template
const scenes: Scene[] = [
  {seconds: 2.2, chip: 'تمرین موسیقی', blocks: [{type: 'header', title: 'سرعت امروز', value: '۶۰'},
    {type: 'toasts', items: ['وقت تمرینه', 'مترونوم آماده‌ست']}]},
  {seconds: 2.8, transition: 'whip', blocks: [{type: 'strike', title: 'اشتباه‌های رایج', items: ['تند شروع کردن', 'بدون مترونوم زدن', 'آروم و منظم']}]},
  {seconds: 2.8, transition: 'scan', blocks: [{type: 'checklist', title: 'گرم کردن', items: ['کشش دست‌ها', 'گام دو ماژور', 'تمرین ریتم']}]},
  {seconds: 2.8, transition: 'ripple', blocks: [{type: 'steps', count: 3, caption: 'از آشفتگی تا نظم'}]},
  {seconds: 2.6, blocks: [{type: 'fan', title: 'ارزش نت‌ها', items: ['نت گرد', 'نت سفید', 'نت سیاه']}]},
  {seconds: 2.8, transition: 'whip', blocks: [{type: 'tabs', items: ['ریتم', 'ملودی', 'هارمونی'], active: 1,
    days: ['ش', 'ی', 'د', 'س', 'چ'].map((top, i) => ({top, bottom: (i + 1).toLocaleString('fa-IR')}))}]},
  {seconds: 2.6, transition: 'scan', blocks: [{type: 'dial', value: '۱۵', caption: 'دقیقه تمرین'}]},
  {seconds: 3, blocks: [{type: 'table', title: 'پیشرفت هفته', tag: 'جدید', focus: [1], rows: [
    {label: 'ریتم', value: '۷۰٪', spark: [2, 3, 3, 5, 6]}, {label: 'گام', value: '۸۵٪', spark: [3, 4, 6, 7, 9]}, {label: 'آکورد', value: '۵۵٪', spark: [2, 2, 4, 3, 5]}]}]},
  {seconds: 2.8, transition: 'ripple', blocks: [{type: 'chart', title: 'دقت ضرب‌ها', level: 14, values: [4, 6, 5, 8, 7, 9, 11, 10, 12, 11, 14, 13, 16, 15, 17, 19]}]},
  {seconds: 2.6, blocks: [{type: 'button', text: 'شروع تمرین', note: 'آماده‌ای؟'}]},
  {seconds: 2.4, transition: 'whip', footer: 'برای تمرین بعدی', blocks: [{type: 'cta', text: 'ذخیره‌اش کن'}]},
];

export const PREVIEWS = BGS.flatMap(bg => Object.entries(COLORS).map(([name, [main, light]]) => {
  const dark = bg === 'dark';
  const props: Props = {
    backgroundColor: bg === 'white' ? '#F6F7F7' : bg === 'cream' ? '#F4EFE6' : dark ? '#12141A'
      : `linear-gradient(165deg, ${light} 0%, #FFFFFF 50%, ${light} 100%)`,
    accentColor: main, elementColor: dark ? '#1C1F29' : '#FFFFFF', textColor: dark ? '#F4F5F7' : '#171922',
    direction: 'rtl', motif: note, scenes,
  };
  return {id: `nightcards-${name}-${bg}`, props};
}));

export const Previews = () => <>{PREVIEWS.map(v => <Composition key={v.id} id={v.id} component={NightCardsTemplate}
  defaultProps={v.props} fps={30} width={1080} height={1920} durationInFrames={getDurationInFrames(v.props)} />)}</>;
registerRoot(Previews);

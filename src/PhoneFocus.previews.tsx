// 24 previews of PhoneFocusTemplate: one music scenario, 6 colors x 4 backgrounds.
import React from 'react';
import {Composition, registerRoot} from 'remotion';
import {PhoneFocusTemplate, getDurationInFrames, Props, Scene, Screen} from './PhoneFocusTemplate';

const COLORS = {orange: ['#FF6A3D', '#FFB38A'], blue: ['#2F6BFF', '#8FD0FF'], violet: ['#7B5CFF', '#C9B8FF'],
  green: ['#12A67A', '#8FE3C4'], pink: ['#E5397F', '#FFA8C9'], gold: ['#C8921E', '#F2D489']};
const BGS = ['white', 'cream', 'dark', 'gradient'] as const;
const note = 'M9 3v11.3A3.5 3.5 0 1 0 11 17V7l8-2v7.3A3.5 3.5 0 1 0 21 15V0z';
const play = 'M7 4l13 8-13 8z';
const clock = 'M12 2a10 10 0 1 0 .1 0zM11 6h2v6l4 3-1.2 1.6L11 13z';
const star = 'M12 2l3 7 7 .6-5.3 4.7 1.6 7.2L12 17.8 5.7 21.5l1.6-7.2L2 9.6 9 9z';

const lessons: Screen = {title: 'تمرین‌ها', query: 'تمرین گیتار', rows: [
  {title: 'آکورد', sub: 'پنج دقیقه', icon: note}, {title: 'ریتم', sub: 'ده دقیقه', icon: clock},
  {title: 'گام', sub: 'هفت دقیقه', icon: play}, {title: 'آرپژ', sub: 'پنج دقیقه', icon: star}]};
const songs: Screen = {title: 'قطعه‌ها', query: 'آهنگ آسان', rows: [
  {title: 'لالایی', sub: 'سطح مبتدی', icon: play}, {title: 'والس کوتاه', sub: 'سطح متوسط', icon: note},
  {title: 'اتود یک', sub: 'سطح مبتدی', icon: star}]};

// Shows typing, rows, focus, bottom sheet, tap, big caption and end card
const scenes: Scene[] = [
  {seconds: 3.2, caption: 'از کجا شروع کنم؟', screen: lessons},
  {seconds: 2.4, caption: 'اول از ریتم', screen: {...lessons, focus: 1}},
  {seconds: 2.8, caption: 'فقط ده دقیقه', screen: {...lessons, focus: 1, sheet: {title: 'ریتم', sub: 'ده دقیقه در روز', icon: clock, button: 'شروع تمرین', done: 'ثبت شد'}}},
  {seconds: 2.4, caption: 'حالا یک قطعه', screen: songs},
  {seconds: 2.4, caption: 'همین رو بزن', screen: {...songs, focus: 0}},
  {seconds: 2.8, caption: 'آفرین.', big: true, screen: {...songs, focus: 0, sheet: {title: 'لالایی', sub: 'اولین قطعه‌ی تو', icon: play, button: 'پخش نمونه', done: 'در حال پخش'}}},
  {seconds: 3, caption: '', end: {mark: note, name: 'نت‌آموز', button: 'ثبت‌نام', note: 'جلسه‌ی اول رایگان'}},
];

export const PREVIEWS = BGS.flatMap(bg => Object.entries(COLORS).map(([name, [main, light]]) => {
  const dark = bg === 'dark';
  const props: Props = {
    backgroundColor: bg === 'white' ? '#F6F7F7' : bg === 'cream' ? '#F4EFE6' : dark ? '#12141A'
      : `linear-gradient(165deg, ${light} 0%, #FFFFFF 50%, ${light} 100%)`,
    accentColor: main, elementColor: dark ? '#1C1F29' : '#FFFFFF', textColor: dark ? '#F4F5F7' : '#171922',
    glowStrength: dark ? 0.8 : 0.28, direction: 'rtl', scenes,
  };
  return {id: `phonefocus-${name}-${bg}`, props};
}));

export const Previews = () => <>{PREVIEWS.map(v => <Composition key={v.id} id={v.id} component={PhoneFocusTemplate}
  defaultProps={v.props} fps={30} width={1080} height={1920} durationInFrames={getDurationInFrames(v.props)} />)}</>;
registerRoot(Previews);

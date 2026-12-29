// 24 previews of CaptionStageTemplate: one music scenario, 6 colors x 4 backgrounds.
import React from 'react';
import {Composition, registerRoot} from 'remotion';
import {CaptionStageTemplate, getDurationInFrames, Props, Scene, Part} from './CaptionStageTemplate';

const COLORS = {orange: ['#FF6A3D', '#FFB38A'], blue: ['#2F6BFF', '#8FD0FF'], violet: ['#7B5CFF', '#C9B8FF'],
  green: ['#12A67A', '#8FE3C4'], pink: ['#E5397F', '#FFA8C9'], gold: ['#C8921E', '#F2D489']};
const BGS = ['white', 'cream', 'dark', 'gradient'] as const;

// Hero objects (scenario content), drawn in the template's glossy style
const eyes = (y: number): Part[] => [
  {material: 'glow', shape: 'ellipse', cx: 255, cy: y, rx: 22, ry: 30},
  {material: 'glow', shape: 'ellipse', cx: 345, cy: y, rx: 22, ry: 30}];
const headphones: Part[] = [
  {material: 'body', shape: 'path', d: 'M90 320C90 30 510 30 510 320L455 320C455 110 145 110 145 320Z'},
  {material: 'body', shape: 'rect', x: 140, y: 190, w: 320, h: 300, r: 140},
  {material: 'screen', shape: 'rect', x: 180, y: 250, w: 240, h: 150, r: 70}, ...eyes(320),
  {material: 'body', shape: 'rect', x: 55, y: 260, w: 110, h: 180, r: 52},
  {material: 'body', shape: 'rect', x: 435, y: 260, w: 110, h: 180, r: 52}];
const metronome: Part[] = [
  {material: 'body', shape: 'path', d: 'M230 70Q300 40 370 70L470 500Q475 540 430 540H170Q125 540 130 500Z'},
  {material: 'screen', shape: 'rect', x: 210, y: 270, w: 180, h: 130, r: 55}, ...eyes(335),
  {material: 'glow', shape: 'rect', x: 291, y: 100, w: 18, h: 140, r: 9},
  {material: 'body', shape: 'rect', x: 260, y: 130, w: 80, h: 54, r: 20}];

// Shows every visual type, both caption markers and the voice bars
const scenes: Scene[] = [
  {seconds: 2.6, caption: 'تمرینت *خسته‌کننده* شده؟', visual: {type: 'object', parts: headphones, wave: true}},
  {seconds: 2.8, caption: 'این ~عادت‌ها~ رو *کنار* بذار', visual: {type: 'list', items: ['تند زدن', 'بدون مترونوم', 'پریدن از گام'], cross: true}},
  {seconds: 2.6, caption: 'با *مترونوم* شروع کن', visual: {type: 'object', parts: metronome, label: '۶۰ ضرب در دقیقه'}},
  {seconds: 3, caption: 'برنامه‌ی *امروز* تو', visual: {type: 'lines', title: 'تمرین روزانه', lines: ['گرم کردن', 'گام دو ماژور', 'الگوی ریتم', 'یک قطعه'], frames: true}},
  {seconds: 2.6, caption: 'دقتت *بالاتر* می‌ره', visual: {type: 'meter', value: 85, title: 'دقت ریتم'}},
  {seconds: 3.6, caption: 'هر سؤالی *بپرس*', visual: {type: 'chat', preview: 'آکورد', message: 'آکورد دو ماژور رو نشونم بده', done: true}},
  {seconds: 2.8, caption: 'برای برنامه *کامنت* بذار', visual: {type: 'cta', word: 'ریتم', comment: 'ریتم', button: 'ارسال'}},
];

export const PREVIEWS = BGS.flatMap(bg => Object.entries(COLORS).map(([name, [main, light]]) => {
  const dark = bg === 'dark';
  const props: Props = {
    backgroundColor: bg === 'white' ? '#F6F7F7' : bg === 'cream' ? '#F4EFE6' : dark ? '#12141A'
      : `linear-gradient(165deg, ${light} 0%, #FFFFFF 50%, ${light} 100%)`,
    accentColor: main, elementColor: dark ? '#1C1F29' : '#FFFFFF', textColor: dark ? '#F4F5F7' : '#171922',
    bodyColor: dark ? '#E6EAF2' : '#FFFFFF', screenColor: '#151A2B', glowColor: light,
    direction: 'rtl', handle: '\u200E@music.lesson', scenes,
  };
  return {id: `captionstage-${name}-${bg}`, props};
}));

export const Previews = () => <>{PREVIEWS.map(v => <Composition key={v.id} id={v.id} component={CaptionStageTemplate}
  defaultProps={v.props} fps={30} width={1080} height={1920} durationInFrames={getDurationInFrames(v.props)} />)}</>;
registerRoot(Previews);

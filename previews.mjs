// node previews.mjs <template> <background> : ۶ پیش‌نمایش کوچک (270x480) در out/
import {execFileSync} from 'node:child_process';
const FILES = {nightcards: 'NightCards', liquidglass: 'LiquidGlass', captionstage: 'CaptionStage', neon: 'Neon', phonefocus: 'PhoneFocus'};
const [t, bg] = process.argv.slice(2);
if (!FILES[t] || !['white', 'cream', 'dark', 'gradient'].includes(bg)) throw new Error('unknown template or background');
for (const c of ['orange', 'blue', 'violet', 'green', 'pink', 'gold'])
  execFileSync('npx', ['remotion', 'render', `src/${FILES[t]}.previews.tsx`, `${t}-${c}-${bg}`, `out/${t}_${c}_${bg}.mp4`,
    '--scale=0.25', ...(t === 'liquidglass' ? ['--gl=swangle'] : [])], {stdio: 'inherit'});

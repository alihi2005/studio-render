// node render.mjs job.json out.mp4   |   job = {template, props}
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
const [jobFile, out] = process.argv.slice(2);
const {template, props} = JSON.parse(fs.readFileSync(jobFile, 'utf8'));
const known = ['softwhite', 'nightcards', 'liquidglass', 'captionstage', 'neon', 'phonefocus'];
if (!known.includes(template)) throw new Error('unknown template: ' + template);
fs.writeFileSync('props.json', JSON.stringify(props));
if (template === 'softwhite') execFileSync('python3', ['softwhite/render.py', 'props.json', out], {stdio: 'inherit'});
else execFileSync('npx', ['remotion', 'render', 'src/index.tsx', template, out, '--props=props.json',
  ...(template === 'liquidglass' ? ['--gl=swangle'] : [])], {stdio: 'inherit'});

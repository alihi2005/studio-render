// نشاندن صدای گوینده روی ویدیو (وقتی برنامه روی کلادفلر است)
import fs from 'node:fs'; import { execFileSync } from 'node:child_process';
const { audio } = JSON.parse(fs.readFileSync('job.json', 'utf8')), out = process.argv[2];
if (audio) {
  const files = [];
  for (const [i, c] of audio.clips.entries()) {
    const r = await fetch(c.url); if (!r.ok) throw new Error(`clip ${r.status}`);
    fs.writeFileSync(`clip${i}.mp3`, Buffer.from(await r.arrayBuffer())); files.push(`clip${i}.mp3`);
  }
  const { speed } = audio;
  const f = audio.clips.map((c, i) => { const n = Math.round(c.seconds * 44100);
    return `[${i + 1}:a]aresample=44100,aformat=channel_layouts=mono${speed !== 1 ? `,atempo=${speed},asetpts=N/SR/TB` : ''},adelay=${audio.lead}:all=1,apad=whole_len=${n},atrim=end_sample=${n},asetpts=PTS-STARTPTS[a${i}]`; });
  f.push(files.map((_, i) => `[a${i}]`).join('') + `concat=n=${files.length}:v=0:a=1[a]`);
  fs.renameSync(out, 'silent.mp4');
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', 'silent.mp4', ...files.flatMap(x => ['-i', x]), '-filter_complex', f.join(';'), '-map', '0:v:0', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', out], { stdio: 'inherit' });
}

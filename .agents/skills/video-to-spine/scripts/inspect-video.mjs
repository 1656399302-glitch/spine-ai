// Node 22+, FFmpeg and FFprobe. Read one short, local clip in decoded display order.
import { execFileSync, spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const i = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[i] : (sorted[i - 1] + sorted[i]) / 2;
}
function difference(a, b) {
  let sum = 0;
  for (let i = 0; i < a.length; i++) sum += Math.abs(a[i] - b[i]);
  return sum / a.length;
}
async function measure(source, filter, bytes, count) {
  const reader = spawn(
    'ffmpeg',
    [
      '-v',
      'error',
      '-nostdin',
      '-i',
      source,
      '-map',
      '0:v:0',
      '-vf',
      filter,
      '-fps_mode',
      'passthrough',
      '-pix_fmt',
      'rgb24',
      '-f',
      'rawvideo',
      'pipe:1',
    ],
    { stdio: ['ignore', 'pipe', 'inherit'] },
  );
  const ended = new Promise((resolve, reject) => {
    reader.on('error', reject);
    reader.on('close', resolve);
  });
  const steps = [];
  let first,
    previous,
    frame = Buffer.alloc(bytes),
    used = 0;
  for await (const chunk of reader.stdout) {
    let at = 0;
    while (at < chunk.length) {
      const n = chunk.copy(frame, used, at, at + Math.min(bytes - used, chunk.length - at));
      at += n;
      used += n;
      if (used === bytes) {
        if (previous) steps.push(difference(previous, frame));
        else first = frame;
        previous = frame;
        frame = Buffer.allocUnsafe(bytes);
        used = 0;
      }
    }
  }
  const code = await ended;
  if (code !== 0 || used || steps.length + 1 !== count)
    throw Error('Decoded ' + (steps.length + 1) + ' frames, expected ' + count + ' (ffmpeg exit ' + code + ').');
  const wrap = difference(previous, first),
    typical = median(steps);
  const peak = steps.reduce((best, value, i) => (value > steps[best] ? i : best), 0);
  return {
    wrap,
    median: typical,
    ratio: typical > 0 ? wrap / typical : null,
    before: steps.slice(-4),
    after: steps.slice(0, 4),
    peakInternal: { from: peak, to: peak + 1, delta: steps[peak] },
  };
}
async function main() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: { out: { type: 'string' }, box: { type: 'string' } },
  });
  if (positionals.length !== 1 || !values.out)
    throw Error('Usage: node inspect-video.mjs CLIP --out NEW_DIR [--box x,y,w,h]');
  const source = resolve(positionals[0]),
    out = resolve(values.out);
  execFileSync('ffmpeg', ['-version'], { stdio: 'ignore' });
  const probe = JSON.parse(
    execFileSync(
      'ffprobe',
      [
        '-v',
        'error',
        '-select_streams',
        'v:0',
        '-show_frames',
        '-show_streams',
        '-show_entries',
        'stream=width,height,duration,avg_frame_rate,r_frame_rate,sample_aspect_ratio:stream_side_data=rotation:frame=best_effort_timestamp_time',
        '-of',
        'json',
        source,
      ],
      { encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 },
    ),
  );
  const stream = probe.streams?.[0],
    frames = probe.frames;
  if (!stream || !frames || frames.length < 2) throw Error('Expected at least two decoded video frames.');
  const rotation = stream.side_data_list?.find((d) => d.rotation !== undefined)?.rotation ?? 0;
  if (rotation % 90 !== 0) throw Error('Normalize non-right-angle display rotation before measuring.');
  delete stream.tags;
  delete stream.disposition;
  const [W, H] = rotation % 180 ? [stream.height, stream.width] : [stream.width, stream.height];
  const box =
    values.box === undefined
      ? [0, 0, W, H]
      : values.box.split(',').map((t) => (/^\d+$/.test(t) ? Number(t) : NaN));
  const [x, y, w, h] = box;
  if (box.length !== 4 || box.some((v) => !Number.isSafeInteger(v) || v < 0) || !w || !h || x + w > W || y + h > H)
    throw Error(
      'Invalid box ' + values.box + ' for ' + W + 'x' + H + '. Expected x,y,w,h inside the displayed frame.',
    );
  const scale = Math.min(1, 360 / w, 480 / h),
    width = Math.max(1, Math.round(w * scale)),
    height = Math.max(1, Math.round(h * scale));
  const filter =
    'crop=' + w + ':' + h + ':' + x + ':' + y + ':exact=1,scale=' + width + ':' + height + ',setsar=1';
  const times = frames.map((f) =>
    f.best_effort_timestamp_time === undefined ? null : Number(f.best_effort_timestamp_time),
  );
  const count = times.length,
    cells = Math.min(count, 12),
    cols = Math.min(cells, 4);
  const selected = Array.from({ length: cells }, (_, i) => Math.round((i * (count - 1)) / (cells - 1)));
  const select = selected.map((i) => 'eq(n,' + i + ')').join('+');
  mkdirSync(out);
  execFileSync('ffmpeg', [
    '-v',
    'error',
    '-nostdin',
    '-n',
    '-i',
    source,
    '-map',
    '0:v:0',
    '-vf',
    "select='" + select + "'," + filter + ',tile=' + cols + 'x' + Math.ceil(cells / cols) + ':padding=2',
    '-frames:v',
    '1',
    join(out, 'sheet.png'),
  ]);
  const delta = await measure(source, filter, width * height * 3, count);
  const steps = times.slice(1).map((time, i) => time - times[i]);
  const timing = times.every(Number.isFinite)
    ? {
        min: steps.reduce((m, x) => Math.min(m, x)),
        max: steps.reduce((m, x) => Math.max(m, x)),
        median: median(steps),
      }
    : null;
  const report = {
    stream,
    display: [W, H],
    box,
    analysis: [width, height],
    count,
    frameSpacingSeconds: timing,
    sheet: selected.map((frame) => ({ frame, pts: times[frame] })),
    meanAbsoluteRGB: delta,
  };
  const json = JSON.stringify(report, null, 2) + '\n';
  writeFileSync(join(out, 'report.json'), json, { flag: 'wx' });
  console.log(json);
}
main().catch((error) => {
  console.error('inspect-video: ' + error.message);
  process.exitCode = 1;
});

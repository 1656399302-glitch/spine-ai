import { join } from 'node:path';
import { readFileSync, writeFileSync } from 'node:fs';
import {
  importSpineFile,
  spineModelText,
  writeOutputFiles,
  loadModelFile,
  requireRig,
  renderFrame,
  renderSheet,
  analyzeAnimation,
  formatAnalysis,
  inspectPose,
  encodePNG,
  decodePNG,
  diffImages,
} from '../vendor/rev2d.mjs';
export function diff(left, right, out) {
  const { image, ...metrics } = diffImages(decodePNG(readFileSync(left)), decodePNG(readFileSync(right)));
  writeFileSync(join(out, 'diff.png'), encodePNG(image));
  return metrics;
}
export async function review(file, out, { times, viewBox, points, scale } = {}) {
  const model = join(out, 'pose.r2d.json');
  const { doc, report, notes, files } = await importSpineFile(file, { padding: 0 });
  await writeOutputFiles(out, files, { overwrite: false });
  writeFileSync(model, spineModelText(doc));
  const m = await loadModelFile(model);
  requireRig(m);
  const save = (name, image) => writeFileSync(join(out, name + '.png'), encodePNG(image));
  const options = {
    viewBox,
    scale: scale ?? Math.min(1, 1200 / Math.max(m.model.meta.width, m.model.meta.height)),
    background: '#bcd3dd',
  };
  save('setup', renderFrame(m, options).image);
  save('rig', renderFrame(m, { ...options, overlay: ['mesh', 'bones'] }).image);
  const animations = [];
  for (const [i, a] of m.model.animations.entries()) {
    const r = analyzeAnimation(m, { animation: a.id, fps: 60 });
    save(
      'sheet-' + i,
      renderSheet(m, {
        animation: a.id,
        frames: times ? undefined : 12,
        times,
        columns: 4,
        maxSide: 1700,
        viewBox,
        scale,
        background: '#bcd3dd',
      }),
    );
    writeFileSync(join(out, 'analysis-' + i + '.txt'), formatAnalysis(r));
    const samples = (times ?? [0, a.duration * 0.25, a.duration * 0.5, a.duration * 0.75]).map((time) => {
      const v = inspectPose(m, { animations: [a.id], time, points });
      return { time, bones: v.bones, points: v.points };
    });
    animations.push({ analysis: r, samples });
  }
  const summary = { report, notes, diagnostics: m.diagnostics, animations };
  writeFileSync(join(out, 'review.json'), JSON.stringify(summary, null, 2));
  return {
    animations: animations.map(({ analysis: r }) => ({
      animation: r.animation,
      frames: r.frames,
      seam: r.seam?.ok,
    })),
    diagnostics: m.diagnostics,
    issues: report.issues,
  };
}

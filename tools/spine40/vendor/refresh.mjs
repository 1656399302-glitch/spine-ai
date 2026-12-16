// Build a reproducible, tree-shaken snapshot. No dependency on a sibling checkout at run time.
import { build } from 'esbuild';
import { execFileSync } from 'node:child_process';
import { copyFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
const commit = 'f144581cdf1f12d781379c4df90d262b8c2dfa3d';
if (!process.argv[2]) throw Error('npm run refresh -- /path/to/Rev2D');
const root = resolve(process.argv[2]);
function git(...args) {
  return execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();
}
if (git('rev-parse', 'HEAD') !== commit || git('status', '--porcelain', '--', 'src', 'LICENSE'))
  throw Error('Expected clean Rev2D ' + commit);
const entry = `
export {importSpineFile, spineModelText, writeOutputFiles} from './src/node/interop.ts';
export {loadModelFile} from './src/node/load.ts';
export {requireRig} from './src/api/pose.ts';
export {inspectPose,inspectSeries} from './src/api/inspect.ts';
export {renderFrame} from './src/api/frame.ts';
export {renderSheet} from './src/api/sheet.ts';
export {analyzeAnimation,formatAnalysis} from './src/api/analyze.ts';
export {encodePNG,decodePNG,diffImages} from './src/render/index.ts';
`;
const {
  outputFiles: [file],
} = await build({
  absWorkingDir: root,
  stdin: { contents: entry, resolveDir: root, loader: 'ts' },
  platform: 'node',
  target: 'node22',
  format: 'esm',
  bundle: true,
  packages: 'external',
  banner: {
    js:
      '/* eslint-disable no-duplicate-imports, @typescript-eslint/no-unused-vars -- generated dependency snapshot */\n// Generated from RevStudio/Rev2D at ' +
      commit +
      ' (MIT, see Rev2D-LICENSE). Refresh with vendor/refresh.mjs.',
  },
  write: false,
});
copyFileSync(resolve(root, 'LICENSE'), new URL('./Rev2D-LICENSE', import.meta.url));
writeFileSync(new URL('./rev2d.mjs', import.meta.url), file.contents);

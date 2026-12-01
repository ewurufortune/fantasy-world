import {copyFileSync,mkdirSync} from 'node:fs';
import {createRequire} from 'node:module';
import {dirname,join} from 'node:path';
const require=createRequire(import.meta.url);
const root=dirname(require.resolve('@rive-app/canvas/package.json'));
mkdirSync(new URL('../assets/rive-runtime/',import.meta.url),{recursive:true});
copyFileSync(join(root,'rive.js'),new URL('../assets/rive-runtime/rive-runtime.txt',import.meta.url));
copyFileSync(join(root,'rive.wasm'),new URL('../assets/rive-runtime/rive.wasm',import.meta.url));

copyFileSync(join(root,'rive_fallback.wasm'),new URL('../assets/rive-runtime/rive_fallback.wasm',import.meta.url));

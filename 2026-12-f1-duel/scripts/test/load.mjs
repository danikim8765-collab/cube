// 소스 파일을 한 덩어리로 실행해서 시험에 필요한 이름만 꺼낸다
import fs from 'node:fs'; import vm from 'node:vm'; import path from 'node:path';
const dir = path.join(import.meta.dirname, '../src');
const code = ['tracks.js', 'sim.js'].map(f => fs.readFileSync(path.join(dir, f), 'utf8')).join('\n');
export const G = vm.runInNewContext(`(function(){const module=undefined;${code}
return {TRACK_DEFS,buildTrack,Race,autopilot,COMPOUNDS,COMP_KEYS,wearGrip,HW,RUNOFF,VMAX,AID}})()`, { Math, Float64Array, Set, Object, console });

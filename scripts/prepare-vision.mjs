import {mkdir,copyFile,readFile,writeFile,stat} from 'node:fs/promises';
import {createHash} from 'node:crypto';
await mkdir(new URL('../public/vision/',import.meta.url),{recursive:true});
for(const file of ['vision_wasm_internal.js','vision_wasm_internal.wasm','vision_wasm_nosimd_internal.js','vision_wasm_nosimd_internal.wasm'])await copyFile(new URL('../node_modules/@mediapipe/tasks-vision/wasm/'+file,import.meta.url),new URL('../public/vision/'+file,import.meta.url));
const model=new URL('../public/vision/hand_landmarker.task',import.meta.url);
const expected='fbc2a30080c3c557093b5ddfc334698132eb341044ccee322ccf8bcf3607cde1';
let present=true;try{await stat(model)}catch(error){if(error.code!=='ENOENT')throw error;present=false}
if(!present){const response=await fetch('https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task');if(!response.ok)throw Error('识别模型下载失败：'+response.status);const bytes=Buffer.from(await response.arrayBuffer());if(createHash('sha256').update(bytes).digest('hex')!==expected)throw Error('识别模型校验失败');await writeFile(model,bytes)}
if(createHash('sha256').update(await readFile(model)).digest('hex')!==expected)throw Error('本地识别模型校验失败');
console.log('本地手势运行时和识别模型已准备并校验');

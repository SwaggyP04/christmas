import React, { Component, Suspense, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Camera, CameraOff, Expand, Hand, ImagePlus, MousePointer2, RotateCcw, Sparkles, X, Volume2, VolumeX, Snowflake, LogIn, LogOut, ChevronLeft, ChevronRight, Images } from 'lucide-react';
import Scene, { type Mode, type HandView } from './Scene';
import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';
import './style.css';
import {useGestureSceneBindings} from './useGestureSceneBindings';
import {defaultSettings} from './ParticleTree';
import SceneControls from './SceneControls';
import {bindSceneGesture} from './gestureSceneBindings';
import {createPhotoGesture,updatePhotoGesture} from './photoGesture';

const demoPhotos=Array.from({length:11},(_,i)=>`${import.meta.env.BASE_URL}memories/memory-${String(i+1).padStart(2,'0')}.jpg`);
class SceneBoundary extends Component<{children:React.ReactNode},{error:boolean}>{state={error:false};static getDerivedStateFromError(){return {error:true}}render(){return this.state.error?<div className="scene-error">三维场景加载失败，请检查浏览器图形支持与网络连接后刷新页面。</div>:this.props.children}}
function cameraErrorMessage(error:unknown):string{
 if(error instanceof DOMException){
  if(error.name==='NotAllowedError')return '摄像头权限未开启，请在浏览器中允许访问';
  if(error.name==='NotFoundError')return '未检测到摄像头，请连接设备后重试';
  if(error.name==='NotReadableError')return '摄像头被占用，请关闭其他使用摄像头的应用';
 }
 return '无法打开摄像头，请检查设备与浏览器权限后重试';
}
function App(){
 const {mode,setMode,shape,setShape}=useGestureSceneBindings();
 const [settings,setSettings]=useState(defaultSettings);
 const [photos,setPhotos]=useState(demoPhotos),[camera,setCamera]=useState(false),[previewReady,setPreviewReady]=useState(false),[status,setStatus]=useState('摄像头已关闭'),[help,setHelp]=useState(false),[muted,setMuted]=useState(true);
 const [opened,setOpened]=useState(false);
 const [inside,setInside]=useState(false),[selectedPhoto,setSelectedPhoto]=useState<number|null>(null);
 useEffect(()=>{if(selectedPhoto===null)return;const handle=(e:KeyboardEvent)=>{if(e.key==='Escape')setSelectedPhoto(null);if(e.key==='ArrowRight')setSelectedPhoto(i=>i===null?null:(i+1)%photos.length);if(e.key==='ArrowLeft')setSelectedPhoto(i=>i===null?null:(i-1+photos.length)%photos.length)};window.addEventListener('keydown',handle);return()=>window.removeEventListener('keydown',handle)},[selectedPhoto,photos.length]);
 const photoState=useRef({count:photos.length,open:selectedPhoto!==null,index:selectedPhoto===null?0:selectedPhoto});
 useEffect(()=>{photoState.current={count:photos.length,open:selectedPhoto!==null,index:selectedPhoto===null?photoState.current.index:selectedPhoto}},[photos.length,selectedPhoto]);
 useEffect(()=>{if(selectedPhoto!==null&&selectedPhoto>=Math.min(photos.length,settings.photoCount))setSelectedPhoto(null)},[selectedPhoto,photos.length,settings.photoCount]);
 const [reduced,setReduced]=useState(()=>matchMedia('(prefers-reduced-motion: reduce)').matches);
 const video=useRef<HTMLVideoElement>(null),view=useRef<HandView>({x:0,y:0,active:false}),stream=useRef<MediaStream|null>(null),detector=useRef<HandLandmarker|null>(null),pendingDetector=useRef<Promise<HandLandmarker>|null>(null),raf=useRef(0),generation=useRef(0),urls=useRef<string[]>([]),audio=useRef<AudioContext|null>(null);
 useEffect(()=>{const q=matchMedia('(prefers-reduced-motion: reduce)');const cb=()=>setReduced(q.matches);q.addEventListener('change',cb);return()=>q.removeEventListener('change',cb)},[]);
 const stopCamera=()=>{
  generation.current++;
  cancelAnimationFrame(raf.current);
  stream.current?.getTracks().forEach(track=>track.stop());
  stream.current=null;
  if(video.current)video.current.srcObject=null;
  detector.current?.close();
  detector.current=null;
  view.current.active=false;
  setPreviewReady(false);
  setCamera(false);
  setStatus('摄像头已关闭');
 };
 useEffect(()=>()=>{generation.current++;cancelAnimationFrame(raf.current);stream.current?.getTracks().forEach(t=>t.stop());detector.current?.close();urls.current.forEach(URL.revokeObjectURL);void audio.current?.close()},[]);
 async function startCamera(){
  if(!window.isSecureContext){
   setStatus('请通过 HTTPS 或 localhost 打开页面，再开启摄像头');
   return;
  }
  if(!navigator.mediaDevices?.getUserMedia){
   setStatus('当前页面无法访问摄像头，请在系统浏览器中打开');
   return;
  }

  const token=++generation.current;
  setCamera(true);
  setStatus('正在请求摄像头权限…');
  let stage:'permission'|'preview'|'model'='permission';
  try{
   const media=await navigator.mediaDevices.getUserMedia({video:{width:640,height:480,facingMode:'user'},audio:false});
   if(token!==generation.current){
    media.getTracks().forEach(track=>track.stop());
    return;
   }
   stream.current=media;
   for(const track of media.getVideoTracks()){
    track.addEventListener('ended',()=>{
     if(token!==generation.current)return;
     stopCamera();
     setStatus('摄像头连接已中断，请重新开启手势');
    },{once:true});
   }

   stage='preview';
   const preview=video.current;
   if(!preview)throw new Error('摄像头预览不可用');
   preview.srcObject=media;
   setPreviewReady(true);
   setStatus('正在启动摄像头预览…');
   await preview.play();
   if(token!==generation.current)return;

   stage='model';
   setStatus('正在加载手势识别…');
   // MediaPipe 的 WASM 加载器共享全局状态，等待上一次初始化结束再重试。
   await pendingDetector.current?.catch(()=>{});
   if(token!==generation.current)return;
   const loading=FilesetResolver.forVisionTasks(import.meta.env.BASE_URL+'vision').then(files=>
    HandLandmarker.createFromOptions(files,{
     baseOptions:{modelAssetPath:import.meta.env.BASE_URL+'vision/hand_landmarker.task'},
     runningMode:'VIDEO',
     numHands:2,
    })
   );
   pendingDetector.current=loading;
   let hand:HandLandmarker;
   try{
    hand=await loading;
   }finally{
    if(pendingDetector.current===loading)pendingDetector.current=null;
   }
   if(token!==generation.current){hand.close();return}
   detector.current=hand;
   setStatus('请将手掌放入画面');
   let last=0,lastVideo=-1,candidate:Mode='FORMED',streak=0;
   const pinch=createPhotoGesture();
   const tick=(now:number)=>{
    if(token!==generation.current)return;
    try{if(video.current&&now-last>80&&video.current.readyState>=2&&video.current.currentTime!==lastVideo){last=now;lastVideo=video.current.currentTime;const result=hand.detectForVideo(video.current,now);const rightIndex=result.handedness.findIndex(h=>h[0]?.categoryName==='Right'&&h[0].score>=.65);const leftIndex=result.handedness.findIndex(h=>h[0]?.categoryName==='Left'&&h[0].score>=.65);const left=result.landmarks[leftIndex];const ld=(a:number,b:number)=>Math.hypot(left[a].x-left[b].x,left[a].y-left[b].y,left[a].z-left[b].z);const leftOpen=left&&[8,12,16,20].filter((tip,i)=>ld(tip,0)>ld([6,10,14,18][i],0)*1.2).length>=3;const handIndex=rightIndex>=0?rightIndex:0;const p=result.landmarks[handIndex];
     if(p){view.current={x:(.5-p[9].x)*2,y:(p[9].y-.5)*2,active:true};const distance=(a:number,b:number)=>Math.hypot(p[a].x-p[b].x,p[a].y-p[b].y,p[a].z-p[b].z);const palm=distance(0,9);const extended=[8,12,16,20].filter((tip,i)=>distance(tip,0)>distance([6,10,14,18][i],0)*1.2&&distance(tip,0)>palm*1.35).length;
      const palmSize=distance(0,9);const action=updatePhotoGesture(pinch,{rightHand:rightIndex>=0,pinchRatio:distance(4,8)/palmSize,indexReach:distance(5,8)/palmSize,waveHand:!!leftOpen,waveX:left?1-left[9].x:0,now});
      if(action==='close'){photoState.current.open=false;setSelectedPhoto(null)}else if(action==='open'||(action&&photoState.current.open)){photoState.current.open=true;setSelectedPhoto(i=>action==='open'?(i===null?photoState.current.index:i):((i===null?photoState.current.index:i)+(action==='next'?1:-1)+photoState.current.count)%photoState.current.count)}
      if(photoState.current.open||pinch.frames>0){view.current.active=false;streak=0;setStatus(pinch.active?'右手捏合查看 · 左掌左右挥动切图，松开关闭':'右手捏合查看 · 松开关闭，左掌挥动切图')}else{
      const next=extended>=3?'CHAOS':extended===0?'FORMED':null;if(next){streak=next===candidate?streak+1:1;candidate=next;if(streak>=4){setMode(next);setStatus(next==='CHAOS'?'手掌张开 · 已散开':'握紧拳头 · 已聚合')}}else{streak=0;setStatus('请张手、握拳，或右手捏合看照片')}}
     }else{const action=updatePhotoGesture(pinch,{rightHand:false,pinchRatio:1,indexReach:0,waveHand:false,waveX:0,now});if(action==='close'){photoState.current.open=false;setSelectedPhoto(null)}view.current.active=false;streak=0;setStatus(photoState.current.open?'照片浏览中 · 请将右手放入画面':'请将手掌放入画面')}
    }raf.current=requestAnimationFrame(tick)}catch(error){stopCamera();console.error('手势识别失败',error);setStatus('手势识别中断，请重新开启手势')}
   };raf.current=requestAnimationFrame(tick);
  }catch(error){
   if(token!==generation.current)return;
   stopCamera();
   console.error('摄像头启动失败',error);
   if(stage==='model')setStatus('手势模型加载失败，请刷新页面后重新开启');
   else if(stage==='preview')setStatus('摄像头预览无法播放，请重新开启手势');
   else setStatus(cameraErrorMessage(error));
  }
 }
 function toggleSound(){if(!muted){void audio.current?.suspend();setMuted(true);return}if(!audio.current){const ctx=new AudioContext();audio.current=ctx;const gain=ctx.createGain();gain.gain.value=.025;gain.connect(ctx.destination);[261.63,329.63,392,523.25].forEach((f,i)=>{const osc=ctx.createOscillator();osc.type='sine';osc.frequency.value=f/2;const amp=ctx.createGain();amp.gain.value=.2/(i+1);osc.connect(amp);amp.connect(gain);osc.start()})}void audio.current.resume();setMuted(false)}
 return <main className={`relative h-dvh overflow-hidden bg-[#031b16] text-[#f4ecd8] ${inside?'inside-view':''}`}>
  <div className="grain"/><header><a className="brand" href={import.meta.env.BASE_URL} aria-label="鎏金圣诞首页"><Sparkles size={24}/><span>鎏金圣诞<span className="brand-sub">圣诞水晶球</span></span></a><span className="edition">奇迹之季 <span>—</span> 2026</span><button className="icon-button" title={muted?'开启氛围音效':'关闭音效'} onClick={toggleSound}>{muted?<VolumeX size={19}/>:<Volume2 size={19}/>}</button></header>
  <div className="scene"><SceneBoundary><Suspense fallback={<div className="loading">正在凝聚圣诞魔法…</div>}><Scene settings={settings} shape={shape} selectedPhoto={selectedPhoto} inside={inside} photoOpen={selectedPhoto!==null} onPhotoSelect={i=>setSelectedPhoto(i<0?null:i)} opened={opened} mode={mode} photos={photos} view={view} reduced={reduced}/></Suspense></SceneBoundary></div>
  {!opened&&<div className="globe-opening"><div className="opening-snow" aria-hidden="true">{Array.from({length:32},(_,i)=><Snowflake key={i} style={{left:`${(i*37)%100}%`,top:`${(i*19)%100}%`,width:14+i%5*8,height:14+i%5*8,animationDelay:`-${i*.7}s`,animationDuration:`${12+i%7}s`}}/>)}</div><span className="opening-kicker">Cc</span><h1>Merry Christmas</h1><button className="snow-seal" aria-label="轻触雪花，展开圣诞水晶球" onClick={()=>setOpened(true)}><Snowflake size={72}/></button><p>轻触雪花，唤醒你的圣诞水晶球</p></div>}
  <section inert={!opened} aria-hidden={!opened} className={`intro globe-intro ${opened?'revealed':'concealed'}`}><div className="eyebrow"><span/> 用双手唤醒圣诞奇迹</div><h1>一球冬日，一树<em>流光</em></h1><p>把你的珍贵回忆，藏进这场永不落幕的雪</p><div className="mode-caption">{mode==='FORMED'?'让珍贵回忆，化作漫天璀璨。':'将每一刻美好，重新聚拢成树。'}</div></section>{opened&&<button className="primary globe-magic" onClick={()=>setMode(m=>m==='FORMED'?'CHAOS':'FORMED')}><Sparkles size={17}/>{mode==='FORMED'?'释放圣诞魔法':'凝聚圣诞魔法'}</button>}
  {opened&&<><button className="entry-switch" onClick={()=>{setInside(v=>!v);setMode('FORMED');view.current={x:0,y:0,active:false}}}>{inside?<LogOut size={18}/>:<LogIn size={18}/>} {inside?'返回球外':'进入水晶球'}</button>{inside&&<p className="inside-hint">你已进入水晶球 · 拖动环顾，点击照片，原地展开</p>}</>}
  <aside className={`right-note ${opened?'revealed':'concealed'}`}><span className="line"/><span>由美好时光凝成</span><span className="line"/></aside>
  <section inert={!opened} aria-hidden={!opened} className={`gesture-card ${opened?'revealed':'concealed'}`}><div className="gesture-top"><span className="mini-label">魔法，就在指尖</span><Hand size={19}/></div><h2>亲手唤醒奇迹</h2><p>张手散开，握拳聚合<br/>右手捏合查看，松开关闭<br/>左掌左右挥动切换照片</p><span className="privacy">摄像头画面仅在本机处理</span></section>
  <footer inert={!opened} aria-hidden={!opened} className={opened?'revealed':'concealed'}><div className="scene-state"><span className="state-dot"/>{mode==='FORMED'?'星光已聚合成树':'圣诞魔法已释放'}</div><div className="tools"><label className="tool" title="添加你的照片"><ImagePlus size={17}/><span>添加回忆</span><input type="file" accept="image/*" multiple onChange={e=>{const files=Array.from(e.target.files??[]).filter(f=>f.type.startsWith('image/'));if(files.length){const next=files.slice(0,30).map(f=>URL.createObjectURL(f));urls.current.push(...next);setPhotos(next);setSettings(s=>({...s,photoCount:next.length}));setSelectedPhoto(null)}e.target.value=''}}/></label><span className="divider"/><button className="tool" onClick={()=>{setMode('FORMED');view.current={x:0,y:0,active:false}}}><RotateCcw size={16}/><span>聚合归位</span></button><button className="tool" onClick={()=>{stopCamera();setInside(false);setOpened(false);setMode('FORMED')}}><Snowflake size={16}/><span>重温开场</span></button><button className="tool" onClick={()=>setHelp(true)}><MousePointer2 size={16}/><span>操作指南</span></button><button className="tool" onClick={()=>setSelectedPhoto(0)}><Images size={16}/><span>浏览照片</span></button><button className="icon-button fullscreen" title="切换全屏" onClick={()=>{void (document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()).catch(()=>setStatus('当前浏览器暂不支持全屏'))}}><Expand size={17}/></button></div><span className="footer-note">珍藏这个圣诞的每一刻</span></footer>
  {help&&<div className="modal-backdrop" onClick={()=>setHelp(false)}><section className="modal" role="dialog" aria-modal="true" aria-labelledby="help-title" onClick={e=>e.stopPropagation()}><button className="close icon-button" aria-label="关闭操作指南" onClick={()=>setHelp(false)}><X/></button><Sparkles className="gold"/><h2 id="help-title">把圣诞奇迹，捧在手心</h2><p>点击“进入水晶球”，镜头会进入球内。拖动画面环绕圣诞树，滚动或双指缩放查看细节；点击拍立得会从树上移到前景展开，松开捏合后回到原位。点击“返回球外”即可退出。</p><p>开启摄像头后，张手散开、握拳聚合，移动手掌调整视角。</p><p>右手食指与拇指捏合查看照片，松开即关闭。保持右手捏合，用左手张掌向右挥动看下一张、向左挥动看上一张。每次挥动后停一下再挥，避免连续跳图。浏览照片时暂停树形手势。</p><p>点击“添加回忆”，用自己的照片装点圣诞树。照片和摄像头画面仅在浏览器内处理，不会上传。</p><button className="primary" onClick={()=>setHelp(false)}>开启圣诞魔法</button></section></div>}
 {selectedPhoto!==null&&<div className="photo-inline-controls"><button className="icon-button" aria-label="上一张照片" onClick={()=>setSelectedPhoto((selectedPhoto-1+photos.length)%photos.length)}><ChevronLeft/></button><span>第 {selectedPhoto+1} / {photos.length} 张 · 松开捏合归位</span><button className="icon-button" aria-label="下一张照片" onClick={()=>setSelectedPhoto((selectedPhoto+1)%photos.length)}><ChevronRight/></button><button className="icon-button" aria-label="照片归位" onClick={()=>setSelectedPhoto(null)}><X/></button></div>}
 {opened&&<SceneControls cameraPanel={<section className="camera-panel" aria-label="摄像头手势">
  <button className="inline-camera" onClick={camera?stopCamera:startCamera}>
   {camera?<CameraOff size={16}/>:<Camera size={16}/>} {camera?'关闭手势':'开启手势'}
  </button>
  <span className="camera-status" role="status">{status}</span>
  <video ref={video} className="camera-preview" hidden={!previewReady} muted playsInline aria-label="摄像头预览"/>
 </section>} onDebug={gesture=>bindSceneGesture(gesture,{shape:setShape,photo:()=>setSelectedPhoto(0),release:()=>setSelectedPhoto(null),next:()=>setSelectedPhoto(i=>i===null?0:(i+1)%photos.length)})} shape={shape} onShape={setShape} settings={settings} onSettings={setSettings} photos={photos.length}/> }
 </main>
}
createRoot(document.getElementById('root')!).render(<React.StrictMode><App/></React.StrictMode>);

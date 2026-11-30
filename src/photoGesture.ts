export type PhotoGestureInput={rightHand:boolean;pinchRatio:number;indexReach:number;waveHand:boolean;waveX:number;now:number};
export type PhotoGestureState={active:boolean;frames:number;releaseFrames:number;waveAnchor:number|null;waveStarted:number;waveLast:number;quietFrames:number;waveArmed:boolean;lastSwitch:number};
export const createPhotoGesture=():PhotoGestureState=>({active:false,frames:0,releaseFrames:0,waveAnchor:null,waveStarted:0,waveLast:0,quietFrames:0,waveArmed:true,lastSwitch:-Infinity});
export function updatePhotoGesture(state:PhotoGestureState,input:PhotoGestureInput):'open'|'close'|'next'|'previous'|null{
 const pinching=input.rightHand&&input.indexReach>(state.active?.35:.45)&&input.pinchRatio<(state.active?.48:.32);
 if(!pinching){
  state.frames=0;state.waveAnchor=null;
  if(!state.active)return null;
  if(++state.releaseFrames<2)return null;
  state.active=false;state.releaseFrames=0;return 'close';
 }
 state.releaseFrames=0;
 if(!state.active){
  if(++state.frames<3)return null;
  state.active=true;state.waveAnchor=null;state.waveArmed=true;state.lastSwitch=input.now;return 'open';
 }
 if(!input.waveHand){state.waveAnchor=null;state.waveArmed=true;state.quietFrames=0;return null}
 if(state.waveAnchor===null){state.waveAnchor=input.waveX;state.waveLast=input.waveX;state.waveStarted=input.now;return null}
 const step=Math.abs(input.waveX-state.waveLast);state.waveLast=input.waveX;
 state.quietFrames=step<.018?state.quietFrames+1:0;
 if(state.quietFrames>=3){state.waveArmed=true;state.waveAnchor=input.waveX;state.waveStarted=input.now;return null}
 const elapsed=input.now-state.waveStarted;
 if(elapsed>450){state.waveAnchor=input.waveX;state.waveStarted=input.now;return null}
 const delta=input.waveX-state.waveAnchor;
 if(!state.waveArmed||Math.abs(delta)<.13||elapsed<=0||Math.abs(delta)/(elapsed/1000)<.4||input.now-state.lastSwitch<650)return null;
 state.waveArmed=false;state.lastSwitch=input.now;
 return delta>0?'next':'previous';
}

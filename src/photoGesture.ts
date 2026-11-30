export type PhotoGestureInput={rightHand:boolean;pinchRatio:number;indexReach:number;x:number;now:number};
export type PhotoGestureState={active:boolean;frames:number;anchor:number;lastSwitch:number};
export const createPhotoGesture=():PhotoGestureState=>({active:false,frames:0,anchor:0,lastSwitch:-Infinity});
export function updatePhotoGesture(state:PhotoGestureState,input:PhotoGestureInput):'open'|'next'|'previous'|null{
 const pinching=input.rightHand&&input.indexReach>.45&&input.pinchRatio<(state.active?.48:.32);
 if(!pinching){state.active=false;state.frames=0;return null}
 if(!state.active){
  state.frames++;
  if(state.frames<3)return null;
  state.active=true;state.anchor=input.x;state.lastSwitch=input.now;return 'open';
 }
 const delta=input.x-state.anchor;
 if(Math.abs(delta)<.14||input.now-state.lastSwitch<650)return null;
 state.anchor=input.x;state.lastSwitch=input.now;
 return delta>0?'next':'previous';
}

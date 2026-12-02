import type { ParticleShape } from './particleShapes';
export function shapeForGestureMode(mode:'FORMED'|'CHAOS'):ParticleShape{return mode==='CHAOS'?'CLOUD':'TREE'}
export const gestureSceneBindings={openPalm:'CLOUD',fist:'TREE',pinch:'FOCUS_PHOTO',release:'RETURN_PHOTO',leftPalmWave:'CYCLE_PHOTO'} as const;
export type SceneGesture=keyof typeof gestureSceneBindings;
export function bindSceneGesture(gesture:SceneGesture,actions:{shape:(s:ParticleShape)=>void;photo:()=>void;release:()=>void;next:()=>void}){
 switch(gesture){case 'openPalm':actions.shape('CLOUD');break;case 'fist':actions.shape('TREE');break;case 'pinch':actions.photo();break;case 'release':actions.release();break;case 'leftPalmWave':actions.next();break}
}

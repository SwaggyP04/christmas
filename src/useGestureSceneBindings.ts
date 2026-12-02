import {useCallback,useRef,useState,type SetStateAction} from 'react';
import {shapeForGestureMode} from './gestureSceneBindings';
import type {ParticleShape} from './particleShapes';
export function useGestureSceneBindings(){
 const [mode,setModeState]=useState<'FORMED'|'CHAOS'>('FORMED');
 const [shape,setShape]=useState<ParticleShape>('TREE');
 const current=useRef(mode);
 const setMode=useCallback((next:SetStateAction<'FORMED'|'CHAOS'>)=>{const value=typeof next==='function'?next(current.current):next;current.current=value;setModeState(value);setShape(shapeForGestureMode(value))},[]);
 return {mode,setMode,shape,setShape};
}

import {useEffect,useMemo} from 'react';
import {useFrame,useThree} from '@react-three/fiber';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {Vector2} from 'three';
export default function ScenePostprocessing(){const {gl,scene,camera,size}=useThree();const pipeline=useMemo(()=>{const composer=new EffectComposer(gl);const render=new RenderPass(scene,camera),bloom=new UnrealBloomPass(new Vector2(1,1),.9,.6,.2),output=new OutputPass();composer.addPass(render);composer.addPass(bloom);composer.addPass(output);return {composer,bloom,render,output}},[gl,scene,camera]);useEffect(()=>{pipeline.composer.setSize(size.width,size.height)},[pipeline,size]);useEffect(()=>()=>{pipeline.bloom.dispose();pipeline.render.dispose();pipeline.output.dispose();pipeline.composer.dispose()},[pipeline]);useFrame((_,dt)=>pipeline.composer.render(dt),1);return null}

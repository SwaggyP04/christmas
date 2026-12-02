import { Suspense, useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, OrbitControls, useTexture } from '@react-three/drei';
import ParticleTree,{SceneAccents,BackgroundStars,type SceneSettings} from './ParticleTree';
import {photoAnchor,type ParticleShape} from './particleShapes';
import WreathDecorations from './WreathDecorations';
import ScenePostprocessing from './ScenePostprocessing';
import {Stats} from '@react-three/drei';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { Glass, Pedestal, Cabin } from './Globe';

export type Mode = 'FORMED' | 'CHAOS';
export type HandView = {x:number;y:number;active:boolean};

function coordinates(count:number, surface=false){
  const target=new Float32Array(count*3), chaos=new Float32Array(count*3);
  for(let i=0;i<count;i++){
    const h=Math.pow(Math.random(),.85)*9.4, angle=Math.random()*Math.PI*2;
    const tier=1+.13*Math.sin(h*5.4);const r=(1-h/9.4)*3.8*tier*(surface?1:.6+.4*Math.sqrt(Math.random()));
    target.set([Math.cos(angle)*r,h-4.6,Math.sin(angle)*r],i*3);
    const v=new THREE.Vector3().randomDirection().multiplyScalar(Math.cbrt(Math.random())*6);
    v.y=Math.max(-4.15,v.y);chaos.set(v.toArray(),i*3);
  }
  return {target,chaos};
}
function Ornaments({mode,kind,reduced,count}:{mode:Mode;count:number;kind:'ball'|'gift'|'light';reduced:boolean}){
  const mesh=useRef<THREE.InstancedMesh>(null);const progress=useRef(0);
  const data=useMemo(()=>{const d=coordinates(count,true);if(kind==='light'){for(let i=0;i<count;i++){const h=i/count*9.1,a=i/count*Math.PI*18,r=(1-h/9.4)*3.8+.08;d.target.set([Math.cos(a)*r,h-4.6,Math.sin(a)*r],i*3)}}return d},[count,kind]);
  const dummy=useMemo(()=>new THREE.Object3D(),[]);
  const colors=useMemo(()=>['#e8bf63','#ab253a','#0b6854','#e6d8b4','#394d89'].map(c=>new THREE.Color(c)),[]);
  useFrame((s,dt)=>{
    if(!mesh.current)return;
    progress.current=THREE.MathUtils.damp(progress.current,mode==='CHAOS'?1:0,reduced?100:kind==='gift'?1.7:kind==='ball'?2.3:3,dt);
    for(let i=0;i<count;i++){
      const p=progress.current;dummy.position.set(THREE.MathUtils.lerp(data.target[i*3],data.chaos[i*3],p),THREE.MathUtils.lerp(data.target[i*3+1],data.chaos[i*3+1],p),THREE.MathUtils.lerp(data.target[i*3+2],data.chaos[i*3+2],p));
      const size=kind==='light'?.026:kind==='gift'?.14:.085+(i%4)*.019;
      dummy.scale.setScalar(size);dummy.rotation.set(i*.6,i*.8+(reduced?0:s.clock.elapsedTime*.04),i*.3);dummy.updateMatrix();mesh.current.setMatrixAt(i,dummy.matrix);mesh.current.setColorAt(i,colors[i%colors.length]);
    }
    mesh.current.instanceMatrix.needsUpdate=true;if(mesh.current.instanceColor)mesh.current.instanceColor.needsUpdate=true;
  });
  return <instancedMesh ref={mesh} args={[undefined,undefined,count]} frustumCulled={false}>{kind==='gift'?<boxGeometry/>:<sphereGeometry args={[1,12,12]}/>}<meshStandardMaterial metalness={kind==='light'?0:.85} roughness={.22} emissive={kind==='light'?'#ffe5a0':'#000000'} emissiveIntensity={kind==='light'?2.4:0}/></instancedMesh>;
}
function Photo({url,index,shape,reduced,onPhotoSelect,selected,total}:{shape:ParticleShape;total:number;url:string;index:number;reduced:boolean;onPhotoSelect:(index:number)=>void;selected:boolean}){
  const source=useTexture(url);const tex=useMemo(()=>{const t=source.clone();t.colorSpace=THREE.SRGBColorSpace;const image=source.image as HTMLImageElement;const ratio=image.width/image.height;if(ratio>1){t.repeat.x=1/ratio;t.offset.x=(1-1/ratio)/2}else{t.repeat.y=ratio;t.offset.y=(1-ratio)/2}t.needsUpdate=true;return t},[source]);useEffect(()=>()=>tex.dispose(),[tex]);const photoSize:[number,number]=[.66,.66];const group=useRef<THREE.Group>(null);
  const anchor=useMemo(()=>new THREE.Vector3(...photoAnchor(shape,index,total)),[shape,index,total]);
  const home=useRef(new THREE.Vector3(...photoAnchor(shape,index,total)));
  const tempScale=useMemo(()=>new THREE.Vector3(),[]);const lift=useRef(0);const world=useMemo(()=>new THREE.Vector3(),[]);const facing=useMemo(()=>new THREE.Quaternion(),[]);const homeRotation=useMemo(()=>new THREE.Quaternion().setFromEuler(new THREE.Euler(0,index*2.399+Math.PI/2,(index%3-1)*.13)),[index]);
  useFrame(({camera,clock},dt)=>{const g=group.current;if(!g||!g.parent)return;lift.current=THREE.MathUtils.damp(lift.current,selected?1:0,reduced?100:14,dt);home.current.lerp(anchor,reduced?1:1-Math.exp(-dt*4));g.position.copy(home.current);if(!reduced)g.position.y+=Math.sin(clock.elapsedTime*.7+index)*.045;world.set(0,0,-2.1).applyQuaternion(camera.quaternion).add(camera.position);g.parent.worldToLocal(world);g.position.lerp(world,lift.current);g.parent.getWorldQuaternion(facing).invert().multiply(camera.quaternion);g.quaternion.copy(homeRotation).slerp(facing,shape==='TREE'?lift.current:1);const parentScale=g.parent.getWorldScale(tempScale).x;const perspective=camera as THREE.PerspectiveCamera;const height=2*Math.tan(THREE.MathUtils.degToRad(perspective.fov/2))*2.1;const scale=Math.min(height*perspective.aspect*.65/.75,height*.62/.75)/parentScale;g.scale.setScalar(THREE.MathUtils.lerp(1,scale,lift.current))});
  return <group ref={group} onClick={e=>{if(e.delta>5)return;e.stopPropagation();onPhotoSelect(selected?-1:index)}} onPointerOver={()=>{document.body.style.cursor="pointer"}} onPointerOut={()=>{document.body.style.cursor=""}} rotation={[0,index*2.399+Math.PI/2,(index%3-1)*.13]}><mesh><circleGeometry args={[.37,48]}/><meshBasicMaterial color="#ffd27a" side={THREE.DoubleSide}/></mesh><mesh position={[0,0,.016]}><planeGeometry args={photoSize}/><meshBasicMaterial map={tex} toneMapped={false} side={THREE.DoubleSide} onBeforeCompile={shader=>{shader.vertexShader='varying vec2 photoUv;\n'+shader.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\nphotoUv=uv;');shader.fragmentShader='varying vec2 photoUv;\n'+shader.fragmentShader.replace('#include <alphatest_fragment>','if(length(photoUv-0.5)>0.5)discard;\n#include <alphatest_fragment>')}}/></mesh><mesh rotation={[0,0,0]}><torusGeometry args={[.37,.018,8,48]}/><meshStandardMaterial color="#ffd27a" emissive="#ffc86b" emissiveIntensity={selected?0:.2}/></mesh></group>;
}
function Tree({mode,photos,view,reduced,onPhotoSelect,selectedPhoto,shape,settings}:{shape:ParticleShape;settings:SceneSettings;mode:Mode;photos:string[];view:React.RefObject<HandView>;reduced:boolean;onPhotoSelect:(index:number)=>void;selectedPhoto:number|null}){
  const group=useRef<THREE.Group>(null);
  useFrame((_,dt)=>{if(group.current){const h=view.current;group.current.rotation.y=THREE.MathUtils.damp(group.current.rotation.y,h.active?h.x*1.3:.2,2,dt);group.current.rotation.x=THREE.MathUtils.damp(group.current.rotation.x,h.active?h.y*.2:0,2,dt)}});
  const star=useMemo(()=>{const s=new THREE.Shape();for(let i=0;i<10;i++){const a=i*Math.PI/5+Math.PI/2,r=i%2?.19:.46;const x=Math.cos(a)*r,y=Math.sin(a)*r;if(i===0)s.moveTo(x,y);else s.lineTo(x,y)}s.closePath();return s},[]);
  return <group ref={group}><ParticleTree shape={shape} settings={settings} reduced={reduced}/><SceneAccents shape={shape} reduced={reduced} gifts={settings.gifts}/>{shape==='TREE'&&<Ornaments kind="ball" count={settings.ornamentCount} mode={mode} reduced={reduced}/>}{shape==='WREATH'&&<WreathDecorations/>}{photos.slice(0,settings.photoCount).map((url,i)=><Suspense key={url+i} fallback={null}><Photo total={Math.min(photos.length,settings.photoCount)} selected={selectedPhoto===i} url={url} index={i} shape={shape} reduced={reduced} onPhotoSelect={onPhotoSelect}/></Suspense>)}<mesh visible={shape==='TREE'} position={[0,5.15,0]}><extrudeGeometry args={[star,{depth:.09,bevelEnabled:true,bevelThickness:.035,bevelSize:.03,bevelSegments:2}]}/><meshStandardMaterial color="#f8d277" emissive="#eebd52" emissiveIntensity={.5} metalness={.8} roughness={.2}/></mesh><mesh visible={shape==='TREE'} position={[0,-4.9,0]}><cylinderGeometry args={[.27,.38,1,16]}/><meshStandardMaterial color="#3d2915"/></mesh></group>;
}
type SceneProps={shape:ParticleShape;settings:SceneSettings;mode:Mode;photos:string[];view:React.RefObject<HandView>;reduced:boolean;opened:boolean;inside:boolean;photoOpen:boolean;selectedPhoto:number|null;onPhotoSelect:(index:number)=>void};
function Globe(props:SceneProps){
 const {size}=useThree();const group=useRef<THREE.Group>(null);const stage=useRef<THREE.Group>(null);
 useFrame((_,dt)=>{if(group.current){const s=THREE.MathUtils.damp(group.current.scale.x,props.opened?.82:.001,props.reduced?100:14,dt);group.current.scale.setScalar(s)}if(stage.current){stage.current.scale.setScalar(THREE.MathUtils.damp(stage.current.scale.x,props.inside?.46*Math.min(1,size.width/size.height/.6):.84,14,dt))}});
 return <group ref={group} scale={.001}><group ref={stage} scale={.84} position={[0,-.25,0]}><Tree {...props}/></group>{!props.inside&&<Glass/>}{!props.inside&&<><Pedestal/><Cabin/></>}{props.inside&&<mesh position={[0,-.25-4.9*.46*Math.min(1,size.width/size.height/.6),0]} rotation={[-Math.PI/2,0,0]}><circleGeometry args={[2.7,64]}/><meshStandardMaterial color="#07172a" roughness={.8}/></mesh>}</group>
}
function CameraNavigation({inside,opened,reduced,photoOpen}:Pick<SceneProps,'inside'|'opened'|'reduced'|'photoOpen'>){
 const controls=useRef<OrbitControlsImpl>(null);const {camera}=useThree();
 const travel=useRef<{from:THREE.Vector3;targetFrom:THREE.Vector3;to:THREE.Vector3;targetTo:THREE.Vector3;elapsed:number}|null>(null);
 useEffect(()=>{if(!controls.current)return;travel.current={from:camera.position.clone(),targetFrom:controls.current.target.clone(),to:new THREE.Vector3(...(inside?[0,.4,4.6]:[0,4,20]) as [number,number,number]),targetTo:new THREE.Vector3(0,0,0),elapsed:0}},[inside,camera]);
 useFrame((_,dt)=>{const c=controls.current;if(!c)return;const perspective=camera as THREE.PerspectiveCamera;perspective.fov=THREE.MathUtils.damp(perspective.fov,inside?80:48,14,dt);perspective.updateProjectionMatrix();const t=travel.current;c.enabled=opened&&!photoOpen&&!t;if(t){t.elapsed+=dt;const p=reduced?1:Math.min(t.elapsed/.4,1),ease=p*p*(3-2*p);camera.position.lerpVectors(t.from,t.to,ease);c.target.lerpVectors(t.targetFrom,t.targetTo,ease);camera.lookAt(c.target);if(p===1){travel.current=null;c.update()}}});
 return <OrbitControls ref={controls} makeDefault enablePan={false} minDistance={inside?4.4:16} maxDistance={inside?4.8:30} minPolarAngle={Math.PI*(inside?.15:.32)} maxPolarAngle={Math.PI*(inside?.75:.56)} enableDamping/>;
}
export default function Scene(props:SceneProps){
 return <Canvas camera={{position:[0,4,20],fov:48}} dpr={[1,2]} gl={{antialias:false,alpha:true,toneMapping:THREE.ACESFilmicToneMapping}}><color attach="background" args={['#050505']}/><fog attach="fog" args={['#050505',30,65]}/><ambientLight intensity={.8}/><pointLight position={[5,6,8]} intensity={18} color="#ffe1aa"/><pointLight position={[-7,5,2]} intensity={25} color="#75bcff"/><Suspense fallback={null}><Environment files={`${import.meta.env.BASE_URL}lobby.hdr`} environmentIntensity={.2}/></Suspense><BackgroundStars reduced={props.reduced}/><Globe {...props}/><CameraNavigation inside={props.inside} opened={props.opened} reduced={props.reduced} photoOpen={props.photoOpen}/><ScenePostprocessing photoOpen={props.photoOpen}/>{props.settings.fps&&<Stats/>}</Canvas>
}

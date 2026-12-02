import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

const glassVertex=`varying vec3 vNormal; varying vec3 vView; void main(){vec4 p=modelViewMatrix*vec4(position,1.); vNormal=normalize(normalMatrix*normal);vView=normalize(-p.xyz);gl_Position=projectionMatrix*p;}`;
const glassFragment=`varying vec3 vNormal; varying vec3 vView; void main(){vec3 n=normalize(vNormal);float rim=pow(1.-abs(dot(n,normalize(vView))),5.);float streak=pow(max(0.,dot(n,normalize(vec3(-.65,.6,1.)))),85.);float streak2=pow(max(0.,dot(n,normalize(vec3(.8,.3,.65)))),120.);vec3 col=mix(vec3(.23,.56,.82),vec3(.75,.9,1.),rim);gl_FragColor=vec4(col+streak*.7+streak2*.5,rim*.42+streak*.25+streak2*.16);}`;
export function Glass(){return <mesh renderOrder={5}><sphereGeometry args={[6.5,96,64,0,Math.PI*2,0,Math.acos(-4.4/6.5)]}/><shaderMaterial vertexShader={glassVertex} fragmentShader={glassFragment} transparent depthWrite={false} side={THREE.FrontSide}/></mesh>}

export function Snow({reduced,inside=true}:{reduced:boolean;inside?:boolean}){
 const ref=useRef<THREE.Points>(null);
 const data=useMemo(()=>{const a=new Float32Array((inside?220:160)*3);for(let i=0;i<a.length;i+=3){const p=new THREE.Vector3().randomDirection().multiplyScalar(Math.cbrt(Math.random())*(inside?6.1:24));if(inside){p.x*=.7;p.z*=.7}p.y=Math.max(inside?-4.1:-10,p.y);a.set(p.toArray(),i)}return a},[inside]);
 const positions=useMemo(()=>data.slice(),[data]);
 useFrame((state)=>{if(!ref.current||reduced)return;const attribute=ref.current.geometry.attributes.position;for(let i=0;i<data.length;i+=3){const lower=inside?-4.1:-10,span=inside?Math.sqrt(Math.max(0,37.21-data[i]*data[i]-data[i+2]*data[i+2]))-lower:26;positions[i]=data[i]+Math.sin(state.clock.elapsedTime*.3+i)*.045;positions[i+1]=lower+((data[i+1]-lower-state.clock.elapsedTime*(.16+i%5*.035))%span+span)%span;positions[i+2]=data[i+2]}attribute.needsUpdate=true});
 return <points ref={ref}><bufferGeometry><bufferAttribute attach="attributes-position" args={[positions,3]}/></bufferGeometry><pointsMaterial onBeforeCompile={shader=>{shader.fragmentShader=shader.fragmentShader.replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\n float snowRadius=length(gl_PointCoord-0.5); if(snowRadius>0.5) discard;');}} color={inside?'#e2f4ff':'#8cbddd'} size={inside?.017:.025} transparent opacity={inside?.5:.35} depthWrite={false} sizeAttenuation/></points>
}

export function Pedestal(){
 const ornaments=useMemo(()=>Array.from({length:48},(_,i)=>{const a=i/48*Math.PI*2;return [Math.cos(a)*4.78,-5.02,Math.sin(a)*4.78] as [number,number,number]}),[]);
 return <group>
  <mesh position={[0,-4.42,0]}><cylinderGeometry args={[4.72,4.8,.18,96]}/><meshStandardMaterial color="#e6f3ff" roughness={.65}/></mesh>
  <mesh position={[0,-4.68,0]}><cylinderGeometry args={[4.8,4.7,.36,96]}/><meshStandardMaterial color="#8f592c" metalness={.8} roughness={.24}/></mesh>
  <mesh position={[0,-5.02,0]}><cylinderGeometry args={[4.7,4.84,.45,96]}/><meshStandardMaterial color="#49221b" metalness={.5} roughness={.3}/></mesh>
  <mesh position={[0,-5.37,0]}><cylinderGeometry args={[4.84,5.02,.24,96]}/><meshStandardMaterial color="#a47c42" metalness={.85} roughness={.22}/></mesh>
  {[-4.52,-4.82,-5.27,-5.5].map((y,i)=><mesh key={y} position={[0,y,0]} rotation={[Math.PI/2,0,0]}><torusGeometry args={[i===3?4.98:4.78,.055,8,96]}/><meshStandardMaterial color="#dfbe7e" metalness={.85} roughness={.2}/></mesh>)}
  {ornaments.map((p,i)=><mesh key={i} position={p} rotation={[0,-i/48*Math.PI*2,Math.PI/4]}><octahedronGeometry args={[.12]}/><meshStandardMaterial color="#d2a463" metalness={.7} roughness={.3}/></mesh>)}
  <mesh position={[0,-4.34,0]} scale={[4.6,.17,4.6]}><sphereGeometry args={[1,64,32]}/><meshStandardMaterial color="#e2eeff" roughness={.8}/></mesh>
 </group>
}

export function Cabin(){return <group position={[2.55,-4.23,1.1]} rotation={[0,-.3,0]} scale={.7}>
 <mesh position={[0,.7,0]}><boxGeometry args={[1.7,1.4,1.45]}/><meshStandardMaterial color="#9c4c25" roughness={.8}/></mesh>
 {[-1,1].map(side=><mesh key={side} position={[side*.48,1.65,0]} rotation={[0,0,-side*.6]}><boxGeometry args={[1.22,.14,1.8]}/><meshStandardMaterial color="#f0f6ff" roughness={.8}/></mesh>)}
 <mesh position={[0,.52,.74]}><boxGeometry args={[.42,1.05,.04]}/><meshStandardMaterial color="#63271b"/></mesh>
 {[-.55,.55].map(x=><mesh key={x} position={[x,.85,.75]}><boxGeometry args={[.32,.4,.04]}/><meshStandardMaterial color="#ffc06d" emissive="#ff9b3a" emissiveIntensity={1.5}/></mesh>)}
 <mesh position={[.48,1.95,-.2]}><boxGeometry args={[.28,.7,.3]}/><meshStandardMaterial color="#713e31"/></mesh>
 </group>}

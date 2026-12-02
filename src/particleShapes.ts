export type ParticleShape='TREE'|'CLOUD'|'WREATH'|'HEART';
export type Quality='standard'|'high';
export function createShapes(count:number,random= Math.random){
 const shapes={TREE:new Float32Array(count*3),CLOUD:new Float32Array(count*3),WREATH:new Float32Array(count*3),HEART:new Float32Array(count*3)};
 const seed=new Float32Array(count),band=new Float32Array(count);
 for(let i=0;i<count;i++){
  seed[i]=random();band[i]=i>=count-1500?1:0;
  const t=band[i]?(i-count+1500)/1499:i/(count-1501),h=t*6,r=(1-t)*2.2,a=t*Math.PI*2*(band[i]?6:85);
  const jitter=band[i]?0:.045;
  shapes.TREE.set([Math.cos(a)*r+(random()-.5)*jitter,h-3,Math.sin(a)*r+(random()-.5)*jitter],i*3);
  const az=random()*Math.PI*2,z=random()*2-1,rad=Math.cbrt(random())*3.2,rr=Math.sqrt(1-z*z)*rad;
  shapes.CLOUD.set([Math.cos(az)*rr,z*rad,Math.sin(az)*rr],i*3);
  const v=random()*Math.PI*2,wa=t*Math.PI*2*37,wr=2.4+.55*Math.cos(v);
  shapes.WREATH.set([wr*Math.cos(wa),wr*Math.sin(wa),.55*Math.sin(v)],i*3);
  const ha=t*Math.PI*2,hx=16*Math.pow(Math.sin(ha),3)/5.2,hy=(13*Math.cos(ha)-5*Math.cos(2*ha)-2*Math.cos(3*ha)-Math.cos(4*ha))/5.2;
  const depth=(random()-.5)*1.1,fill=.7+random()*.3;
  shapes.HEART.set([hx*fill,hy*fill+.3,depth*Math.sin(ha)],i*3);
 }
 return {shapes,seed,band};
}
export function morphProgress(elapsed:number,seed:number,reduced=false){const p=reduced?1:Math.max(0,Math.min(1,(elapsed-seed*.4)/1.6));return p<.5?4*p*p*p:1-Math.pow(-2*p+2,3)/2}

export function photoAnchor(shape:ParticleShape,index:number,total:number):[number,number,number]{
 const t=index/Math.max(1,total-1),a=index/Math.max(1,total)*Math.PI*2;
 if(shape==='WREATH')return [Math.sin(a)*4.45,Math.cos(a)*4.45,.8];
 if(shape==='HEART'){const h=a+Math.PI;return [16*Math.pow(Math.sin(h),3)/5.2*1.7,(13*Math.cos(h)-5*Math.cos(2*h)-2*Math.cos(3*h)-Math.cos(4*h))/5.2*1.7+.5,.6]}
 if(shape==='CLOUD'){const z=1-2*(index+.5)/Math.max(1,total),r=Math.sqrt(1-z*z)*5.4,angle=index*2.399963;return [Math.cos(angle)*r,z*4.8,Math.sin(angle)*r]}
 const h=.8+t*7.5,r=(1-h/10)*4.05,angle=index*.95;return [Math.cos(angle)*r,h-4.6,Math.sin(angle)*r];
}

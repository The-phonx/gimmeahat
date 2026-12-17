const fs=require('fs');
const code=['model','physics'].map(f=>fs.readFileSync(__dirname+'/../src/studio/'+f+'.js','utf8')).join('\n');
const {shape,solveDrape,project,sub3,profile}=new Function(code+';return {shape,solveDrape,project,sub3,profile}')();
for(const len of [40,60,100,158,300]){
 let minGap=20,bad=0,over=0,pivot=0,minRadius=100,radius=0,stretch=0,steps=0;
 let tipMin=1e6,tipMax=0,Rbound=0;
 for(const roll of [-180,-150,-105,-80,-45,0,45,80,105,150])for(const pitch of [-65,-30,0,30,65])for(const yaw of [-120,-60,0,60,120,180]){
  const s={len,yaw,pitch,roll,fur:len===300?100:62,band:47,pom:100,circumference:100,virtualHead:true},q=shape(s),P=project(s);
  const {step,points,ball,rest}=solveDrape(s,q);
  Rbound=Math.hypot(...rest[0])+step.reduce((a,b)=>a+b)+q.R*1.50;
  const tip=P(...ball),top=P(...points[0]);
  minRadius=Math.min(minRadius,Math.hypot(...tip)+q.R);radius=Math.max(radius,Math.hypot(...tip)+q.R);
  tipMin=Math.min(tipMin,top[1]-tip[1]);tipMax=Math.max(tipMax,top[1]-tip[1]);
  let err=0;
  for(let i=1;i<points.length;i++)err=Math.max(err,Math.abs(Math.hypot(...sub3(points[i],points[i-1]))/step[i]-1));
  stretch=Math.max(stretch,err);
  let gap=Math.hypot(Math.max(0,ball[1]-q.lift-.02),Math.max(0,Math.hypot(ball[0],ball[2])-.922*q.fit))-q.R;
  if(gap<0)bad++;minGap=Math.min(minGap,gap);
  if(tip[1]>top[1])over++;steps++;
 }
 console.log({len,bad,over,steps,minGap,stretch,tipMin,tipMax,minRadius,radius,Rbound})
}

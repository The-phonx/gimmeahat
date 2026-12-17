const {states,audit,solveDrape,shape}=require('./qaCloth.cjs');
const len=Number(process.argv[2])||4000;
let n=0,hit=0,ball=0,bad=0,deep=0,checked=0;
const run=[];
for(let i=0;i<len;i++){
 const base=states[250+Math.floor(Math.random()*200)];
 const s={...base,len:130+170*Math.random(),pitch:130*Math.random()-65,yaw:Math.random()*360-180,roll:Math.random()*105-180,swingX:Math.random()*.56-.28,swingZ:Math.random()*.46-.23,style:i%3};
 const a=solveDrape(s,shape(s));
 if(a.contacts>0){n++;run.push({i,s,count:a.contacts})}
 if(i%19===1&&!a.contacts)run.push({i,s,count:a.contacts})
}
run.sort((a,b)=>b.count-a.count);
const out=[];
for(const {s,i,count} of run.slice(0,600)){
 checked++;
 const m=audit(s,true);
 if(m.cnt>0)hit++;
 if(m.gap<0)ball++;
 if(m.stretch>.00001)bad++;
 if(m.far)deep++;
 if(m.far||m.cnt||m.gap<0||m.stretch>.00001){if(out.length<5)console.log(i,count,m.cnt,m.worst,m.gap,m.stretch);out.push({i,count,m,s})}
}
require('fs').writeFileSync(__dirname+'/contact-fails.json',JSON.stringify(out));
console.log({len,n,checked,hit,deep,ball,bad,highest:run[0].count});

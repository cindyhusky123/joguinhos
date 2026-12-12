import { spin } from './engine.mjs';
let bet=0,win=0,n=6_000_000,hit=0,feat=0;
for(let i=0;i<n;i++){const s=spin(1,1);bet+=5;win+=s.result.total;if(s.result.total)hit++;if(s.steps.length>1)feat++;}
console.log({spins:n,rtpEstimado:(win/bet*100).toFixed(2)+'%',hitRate:(hit/n*100).toFixed(1)+'%',feature:(feat/n*100).toFixed(1)+'%'});


(function(root){'use strict';
// Bounded grid A*: diagonal corner checks and swept segments share movement collision.
function segment(a,b,blocked,step=.2){let n=Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/step);for(let i=1;i<=n;i++)if(blocked(a.x+(b.x-a.x)*i/n,a.z+(b.z-a.z)*i/n))return false;return true}
function path(start,target,blocked,reach=3.4){let step=.8,key=(x,z)=>x+','+z,open=[{x:0,z:0,g:0,f:0}],best=new Map([[key(0,0),0]]),closed=new Set(),origin={x:start.x,z:start.z},finish=null,iterations=0;
 while(open.length&&iterations++<2400){let min=0;for(let i=1;i<open.length;i++)if(open[i].f<open[min].f)min=i;let n=open.splice(min,1)[0],k=key(n.x,n.z);if(closed.has(k))continue;closed.add(k);let p={x:origin.x+n.x*step,z:origin.z+n.z*step};if(Math.hypot(p.x-target.x,p.z-target.z)<reach&&segment(p,target,(x,z)=>Math.hypot(x-target.x,z-target.z)>.9&&blocked(x,z))){finish=n;break}
 for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++){if(!dx&&!dz)continue;let x=n.x+dx,z=n.z+dz;if(Math.abs(x)>32||Math.abs(z)>32)continue;let q={x:origin.x+x*step,z:origin.z+z*step},nk=key(x,z),g=n.g+Math.hypot(dx,dz)*step;if(closed.has(nk)||g>=(best.get(nk)??Infinity)||!segment(p,q,blocked))continue;if(dx&&dz&&(blocked(q.x,p.z)||blocked(p.x,q.z)))continue;best.set(nk,g);open.push({x,z,g,f:g+Math.max(0,Math.hypot(q.x-target.x,q.z-target.z)-reach),parent:n})}}
 if(!finish)return null;let result=[];for(let n=finish;n.parent;n=n.parent)result.push({x:origin.x+n.x*step,z:origin.z+n.z*step});return result.reverse();
}
root.OutlandNavigation={segment,path};if(typeof module!=='undefined')module.exports=root.OutlandNavigation;
})(globalThis);

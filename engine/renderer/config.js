const presets={potato:{far:62,dpr:.75,chunks:1,target:30},mobile:{far:82,dpr:1,chunks:1,target:30},medium:{far:105,dpr:1.25,chunks:1,target:30},high:{far:136,dpr:1.6,chunks:2,target:60},ultra:{far:170,dpr:2,chunks:2,target:60}};
// Legacy 'low' is an alias, not a second entry in the menu cycle.
Object.defineProperty(presets,'low',{value:presets.mobile,enumerable:false});
const graphicsSettings=Object.freeze({exposure:1.20,lodNear:50,lodFar:66,shadowSizes:Object.freeze({medium:768,high:1024,ultra:2048}),shadowRanges:Object.freeze({medium:32,high:36,ultra:44}),shadowFilters:Object.freeze({medium:1,high:1.25,ultra:1.65})});

// G03.01: one deterministic lighting state for the world, sky and diagnostics.
// All palette entries are display-space horizon colors; shader lighting is linear.
function sceneLighting(clock,weather=0,flash=0,interior=false){
 const clamp01=x=>Math.max(0,Math.min(1,x)),lerp=(a,b,t)=>a+(b-a)*t;
 const smooth=(a,b,x)=>{const t=clamp01((x-a)/(b-a));return t*t*(3-2*t);};
 const blend=(a,b,t)=>a.map((v,i)=>lerp(v,b[i],t));
 const unit=v=>{const n=Math.hypot(...v)||1;return v.map(x=>x/n);};
 const angle=(clock-6)*Math.PI/12,solar=Math.sin(angle),horizontal=Math.cos(angle)*.86;
 const storm=clamp01(weather),bolt=clamp01(flash),day=smooth(-.16,.55,solar);
 const warmth=(1-smooth(.08,.58,Math.abs(solar)))*smooth(-.20,.03,solar);
 const sunEnergy=smooth(-.035,.28,solar)*(1-storm*.76)*(interior?.12:1);
 const daylight=Math.max(.10,Math.min(1,lerp(.17,1,day)*(1-storm*.26)+bolt*.48));
 let fog=blend([.080,.112,.180],[.59,.70,.78],day);
 fog=blend(fog,[.76,.48,.30],warmth*.38);
 fog=blend(fog,blend([.12,.16,.22],[.43,.49,.55],day),storm*.55);
 if(interior)fog=fog.map(v=>v*.66);
 return {solar,daylight:interior?Math.min(daylight,.32):daylight,sunEnergy,
   sunWarm:warmth,storm,flash:bolt,fog,
   sunDir:unit([horizontal,solar,.43]),lightDir:unit([horizontal,Math.max(.12,solar),.43]),
   exposure:graphicsSettings.exposure*lerp(1.27,.94,day)*(interior?1.06:1)*(1-bolt*.13)};
}

// G03.05 — atmospheric parameters are transient, independent of save data.
function sceneAtmosphere(lighting,quality,interior=false){
 const dawn=lighting.sunWarm,storm=lighting.storm,night=1-Math.max(0,Math.min(1,lighting.daylight));
 const mist=interior?.0015:.0045+dawn*.010+storm*.009+night*.002;
 const shafts=interior?0:quality==='ultra'?.25:quality==='high'?.18:0;
 return {mist,shafts:shafts*(.45+.55*dawn)*(1-storm*.72),heightFalloff:.115,interior:interior?1:0};
}

// G03.09: global particle budgets, not per emitter. Legacy low aliases mobile.
const environmentFXPresets=Object.freeze({
 potato:Object.freeze({limit:24,emitters:2,rain:30,ambient:.35}),
 mobile:Object.freeze({limit:48,emitters:3,rain:55,ambient:.55}),
 medium:Object.freeze({limit:80,emitters:4,rain:90,ambient:.8}),
 high:Object.freeze({limit:128,emitters:5,rain:135,ambient:1}),
 ultra:Object.freeze({limit:192,emitters:6,rain:190,ambient:1.25})
});

// G03.10: streaming work budgets and LOD hysteresis; world distances unchanged.
const streamingProfiles=Object.freeze({
 potato:Object.freeze({near:0,far:0,workMs:2,decorShadow:0}),
 mobile:Object.freeze({near:0,far:0,workMs:3,decorShadow:0}),
 medium:Object.freeze({near:42,far:56,workMs:3,decorShadow:0}),
 high:Object.freeze({near:50,far:66,workMs:4,decorShadow:24}),
 ultra:Object.freeze({near:56,far:72,workMs:5,decorShadow:32})
});

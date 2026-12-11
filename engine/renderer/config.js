const presets={potato:{far:62,dpr:.75,chunks:1,target:30},mobile:{far:82,dpr:1,chunks:1,target:30},medium:{far:105,dpr:1.25,chunks:1,target:30},high:{far:136,dpr:1.6,chunks:2,target:60},ultra:{far:170,dpr:2,chunks:2,target:60}};
// Legacy 'low' is an alias, not a second entry in the menu cycle.
Object.defineProperty(presets,'low',{value:presets.mobile,enumerable:false});
const graphicsSettings=Object.freeze({exposure:1.20,lodNear:50,lodFar:66,shadowSizes:Object.freeze({medium:768,high:1024,ultra:2048})});

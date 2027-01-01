const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync('index.html','utf8');
const between=(a,b)=>{let i=html.indexOf(a),j=html.indexOf(b,i);assert.ok(i>=0&&j>i);return html.slice(i,j)};
const engine=between('const groups=','let x=0')+between('const domains=',';')+';'+between('function physicsReason','const importInput')+between('/* BUILD_KNOWLEDGE_START */','/* BUILD_KNOWLEDGE_END */');
const ctx=vm.createContext({console,fetch:async path=>{if(!fs.existsSync(path))return {ok:false};return {ok:true,json:async()=>JSON.parse(fs.readFileSync(path,'utf8')),arrayBuffer:async()=>{let b=fs.readFileSync(path);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)}}}});
vm.runInContext(engine+'\nthis.ask=answerQuestion;this.mesh=cadTriangles;this.stl=cadSTL;',ctx);
const cases=[
 ['Generate a cube','cube',8000],
 ['Make me a 50mm cube','cube',125000],
 ['Generate a 3D model of a rectangular block measuring 50 x 30 x 20 mm','cuboid',30000],
 ['Make a sphere with diameter 40 mm','sphere',4*Math.PI*20**3/3],
 ['Create a cylinder with height 45 mm and diameter 30 mm','cylinder',Math.PI*15**2*45],
 ['Make a hollow tube with outer diameter 30 mm, inner diameter 20 mm and height 50 mm','tube',Math.PI*(15**2-10**2)*50],
 ['Generate a pipe with outer diameter 40 mm, wall thickness 3 mm and height 80 mm','tube',Math.PI*(20**2-17**2)*80],
 ['Build a cone with radius 25 mm and height 40 mm','cone',Math.PI*25**2*40/3],
 ['Create a cube with side length 2 cm','cube',8000],
 ['Generate a cuboid with dimensions 2 cm x 30 mm x 0.04 m','cuboid',24000],
 ['Make a rectangular plate 90 x 70 x 8 mm with four 6 mm diameter holes, each positioned 12 mm from its nearest two edges','corner-plate',90*70*8-4*Math.PI*3**2*8],
 ['Create a plate 160 x 90 x 5 mm with 4 12 mm diameter holes, each positioned 18 mm from its nearest two edges','corner-plate',160*90*5-4*Math.PI*6**2*5]
];
const vertex=v=>v.map(x=>Math.round(x*1e7)).join(',');
function checkMesh(T,ideal){
 const edges=new Map();let vol=0;
 for(const [a,b,c] of T){
  assert.ok([...a,...b,...c].every(Number.isFinite));
  assert.ok(new Set([a,b,c].map(vertex)).size===3,'degenerate triangle');
  for(const [x,y] of [[a,b],[b,c],[c,a]]){
   const p=vertex(x),q=vertex(y),key=[p,q].sort().join('|'),v=edges.get(key)||[0,0];
   v[0]++;v[1]+=p<q?1:-1;edges.set(key,v)
  }
  vol+=(a[0]*(b[1]*c[2]-b[2]*c[1])+a[1]*(b[2]*c[0]-b[0]*c[2])+a[2]*(b[0]*c[1]-b[1]*c[0]))/6;
 }
 assert.ok([...edges.values()].every(([n,d])=>n===2&&d===0),'mesh not closed or oriented');
 assert.ok(Math.abs(vol-ideal)/ideal<.012,'mesh volume differs from ideal geometry: '+vol+' vs '+ideal);
 return vol
}
(async()=>{for(const [q,k,v] of cases){const r=await ctx.ask(q,null);assert.equal(r.status,'solved',q+' — '+r.message);assert.equal(r.plan.kind,k);const t=ctx.mesh(r.plan);assert.ok(t.length);const volume=checkMesh(t,v);const stl=ctx.stl(t);assert.equal(stl.byteLength,84+50*t.length);assert.equal(new DataView(stl).getUint32(80,true),t.length);console.log(JSON.stringify({q,kind:k,triangles:t.length,volume,stlBytes:stl.byteLength}))}
 for(const q of ['Make a cube -20 mm','Generate a tube with outer diameter 20 mm and inner diameter 30 mm and height 10 mm','Build a cylinder with radius 20 mm','Make a cube with holes','Create a cylinder with radius 10 mm and diameter 40 mm and height 30 mm']){let r=await ctx.ask(q,null);assert.ok(!r.plan&&r.status!=='solved',q+' silently generated an invalid shape: '+r.message)}
 console.log('CAD_TESTS 17 PASS — all generated meshes watertight, oriented and volume-checked')
})().catch(e=>{console.error(e);process.exitCode=1});

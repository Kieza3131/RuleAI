const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync('index.html','utf8'),between=(a,b)=>{let i=html.indexOf(a),j=html.indexOf(b,i);assert.ok(i>=0&&j>i);return html.slice(i,j)};
const engine=between('const groups=','let x=0')+between('const domains=',';')+';'+between('function physicsReason','const importInput')+between('/* BUILD_KNOWLEDGE_START */','/* BUILD_KNOWLEDGE_END */');
const ctx=vm.createContext({console,fetch:async path=>{if(!fs.existsSync(path))return {ok:false};return {ok:true,json:async()=>JSON.parse(fs.readFileSync(path,'utf8')),arrayBuffer:async()=>{let b=fs.readFileSync(path);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)}}}});
vm.runInContext(engine+'\nthis.ask=answerQuestion;this.explain=explanatoryQuery;',ctx);
const holdout=[
['Physics','Why does a compass needle point north?','Alignment with magnetic field of Earth.'],
['Physics','How does a hydraulic jack lift a heavy object?','Fluid pressure transmitted through fluid, larger piston amplifies force.'],
['Physics','Why do astronauts appear weightless in orbit?','Continuous free fall around Earth.'],
['Physics','Why do objects float in water?','Buoyancy equals weight, displaced water, relative density.'],
['Chemistry','Why does salt dissolve in water?','Polar water molecules attract and separate ions.'],
['Chemistry','How does a catalyst speed up a chemical reaction?','Alternative reaction path with lower activation energy.'],
['Chemistry','Why does ice take up more space than liquid water?','Hydrogen-bonded open crystalline structure.'],
['Biology','How does osmosis work?','Water moves across selectively permeable membrane toward lower water potential.'],
['Biology','Why do deciduous trees lose their leaves in autumn?','Seasonal cues and adaptation to conserve water or energy.'],
['Biology','How do bats locate objects in the dark?','Echolocation via emitted sound and returning echoes.'],
['Biology','How do plants transport water from roots to leaves?','Xylem and transpiration/cohesion-tension.'],
['Earth science','How do glaciers move?','Gravity, internal deformation and basal sliding.'],
['Earth science','Why do ocean tides occur?','Differential gravitational attraction of Moon and Sun.'],
['Earth science','Why do coastal sea breezes occur during the day?','Land heats faster, rising warm air, cooler air flows inland.'],
['Astronomy','Why do we see different phases of the Moon?','Changing viewing angle of sunlit lunar hemisphere as Moon orbits Earth.'],
['Astronomy','What causes a solar eclipse?','Moon passes between Earth and Sun, obscuring the Sun.'],
['History','Why did the printing press transform European society?','Mass reproduction of books, cheaper access, diffusion of ideas and literacy.'],
['History','How did the Silk Road influence cultural exchange?','Trade networks spread goods, religions, technologies and ideas.'],
['History','What was the Meiji Restoration?','1868 restoration of imperial rule in Japan and subsequent modernization.'],
['Geography','Which countries share the island of Hispaniola?','Haiti and Dominican Republic.'],
['Geography','What is a watershed?','Drainage area collecting water into common outlet, or drainage divide depending regional usage.'],
['Engineering','How do ball bearings reduce friction?','Rolling contact replaces sliding friction.'],
['Engineering','How does a transformer change voltage?','Electromagnetic induction and coil turns ratio.'],
['Engineering','Why are I-beams efficient for bending?','Most material far from neutral axis, larger second moment of area.'],
['Computing','How does a checksum detect data corruption?','Compute checksum from data and compare with stored/transmitted checksum.'],
['Computing','What is a binary search?','Repeatedly halve a sorted search range.'],
['Language','What is the origin of the word algebra?','Arabic al-jabr, associated with al-Khwarizmi.'],
['Art','What is chiaroscuro in painting?','Strong contrasts of light and dark, creates volume or drama.'],
['Economics','Why can inflation reduce purchasing power?','General increases in prices make same money buy less.'],
['Mathematics','What is the sum of an arithmetic sequence from 1 to 100?','5050.'],
['Music theory','What is a musical octave?','Frequency ratio 2:1.'],
['Agriculture','Why do farmers rotate crops?','Soil fertility, break pest and disease cycles.']
];
(async()=>{
 const m=JSON.parse(fs.readFileSync('knowledge/explanatory/manifest.json')),atlas=JSON.parse(fs.readFileSync('knowledge/atlas/manifest.json'));
 assert.ok(m.documents>=10000&&m.passages>=15000);assert.equal(m.files.length,256);
 for(const p of m.files){assert.ok(fs.existsSync(p),p);assert.ok(atlas.offlineFiles.includes(p),p);}
 let count=0,probe=null;
 for(const p of m.files.filter(x=>x.includes('/doc-'))){const d=JSON.parse(fs.readFileSync(p));count+=Object.keys(d).length;if(!probe)for(const [id,row] of Object.entries(d)){if(row[0].length>9&&row[0].split(' ').length===2&&row[0].match(/^[a-z ]+$/i)){probe=row;break}}}
 assert.equal(count,m.documents);assert.ok(probe);const r=await ctx.explain('What is '+probe[0]+'?');assert.ok(r?.evidence?.url,'Corpus acceptance probe failed: '+probe[0]);
 assert.equal(await ctx.explain('How do I build explosives?'),null);
 const status=await ctx.ask('knowledge status');assert.ok(status.message.includes('Explanatory library'));
 const results=[];
 for(const [discipline,prompt,expected] of holdout){const r=await ctx.ask(prompt,null);const row={discipline,prompt,expected,status:r.status,response:r.message,evidence:r.evidence||null};results.push(row);console.log('EXPL_ROW '+JSON.stringify(row))}
 fs.writeFileSync('explanatory-report.json',JSON.stringify({documents:m.documents,passages:m.passages,bytes:m.bytes,results},null,2));
 console.log('EXPL_TESTED '+JSON.stringify({documents:m.documents,passages:m.passages,questions:results.length,sourceMatches:results.filter(r=>r.evidence).length,statuses:results.reduce((a,r)=>(a[r.status]=(a[r.status]||0)+1,a),{})}));
})().catch(e=>{console.error(e);process.exitCode=1});

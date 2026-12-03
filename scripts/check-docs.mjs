import fs from 'node:fs';
import path from 'node:path';
const expected=['ARCHITECTURE.md','DESIGN_SYSTEM.md','PRD.md','SRS.md'];
const actual=fs.readdirSync('docs').sort();
const problems=[];
if(JSON.stringify(actual)!==JSON.stringify(expected))problems.push('docs must contain only the four current sources');
const files=['README.md','CHANGELOG.md',...expected.map(f=>'docs/'+f)];let links=0;
for(const file of files){const text=fs.readFileSync(file,'utf8');for(const match of text.matchAll(/\]\((?:<([^>]+)>|([^\s)]+))\)/g)){const target=match[1]??match[2];if(/^(?:https?:|mailto:|tel:|#)/.test(target))continue;links++;const local=decodeURIComponent(target.split('#')[0]);if(!fs.existsSync(path.resolve(path.dirname(file),local)))problems.push(file+': '+target);}}
console.log(JSON.stringify({documents:files.length,localLinks:links,problems}));if(problems.length)process.exitCode=1;
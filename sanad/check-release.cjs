// Standalone Sanad release gate: node sanad/check-release.cjs
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const pages=['index.html','admin.html'],scripts=['sanad-demo.js','sanad-admin-demo.js'];
for(const file of pages){
 const html=fs.readFileSync(path.join(__dirname,file),'utf8');
 assert.match(html,/<html[^>]*lang=/i);
 assert.match(html,/<meta\s+name="viewport"/i);
 const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
 assert.equal(new Set(ids).size,ids.length);
 for(const [,url] of html.matchAll(/\b(?:src|href)="([^"]+)"/g)){
  if(url.startsWith('#'))continue;
  const target=url.split(/[?#]/)[0].replace(/^\.\//,'');
  assert.ok([...pages,...scripts].includes(target),file+' external dependency: '+url);
  assert.ok(fs.existsSync(path.join(__dirname,target)));
 }
 for(const [,body] of html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi))new vm.Script(body);
}
for(const file of scripts){
 const source=fs.readFileSync(path.join(__dirname,file),'utf8');
 new vm.Script(source);
 assert.doesNotMatch(source,/\b(?:fetch|XMLHttpRequest|WebSocket|sendBeacon)\s*\(/);
 assert.match(source,/sanad_preview_requests_v1/);
}
console.log('PASS standalone Sanad release gate');

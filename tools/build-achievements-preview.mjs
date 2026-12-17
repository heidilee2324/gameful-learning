import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
const dist=path.join(root,fs.existsSync(path.join(root,'achievements'))?'achievements':'dist');
const tasks=path.join(root,'daily-tasks');
const strip=source=>source.replace(/^import .+;\r?\n/gm,'').replace(/^export \{[^}]+\} from .+;\r?\n/gm,'').replace(/^export (?=(?:const|class|function)\b)/gm,'');
const read=(dir,file)=>fs.readFileSync(path.join(dir,file),'utf8');
const taskFiles=['daily-scenarios-extra.js','daily-scenarios-data.js','daily-scenarios-state.js','daily-tasks-data.js','daily-tasks-engine.js','daily-tasks.js'];
const taskScripts=taskFiles.map(file=>strip(read(tasks,file))).join('\n');
const taskBundle=`window.__teacherTaskPreview=(()=>{${taskScripts}\nreturn {mountTeacherTasks,grantTicketToStorage};})();\n`;
const files=['achievements-data.js','achievements-engine.js','achievements-art.js','achievements.js','app.js'];
const scripts=files.map(file=>{
  let source=strip(read(dist,file));
  if(file==='app.js') {
    source=source.replace('new URLSearchParams(location.search)','new URLSearchParams(location.search || "?demo=1")');
    // The single-file preview has no separate scenario page to navigate to.
    source=source.replace("if(destination.module==='scenario') {", "if(destination.module==='scenario') return false;\n  if(false) {");
  }
  return source;
}).join('\n');
const js=`${taskBundle}const {grantTicketToStorage}=window.__teacherTaskPreview;\n${scripts}`;
new Function(js);
const css=read(dist,'styles.css')+'\n'+read(dist,'achievements.css')+'\n'+read(tasks,'daily-tasks.css');
const html=read(dist,'index.html').replace(/<link rel="stylesheet"[^>]*>/g,'').replace('<script type="module" src="./app.js"></script>',()=>`<style>${css}</style>`).replace('</body>',()=>`<script>(()=>{${js}\n})();</script></body>`);
const output=path.join(root,'成就收藏冊-離線預覽.html');
fs.writeFileSync(output,html);
console.log(output);

(function(global){
'use strict';
const LEVELS=['Critical','High','Normal'];
const SECTIONS=Array.from({length:22},(_,i)=>'Section '+(i+1));
const r=(v)=>String(v==null?'':v).trim();
const get=(obj,keys)=>{for(const k of keys){if(obj&&r(obj[k]))return r(obj[k]);}return '';};
function priority(row){
 const p=r(typeof row==='object'?get(row,['Priority','प्राथमिकता']):row).toLowerCase();
 if(p==='critical')return 'Critical';
 if(p==='high')return 'High';
 return 'Normal';
}
function section(row){
 const s=r(typeof row==='object'?get(row,['Section','प्रशाखा']):row);
 if(!s)return 'Unassigned';
 const m=s.match(/^(?:(?:section|sec|प्रशाखा|शाखा)\s*[-:#./ ]*)?(0?[1-9]|1\d|2[0-2])(?:\s*(?:section|sec|प्रशाखा|शाखा))?$/i);
 return m?'Section '+Number(m[1]):s;
}
function officer(row){return get(row,['Officer','संबंधित पदाधिकारी','Responsible Officer/Section'])||'Unassigned';}
function status(row){return get(row,['Current Status','Status','स्थिति'])||'—';}
function due(row){return get(row,['Target Date','Due Date','लक्ष्य तिथि'])||'';}
function id(row){return get(row,['Task ID','क्रमांक','ID'])||'';}
function text(row){return get(row,['Task','कार्य','Title'])||'';}
function isArchived(row){return /^yes|true|1$/i.test(get(row,['Archived']));}
function rank(p){return LEVELS.indexOf(p);}
function secRank(s){const m=section(s).match(/^Section (\d+)$/);return m?Number(m[1]):9999;}
function compareSection(a,b){const x=section(a),y=section(b);return secRank(x)-secRank(y)||x.localeCompare(y,'en',{numeric:true});}
function parseDate(input){
 const s=r(input),iso=s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/),ind=s.match(/^(\d{1,2})[.\-/](\d{1,2})[.\-/](\d{4})/);
 if(iso)return Number(iso[1])*10000+Number(iso[2])*100+Number(iso[3]);
 if(ind)return Number(ind[3])*10000+Number(ind[2])*100+Number(ind[1]);
 const d=new Date(s);return Number.isNaN(d.getTime())?99999999:d.getFullYear()*10000+(d.getMonth()+1)*100+d.getDate();
}
function compareDue(a,b){return parseDate(due(a))-parseDate(due(b));}
function sort(rows,mode='priorityDue'){
 return [...(rows||[])].sort((a,b)=>{
   const pr=rank(priority(a))-rank(priority(b));if(pr)return pr;
   if(mode==='prioritySection'){const s=compareSection(a,b);if(s)return s;}
   if(mode==='priorityOfficer'){const o=officer(a).localeCompare(officer(b),'en',{numeric:true});if(o)return o;}
   const d=compareDue(a,b);if(d)return d;
   return id(a).localeCompare(id(b),'en',{numeric:true});
 });
}
function groups(rows,mode='priority'){
 const active=(rows||[]).filter(x=>!isArchived(x));
 if(mode==='section'){
  const map=new Map();for(const row of active){const k=section(row);if(!map.has(k))map.set(k,[]);map.get(k).push(row);}
  return [...map.keys()].sort(compareSection).map(k=>({name:k,tasks:sort(map.get(k))}));
 }
 if(mode==='officer'){
  const map=new Map();for(const row of active){const k=officer(row);if(!map.has(k))map.set(k,[]);map.get(k).push(row);}
  return [...map.keys()].sort((a,b)=>a.localeCompare(b,'en',{numeric:true})).map(k=>({name:k,tasks:sort(map.get(k))}));
 }
 return [{name:'Priority List',tasks:sort(active)}];
}
function escapeHTML(s){return String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function fmtDate(raw){
 const n=parseDate(raw);
 if(n===99999999)return r(raw)||'—';
 const s=String(n).padStart(8,'0');return s.slice(6,8)+'.'+s.slice(4,6)+'.'+s.slice(0,4);
}
global.SEPReview={LEVELS,SECTIONS,get,priority,section,officer,status,due,id,text,isArchived,sort,groups,parseDate,fmtDate,escapeHTML,compareSection};
})(window);

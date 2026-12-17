(function(global){
'use strict';
const R=global.SEPReview;
const HEADER=['Sl. No.','Task ID','Task','Officer','Section','Priority','Status','Due Date'];
const LABELS={priority:'Priority List',section:'Section-wise Review',officer:'Officer-wise Review'};
const COLORS={Critical:{bg:'FCE8E8',fg:'B42318'},High:{bg:'FFF0DA',fg:'AE5700'},Normal:{bg:'EDF9EE',fg:'176B3E'}};
const E=R.escapeHTML;
const pad=n=>String(n).padStart(2,'0');
function dateSlug(){const d=new Date();return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());}
function stamp(){const d=new Date();return pad(d.getDate())+'.'+pad(d.getMonth()+1)+'.'+d.getFullYear()+' '+pad(d.getHours())+':'+pad(d.getMinutes());}
function rows(tasks){
 let n=0;
 return R.groups(tasks,global.SEPReports.currentMode||'priority').map(g=>({
  name:g.name,items:g.tasks.map(t=>({
   serial:++n,id:R.id(t)||'—',task:R.text(t)||'—',officer:R.officer(t),
   section:R.section(t),priority:R.priority(t),status:R.status(t),due:R.fmtDate(R.due(t))
  }))
 }));
}
function model(tasks,mode){
 const groups=R.groups(tasks,mode);let serial=0;
 return {mode,caption:LABELS[mode]||LABELS.priority,stamp:stamp(),
  count:groups.reduce((n,g)=>n+g.tasks.length,0),
  groups:groups.map(g=>({name:g.name,items:g.tasks.map(t=>({
   serial:++serial,id:R.id(t)||'—',task:R.text(t)||'—',officer:R.officer(t),
   section:R.section(t),priority:R.priority(t),status:R.status(t),due:R.fmtDate(R.due(t))
  }))}))};
}
function tableHTML(m){
 const head='<thead><tr>'+HEADER.map(x=>'<th>'+E(x)+'</th>').join('')+'</tr></thead>';
 const body=m.groups.map(g=>{
  const label=(m.mode==='priority')?'':('<tr class="group"><td colspan="8">'+E(g.name)+' — '+g.items.length+' task(s)</td></tr>');
  return label+g.items.map(x=>{
   const values=[x.serial,x.id,x.task,x.officer,x.section,x.priority,x.status,x.due];
   return '<tr class="p-'+x.priority.toLowerCase()+'">'+values.map((v,i)=>'<td'+(i===5?' class="prio"':'')+'>'+E(v)+'</td>').join('')+'</tr>';
  }).join('');
 }).join('');
 return '<table>'+head+'<tbody>'+body+'</tbody></table>';
}
function innerHTML(m){
 return '<div class="reporthead"><strong>GOVERNMENT OF BIHAR</strong><br>Revenue &amp; Land Reforms Department<br>Secretary Executive Portal (SEP OS)<h1>MASTER TASK REGISTER</h1><div class="meta"><strong>'+E(m.caption)+'</strong><span>Generated: '+E(m.stamp)+' &nbsp; | &nbsp; Total tasks: '+m.count+'</span></div></div>'+tableHTML(m);
}
const CSS=`
*{box-sizing:border-box}
.report{width:272mm;background:white;color:#1c2c44;font-family:"Nirmala UI","Noto Sans Devanagari","Noto Sans",Arial,sans-serif;font-size:8.5pt;line-height:1.35}
.reporthead{text-align:center;border-bottom:2px solid #173d7b;padding:0 0 5mm;margin-bottom:4mm}
.reporthead strong{font-size:12pt}.reporthead h1{font-size:17pt;margin:2mm 0;color:#153a77;letter-spacing:.05em}
.reporthead .meta{display:flex;justify-content:space-between;font-size:9pt;margin-top:2mm}
.report table{width:100%;border-collapse:collapse;table-layout:fixed}
.report th,.report td{border:1px solid #b7c3d3;padding:2mm 1.5mm;vertical-align:top;word-break:normal;overflow-wrap:anywhere;white-space:normal}
.report th{background:#123e78!important;color:#fff!important;text-align:left;font-weight:700}
.report th:nth-child(1){width:5%}.report th:nth-child(2){width:10%}
.report th:nth-child(3){width:33%}.report th:nth-child(4){width:12%}
.report th:nth-child(5){width:12%}.report th:nth-child(6){width:9%}
.report th:nth-child(7){width:11%}.report th:nth-child(8){width:8%}
.report tbody tr:nth-child(even){background:#f7f9fc}
.report tr.p-critical{background:#ffebeb!important}.report tr.p-high{background:#fff0dc!important}.report tr.p-normal{background:#eff9f0!important}
.report .group{background:#dfe9f9!important;color:#153a77;font-weight:800;font-size:10pt}
.report .prio{font-weight:800}
.report tr{break-inside:avoid;page-break-inside:avoid}
.report thead{display:table-header-group}
@media print{@page{size:A4 landscape;margin:10mm}.report{width:100%}*{-webkit-print-color-adjust:exact!important;print-color-adjust:exact!important}}
`;
function buildDoc(m){return '<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><title>SEP '+E(m.caption)+'</title><style>'+CSS+'</style></head><body><div class="report">'+innerHTML(m)+'</div></body></html>';}
function fileName(m,ext){return 'SEP_Master_Tasks_'+m.mode+'_'+dateSlug()+'.'+ext;}
function busy(on,which){
 const list=['sepReportPdf','sepReportExcel','sepReportPrint'];
 list.forEach(id=>{const el=document.getElementById(id);if(el){el.disabled=on;if(!el.dataset.label)el.dataset.label=el.textContent;el.textContent=on&&id===which?'Generating…':el.dataset.label;}});
}
async function pdf(tasks,mode='priority',preview=false){
 const m=model(tasks,mode);if(typeof global.html2pdf!=='function')throw Error('PDF library unavailable');
 const host=document.createElement('div');
 host.style.cssText='position:fixed;left:-200vw;top:0;pointer-events:none;background:#fff';
 host.setAttribute('aria-hidden','true');
 document.body.appendChild(host);
 const opt={margin:[9,10,14,10],image:{type:'jpeg',quality:.97},
  html2canvas:{scale:1.8,useCORS:true,backgroundColor:'#ffffff',scrollX:0,scrollY:0},
  jsPDF:{unit:'mm',format:'a4',orientation:'landscape'},pagebreak:{mode:[]}};
 const pages=[];let sheet=null,body=null,rows=0,lastGroup=null;
 function newPage(){
  sheet=document.createElement('div');sheet.className='report';
  sheet.style.cssText='width:277mm;display:flow-root';
  sheet.innerHTML='<style>'+CSS.replace('*{box-sizing:border-box}', '.report,.report *{box-sizing:border-box}')+'</style>'+innerHTML({...m,groups:[]});
  host.appendChild(sheet);pages.push(sheet);body=sheet.querySelector('tbody');rows=0;lastGroup=null;
 }
 function place(group,item){
  const showLabel=m.mode!=='priority'&&lastGroup!==group;
  const previous=body.childElementCount;
  if(showLabel){
   const tr=document.createElement('tr');tr.className='group';
   const td=tr.insertCell();td.colSpan=8;
   td.textContent=group.name+(rows===0&&pages.length>1&&body.dataset.continuedGroup===group.name?' (continued)':'')+' — '+group.items.length+' task(s)';
   body.appendChild(tr);
  }
  const tr=document.createElement('tr');tr.className='p-'+item.priority.toLowerCase();
  [item.serial,item.id,item.task,item.officer,item.section,item.priority,item.status,item.due].forEach((v,i)=>{
   const td=tr.insertCell();td.textContent=v;if(i===5)td.className='prio';
  });
  body.appendChild(tr);
  if(rows&&sheet.getBoundingClientRect().height>sheet.getBoundingClientRect().width*182/277){
   const continued=lastGroup===group;
   while(body.childElementCount>previous)body.lastElementChild.remove();
   newPage();if(continued)body.dataset.continuedGroup=group.name;
   place(group,item);return;
  }
  rows++;lastGroup=group;
 }
 try{
  newPage();if(document.fonts&&document.fonts.ready)await document.fonts.ready;
  for(const g of m.groups)for(const item of g.items)place(g,item);
  const seed=document.createElement('canvas');seed.width=2;seed.height=1;
  const ctx=seed.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,2,1);
  const doc=await global.html2pdf().set(opt).from(seed,'canvas').toPdf().get('pdf');
  const pw=doc.internal.pageSize.getWidth(),ph=doc.internal.pageSize.getHeight();
  for(const page of pages){
   const canvas=await global.html2pdf().set(opt).from(page).toCanvas().get('canvas');
   if(!canvas.width||!canvas.height)throw Error('Report page did not render');
   const ratio=Math.min((pw-20)/canvas.width,(ph-24)/canvas.height);
   const width=canvas.width*ratio,height=canvas.height*ratio;
   doc.addPage();doc.addImage(canvas.toDataURL('image/jpeg',.97),'JPEG',(pw-width)/2,9,width,height);
   canvas.width=canvas.height=1;
  }
  doc.deletePage(1);
  const count=doc.internal.getNumberOfPages();
  for(let p=1;p<=count;p++){doc.setPage(p);doc.setTextColor(90,105,125);doc.setFontSize(8);doc.text('Page '+p+' of '+count,pw-10,ph-8,{align:'right'});}
  if(preview)return doc.output('blob');
  doc.save(fileName(m,'pdf'));
 }finally{host.remove();}
}
async function excel(tasks,mode='priority'){
 if(!global.ExcelJS||!global.ExcelJS.Workbook)throw Error('Excel library unavailable');
 const m=model(tasks,mode),wb=new global.ExcelJS.Workbook(),sheet=wb.addWorksheet('Master Tasks');
 sheet.pageSetup={paperSize:9,orientation:'landscape',fitToPage:true,fitToWidth:1};
 sheet.columns=[{width:9},{width:16},{width:75},{width:27},{width:21},{width:14},{width:24},{width:16}];
 const title=sheet.addRow(['GOVERNMENT OF BIHAR — REVENUE & LAND REFORMS DEPARTMENT']);
 sheet.mergeCells(1,1,1,8);title.height=26;title.font={name:'Calibri',bold:true,size:14,color:{argb:'FF123E78'}};
 sheet.addRow(['Secretary Executive Portal (SEP OS) | MASTER TASK REGISTER | '+m.caption]);
 sheet.mergeCells(2,1,2,8);sheet.getRow(2).font={name:'Calibri',bold:true,size:12};
 sheet.addRow(['Generated: '+m.stamp+'   Total Tasks: '+m.count]);
 sheet.mergeCells(3,1,3,8);
 sheet.addRow([]);
 const head=sheet.addRow(HEADER);head.height=28;
 head.eachCell(c=>{c.font={bold:true,color:{argb:'FFFFFFFF'}};c.fill={type:'pattern',pattern:'solid',fgColor:{argb:'FF123E78'}};c.alignment={vertical:'middle',wrapText:true};});
 sheet.views=[{state:'frozen',ySplit:5}];
 if(mode==='priority')sheet.autoFilter={from:{row:5,column:1},to:{row:5,column:8}};
 for(const g of m.groups){
  if(mode!=='priority'){
   const gr=sheet.addRow([g.name+'  ('+g.items.length+' tasks)']);
   sheet.mergeCells(gr.number,1,gr.number,8);gr.height=25;
   gr.eachCell(c=>{c.fill={type:'pattern',pattern:'solid',fgColor:{argb:'FFDAE8F9'}};c.font={bold:true,color:{argb:'FF123E78'}};});
  }
  for(const x of g.items){
   const row=sheet.addRow([x.serial,x.id,x.task,x.officer,x.section,x.priority,x.status,x.due]);
   const cl=COLORS[x.priority]||COLORS.Normal;
   row.height=Math.min(100,Math.max(23,Math.ceil(x.task.length/65)*17));
   row.eachCell(c=>{
    c.alignment={vertical:'top',wrapText:true};
    c.border={bottom:{style:'hair',color:{argb:'FFCED7E2'}}};
    c.fill={type:'pattern',pattern:'solid',fgColor:{argb:'FF'+cl.bg}};
   });
   row.getCell(6).font={bold:true,color:{argb:'FF'+cl.fg}};
  }
 }
 const buffer=await wb.xlsx.writeBuffer();
 const blob=new Blob([buffer],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
 const a=document.createElement('a');const url=URL.createObjectURL(blob);
 a.href=url;a.download=fileName(m,'xlsx');document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),10000);
 return buffer;
}
async function print(tasks,mode='priority'){
 const popup=global.open('','_blank');
 if(!popup)throw Error('Your browser blocked the print tab. Allow pop-ups for this dashboard, or choose PDF and print the downloaded file.');
 try{
  // A Google Sites frame cannot open a native print dialog. Show the
  // paginated report in the browser's PDF viewer in a top-level tab.
  popup.opener=null;
  popup.document.title='Preparing print preview';
  popup.document.body.textContent='Preparing your report for printing…';
  const blob=await pdf(tasks,mode,true);
  if(popup.closed)throw Error('The preview tab was closed. Click Print to try again.');
  const url=global.URL.createObjectURL(blob);
  try{popup.location.replace(url);}
  catch(error){global.URL.revokeObjectURL(url);throw error;}
  // Keep the URL alive while the PDF viewer is open.
  const cleanup=global.setInterval(()=>{
   if(popup.closed){global.clearInterval(cleanup);global.URL.revokeObjectURL(url);}
  },15000);
 }catch(error){if(!popup.closed)popup.close();throw error;}
}
function printStatus(message){
 const button=document.getElementById('sepReportPrint');
 if(!button)return;
 let note=document.getElementById('sepPrintStatus');
 if(!note){
  note=document.createElement('div');
  note.id='sepPrintStatus';note.setAttribute('role','status');
  note.style.cssText='flex-basis:100%;font-size:0.85rem;margin-top:4px';
  button.parentElement.appendChild(note);
 }
 note.textContent=message;
}
async function run(type,tasks,mode){
 const id='sepReport'+type[0].toUpperCase()+type.slice(1),el=document.getElementById(id);
 if(el&&el.disabled)return;
 busy(true,id);
 try{if(type==='pdf')await pdf(tasks,mode);else if(type==='excel')await excel(tasks,mode);else if(type==='print'){printStatus('Preparing print preview…');await print(tasks,mode);printStatus('Preview opened in a new tab. Use the PDF viewer’s Print button.');}}
 catch(e){console.error('Report generation failed',e);if(type==='print')printStatus(e.message||'Print preview could not open. Choose PDF and print the downloaded file.');else alert('Report could not be generated: '+(e.message||e));}
 finally{busy(false,id);}
}
global.SEPReports={model,buildDoc,pdf,excel,print,run,HEADER};
})(window);

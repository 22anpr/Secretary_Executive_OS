
const PASSWORD='DRLRsec@1';
const API='https://script.googleusercontent.com/macros/echo?user_content_key=AUkAhnT2_U0uGDzNmaKckWGdLuIFPOvUuhNDM4tFQWTf0QWG3qbeT-EeVAcPFR5JP7X18GOKQPsiYHk56hUIj_9vQbdu3fX6pCEdomqZKAP2Dm1Js98jo2BRwratuyZXXr1iE_JiBa13EbEJlkB129TJA5IKzHepu6UdlIbC9DJhgvNg_sImEYwAK4ZWiNXQr9K4n5Ea4D-LIHzrTcGy0C8_3IrDo3c5jdnrA2IpTdysJptvXJRpX5NPaLmSCOxtjcgKV4LjqsSlV19u9E9OaP_EF7zfB3itXg&lib=M7-CRXurhLg2uHjfWsI9HORTa_ln6K5X_';
let DATA={lastUpdated:'',updatedBy:'',sections:{}};

async function loadData(){
  try {
    const r=await fetch(API+'');
    if(!r.ok) throw new Error('API Error');
    const j=await r.json();
    DATA={
      lastUpdated:j.settings?.LastUpdated||'',
      updatedBy:j.settings?.UpdatedBy||'',
      sections:j.sections||{}
    };
    if(j.settings?.AutoRefresh){
      const s=parseInt(j.settings.AutoRefresh);
      if(!isNaN(s)&&s>0){
        clearInterval(window.__sepTimer);
        window.__sepTimer=setInterval(async()=>{await loadData();if(app.style.display!=='none')init();},s*1000);
      }
    }
  } catch(e){
    alert('Unable to load dashboard data.\n'+e.message);
  }
}

async function unlock(){
  if(pw.value!==PASSWORD){
    err.textContent='Wrong password';
    return;
  }
  login.style.display='none';
  app.style.display='block';
  await loadData();
  init();
}

function init(){
  updated.textContent='Last Updated: '+DATA.lastUpdated+' | '+DATA.updatedBy;
  let n='';
  Object.keys(DATA.sections).forEach((k,i)=>{
    n+=`<button onclick="show(${i})">${k}</button>`;
  });
  nav.innerHTML=n;
  if(Object.keys(DATA.sections).length) show(0);
}

function show(i){
  const k=Object.keys(DATA.sections)[i];
  const items=DATA.sections[k]||[];
  content.innerHTML='<div class="card"><h2>'+k+'</h2><ul>'+items.map(x=>'<li>'+x+'</li>').join('')+'</ul></div>';
}

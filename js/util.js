/* ============================================================
   UTILIDADES
   ============================================================ */
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm=s=>String(s).trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const rnd=a=>a[Math.floor(Math.random()*a.length)];
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const eq=(a,b)=>{a=norm(a);b=norm(b);if(a===b)return true;const x=Number(a.replace(',','.')),y=Number(b.replace(',','.'));return a!==''&&b!==''&&!isNaN(x)&&!isNaN(y)&&x===y};


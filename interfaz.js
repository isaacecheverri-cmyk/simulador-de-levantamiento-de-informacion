/* ============================================================
   INTERFAZ · pantallas, eventos, accesibilidad y progreso guardado
   Es el único archivo que toca la página. Usa Lector, Analizador y Motor.
   ============================================================ */
const LS='sentido.progreso',LP='sentido.prefs';
const S={T:null,P:null,meta:null,nombre:'',qs:[],i:0,res:[],hecho:false};
const guardar=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const leerLS=k=>{try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}};
const borrarLS=k=>{try{localStorage.removeItem(k)}catch(e){}};
const anunciar=t=>{const v=$('#vivo');v.textContent='';setTimeout(()=>{v.textContent=t},60)};
const error=m=>{const e=$('#err');e.textContent=m?m:'';e.hidden=!m};
function show(n){[1,2,3,4].forEach(k=>$('#s'+k).hidden=k!=n);$('#paso').textContent=`Paso ${n} de 4`;window.scrollTo(0,0);const h=$('#s'+n+' h2');h.tabIndex=-1;h.focus()}

/* ---------- Preferencias de accesibilidad (se recuerdan) ---------- */
const prefs=Object.assign({tam:0,contraste:false,legible:false,sinAnim:false,voz:false},leerLS(LP)||{});
function aplicarPrefs(){
 document.documentElement.style.fontSize=(100+prefs.tam*12.5)+'%';
 const b=document.body.classList;b.toggle('contraste',prefs.contraste);b.toggle('legible',prefs.legible);b.toggle('sinanim',prefs.sinAnim);
 document.querySelectorAll('[data-p]').forEach(x=>x.setAttribute('aria-pressed',String(!!prefs[x.dataset.p])));
 guardar(LP,prefs)}
document.querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>{prefs[b.dataset.p]=!prefs[b.dataset.p];aplicarPrefs();if(b.dataset.p=='voz'&&prefs.voz)hablar('Lectura en voz alta activada')});
document.querySelectorAll('[data-tam]').forEach(b=>b.onclick=()=>{prefs.tam=Math.max(-1,Math.min(4,prefs.tam+Number(b.dataset.tam)));aplicarPrefs()});
function hablar(t){if(!('speechSynthesis' in window))return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.lang='es-CO';speechSynthesis.speak(u)}
const textoVoz=q=>[q.ctx,...(q.items||[]).map((x,k)=>`Elemento ${k+1}: ${x}`),...(q.rel?['Afirmación: '+q.rel[0],'Porque','Razón: '+q.rel[1]]:[]),q.texto,...(q.opts||[]).map((o,j)=>`Opción ${'ABCD'[j]||j+1}: ${o}`)].join('. ');

/* ---------- Pantalla 1 → 2: carga e informe ---------- */
async function cargar(fn){
 const nom=$('#nombre').value.trim();
 if(!nom){error('Escribe tu nombre antes de cargar el archivo.');$('#nombre').focus();return}
 S.nombre=nom;error('');
 try{
  const L=$('#leyendo');L.hidden=false;L.textContent='Leyendo el archivo…';
  S.T=await fn(t=>{L.textContent=t});L.hidden=true;S.P=Analizador.perfilar(S.T);S.meta={archivo:S.T.nombre,tema:S.P.tema};
  pintaInforme();show(2);
 }catch(e){$('#leyendo').hidden=true;error(e.message||'No se pudo leer el archivo.')}
}
function elegirHoja(k){const h=S.T.hojas[k];Object.assign(S.T,{head:h.head,data:h.data,hoja:k});S.P=Analizador.perfilar(S.T);S.meta={archivo:S.T.nombre,tema:S.P.tema};pintaInforme();$('#hoja').focus()}
function pintaInforme(){
 const P=S.P,T=S.T,cat=P.cols.find(c=>c.rol=='cat'),k=r=>P.cols.filter(c=>c.rol==r).length;
 const estructura=[[k('num'),'numéricas'],[k('date'),'de fecha'],[k('cat'),'categóricas'],[k('id')+k('text'),'de texto o identificación']].filter(x=>x[0]).map(x=>`${x[0]} ${x[1]}`).join(', ');
 const hojas=T.hojas&&T.hojas.length>1?`<p class="mut"><label for="hoja">Hoja analizada:</label> <select id="hoja">${T.hojas.map((h,i)=>`<option value="${i}"${i==T.hoja?' selected':''}>${esc(h.nombre)} (${h.data.length} registros)</option>`).join('')}</select></p>`:'';
 let h=`<h2 id="t2">Informe ejecutivo</h2><p class="mut">Archivo: <b>${esc(T.nombre)}</b></p>${hojas}
 <div class="kpis"><div><b>${P.n}</b>registros</div><div><b>${P.cols.length}</b>variables</div><div><b>${P.dups}</b>duplicados</div><div><b>${P.cols.filter(c=>c.vacios).length}</b>columnas con vacíos</div></div>
 <p><b>Contexto temático detectado:</b> ${esc(P.tema)} <span class="mut">(estimado por palabras clave)</span></p>
 <p><b>Entidad principal:</b> ${P.entidad?'«'+esc(P.entidad.nombre)+'»':'no se encontró una columna identificadora'}</p>
 <p><b>Estructura de los datos:</b> ${P.cols.length} variables${estructura?': '+estructura:''}.</p>
 <h3>Hallazgos clave</h3><ul>${P.hall.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`;
 if(cat)h+=`<h3>Distribución de «${esc(cat.nombre)}»</h3>`+cat.top.slice(0,6).map(t=>`<div class="bar" role="img" aria-label="${esc(t[0])}: ${t[1]} registros"><span aria-hidden="true">${esc(t[0])}</span><i style="width:${t[1]/cat.top[0][1]*60}%"></i><em aria-hidden="true">${t[1]}</em></div>`).join('');
 h+=`<div class="row"><button type="button" id="go">Iniciar la prueba</button><button type="button" class="sec" id="otro">Cargar otro archivo</button></div>`;
 $('#s2').innerHTML=h;$('#go').onclick=iniciar;$('#otro').onclick=()=>show(1);const sel=$('#hoja');if(sel)sel.onchange=()=>elegirHoja(+sel.value)}

/* ---------- Pantalla 3: prueba ---------- */
function iniciar(){S.qs=Motor.generar(S.P);S.i=0;S.res=[];guardarProgreso();show(3);pintaPregunta()}
const guardarProgreso=()=>guardar(LS,{nombre:S.nombre,meta:S.meta,qs:S.qs,sc:S.res.map(r=>r.s)});
function pintaPregunta(){
 const q=S.qs[S.i];S.hecho=false;window.speechSynthesis&&speechSynthesis.cancel();
 const pr=Math.round(S.i/S.qs.length*100);$('#prog').style.width=pr+'%';$('#prog').parentNode.setAttribute('aria-valuenow',pr);
 $('#fb').innerHTML='';$('#btn').textContent='Comprobar';
 let h=`<div class="meta">Pregunta ${S.i+1} de ${S.qs.length} · <b>${q.comp}</b> · ${NOMBRES[q.tipo]}</div>`;
 h+=`<div class="ctx"><b>Responde la pregunta ${S.i+1} de acuerdo con la siguiente información.</b><br>${esc(q.ctx)}`;
 if(q.tabla)h+=`<div class="tw"><table><caption class="vh">Registros del archivo</caption><tr>${q.tabla.h.map(x=>`<th scope="col">${esc(x)}</th>`).join('')}</tr>${q.tabla.f.map(r=>`<tr>${r.map(x=>`<td>${esc(x)}</td>`).join('')}</tr>`).join('')}</table></div>`;
 if(q.items)h+=`<ol class="items">${q.items.map(x=>`<li>${esc(x)}</li>`).join('')}</ol>`;
 if(q.rel)h+=`<p class="rel"><b>Afirmación:</b> ${esc(q.rel[0])}<br><b>PORQUE</b><br><b>Razón:</b> ${esc(q.rel[1])}</p>`;
 h+=`</div><h3 id="qt" tabindex="-1">${esc(q.texto)}</h3>`;
 if(q.tipo==='FILL'){
  h+=`<label class="respuesta-libre" for="respuesta-libre">Tu respuesta</label><input id="respuesta-libre" type="text" autocomplete="off" placeholder="Escribe la respuesta">`;
 }else if(q.tipo==='MATCH'){
  h+=`<div class="relaciones">${q.items.map((item,i)=>`<label class="par"><b>${esc(item)}</b><select class="match-select" data-i="${i}"><option value="">Selecciona una definición</option>${q.opts.map((o,j)=>`<option value="${j}">${esc(o)}</option>`).join('')}</select></label>`).join('')}</div>`;
 }else{
  h+=`<div role="radiogroup" aria-labelledby="qt">`+q.opts.map((o,j)=>`<label class="op"><input type="radio" name="r" value="${j}"><b>${q.tipo==='TF'?'':('ABCD'[j]+'. ')}</b>${esc(o)}</label>`).join('')+`</div>`;
 }
 $('#q').innerHTML=h;$('#qt').focus();
 if(prefs.voz)hablar(textoVoz(q))}
function leerRespuesta(q){
 if(q.tipo==='FILL'){const e=$('#respuesta-libre');return e&&e.value.trim()!==''?e.value.trim():null}
 if(q.tipo==='MATCH'){
  const els=[...document.querySelectorAll('.match-select')];
  if(els.length!==q.items.length||els.some(e=>e.value===''))return null;
  return els.map(e=>+e.value)
 }
 const r=document.querySelector('input[name=r]:checked');return r?+r.value:null
}
function accion(){
 const q=S.qs[S.i];
 if(!S.hecho){
  const r=leerRespuesta(q);
  if(r===null){const m='Elige o escribe una respuesta antes de comprobar.';$('#fb').innerHTML=`<div class="fb mal">${m}</div>`;anunciar(m);return}
  const s=Motor.evaluar(q,r);S.res.push({q,s});S.hecho=true;guardarProgreso();
  document.querySelectorAll('#q input,#q select').forEach(e=>e.disabled=true);
  const ok=s==1,par=false;
  const msg=ok?'✓ Correcto.':par?'◐ Parcialmente correcto.':'✗ Incorrecto.';
  const cor=ok?'':`Respuesta correcta: ${Motor.correcta(q)}`;
  $('#fb').innerHTML=`<div class="fb ${ok?'ok':'mal'}">${msg} ${cor?`<br><b>${esc(cor)}</b>`:''}</div>`;
  anunciar(`${msg.replace(/[✓◐✗]/g,'')} ${cor}`);
  $('#btn').textContent=S.i==S.qs.length-1?'Ver mi perfil':'Siguiente';$('#btn').focus();
 }else if(S.i<S.qs.length-1){S.i++;pintaPregunta()}
 else pintaPerfil()}

/* ---------- Pantalla 4: perfil ---------- */
function pintaPerfil(){
 borrarLS(LS);
 const comp={};S.res.forEach(r=>{const c=comp[r.q.comp]??={s:0,n:0};c.s+=r.s;c.n++});
 const pct=S.res.reduce((a,r)=>a+r.s,0)/S.res.length*100;
 const nivel=pct>=85?'Analista experto':pct>=65?'Analista en ascenso':pct>=40?'Analista en formación':'Analista en entrenamiento';
 const lista=Object.entries(comp).map(([k,v])=>({k,p:v.s/v.n*100}));
 const fuertes=lista.filter(x=>x.p>=70),debiles=lista.filter(x=>x.p<60),mal=S.res.filter(r=>r.s<1);
 $('#s4').innerHTML=`<h2 id="t4">Perfil de ${esc(S.nombre)}</h2>
 <div class="lvl">${nivel}</div><p>Puntaje global: <b>${pct.toFixed(0)}%</b> sobre el archivo «${esc(S.meta.archivo)}» (${esc(S.meta.tema)})</p>
 <h3>Puntaje por competencia</h3>
 ${lista.map(x=>`<div class="bar" role="img" aria-label="${x.k}: ${x.p.toFixed(0)} por ciento"><span aria-hidden="true">${x.k}</span><i style="width:${Math.max(x.p,2)*.6}%"></i><em aria-hidden="true">${x.p.toFixed(0)}%</em></div>`).join('')}
 <div class="veredicto">${pct>=60?'<b>Diagnóstico:</b> demuestras la capacidad metodológica y analítica para realizar un levantamiento de información efectivo sobre este tema.':'<b>Diagnóstico:</b> todavía no alcanzas el nivel mínimo para levantar información de forma efectiva sobre este tema, pero con práctica lo lograrás.'}</div>
 <h3>Fortalezas</h3><ul>${fuertes.length?fuertes.map(x=>`<li><b>${x.k}</b> (${x.p.toFixed(0)}%)</li>`).join(''):'<li>Aún no hay competencias por encima del 70%.</li>'}</ul>
 <h3>Oportunidades de mejora</h3><ul>${debiles.length?debiles.map(x=>`<li><b>${x.k}</b>: ${CONSEJOS[x.k]}</li>`).join(''):'<li>¡Sin áreas críticas! Prueba con un archivo de otro tema.</li>'}</ul>
 <h3>Preguntas falladas</h3><ul>${mal.length?mal.map(r=>`<li>${esc(r.q.texto)}<br><b>Respuesta correcta:</b> ${esc(Motor.correcta(r.q))}</li>`).join(''):'<li>Ninguna. ¡Todas correctas!</li>'}</ul>
 <div class="row"><button type="button" id="rep">Otra ronda (preguntas nuevas)</button><button type="button" class="sec" id="nue">Cargar otro archivo</button><button type="button" class="sec" onclick="print()">Imprimir / guardar PDF</button></div>`;
 $('#rep').onclick=iniciar;$('#nue').onclick=()=>show(1);show(4)}

/* ---------- Eventos ---------- */
$('#btn').onclick=accion;
$('#oir').onclick=()=>{const q=S.qs[S.i];if(q)hablar(textoVoz(q))};
$('#file').onchange=e=>{const f=e.target.files[0];if(f)cargar(p=>Lector.leer(f,p));e.target.value=''};
const dz=$('#drop');
dz.ondragover=e=>{e.preventDefault();dz.classList.add('on')};
dz.ondragleave=()=>dz.classList.remove('on');
dz.ondrop=e=>{e.preventDefault();dz.classList.remove('on');const f=e.dataTransfer.files[0];if(f)cargar(p=>Lector.leer(f,p))};
dz.onkeydown=e=>{if(e.key=='Enter'||e.key==' '){e.preventDefault();$('#file').click()}};
document.addEventListener('keydown',e=>{ // atajos de teclado en la prueba
 if($('#s3').hidden||e.ctrlKey||e.metaKey||e.altKey)return;
 const q=S.qs[S.i],k=e.key.toLowerCase(),tag=e.target.tagName;
 if(e.key=='Enter'&&tag!='BUTTON'&&tag!='SELECT'){e.preventDefault();accion();return}
 if(S.hecho)return;
 let el=null;
 if(k.length==1&&'abcd'.includes(k))el=document.querySelector(`input[name=r][value="${'abcd'.indexOf(k)}"]`);
 if(q.tipo=='tf'&&(k=='v'||k=='f'))el=document.querySelector(`input[name=r][value="${k=='v'?1:0}"]`);
 if(el){el.checked=true;el.focus()}});

/* ---------- Progreso guardado: continuar donde ibas ---------- */
function continuar(g){
 S.nombre=g.nombre;$('#nombre').value=g.nombre;S.meta=g.meta;S.qs=g.qs;
 S.res=g.sc.map((s,k)=>({q:g.qs[k],s}));S.i=S.res.length;
 if(S.i>=S.qs.length)pintaPerfil();else{show(3);pintaPregunta()}}
aplicarPrefs();
const g=leerLS(LS);
if(g&&g.qs&&g.sc&&g.sc.length<g.qs.length&&g.qs.every(q=>NOMBRES[q.tipo])){
 $('#reanudar').hidden=false;
 $('#reanudar').innerHTML=`<div class="ctx"><b>Tienes una prueba sin terminar</b> de ${esc(g.nombre)} (${esc(g.meta.archivo)}), pregunta ${g.sc.length+1} de ${g.qs.length}.<div class="row"><button type="button" id="cont">Continuar donde iba</button><button type="button" class="sec" id="desc">Descartar</button></div></div>`;
 $('#cont').onclick=()=>continuar(g);
 $('#desc').onclick=()=>{borrarLS(LS);$('#reanudar').hidden=true;$('#nombre').focus()}}

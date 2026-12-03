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
const textoVoz=q=>[q.ctx,q.texto.replace('______','espacio en blanco'),
 ...(q.tipo=='mc'?q.opts.map((o,j)=>`Opción ${'ABCD'[j]}: ${o}`):[]),
 ...(q.tipo=='match'?[...q.pares.map(p=>p[0]),'Opciones: '+q.opts.join(', ')]:[]),
 ...(q.tipo=='tf'?['Responde verdadero o falso']:[])].join('. ');

/* ---------- Pantalla 1 → 2: carga e informe ---------- */
async function cargar(fn){
 const nom=$('#nombre').value.trim();
 if(!nom){error('Escribe tu nombre antes de cargar el archivo.');$('#nombre').focus();return}
 S.nombre=nom;error('');
 try{
  S.T=await fn();S.P=Analizador.perfilar(S.T);S.meta={archivo:S.T.nombre,tema:S.P.tema};
  pintaInforme();show(2);
 }catch(e){error(e.message||'No se pudo leer el archivo.')}
}
function pintaInforme(){
 const P=S.P,T=S.T,cat=P.cols.find(c=>c.rol=='cat');
 let h=`<h2 id="t2">Informe ejecutivo</h2><p class="mut">Archivo: <b>${esc(T.nombre)}</b></p>
 <div class="kpis"><div><b>${P.n}</b>registros</div><div><b>${P.cols.length}</b>variables</div><div><b>${P.dups}</b>duplicados</div><div><b>${P.cols.filter(c=>c.vacios).length}</b>columnas con vacíos</div></div>
 <p><b>Contexto temático detectado:</b> ${esc(P.tema)} <span class="mut">(estimado por palabras clave)</span></p>
 <p><b>Entidad principal:</b> ${P.entidad?'«'+esc(P.entidad.nombre)+'»':'no se encontró una columna identificadora'}</p>
 ${T.avisos.map(a=>`<p class="warn"><b>Aviso:</b> ${esc(a)}</p>`).join('')}
 <h3>Variables</h3><div class="tw"><table><caption class="vh">Variables detectadas en el archivo</caption><tr><th scope="col">Columna</th><th scope="col">Tipo</th><th scope="col">Distintos</th><th scope="col">Vacíos</th><th scope="col">Detalle</th></tr>
 ${P.cols.map(c=>`<tr><th scope="row">${esc(c.nombre)}</th><td>${c.tipo}</td><td>${c.uniq}</td><td>${c.vacios}</td><td>${esc(c.detalle)}</td></tr>`).join('')}</table></div>
 <h3>Hallazgos clave</h3><ul>${P.hall.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`;
 if(cat)h+=`<h3>Distribución de «${esc(cat.nombre)}»</h3>`+cat.top.slice(0,6).map(t=>`<div class="bar" role="img" aria-label="${esc(t[0])}: ${t[1]} registros"><span aria-hidden="true">${esc(t[0])}</span><i style="width:${t[1]/cat.top[0][1]*60}%"></i><em aria-hidden="true">${t[1]}</em></div>`).join('');
 h+=`<div class="row"><button type="button" id="go">Iniciar la prueba</button><button type="button" class="sec" id="otro">Cargar otro archivo</button></div>`;
 $('#s2').innerHTML=h;$('#go').onclick=iniciar;$('#otro').onclick=()=>show(1)}

/* ---------- Pantalla 3: prueba ---------- */
function iniciar(){S.qs=Motor.generar(S.P);S.i=0;S.res=[];guardarProgreso();show(3);pintaPregunta()}
const guardarProgreso=()=>guardar(LS,{nombre:S.nombre,meta:S.meta,qs:S.qs,sc:S.res.map(r=>r.s)});
function pintaPregunta(){
 const q=S.qs[S.i];S.hecho=false;window.speechSynthesis&&speechSynthesis.cancel();
 const pr=Math.round(S.i/S.qs.length*100);$('#prog').style.width=pr+'%';$('#prog').parentNode.setAttribute('aria-valuenow',pr);
 $('#fb').innerHTML='';$('#btn').textContent='Comprobar';
 let h=`<div class="meta">Pregunta ${S.i+1} de ${S.qs.length} · <b>${q.comp}</b> · ${NOMBRES[q.tipo]}</div>`;
 if(q.ctx)h+=`<div class="ctx">${esc(q.ctx)}</div>`;
 const t=esc(q.texto);
 if(q.tipo=='fill'){const [a,b]=t.split('______');h+=`<h3 id="qt" tabindex="-1">${a}<input id="fi" type="text" autocomplete="off" aria-label="Espacio en blanco: escribe tu respuesta">${b}</h3>`}
 else h+=`<h3 id="qt" tabindex="-1">${t}</h3>`;
 if(q.tipo=='mc')h+=`<div role="radiogroup" aria-labelledby="qt">`+q.opts.map((o,j)=>`<label class="op"><input type="radio" name="r" value="${j}"><b>${'ABCD'[j]}.</b> ${esc(o)}</label>`).join('')+`</div>`;
 if(q.tipo=='tf')h+=`<div role="radiogroup" aria-labelledby="qt"><label class="op"><input type="radio" name="r" value="1"><b>V.</b> Verdadero</label><label class="op"><input type="radio" name="r" value="0"><b>F.</b> Falso</label></div>`;
 if(q.tipo=='single')h+=`<input id="si" type="text" autocomplete="off" aria-labelledby="qt" placeholder="Escribe tu respuesta">`;
 if(q.tipo=='match')h+=q.pares.map((p,k)=>`<div class="par"><span id="m${k}">${esc(p[0])}</span><select data-k="${k}" aria-labelledby="m${k}"><option value="">— elige —</option>${q.opts.map((o,j)=>`<option value="${j}">${esc(o)}</option>`).join('')}</select></div>`).join('');
 $('#q').innerHTML=h;$('#qt').focus();
 if(prefs.voz)hablar(textoVoz(q))}
function leerRespuesta(q){
 if(q.tipo=='mc'||q.tipo=='tf'){const r=document.querySelector('input[name=r]:checked');return r?(q.tipo=='tf'?r.value=='1':+r.value):null}
 if(q.tipo=='match'){const r=[...document.querySelectorAll('#q select')].map(s=>s.value===''?null:+s.value);return r.every(x=>x===null)?null:r}
 const v=$(q.tipo=='fill'?'#fi':'#si').value.trim();return v===''?null:v}
function accion(){
 const q=S.qs[S.i];
 if(!S.hecho){
  const r=leerRespuesta(q);
  if(r===null){const m='Elige o escribe una respuesta antes de comprobar.';$('#fb').innerHTML=`<div class="fb mal">${m}</div>`;anunciar(m);return}
  const s=Motor.evaluar(q,r);S.res.push({q,s});S.hecho=true;guardarProgreso();
  document.querySelectorAll('#q input,#q select').forEach(e=>e.disabled=true);
  const ok=s==1,par=s>0&&s<1;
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
$('#file').onchange=e=>{const f=e.target.files[0];if(f)cargar(()=>Lector.leer(f));e.target.value=''};
const dz=$('#drop');
dz.ondragover=e=>{e.preventDefault();dz.classList.add('on')};
dz.ondragleave=()=>dz.classList.remove('on');
dz.ondrop=e=>{e.preventDefault();dz.classList.remove('on');const f=e.dataTransfer.files[0];if(f)cargar(()=>Lector.leer(f))};
dz.onkeydown=e=>{if(e.key=='Enter'||e.key==' '){e.preventDefault();$('#file').click()}};
document.addEventListener('keydown',e=>{ // atajos de teclado en la prueba
 if($('#s3').hidden||e.ctrlKey||e.metaKey||e.altKey)return;
 const q=S.qs[S.i],k=e.key.toLowerCase(),tag=e.target.tagName;
 if(e.key=='Enter'&&tag!='BUTTON'&&tag!='SELECT'){e.preventDefault();accion();return}
 if(S.hecho||tag=='SELECT'||(tag=='INPUT'&&e.target.type=='text'))return;
 let el=null;
 if(q.tipo=='mc'&&k.length==1&&'abcd'.includes(k))el=document.querySelector(`input[name=r][value="${'abcd'.indexOf(k)}"]`);
 if(q.tipo=='tf'&&(k=='v'||k=='f'))el=document.querySelector(`input[name=r][value="${k=='v'?1:0}"]`);
 if(el){el.checked=true;el.focus()}});

/* ---------- Progreso guardado: continuar donde ibas ---------- */
function continuar(g){
 S.nombre=g.nombre;$('#nombre').value=g.nombre;S.meta=g.meta;S.qs=g.qs;
 S.res=g.sc.map((s,k)=>({q:g.qs[k],s}));S.i=S.res.length;
 if(S.i>=S.qs.length)pintaPerfil();else{show(3);pintaPregunta()}}
aplicarPrefs();
const g=leerLS(LS);
if(g&&g.qs&&g.sc&&g.sc.length<g.qs.length){
 $('#reanudar').hidden=false;
 $('#reanudar').innerHTML=`<div class="ctx"><b>Tienes una prueba sin terminar</b> de ${esc(g.nombre)} (${esc(g.meta.archivo)}), pregunta ${g.sc.length+1} de ${g.qs.length}.<div class="row"><button type="button" id="cont">Continuar donde iba</button><button type="button" class="sec" id="desc">Descartar</button></div></div>`;
 $('#cont').onclick=()=>continuar(g);
 $('#desc').onclick=()=>{borrarLS(LS);$('#reanudar').hidden=true;$('#nombre').focus()}}

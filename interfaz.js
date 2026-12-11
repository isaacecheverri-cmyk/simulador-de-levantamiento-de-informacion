/* ============================================================
   INTERFAZ · pantallas, eventos, accesibilidad y progreso guardado
   Es el único archivo que toca la página. Usa Lector, Analizador y Motor.
   ============================================================ */
const LS='sentido.progreso',LP='sentido.prefs',SS='sentido.sesion';
const S={T:null,P:null,meta:null,nombre:'',qs:[],i:0,res:[],hecho:false};
const guardar=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const leerLS=k=>{try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}};
const borrarLS=k=>{try{localStorage.removeItem(k)}catch(e){}};
const guardarSesion=()=>{try{sessionStorage.setItem(SS,JSON.stringify({activa:true,nombre:S.nombre,T:S.T,meta:S.meta}));return true}catch(e){return false}};
const leerSesion=()=>{try{return JSON.parse(sessionStorage.getItem(SS))}catch(e){return null}};
const borrarSesion=()=>{try{sessionStorage.removeItem(SS)}catch(e){}};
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
 S.nombre=nom;error('');borrarSesion();borrarLS(LS);
 try{
  const L=$('#leyendo');L.hidden=false;L.textContent='Leyendo el archivo…';
  S.T=await fn(t=>{L.textContent=t});L.hidden=true;S.P=Analizador.perfilar(S.T);S.meta={archivo:S.T.nombre,tema:S.P.tema};
  pintaInforme();show(2);
 }catch(e){$('#leyendo').hidden=true;error(e.message||'No se pudo leer el archivo.')}
}
function elegirHoja(k){const h=S.T.hojas[k];Object.assign(S.T,{head:h.head,data:h.data,hoja:k});S.P=Analizador.perfilar(S.T);S.meta={archivo:S.T.nombre,tema:S.P.tema};pintaInforme();$('#hoja').focus()}
function pintaInforme(){
 const P=S.P,T=S.T,cols=P.cols||[],n=P.n||0;
 const fmt=v=>Number(v).toLocaleString('es-CO',{maximumFractionDigits:2});
 const pct=(a,b)=>b?`${(a/b*100).toFixed(1)}%`:'0%';
 const tipoNombre={num:'Numérica',date:'Fecha',cat:'Categórica',id:'Identificador',text:'Texto'};
 const tipoDe=c=>tipoNombre[c.rol]||c.tipo||'Texto';
 const tabla=(heads,rows,caption)=>`<div class="report-table-wrap"><table class="report-table"><caption>${esc(caption)}</caption><thead><tr>${heads.map(x=>`<th scope="col">${esc(x)}</th>`).join('')}</tr></thead><tbody>${rows.length?rows.map(r=>`<tr>${r.map(x=>`<td>${x}</td>`).join('')}</tr>`).join(''):`<tr><td colspan="${heads.length}" class="empty-cell">No hay datos suficientes para este análisis.</td></tr>`}</tbody></table></div>`;
 const donut=(items,total,label)=>{
  if(!total)return `<div class="chart-empty">No hay datos suficientes para generar esta gráfica.</div>`;
  const colors=['#8795ff','#55c6b0','#f2b866','#d58ce8','#72b8ed'];let offset=0;
  const circles=items.map((it,i)=>{const v=Math.max(0,it.value),len=v/total*251.2,el=`<circle cx="110" cy="110" r="40" fill="none" stroke="${colors[i%colors.length]}" stroke-width="20" stroke-dasharray="${len} ${251.2-len}" stroke-dashoffset="${-offset}" transform="rotate(-90 110 110)"/>`;offset+=len;return el}).join('');
  return `<div class="donut-layout"><svg class="donut-svg" viewBox="0 0 220 220" role="img" aria-label="${esc(label)}">${circles}<text x="110" y="105" text-anchor="middle" class="donut-total">${fmt(total)}</text><text x="110" y="126" text-anchor="middle" class="donut-sub">${esc(label)}</text></svg><ul class="chart-legend">${items.map((it,i)=>`<li><i style="background:${colors[i%colors.length]}"></i><span>${esc(it.label)}</span><b>${fmt(it.value)} · ${pct(it.value,total)}</b></li>`).join('')}</ul></div>`;
 };
 const barras=(items,label)=>{
  if(!items.length)return `<div class="chart-empty">No hay datos suficientes para generar esta gráfica.</div>`;
  const max=Math.max(1,...items.map(x=>x.value)),h=items.length*43+18;
  return `<svg class="bar-chart-svg" viewBox="0 0 620 ${h}" role="img" aria-label="${esc(label)}">${items.map((it,i)=>{const y=i*43+8,w=350*it.value/max;return `<text x="0" y="${y+15}" class="chart-label">${esc(String(it.label).slice(0,26))}</text><rect x="205" y="${y}" width="350" height="19" rx="6" class="chart-track"/><rect x="205" y="${y}" width="${Math.max(it.value?3:0,w)}" height="19" rx="6" class="chart-bar"/><text x="565" y="${y+15}" class="chart-value">${fmt(it.value)}</text>`}).join('')}</svg>`;
 };
 const histograma=c=>{
  const vals=c.ne.map(Analizador.num).filter(Number.isFinite);
  if(!vals.length)return [];
  let min=Infinity,max=-Infinity;for(const v of vals){if(v<min)min=v;if(v>max)max=v}const bins=5,step=(max-min)/bins||1;
  const counts=Array(bins).fill(0);
  vals.forEach(v=>counts[Math.min(bins-1,Math.floor((v-min)/step))]++);
  return counts.map((value,i)=>({label:min===max?String(min):`${fmt(min+i*step)}–${fmt(i===bins-1?max:min+(i+1)*step)}`,value}));
 };
 const hojas=T.hojas&&T.hojas.length>1?`<p class="mut report-sheet"><label for="hoja">Hoja analizada:</label> <select id="hoja">${T.hojas.map((h,i)=>`<option value="${i}"${i==T.hoja?' selected':''}>${esc(h.nombre)} (${fmt(h.data.length)} registros)</option>`).join('')}</select></p>`:'';
 const conteo={Numérica:cols.filter(c=>c.rol==='num').length,Fecha:cols.filter(c=>c.rol==='date').length,Categórica:cols.filter(c=>c.rol==='cat').length,Texto:cols.filter(c=>c.rol==='text').length,Identificador:cols.filter(c=>c.rol==='id').length};
 const tipos=Object.entries(conteo).filter(x=>x[1]>0).map(([label,value])=>({label,value}));
 const celdas=n*cols.length,vacios=cols.reduce((a,c)=>a+c.vacios,0),presentes=Math.max(0,celdas-vacios);
 const categorica=cols.find(c=>c.rol==='cat'&&c.top.length);
 const numerica=cols.find(c=>c.rol==='num'&&c.ne.length);
 let graficoPatronTitulo='',graficoPatron='';
 if(numerica){graficoPatronTitulo=`Distribución de «${numerica.nombre}»`;graficoPatron=barras(histograma(numerica),`Distribución de ${numerica.nombre} por intervalos`)}
 else if(categorica){graficoPatronTitulo=`Frecuencia de «${categorica.nombre}»`;graficoPatron=barras(categorica.top.slice(0,7).map(x=>({label:x[0],value:x[1]})),`Frecuencia de ${categorica.nombre}`)}
 else {graficoPatronTitulo='Valores únicos por variable';graficoPatron=barras(cols.slice().sort((a,b)=>b.uniq-a.uniq).slice(0,7).map(c=>({label:c.nombre,value:c.uniq})), 'Cantidad de valores únicos por variable')}
 const diccionario=cols.map(c=>[esc(c.nombre),esc(tipoDe(c)),fmt(c.uniq),fmt(c.vacios)]);
 const calidad=cols.slice().sort((a,b)=>b.vacios-a.vacios).map(c=>[esc(c.nombre),fmt(c.vacios),pct(c.vacios,n),fmt(c.ne.length)]);
 const estadisticas=cols.map(c=>{
  let detalle='';
  if(c.rol==='num')detalle=`Mín. ${fmt(c.min)} · Máx. ${fmt(c.max)} · Prom. ${fmt(c.prom)}`;
  else if(c.rol==='date')detalle=c.ne.length?`Ejemplo: ${esc(c.ne[0])}`:'Sin valores';
  else if(c.top.length)detalle=`Más frecuente: ${esc(String(c.top[0][0]))} (${fmt(c.top[0][1])})`;
  else detalle='Sin valores';
  return [esc(c.nombre),esc(tipoDe(c)),detalle];
 });
 const contexto=`El análisis detectó la temática «${P.tema}». Esta clasificación es una estimación basada en nombres de columnas y contenido examinado; debe confirmarse con el contexto del archivo.`;
 let h=`<div class="report-head"><div><p class="report-kicker">ANÁLISIS DEL CONJUNTO DE DATOS</p><h2 id="t2">Informe de análisis</h2><p class="mut">Archivo: <b>${esc(T.nombre)}</b></p></div><span class="report-tag">Informe automático</span></div>${hojas}
 <div class="kpis report-kpis"><div><b>${fmt(n)}</b>Registros</div><div><b>${fmt(cols.length)}</b>Variables</div><div><b>${fmt(P.dups)}</b>Duplicados exactos</div><div><b>${fmt(cols.filter(c=>c.vacios>0).length)}</b>Variables con vacíos</div></div>
 <div class="report-context"><b>Contexto detectado</b><p>${esc(contexto)}</p><p><b>Identificador detectado:</b> ${P.entidad?`«${esc(P.entidad.nombre)}» (candidato; conviene validar su significado).`:'No se identificó una columna claramente única.'}</p><p><b>Hallazgos iniciales:</b></p><ul>${(P.hall||[]).map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div>
  <div class="report-section-title"><span>01</span><div><h3>Estructura del conjunto de datos</h3><p>Composición de variables y descripción de cada campo.</p></div></div>
 <div class="report-pair"><article class="report-panel"><h4>Gráfica · Tipos de variables</h4><p class="panel-note">Clasificación automática según los valores encontrados.</p>${donut(tipos,cols.length,'variables')}</article><article class="report-panel"><h4>Tabla · Diccionario de variables</h4><p class="panel-note">Tipo inferido, cantidad de valores distintos y vacíos.</p>${tabla(['Variable','Tipo','Únicos','Vacíos'],diccionario,'Diccionario de variables detectadas')}</article></div>
 <div class="report-section-title"><span>02</span><div><h3>Calidad y completitud</h3><p>Revisión de valores presentes y campos que requieren validación.</p></div></div>
 <div class="report-pair"><article class="report-panel"><h4>Gráfica · Completitud global</h4><p class="panel-note">Proporción de celdas con información y celdas vacías.</p>${donut([{label:'Con valor',value:presentes},{label:'Vacías',value:vacios}],celdas,'celdas')}</article><article class="report-panel"><h4>Tabla · Calidad por variable</h4><p class="panel-note">Los vacíos no se interpretan automáticamente como errores.</p>${tabla(['Variable','Vacíos','Porcentaje','Con valor'],calidad,'Indicadores de completitud por variable')}</article></div>
 <div class="report-section-title"><span>03</span><div><h3>Distribución y estadísticas</h3><p>Patrones observables y resumen de las variables disponibles.</p></div></div>
 <div class="report-pair"><article class="report-panel"><h4>Gráfica · ${esc(graficoPatronTitulo)}</h4><p class="panel-note">${numerica?'Valores agrupados en intervalos de igual amplitud.':categorica?'Categorías más frecuentes encontradas.':'Cantidad de valores distintos por variable.'}</p>${graficoPatron}</article><article class="report-panel"><h4>Tabla · Resumen estadístico</h4><p class="panel-note">Estadísticas numéricas o resumen de frecuencia según el tipo.</p>${tabla(['Variable','Tipo','Resumen'],estadisticas,'Resumen descriptivo por variable')}</article></div>
 <div class="report-caveat"><b>Alcance del análisis:</b> los tipos, la temática y los identificadores son inferencias automáticas. Los datos por sí solos no confirman actores, procesos ni reglas de negocio; estos aspectos deben validarse durante el levantamiento de información.</div>
 <div class="row report-actions"><button type="button" id="go">Iniciar la prueba</button><button type="button" class="sec" id="otro">Cargar otro archivo</button></div>`;
 $('#s2').innerHTML=h;$('#go').onclick=iniciar;$('#otro').onclick=()=>show(1);const sel=$('#hoja');if(sel)sel.onchange=()=>elegirHoja(+sel.value)
}

/* ---------- Pantalla 3: prueba ---------- */
function iniciar(){
 try {
  if(!S.P){
   throw new Error('No se encontró el archivo analizado.');
  }

  // Generar una ronda procurando evitar preguntas anteriores.
  const nuevas = generarPreguntasNuevas();

  if(!nuevas || nuevas.length === 0){
   throw new Error('No se pudieron generar preguntas nuevas.');
  }

  S.qs = nuevas;
  S.i = 0;
  S.res = [];
  S.hecho = false;
  S.reinicioPendiente = false;

  guardarSesion();
  guardarProgreso();

  show(3);
  pintaPregunta();

 } catch(e) {
  console.error('Error al iniciar otra ronda:', e);
  alert('No se pudo iniciar otra ronda: ' + (e.message || e));
 }
}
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
 borrarLS(LS);borrarSesion();S.reinicioPendiente=false;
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


/* ---------- Bloqueo obligatorio al perder visibilidad o foco ---------- */
S.reinicioPendiente = false;
let reinicioEnCurso = false;

function firmaPregunta(q) {
 return JSON.stringify([
  q.tipo, q.comp, q.texto, q.ctx,
  q.opts || [], q.items || [], q.rel || [], q.tabla || null
 ]);
}

function generarPreguntasNuevas() {
 const anteriores = new Set((S.qs || []).map(firmaPregunta));
 let ronda = Motor.generar(S.P);
 let intentos = 0;

 while (
  ronda.some(q => anteriores.has(firmaPregunta(q))) &&
  intentos < 50
 ) {
  ronda = Motor.generar(S.P);
  intentos++;
 }
 return ronda;
}

function bloquearEvaluacion() {
 if (
  !S.qs.length ||
  !S.P ||
  $('#s3').hidden ||
  S.reinicioPendiente ||
  reinicioEnCurso
 ) return;

 S.reinicioPendiente = true;

 // Invalidar inmediatamente la evaluación anterior.
 S.res = [];
 S.i = 0;
 S.hecho = false;

 // Conservar el documento y las preguntas anteriores,
 // pero eliminar las respuestas guardadas.
 guardar(LS, {
  nombre: S.nombre,
  meta: S.meta,
  qs: S.qs,
  sc: []
 });

 try {
  sessionStorage.setItem(SS, JSON.stringify({
   activa: true,
   bloqueada: true,
   nombre: S.nombre,
   T: S.T,
   meta: S.meta
  }));
 } catch (e) {}

 if ('speechSynthesis' in window) {
  speechSynthesis.cancel();
 }
}

function reactivarEvaluacion() {
 if (
  !S.reinicioPendiente ||
  document.visibilityState !== 'visible' ||
  !document.hasFocus() ||
  reinicioEnCurso
 ) return;

 reinicioEnCurso = true;

 try {
  // Utilizar el mismo archivo ya cargado.
  S.qs = generarPreguntasNuevas();

  S.i = 0;
  S.res = [];
  S.hecho = false;
  S.reinicioPendiente = false;

  guardarProgreso();
  guardarSesion();

  show(3);
  pintaPregunta();

  $('#fb').innerHTML =
   '<div class="fb mal">' +
   'La evaluación se bloqueó al salir o cambiar de pestaña. ' +
   'Se descartó la ronda anterior y se generaron preguntas ' +
   'nuevas utilizando el mismo documento.' +
   '</div>';

  anunciar(
   'Evaluación reiniciada desde la pregunta 1 con preguntas nuevas.'
  );

 } catch (e) {
  S.reinicioPendiente = true;
  console.error('Error al reiniciar la evaluación:', e);
 } finally {
  reinicioEnCurso = false;
 }
}

// Cambio de pestaña, minimización y pérdida de visibilidad.
document.addEventListener('visibilitychange', () => {
 if (document.visibilityState === 'hidden') {
  bloquearEvaluacion();
 } else {
  reactivarEvaluacion();
 }
});

// Pérdida y recuperación del foco de la ventana.
window.addEventListener('blur', bloquearEvaluacion);
window.addEventListener('focus', reactivarEvaluacion);

// Navegación fuera de la página y regreso.
window.addEventListener('pagehide', bloquearEvaluacion);
window.addEventListener('pageshow', reactivarEvaluacion);

function continuar(g){
 S.nombre=g.nombre;$('#nombre').value=g.nombre;S.meta=g.meta;S.qs=g.qs;
 S.res=g.sc.map((s,k)=>({q:g.qs[k],s}));S.i=S.res.length;
 if(S.i>=S.qs.length)pintaPerfil();else{show(3);pintaPregunta()}}
aplicarPrefs();
const g=leerLS(LS),sesion=leerSesion();
if(sesion&&sesion.activa&&sesion.T&&g&&g.qs&&g.qs.every(q=>NOMBRES[q.tipo])){
 // Si hubo navegación real y el documento se volvió a cargar, restauramos el archivo procesado.
 S.T=sesion.T;S.P=Analizador.perfilar(S.T);S.nombre=sesion.nombre||g.nombre;S.meta=sesion.meta||g.meta;
 $('#nombre').value=S.nombre;S.qs=g.qs;S.i=0;S.res=[];S.hecho=false;
 show(3);pintaPregunta();
 $('#fb').innerHTML='<div class="fb mal">La prueba anterior se bloqueó al salir de esta página. Esta es una ronda nueva desde la pregunta 1, con preguntas diferentes y el mismo archivo cargado. No necesitas subirlo otra vez.</div>';
 anunciar('Evaluación reiniciada. Se conservó el archivo y se generaron preguntas nuevas.');
}else if(g&&g.qs&&g.sc&&g.sc.length<g.qs.length&&g.qs.every(q=>NOMBRES[q.tipo])){
 $('#reanudar').hidden=false;
 $('#reanudar').innerHTML=`<div class="ctx"><b>Tienes una prueba sin terminar</b> de ${esc(g.nombre)} (${esc(g.meta.archivo)}), pregunta ${g.sc.length+1} de ${g.qs.length}.<div class="row"><button type="button" id="cont">Continuar donde iba</button><button type="button" class="sec" id="desc">Descartar</button></div></div>`;
 $('#cont').onclick=()=>continuar(g);
 $('#desc').onclick=()=>{borrarLS(LS);borrarSesion();$('#reanudar').hidden=true;$('#nombre').focus()}}

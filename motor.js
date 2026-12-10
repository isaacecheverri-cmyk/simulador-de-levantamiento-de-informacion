/* ============================================================
   MÓDULO 3 · MOTOR DE PREGUNTAS · FORMATO ICFES (Saber)
   10 preguntas, 2 por competencia. Todas con 4 opciones (A–D) y una sola correcta:
   · I   Selección múltiple con única respuesta
   · IV  Selección múltiple con múltiple respuesta (claves 1 y 2 / 2 y 3 / 3 y 4 / 2 y 4)
   · III Análisis de relaciones (afirmación – PORQUE – razón)
   Cada pregunta trae contexto, y cuando aplica una tabla con registros reales del archivo.
   ============================================================ */
const Motor={
 COMPS:['Actores','Reglas de negocio','Procesos','Datos','Requerimientos'],
 OPIV:['1 y 2','2 y 3','3 y 4','2 y 4'],COMBO:[[0,1],[1,2],[2,3],[1,3]],
 OPREL:['La afirmación y la razón son VERDADERAS y la razón explica correctamente la afirmación.','La afirmación y la razón son VERDADERAS, pero la razón NO explica la afirmación.','La afirmación es VERDADERA, pero la razón es una proposición FALSA.','La afirmación es FALSA, pero la razón es una proposición VERDADERA.'],
 gens(P){
  const C=P.cols,n=P.n,D=P.data,by=r=>C.filter(c=>c.rol==r),f=c=>`«${c.nombre}»`,lista=c=>c.top.slice(0,4).map(t=>t[0]).join(', ');
  const uno=a=>a.length?rnd(a):null,conVac=()=>uno(C.filter(c=>c.vacios>0)),unico=()=>uno(C.filter(c=>c.rol=='id'&&c.uniq==n&&!c.vacios)),rep=()=>uno(C.filter(c=>c.uniq<n&&c.uniq>=2));
  const mcq=(ok,bad)=>{const o=shuffle([ok,...bad]);return {opts:o,ans:o.indexOf(ok)}};
  const num=ok=>{ok=Math.round(ok);const s=new Set([ok]);[ok+1,ok-1,ok*2,Math.round(ok/2),ok+5,ok+10].forEach(x=>{if(s.size<4&&x>=0)s.add(x)});for(let k=2;s.size<4;k++)s.add(ok+k*3);const o=shuffle([...s]).map(String);return {opts:o,ans:o.indexOf(String(ok))}};
  const tabla=cs=>({h:cs.map(c=>c.nombre),f:D.slice(0,4).map(r=>cs.map(c=>r[c.i]||'—'))});
  const Q=(tipo,comp,ctx,texto,x,tb)=>({tipo,comp,ctx,texto,tabla:tb,...x});
  const I={
   Actores:[()=>{const i=unico(),c=rep();if(!i||!c)return null;return Q('I','Actores',`Un analista revisa un archivo para decidir qué debe registrar el sistema. En la tabla se observa que ${f(i)} no se repite en ningún registro, mientras que ${f(c)} toma solo ${c.uniq} valores distintos.`,'¿Qué interpretación es la más adecuada?',mcq(`${f(i)} identifica cada registro y ${f(c)} sirve para clasificarlos en grupos`,[`${f(c)} identifica cada registro y ${f(i)} sirve para clasificarlos en grupos`,'Ambas columnas identifican de forma única cada registro','Ninguna de las dos aporta información útil para el sistema']),tabla([i,c]))},
    ()=>{const i=unico(),r=C.filter(c=>c.uniq<n&&c!==i);if(!i||r.length<3)return null;return Q('I','Actores',`El equipo debe definir cómo reconocer sin ambigüedad cada entidad que el sistema almacenará (un registro por fila, ${n} en total).`,'¿Cuál de las columnas del archivo es la más adecuada como identificador de cada registro?',mcq(f(i),shuffle(r).slice(0,3).map(f)),tabla(C.slice(0,4)))},
    ()=>{const c=rnd(C);return Q('I','Actores',`Durante una entrevista, el analista revisa la columna ${f(c)} (valores como ${lista(c)}) para entender quién interviene en el proceso.`,'¿Cuál de los siguientes elementos corresponde a un ACTOR del sistema?',mcq('Una persona, rol o sistema externo que registra, consulta o aprueba los datos',['La columna donde se guardan los datos','El formato en que se muestran las fechas','La regla que limita los valores permitidos']))}],
   'Reglas de negocio':[()=>{const c=uno(by('cat'));if(!c)return null;return Q('I','Reglas de negocio',`En ${f(c)} solo aparecen estos valores: ${lista(c)}. El equipo duda si en el futuro podrían aparecer otros.`,'¿Qué debería hacer el analista?',mcq('Preguntar al cliente cuáles valores son válidos, qué significa cada uno y quién puede modificarlos',['Asumir que cualquier valor nuevo es válido porque el archivo no lo impide','Eliminar la columna porque tiene pocos valores distintos','Dejar la decisión al programador, porque no es un asunto del negocio']),tabla([c]))},
    ()=>{const c=uno(by('cat'));if(!c)return null;return Q('I','Reglas de negocio',`La columna ${f(c)} solo contiene los valores ${lista(c)}.`,'¿Cuál de las siguientes afirmaciones expresa una REGLA DE NEGOCIO?',mcq(`El campo ${f(c)} solo puede tomar los valores ${lista(c)}`,[`El archivo tiene ${n} filas de datos`,`${f(c)} es la columna número ${c.i+1} del archivo`,`El archivo se puede abrir con Excel`]))},
    ()=>{const m=uno(by('num'));if(!m)return null;return Q('I','Reglas de negocio',`En ${f(m)} los valores registrados van de ${m.min} a ${m.max}.`,'¿Qué regla de validación debería acordar el analista con el cliente?',mcq(`${f(m)} debe ser un número dentro de un rango definido por el negocio`,[`${f(m)} puede contener texto libre`,`${f(m)} debe ser igual en todos los registros`,`${f(m)} no necesita validación porque el archivo ya la trae`]),tabla([m]))}],
   Procesos:[()=>{const d=uno(by('date')),c=uno(by('cat'))||rnd(C.filter(x=>x!==d));if(!d||!c)return null;return Q('I','Procesos',`Cada registro del archivo incluye ${f(d)} y ${f(c)}.`,'Para reconstruir el proceso que originó estos datos, ¿qué conviene indagar primero?',mcq(`Qué evento genera cada registro, cuándo queda registrada ${f(d)} y cómo cambia ${f(c)} con el tiempo`,['Qué formato de fecha se ve mejor en pantalla','Cuántos registros caben en el archivo antes de que falle','Quién diseñó originalmente la hoja de cálculo']),tabla([d,c]))},
    ()=>{const cs=shuffle(by('cat'));if(cs.length<2)return null;const [a,b]=cs,r=D.filter(x=>x[a.i]&&x[b.i]);if(!r.length)return null;const w=rnd(r),v1=w[a.i],v2=w[b.i];
     return Q('I','Procesos',`Se quiere analizar la relación entre ${f(a)} y ${f(b)}.`,`¿Cuántos registros tienen ${f(a)} = «${v1}» y, al mismo tiempo, ${f(b)} = «${v2}»?`,num(D.filter(x=>x[a.i]===v1&&x[b.i]===v2).length),tabla([a,b]))},
    ()=>Q('I','Procesos','Un equipo debe iniciar el análisis de un sistema nuevo a partir de un archivo de datos.','¿Cuál de estas actividades corresponde al levantamiento de información?',mcq('Entrevistar a los usuarios para identificar actores, procesos, reglas de negocio y requerimientos',['Elegir los colores de la interfaz','Instalar el servidor de producción','Comprar los equipos de cómputo']))],
   Datos:[()=>Q('I','Datos','Un analista dimensiona la cantidad de información disponible. La tabla muestra las primeras filas.','¿Cuántos registros (filas de datos, sin contar el encabezado) tiene el archivo?',num(n),tabla(C.slice(0,4))),
    ()=>{const c=rnd(C);return Q('I','Datos',`Un analista revisa la variedad de valores de la columna ${f(c)}.`,`¿Cuántos valores distintos tiene ${f(c)}?`,num(c.uniq),tabla([c]))},
    ()=>{const c=uno(by('cat'));if(!c)return null;const t=rnd(c.top);return Q('I','Datos',`El cliente quiere saber qué tan frecuente es cada categoría de ${f(c)}.`,`¿Cuántos registros tienen el valor «${t[0]}» en ${f(c)}?`,num(t[1]),tabla([c]))},
    ()=>{const m=uno(by('num'));if(!m)return null;return Q('I','Datos',`Se definirá un indicador a partir de ${f(m)}.`,`¿Cuál es el promedio de ${f(m)}, sin contar los vacíos? (aproximado al entero más cercano)`,num(m.prom),tabla([m]))},
    ()=>{const v=conVac();if(!v)return null;return Q('I','Datos','Un control de calidad revisa si los registros están completos.',`¿Cuántos registros no tienen ningún valor en ${f(v)}?`,num(v.vacios),tabla([v]))}],
   Requerimientos:[()=>{const c=rnd(C);return Q('I','Requerimientos',`En una entrevista, el cliente dice: «necesitamos poder consultar la información por ${c.nombre}».`,'¿Cuál de estas redacciones es un requerimiento claro y verificable?',mcq(`El sistema debe permitir filtrar los registros por ${f(c)} y mostrar cuántos resultados hay`,[`El sistema debe ser rápido y fácil de usar con ${f(c)}`,`El sistema debe encargarse de todo lo relacionado con ${f(c)}`,`El sistema debería ayudar con ${f(c)} cuando sea posible`]))},
    ()=>{const v=conVac();if(!v)return null;return Q('I','Requerimientos',`En ${f(v)} faltan ${v.vacios} de ${n} valores (${(v.vacios/n*100).toFixed(0)}%).`,'¿Qué requerimiento responde mejor a esta situación?',mcq(`Definir con el cliente si ${f(v)} es obligatoria y, si lo es, impedir que se guarden registros sin ese dato`,['Rellenar los vacíos con ceros sin consultar a nadie','Borrar todos los registros incompletos','Ignorar los vacíos porque son una minoría']),tabla([v]))},
    ()=>{const c=rnd(C);return Q('I','Requerimientos',`El sistema nuevo manejará los datos de ${f(c)} y otras ${C.length-1} variables.`,'¿Cuál de los siguientes es un requerimiento NO FUNCIONAL?',mcq('El sistema debe responder cualquier consulta en menos de 3 segundos',[`El sistema debe permitir filtrar los registros por ${f(c)}`,'El sistema debe permitir registrar nuevos registros','El sistema debe mostrar el total de registros'])) }]};
  // Pares [verdadera, falsa] para preguntas de múltiple respuesta (tipo IV)
  const P4={
   Datos:[()=>[`El archivo tiene ${n} registros de datos.`,`El archivo tiene ${n+Math.max(2,Math.round(n*.2))} registros de datos.`],()=>[`El archivo tiene ${C.length} variables (columnas).`,`El archivo tiene ${C.length+2} variables (columnas).`],
    ()=>{const c=rnd(C);return [`${f(c)} tiene ${c.uniq} valores distintos.`,`${f(c)} tiene ${c.uniq+3} valores distintos.`]},
    ()=>{const c=rnd(C),o=['numérico','fecha','texto'].filter(x=>x!=c.tipo);return [`${f(c)} es una columna de tipo ${c.tipo}.`,`${f(c)} es una columna de tipo ${rnd(o)}.`]},
    ()=>{const v=conVac();return v&&[`${f(v)} tiene ${v.vacios} registros sin valor.`,`${f(v)} está completa: no tiene ningún registro vacío.`]},
    ()=>{const m=uno(by('num'));return m&&[`El valor máximo de ${f(m)} es ${m.max}.`,`El valor máximo de ${f(m)} es ${m.max+Math.max(1,Math.round(m.max*.5))}.`]}],
   Actores:[()=>['Un actor puede ser una persona, un rol o un sistema externo que interactúa con el sistema.','Un actor es siempre una columna del archivo de datos.'],()=>['El analista debe preguntar quién registra, consulta y aprueba los datos.','El analista no necesita saber quién usa los datos si ya tiene el archivo.'],
    ()=>{const i=unico(),c=rep();return i&&[`${f(i)} identifica de forma única a cada registro.`,`${f(i)} se repite en varios registros, por lo que no identifica nada.`]},
    ()=>{const c=rep();return c&&[`${f(c)} agrupa los registros en ${c.uniq} categorías o valores distintos.`,`${f(c)} es único en cada registro y no agrupa nada.`]},
    ()=>['Quien consulta los reportes del sistema es un actor.','Los reportes del sistema son los actores principales.']],
   'Reglas de negocio':[()=>{const c=uno(by('cat'));return c&&[`Los valores permitidos de ${f(c)} (${lista(c)}) son una regla de negocio que se valida con el cliente.`,`Los valores permitidos de ${f(c)} no necesitan validarse porque ya están en el archivo.`]},
    ()=>['Un campo obligatorio no debería aceptar registros sin valor.','Un campo obligatorio puede quedar vacío cuando el usuario no tiene el dato.'],()=>['Un identificador no debe repetirse entre registros.','Un identificador puede repetirse si el resto de los datos es distinto.'],
    ()=>{const m=uno(by('num'));return m&&[`${f(m)} solo debe aceptar valores numéricos.`,`${f(m)} debe aceptar texto libre porque el archivo ya trae datos.`]},()=>['Las reglas de negocio las define el cliente, no el programador.','Las reglas de negocio se deducen solo del tipo de dato de cada columna.']],
   Procesos:[()=>['Cada registro es el resultado de un evento o actividad del negocio.','Los registros se generan sin que ocurra ningún evento previo.'],()=>{const d=uno(by('date'));return d&&[`${f(d)} permite ordenar en el tiempo los eventos del proceso.`,`${f(d)} no aporta información sobre el proceso.`]},
    ()=>{const c=uno(by('cat'));return c&&[`${f(c)} puede indicar en qué etapa o estado se encuentra cada registro.`,`${f(c)} no puede relacionarse con ninguna etapa del proceso.`]},()=>['Conviene entrevistar a quien ejecuta el proceso para validar lo que muestran los datos.','Basta con revisar el archivo: no se necesita hablar con nadie.'],()=>['El orden de las actividades debe documentarse en el levantamiento.','El orden de las actividades es irrelevante para el levantamiento.']],
   Requerimientos:[()=>['«El sistema debe permitir filtrar por una columna y contar los resultados» es un requerimiento verificable.','«El sistema debe ser rápido» es un requerimiento perfectamente verificable.'],()=>['Un requerimiento funcional describe lo que el sistema debe hacer.','Un requerimiento funcional describe solo la apariencia de la pantalla.'],
    ()=>['La rapidez de respuesta es un requerimiento no funcional.','La rapidez de respuesta es un requerimiento funcional.'],()=>['Cada requerimiento debe poder comprobarse con una prueba.','Un requerimiento puede ser ambiguo si el cliente lo entiende.'],
    ()=>{const v=conVac();return v&&['Si un dato es obligatorio, el sistema debe impedir guardar registros sin él.','Si un dato es obligatorio, el sistema puede guardar registros vacíos.']}]};
  // Análisis de relaciones (tipo III): aT afirmación verdadera, aF falsa; rE razón verdadera que explica, rN verdadera que no explica, rF falsa, rD verdadera que contradice aF
  const R={
   Datos:[()=>{const i=unico(),c=rep();if(!i||!c)return null;return {aT:`${f(i)} identifica de forma única cada registro`,rE:`ninguno de sus ${n} valores se repite ni está vacío`,rN:`el archivo contiene ${n} registros`,rF:`solo toma ${Math.max(2,Math.floor(n/4))} valores distintos`,aF:`${f(c)} puede usarse como identificador único de cada registro`,rD:`solo toma ${c.uniq} valores distintos que se repiten entre registros`}},
    ()=>{const m=uno(by('num')),c=uno(by('cat'));if(!m||!c)return null;return {aT:`tiene sentido calcular el promedio de ${f(m)}`,rE:`${f(m)} es una variable numérica que mide una cantidad`,rN:`el archivo contiene ${n} registros`,rF:`${f(m)} solo contiene texto descriptivo`,aF:`tiene sentido calcular el promedio de ${f(c)}`,rD:`${f(c)} es una variable categórica que clasifica los registros en ${c.uniq} grupos`}}],
   Requerimientos:[()=>{const v=conVac();if(!v)return null;return {aT:`antes de diseñar el sistema se debe consultar al cliente por los vacíos de ${f(v)}`,rE:`faltan ${v.vacios} de ${n} valores y el dato podría ser obligatorio en el negocio`,rN:`el archivo contiene ${n} registros`,rF:`todos los registros tienen valor en ${f(v)}`,aF:`${f(v)} está completa en todos los registros`,rD:`faltan ${v.vacios} valores en ${f(v)}`}}]};
  R.Actores=R.Procesos=R['Reglas de negocio']=null;
  const iv=comp=>{const p=shuffle((P4[comp]||[]).map(g=>g()).filter(Boolean));if(p.length<4)return null;const v=rnd(this.COMBO),cl=p.slice(0,4).map((x,k)=>v.includes(k)?x[0]:x[1]);
   return Q('IV',comp,'Un equipo de analistas formula las siguientes afirmaciones sobre el archivo y sobre el levantamiento de información.','Responde la pregunta marcando la opción que contiene TODAS las afirmaciones correctas.',{items:cl,opts:this.OPIV,ans:this.COMBO.findIndex(x=>x===v)})};
  const rel=comp=>{const g=uno((R[comp]||[]).map(g=>g()).filter(Boolean));if(!g)return null;const k=Math.floor(Math.random()*4),af=[g.aT,g.aT,g.aT,g.aF][k],ra=[g.rE,g.rN,g.rF,g.rD][k],M=s=>s[0].toUpperCase()+s.slice(1);
   return Q('III',comp,'Analiza la siguiente proposición, formada por una afirmación y una razón unidas por la palabra PORQUE.','Elige la opción que relaciona correctamente la afirmación y la razón.',{rel:[M(af)+'.',M(ra)+'.'],opts:this.OPREL,ans:k})};
  return {I,iv,rel}},
 extra(P,comp,tipo){
  const C=P.cols,n=P.n,by=r=>C.filter(c=>c.rol==r),f=c=>`«${c.nombre}»`;
  if(tipo==='TF'){
   const c=rnd(C),verdadera=Math.random()<.5;
   const afirmaciones=[
    [`El archivo contiene ${n} registros de datos.`,n===P.data.length],
    [`El archivo contiene ${C.length} variables (columnas).`,C.length===P.cols.length],
    [`La columna ${f(c)} tiene ${c.uniq} valores distintos.`,c.uniq===new Set(P.data.map(r=>r[c.i]).filter(x=>x!=='')).size],
    [`La columna ${f(c)} es de tipo ${c.tipo}.`,true]
   ];
   const [base]=[rnd(afirmaciones)];
   const esVerdadera=Math.random()<.5;
   let enunciado=base[0],correcta=base[1];
   if(!esVerdadera){
    if(enunciado.includes(`${n} registros`)) enunciado=`El archivo contiene ${n+1} registros de datos.`;
    else if(enunciado.includes(`${C.length} variables`)) enunciado=`El archivo contiene ${C.length+1} variables (columnas).`;
    else if(enunciado.includes(`${c.uniq} valores`)) enunciado=`La columna ${f(c)} tiene ${c.uniq+1} valores distintos.`;
    else enunciado=`La columna ${f(c)} es de tipo ${c.tipo==='texto'?'numérico':'texto'}.`;
    correcta=false;
   }
   return {tipo:'TF',comp,ctx:'Analiza la información del archivo y determina si el enunciado coincide con los datos observados.',texto:enunciado,opts:['Falso','Verdadero'],ans:correcta?1:0};
  }
  if(tipo==='FILL'){
   const candidatos=[
    {texto:'El archivo contiene _____ registros de datos.',ans:String(n),ctx:'Completa el espacio con la cantidad total de filas de datos, sin contar el encabezado.'},
    {texto:'El archivo contiene _____ variables o columnas.',ans:String(C.length),ctx:'Completa el espacio con la cantidad de columnas identificadas.'}
   ];
   const c=rnd(C);
   candidatos.push({texto:`La columna ${f(c)} contiene _____ valores distintos.`,ans:String(c.uniq),ctx:'Completa el espacio con el número de valores diferentes encontrados en la columna indicada.'});
   const q=rnd(candidatos);
   return {tipo:'FILL',comp,ctx:q.ctx,texto:q.texto,ans:q.ans};
  }
  if(tipo==='MATCH'){
   const pares=[
    ['Actor','Persona, rol o sistema externo que interactúa con el sistema.'],
    ['Regla de negocio','Condición o restricción que el sistema debe respetar.'],
    ['Proceso','Conjunto ordenado de actividades que transforma o utiliza información.'],
    ['Dato','Valor que describe una entidad, evento o característica.']
   ];
   const opciones=shuffle(pares.map(x=>x[1]));
   return {tipo:'MATCH',comp,ctx:'Relaciona cada concepto del levantamiento de información con su definición. Selecciona una definición diferente para cada concepto.',texto:'Une los conceptos de la columna izquierda con la definición correcta.',items:pares.map(x=>x[0]),opts:opciones,ans:pares.map(x=>opciones.indexOf(x[1]))};
  }
  return null;
 },
 generar(P){
  const g=this.gens(P),out=[];
  const formatos=shuffle(['IV','III','TF','FILL','MATCH']);
  for(let i=0;i<this.COMPS.length;i++){
   const comp=this.COMPS[i];
   let a=null;
   for(let t=0;t<30&&!a;t++)a=rnd(g.I[comp])();
   if(!a)a=g.I.Procesos[2]();
   out.push(a);
   let b=null;
   if(formatos[i]==='TF'||formatos[i]==='FILL'||formatos[i]==='MATCH'){
    b=this.extra(P,comp,formatos[i]);
   }else{
    b=formatos[i]==='IV'?g.iv(comp):g.rel(comp);
    if(!b)b=this.extra(P,comp,'TF');
   }
   out.push(b);
  }
  return shuffle(out)
 },
 evaluar(q,r){
  if(q.tipo==='FILL')return eq(r,q.ans)?1:0;
  if(q.tipo==='MATCH')return Array.isArray(r)&&r.length===q.ans.length&&r.every((v,i)=>v===q.ans[i])?1:0;
  return r===q.ans?1:0
 },
 correcta(q){
  if(q.tipo==='FILL')return q.ans;
  if(q.tipo==='MATCH')return q.items.map((x,i)=>`${x} → ${q.opts[q.ans[i]]}`).join(' | ');
  return `${q.tipo==='TF'?(q.ans?'Verdadero':'Falso'):`${'ABCD'[q.ans]}. ${q.opts[q.ans]}`}`
 }
};

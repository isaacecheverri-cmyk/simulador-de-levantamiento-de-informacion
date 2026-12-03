/* ============================================================
   MÓDULO 3 · MOTOR DE PREGUNTAS (RF-03, RF-04)
   5 modalidades x 5 competencias. Todo sale de las columnas y
   valores reales: no hay nada "quemado" de un tema específico.
   ============================================================ */
const Motor={
 TIPOS:['mc','single','match','tf','fill'],
 gens(P){
  const C=P.cols,n=P.n,D=P.data,by=r=>C.filter(c=>c.rol==r),f=c=>`«${c.nombre}»`;
  const q=(tipo,comp,ctx,texto,x)=>({tipo,comp,ctx,texto,...x});
  const mc=(ok,bad)=>{const o=shuffle([ok,...bad]);return {opts:o,ans:o.indexOf(ok)}};
  const lista=c=>c.top.slice(0,4).map(t=>t[0]).join(', ');
  const r2=x=>[String(Math.round(x)),String(Math.floor(x))];
  const conVac=()=>rnd(C.filter(c=>c.vacios>0));
  const ROL={id:['no se repite nunca en el archivo','Identificador de la entidad principal'],num:['se puede sumar y promediar','Indicador (medida cuantitativa)'],date:['indica cuándo ocurre cada registro','Proceso: evento en el tiempo'],cat:['solo toma unos pocos valores que se repiten','Regla de negocio: valores permitidos'],text:['guarda texto descriptivo libre','Descripción de un caso']};
  return {
   mc:[
    ()=>{const i=rnd(by('id')),c=rnd(by('cat'));if(!i||!c)return null;
     return q('mc','Actores',`Un analista revisa el archivo para decidir qué debe registrar el sistema. Observa que ${f(i)} no se repite en ningún registro, mientras que ${f(c)} toma solo ${c.uniq} valores distintos (${lista(c)}).`,`¿Qué interpretación es la más adecuada?`,
      mc(`${f(i)} identifica cada registro y ${f(c)} sirve para clasificarlos en grupos`,[`${f(c)} identifica cada registro y ${f(i)} sirve para clasificarlos en grupos`,`Ambas columnas identifican de forma única cada registro`,`Ninguna de las dos aporta información útil para el sistema`]))},
    ()=>{const m=rnd(by('num')),g=rnd(by('cat'));if(!m||!g)return null;
     return q('mc','Datos',`El cliente quiere saber cuánto suma ${f(m)} para cada valor de ${f(g)} (por ejemplo, para «${g.top[0][0]}»).`,`¿Qué debe hacer el sistema para responder esa necesidad?`,
      mc(`Agrupar los registros por ${f(g)} y sumar ${f(m)} dentro de cada grupo`,[`Contar cuántos valores distintos tiene ${f(m)}, sin considerar ${f(g)}`,`Ordenar los registros alfabéticamente por ${f(m)}`,`Eliminar ${f(g)} y conservar un único total general`]))},
    ()=>{const c=rnd(by('cat'));if(!c)return null;
     return q('mc','Reglas de negocio',`En ${f(c)} solo aparecen estos valores: ${lista(c)}. El equipo duda si en el futuro podrían aparecer otros.`,`¿Qué debería hacer el analista?`,
      mc('Preguntar al cliente cuáles valores son válidos, qué significa cada uno y quién puede modificarlos',['Asumir que cualquier valor nuevo es válido porque el archivo no lo impide','Eliminar la columna porque tiene pocos valores distintos','Dejar la decisión al programador, porque no es un asunto del negocio']))},
    ()=>{const d=rnd(by('date'));if(!d)return null;const c=rnd(by('cat'))||rnd(C.filter(x=>x!==d));
     return q('mc','Procesos',`Cada registro del archivo incluye ${f(d)} y ${f(c)}.`,`Para reconstruir el proceso que originó estos datos, ¿qué conviene indagar primero?`,
      mc(`Qué evento genera cada registro, cuándo queda registrada ${f(d)} y cómo cambia ${f(c)} con el tiempo`,['Qué formato de fecha se ve mejor en pantalla','Cuántos registros caben en el archivo antes de que falle','Quién diseñó originalmente la hoja de cálculo']))},
    ()=>q('mc','Procesos',`Un equipo debe iniciar el análisis de un sistema nuevo a partir de un archivo de datos.`,`¿Cuál de estas actividades corresponde al levantamiento de información?`,mc('Entrevistar a los usuarios para identificar actores, procesos, reglas de negocio y requerimientos',['Elegir los colores de la interfaz','Instalar el servidor de producción','Comprar los equipos de cómputo'])),
    ()=>{const c=rnd(C);
     return q('mc','Requerimientos',`En una entrevista, el cliente dice: «necesitamos poder consultar la información por ${c.nombre}».`,`¿Cuál de estas redacciones es un requerimiento claro y verificable?`,
      mc(`El sistema debe permitir filtrar los registros por ${f(c)} y mostrar cuántos resultados hay`,[`El sistema debe ser rápido y fácil de usar con ${f(c)}`,`El sistema debe encargarse de todo lo relacionado con ${f(c)}`,`El sistema debería ayudar con ${f(c)} cuando sea posible`]))},
    ()=>{const v=conVac();if(!v)return null;
     return q('mc','Requerimientos',`En ${f(v)} faltan ${v.vacios} de ${n} valores (${(v.vacios/n*100).toFixed(0)}%).`,`¿Qué requerimiento responde mejor a esta situación?`,
      mc(`Definir con el cliente si ${f(v)} es obligatoria y, si lo es, impedir que se guarden registros sin ese dato`,['Rellenar los vacíos con ceros sin consultar a nadie','Borrar todos los registros incompletos','Ignorar los vacíos porque son una minoría']))}],
   single:[
    ()=>q('single','Datos',`Un analista dimensiona la cantidad de información disponible.`,`¿Cuántos registros (filas de datos) tiene el archivo?`,{ans:[String(n)]}),
    ()=>{const c=rnd(C);return q('single','Datos',`Un analista revisa la variedad de valores de cada variable.`,`¿Cuántos valores distintos tiene la columna ${f(c)}?`,{ans:[String(c.uniq)]})},
    ()=>{const c=rnd(by('cat'));if(!c)return null;const v=rnd(c.top)[0];
     return q('single','Datos',`El cliente quiere saber qué tan frecuente es cada categoría de ${f(c)}.`,`¿Cuántos registros tienen el valor «${v}» en ${f(c)}?`,{ans:[String(c.top.find(t=>t[0]===v)[1])]})},
    ()=>{const c=rnd(by('cat'));if(!c)return null;
     return q('single','Reglas de negocio',`Para priorizar el sistema se necesita saber qué categoría de ${f(c)} domina.`,`¿Qué porcentaje del total de ${n} registros tiene el valor más frecuente de ${f(c)}? (Responde con un número entero.)`,{ans:r2(c.top[0][1]/n*100)})},
    ()=>{const c=rnd(by('num'));if(!c)return null;
     return q('single','Datos',`Se definirá un indicador a partir de ${f(c)}.`,`¿Cuál es el promedio de ${f(c)}, sin contar los vacíos? (Responde con un número entero.)`,{ans:r2(c.prom)})},
    ()=>{const v=conVac();if(!v)return null;
     return q('single','Datos',`Un control de calidad revisa si los registros están completos.`,`¿Cuántos registros no tienen ningún valor en ${f(v)}?`,{ans:[String(v.vacios)]})},
    ()=>{const cs=shuffle(by('cat'));if(cs.length<2)return null;const [a,b]=cs,r=D.filter(x=>x[a.i]&&x[b.i]);if(!r.length)return null;
     const w=rnd(r),v1=w[a.i],v2=w[b.i];
     return q('single','Procesos',`Se quiere analizar la relación entre ${f(a)} y ${f(b)}.`,`¿Cuántos registros tienen ${f(a)} = «${v1}» y, al mismo tiempo, ${f(b)} = «${v2}»?`,{ans:[String(D.filter(x=>x[a.i]===v1&&x[b.i]===v2).length)]})},
    ()=>{const c=rnd(by('num'));if(!c)return null;
     return q('single','Datos',`Se necesita un tope de referencia para validar los datos de ${f(c)}.`,`¿Cuál es el valor máximo registrado en ${f(c)}?`,{ans:[String(c.max)]})}],
   match:[
    ()=>{const g=[],seen=new Set();
     for(const c of shuffle(C))if(!seen.has(c.rol)){seen.add(c.rol);g.push([`${f(c)} ${ROL[c.rol][0]}`,ROL[c.rol][1]])}
     if(g.length<3)return null;const p=g.slice(0,4);
     return q('match','Actores',`Un analista clasifica las columnas del archivo según el aspecto del negocio que aportan.`,`Relaciona cada observación con el concepto de levantamiento de información que le corresponde:`,{pares:p,opts:shuffle(p.map(x=>x[1]))})},
    ()=>{const v=[],sv=new Set();
     for(const c of shuffle(C)){const x=rnd(c.ne);if(x&&!sv.has(x)){sv.add(x);v.push([`«${x}»`,c.nombre])}}
     if(v.length<2)return null;const p=v.slice(0,4);
     return q('match','Datos',`Al revisar los registros, el equipo encontró estos valores y debe ubicar a qué variable pertenece cada uno.`,`Relaciona cada valor con la columna en la que aparece:`,{pares:p,opts:shuffle(p.map(x=>x[1]))})}],
   tf:[
    ()=>{const c=rnd(C);return q('tf','Actores',`Un compañero del equipo de análisis afirma lo siguiente sobre el archivo. Decide si es verdadero o falso.`,`${f(c)} puede servir como identificador de los registros, porque ningún valor se repite y no tiene vacíos.`,{ans:c.uniq==n})},
    ()=>{const c=rnd(by('cat'));if(!c)return null;const v=rnd(c.top.slice(0,2))[0];
     return q('tf','Reglas de negocio',`Un compañero del equipo de análisis afirma lo siguiente sobre el archivo. Decide si es verdadero o falso.`,`El valor más frecuente de ${f(c)} es «${v}» y representa más de la mitad de los registros.`,{ans:c.top.find(t=>t[0]===v)[1]==c.top[0][1]&&c.top[0][1]>n/2})},
    ()=>{const c=rnd(C);return q('tf','Datos',`Un compañero del equipo de análisis afirma lo siguiente sobre el archivo. Decide si es verdadero o falso.`,`Como ${f(c)} es una columna numérica, tiene sentido calcular su promedio para construir un indicador.`,{ans:c.rol=='num'})},
    ()=>{const c=rnd(C);return q('tf','Datos',`Un compañero del equipo de análisis afirma lo siguiente sobre el archivo. Decide si es verdadero o falso.`,`Más del 90% de los registros tienen un valor diligenciado en ${f(c)}.`,{ans:c.ne.length/n>.9})},
    ()=>{if(C.length<2)return null;const [a,b]=shuffle(C),v=rnd(b.ne);if(!v)return null;
     return q('tf','Procesos',`Un compañero del equipo de análisis afirma lo siguiente sobre el archivo. Decide si es verdadero o falso.`,`El valor «${v}» aparece en la columna ${f(a)}.`,{ans:a.ne.includes(v)})}],
   fill:[
    ()=>q('fill','Actores',`Una persona, un rol o un sistema externo participa en los procesos que el sistema apoyará.`,`A ese participante se le llama ______.`,{ans:['actor','actores']}),
    ()=>{const c=rnd(by('cat'));if(!c)return null;
     return q('fill','Reglas de negocio',`La columna ${f(c)} solo admite estos valores: ${lista(c)}.`,`Ese conjunto limitado de valores permitidos corresponde a una regla de ______.`,{ans:['negocio','negocios']})},
    ()=>{const i=rnd(by('id'));if(!i)return null;
     return q('fill','Actores',`La columna ${f(i)} nunca repite un valor.`,`Por eso cada fila representa una ______ distinta que el sistema debe poder identificar de forma única.`,{ans:['entidad','instancia','registro','caso']})},
    ()=>{const v=conVac();if(!v)return null;
     return q('fill','Datos',`En ${f(v)} faltan ${v.vacios} de ${n} valores.`,`Este problema afecta la ______ de los datos y debe consultarse con el cliente.`,{ans:['completitud','calidad','integridad']})},
    ()=>{const d=rnd(by('date'));if(!d)return null;
     return q('fill','Procesos',`La columna ${f(d)} registra cuándo ocurre cada hecho.`,`Con ella el analista puede reconstruir el ______ (la secuencia de actividades) que originó los datos.`,{ans:['proceso','flujo','flujo de trabajo']})},
    ()=>{const c=rnd(C);
     return q('fill','Requerimientos',`Un requerimiento como «permitir consultar los registros por ${c.nombre}» describe una función concreta del sistema.`,`Este tipo de requerimiento se llama ______; en cambio, la rapidez o la seguridad son requerimientos no funcionales.`,{ans:['funcional','funcionales']})},
    ()=>{const c=rnd(C);
     return q('fill','Datos',`Al revisar ${f(c)}, el analista observa valores como: ${c.top.slice(0,3).map(t=>t[0]).join(', ')}.`,`El tipo de dato de esa columna es ______ (numérico, fecha o texto).`,{ans:[c.tipo]})}]
  }},
 generar(P){ // 2 preguntas por modalidad = 10 preguntas
  const g=this.gens(P),out=[],cuenta={};
  for(const t of shuffle(this.TIPOS)){
   const usados=new Set();let k=0;
   const poner=x=>{const key=x.ctx+x.texto;if(usados.has(key))return;usados.add(key);out.push(x);cuenta[x.comp]=(cuenta[x.comp]||0)+1;k++};
   const cand=shuffle(g[t]).map(fn=>fn()).filter(Boolean);
   while(k<2&&cand.length){cand.sort((a,b)=>(cuenta[a.comp]||0)-(cuenta[b.comp]||0));poner(cand.shift())} // prioriza la competencia menos preguntada
   for(let i=0;k<2&&i<40;i++){const x=rnd(g[t])();if(x)poner(x)}
  }
  return shuffle(out)},
 evaluar(q,r){ // devuelve un puntaje de 0 a 1
  if(q.tipo=='mc'||q.tipo=='tf')return r===q.ans?1:0;
  if(q.tipo=='match')return q.pares.reduce((s,p,k)=>s+(r[k]!==null&&q.opts[r[k]]===p[1]?1:0),0)/q.pares.length;
  return q.ans.some(a=>eq(a,r))?1:0},
 correcta(q){
  if(q.tipo=='mc')return q.opts[q.ans];
  if(q.tipo=='tf')return q.ans?'Verdadero':'Falso';
  if(q.tipo=='match')return q.pares.map(p=>`${p[0]} → ${p[1]}`).join(' | ');
  return q.ans.join(' / ')}
};


/* ============================================================
   MÓDULO 2 · ANALIZADOR / INFORME EJECUTIVO (RF-02)
   Deduce tipos, roles y hallazgos sin conocer el tema del archivo
   ============================================================ */
const Analizador={
 TEMAS:{'Inventario y almacén':/inventario|almacen|existencia|referencia|sku|unidades|bodega|stock|agotado|disponible|ingreso/g,
  'Salud':/paciente|medic|diagnos|hospital|doctor|farmac|droguer|vencim/g,
  'Comercio y ventas':/venta|producto|cliente|precio|factura|compra|proveedor|pedido|descuento/g,
  'Educación':/estudiante|nota|curso|docente|materia|semestre|calificacion|colegio/g,
  'Finanzas':/saldo|credito|cuenta|banco|interes|pago|transaccion/g,
  'Logística y transporte':/envio|ruta|conductor|vehiculo|bodega|despacho|entrega/g,
  'Recursos humanos':/empleado|salario|cargo|nomina|contrato|departamento/g},
 num(x){ // convierte "1.250,50", "$1,200", "45%" o "3,5" en número (NaN si no es numérico)
  let s=String(x).trim().replace(/[$€£%\s]/g,'');if(!/^-?[\d.,]+$/.test(s))return NaN;
  const c=s.lastIndexOf(','),d=s.lastIndexOf('.');
  if(c>=0&&d>=0)s=c>d?s.replace(/\./g,'').replace(',','.'):s.replace(/,/g,'');
  else if(c>=0)s=/^-?\d{1,3}(,\d{3})+$/.test(s)?s.replace(/,/g,''):s.replace(',','.');
  else if((s.match(/\./g)||[]).length>1)s=s.replace(/\./g,'');
  return Number(s)},
 perfilar(T){
  const n=T.data.length;
  const cols=T.head.map((nombre,i)=>{
   const ne=T.data.map(r=>r[i]).filter(x=>x!=='');
   const uniq=[...new Set(ne)];
   const nums=ne.filter(x=>!isNaN(Analizador.num(x)));
   const fechas=ne.filter(x=>/^\d{4}-\d{1,2}-\d{1,2}|^\d{1,2}[\/-]\d{1,2}[\/-]\d{2,4}/.test(x));
   let tipo='texto';
   if(ne.length&&nums.length/ne.length>=.9)tipo='numérico';
   else if(ne.length&&fechas.length/ne.length>=.9)tipo='fecha';
   const freq={};ne.forEach(x=>freq[x]=(freq[x]||0)+1);
   const top=Object.entries(freq).sort((a,b)=>b[1]-a[1]);
   let rol='text';
   if(tipo=='numérico')rol=(uniq.length==ne.length&&/(^id|_id|\bid\b|codigo|código|^cod)/i.test(nombre))?'id':'num';
   else if(tipo=='fecha')rol='date';
   else if(uniq.length==ne.length&&n>=3)rol='id';
   else if(ne.length&&uniq.length<=Math.max(8,n*.5))rol='cat';
   const nm=nums.map(x=>Analizador.num(x));
   const c={nombre,i,tipo,rol,ne,top,uniq:uniq.length,vacios:n-ne.length,min:null,max:null,prom:null};
   if(nm.length){let mn=Infinity,mx=-Infinity,sm=0;for(const x of nm){if(x<mn)mn=x;if(x>mx)mx=x;sm+=x}c.min=mn;c.max=mx;c.prom=sm/nm.length}
   c.detalle=tipo=='numérico'?`de ${c.min} a ${c.max} (promedio ${c.prom.toFixed(1)})`:tipo=='fecha'?`ej.: ${ne[0]}`:top.slice(0,3).map(t=>`${t[0]} (${t[1]})`).join(', ');
   return c});
  // tema por palabras clave
  const txt=norm(T.head.join(' ')+' '+T.data.slice(0,30).map(r=>r.join(' ')).join(' '));
  let tema='General (no se reconoció un tema específico)',max=0;
  for(const [k,re] of Object.entries(this.TEMAS)){const m=(txt.match(re)||[]).length;if(m>max){max=m;tema=k}}
  const dups=n-new Set(T.data.map(r=>r.join('\u0001'))).size;
  const hall=[];
  const cv=cols.filter(c=>c.vacios).sort((x,y)=>y.vacios-x.vacios);if(cv.length){const c=cv[0];hall.push(`${cv.length==1?'La columna':'Hay '+cv.length+' columnas con datos faltantes; la más afectada es'} «${c.nombre}», con ${c.vacios} valores vacíos (${(c.vacios/n*100).toFixed(0)}%): hay que preguntar por qué faltan.`)}
  if(dups)hall.push(`Hay ${dups} registros duplicados.`);
  cols.filter(c=>c.rol=='cat').slice(0,2).forEach(c=>hall.push(`En «${c.nombre}» el valor más frecuente es «${c.top[0][0]}» (${c.top[0][1]} de ${n}).`));
  cols.filter(c=>c.rol=='num').slice(0,2).forEach(c=>hall.push(`«${c.nombre}» va de ${c.min} a ${c.max}, con promedio ${c.prom.toFixed(1)}.`));
  cols.filter(c=>c.rol=='date').slice(0,1).forEach(c=>hall.push(`«${c.nombre}» registra fechas: sugiere procesos que ocurren en el tiempo.`));
  const id=cols.find(c=>c.rol=='id');
  if(id)hall.push(`«${id.nombre}» identifica cada registro de forma única.`);
  if(!hall.length)hall.push('No se detectaron patrones destacados.');
  return {cols,n,data:T.data,tema,dups,hall:hall.slice(0,7),entidad:id||null}}
};


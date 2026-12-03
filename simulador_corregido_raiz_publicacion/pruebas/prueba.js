// Pruebas automáticas de los módulos de datos (sin navegador).  Uso:  node pruebas/prueba.js
const fs=require('fs'),path=require('path');
const raiz=path.join(__dirname,'..');
const codigo=['util','textos','lector','analizador','motor'].map(n=>fs.readFileSync(path.join(raiz,'js',n+'.js'),'utf8')).join('\n');
const {Lector,Analizador,Motor}=new Function(codigo+';return {Lector,Analizador,Motor}')();
let fallos=0;const t=(ok,msg)=>{console.log((ok?'✔ ':'✘ ')+msg);if(!ok)fallos++};
const falso=(name,txt)=>({name,text:async()=>txt,arrayBuffer:async()=>new ArrayBuffer(0)});
(async()=>{
 // RF-01 / RNF-03: formatos y errores
 for(const [n,x,esperaError] of [['a.pdf','x',1],['v.csv','',1],['h.csv','a,b\n',1],['m.json','{no',1],['ok.csv','a,b\n1,2\n3,4',0],['ok.tsv','a\tb\n1\t2',0],['ok.json','[{"x":1},{"x":2}]',0]]){
  let err=null;try{await Lector.leer(falso(n,x))}catch(e){err=e}
  t(!!err==!!esperaError,`${n}: ${esperaError?'rechazado con mensaje claro':'leído'}${err?' → '+err.message:''}`)}
 const sinEnc=Lector.tabla([['a','','c'],['1','2','3']],'s');t(sinEnc.head[1]=='Columna_2'&&sinEnc.avisos.length==1,'Columna sin encabezado → se nombra y se avisa');
 // RF-01 / RNF offline: Excel real
 for(const f of ['inventario_almacen','citas_clinica']){
  const b=fs.readFileSync(path.join(raiz,'datos_prueba',f+'.xlsx'));
  const T=Lector.tabla(await Lector.xlsx(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)),f);
  const P=Analizador.perfilar(T);
  const fecha=P.cols.find(c=>c.tipo=='fecha');
  t(T.data.length>=30&&!!fecha&&/^\d{4}-\d{2}-\d{2}$/.test(fecha.ne[0]),`${f}.xlsx leído sin internet: ${T.data.length} filas, ${T.head.length} columnas, fechas ISO (${fecha&&fecha.ne[0]}), tema «${P.tema}»`);
  // RF-03: 10 preguntas, 2 por modalidad, 500 rondas
  let mal=0;for(let k=0;k<500;k++){const qs=Motor.generar(P),c={};qs.forEach(q=>c[q.tipo]=(c[q.tipo]||0)+1);if(qs.length!=10||Motor.TIPOS.some(x=>c[x]!=2))mal++}
  t(mal==0,`${f}: 500 rondas, siempre 10 preguntas (2 de cada modalidad)`);
  // RF-04: una respuesta correcta puntúa 1
  const qs=Motor.generar(P);const ok=qs.every(q=>Motor.evaluar(q,q.tipo=='mc'||q.tipo=='tf'?q.ans:q.tipo=='match'?q.pares.map((p,i)=>q.opts.indexOf(p[1])):q.ans[0])==1);
  t(ok,`${f}: la respuesta correcta siempre puntúa 1`)}
 // RNF-04: rendimiento
 const filas=[['id','cat','num','fecha']];for(let i=0;i<50000;i++)filas.push([i,'c'+(i%7),i*1.5,'2026-01-01']);
 const t0=Date.now();Motor.generar(Analizador.perfilar(Lector.tabla(filas,'g')));const ms=Date.now()-t0;
 t(ms<2000,`50.000 filas procesadas en ${ms} ms`);
 console.log(fallos?`\n${fallos} prueba(s) fallaron`:'\nTodas las pruebas pasaron');process.exit(fallos?1:0);
})();

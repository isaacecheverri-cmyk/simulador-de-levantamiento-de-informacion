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
 const sinEnc=Lector.tabla([['a','','c'],['1','','3']],'s');t(sinEnc.head.length==2&&sinEnc.head.join()=='a,c','Columnas totalmente vacías se descartan sin avisos');
 // Excel real con hojas enormes de celdas vacías con formato (si existe en la carpeta datos_prueba)
 const ficheros=fs.readdirSync(path.join(raiz,'datos_prueba')).filter(x=>x.endsWith('.xlsx'));
 for(const f of ficheros){
  const b=fs.readFileSync(path.join(raiz,'datos_prueba',f));
  const hojas=await Lector.xlsx(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength));
  t(hojas.length>=1&&hojas[0].data.length>=1&&hojas.every(h=>h.head.every(x=>!/^Columna_\d+$/.test(x))),`${f}: ${hojas.length} hoja(s) con tabla, sin columnas fantasma`);
  for(const H of hojas){
   const P=Analizador.perfilar({nombre:f,head:H.head,data:H.data,avisos:[]});
   let mal=0;for(let k=0;k<200;k++){
    const qs=Motor.generar(P);
    const valida=q=>{
     if(!Motor.COMPS.includes(q.comp))return false;
     if(['I','IV','III'].includes(q.tipo))return q.opts?.length===4&&Number.isInteger(q.ans)&&q.ans>=0&&q.ans<4;
     if(q.tipo==='TF')return q.opts?.length===2&&(q.ans===0||q.ans===1);
     if(q.tipo==='FILL')return typeof q.ans==='string'&&q.ans.length>0;
     if(q.tipo==='MATCH')return q.items?.length===4&&q.opts?.length===4&&q.ans?.length===4;
     return false;
    };
    if(qs.length!=10||qs.some(q=>!valida(q)))mal++;
   }
   t(mal==0,`${f} · ${H.nombre}: 200 rondas, siempre 10 preguntas ICFES con 4 opciones (A–D)`);
   t(Motor.generar(P).every(q=>Motor.evaluar(q,q.ans)==1&&Motor.evaluar(q,(q.ans+1)%4)==0),`${f} · ${H.nombre}: la opción correcta puntúa 1 y las demás 0`)}}
 // RNF-04: rendimiento
 const filas=[['id','cat','num','fecha']];for(let i=0;i<50000;i++)filas.push([i,'c'+(i%7),i*1.5,'2026-01-01']);
 const t0=Date.now();Motor.generar(Analizador.perfilar(Lector.tabla(filas,'g')));const ms=Date.now()-t0;
 t(ms<2000,`50.000 filas procesadas en ${ms} ms`);
 console.log(fallos?`\n${fallos} prueba(s) fallaron`:'\nTodas las pruebas pasaron');process.exit(fallos?1:0);
})();

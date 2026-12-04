/* ============================================================
   MÓDULO 1 · LECTOR DE ARCHIVOS (RF-01, RNF-03)
   Convierte cualquier archivo en { nombre, head[], data[][], avisos[] }
   ============================================================ */
const Lector={
 detectarSeparador(t){const l=t.split(/\r?\n/)[0]||'',c={',':0,';':0,'\t':0};for(const ch of l)if(ch in c)c[ch]++;return Object.entries(c).sort((a,b)=>b[1]-a[1])[0][0]},
 csv(t,d){ // lector CSV propio: soporta comillas y saltos de línea
  const rows=[];let r=[],f='',q=false;t=t.replace(/^\uFEFF/,'');
  for(let i=0;i<t.length;i++){const c=t[i];
   if(q){if(c=='"'){if(t[i+1]=='"'){f+='"';i++}else q=false}else f+=c}
   else if(c=='"')q=true;
   else if(c==d){r.push(f);f=''}
   else if(c=='\n'||c=='\r'){if(c=='\r'&&t[i+1]=='\n')i++;r.push(f);rows.push(r);r=[];f=''}
   else f+=c}
  if(f!==''||r.length){r.push(f);rows.push(r)}
  return rows},
 json(t){
  let j;try{j=JSON.parse(t)}catch(e){throw new Error('El archivo .json está mal escrito y no se pudo leer. Revisa comas, llaves y comillas.')}
  if(!Array.isArray(j)){const k=Object.values(j).find(Array.isArray);if(!k)throw new Error('El JSON debe contener una lista de objetos.');j=k}
  if(!j.length||typeof j[0]!=='object')throw new Error('El JSON debe ser una lista de objetos, por ejemplo [{"a":1},{"a":2}].');
  const h=[...new Set(j.flatMap(o=>Object.keys(o)))];
  return [h,...j.map(o=>h.map(k=>o[k]==null?'':typeof o[k]==='object'?JSON.stringify(o[k]):String(o[k])))]},

 /* ---- Lector de .xlsx propio: funciona SIN internet, en streaming (soporta hojas con millones de celdas vacías con formato) ---- */
 async zip(buf){
  const u=new Uint8Array(buf),v=new DataView(buf),dec=new TextDecoder(),f={};
  let e=u.length-22;while(e>=0&&v.getUint32(e,true)!==0x06054b50)e--;
  if(e<0)throw new Error('El archivo .xlsx está dañado o no es un Excel válido.');
  let p=v.getUint32(e+16,true);const n=v.getUint16(e+10,true);
  for(let i=0;i<n;i++){
   const met=v.getUint16(p+10,true),cs=v.getUint32(p+20,true),nl=v.getUint16(p+28,true),el=v.getUint16(p+30,true),cl=v.getUint16(p+32,true),off=v.getUint32(p+42,true);
   const d=off+30+v.getUint16(off+26,true)+v.getUint16(off+28,true);
   f[dec.decode(u.subarray(p+46,p+46+nl))]={met,data:u.subarray(d,d+cs)};p+=46+nl+el+cl}
  const trozos=async(nombre,fn)=>{const x=f[nombre];if(!x)return false;const td=new TextDecoder();
   if(x.met===0){for(let i=0;i<x.data.length;i+=4e6)await fn(td.decode(x.data.subarray(i,i+4e6),{stream:true}));}
   else{const rd=new Blob([x.data]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
    for(;;){const {done,value}=await rd.read();if(done)break;await fn(td.decode(value,{stream:true}))}}
   await fn(td.decode());return true};
  const texto=async nombre=>{let s='';return (await trozos(nombre,t=>{s+=t}))?s:null};
  return {texto,trozos}},
 ent:t=>t.replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&apos;/g,"'").replace(/&#x([0-9a-f]+);/gi,(m,h)=>String.fromCodePoint(parseInt(h,16))).replace(/&#(\d+);/g,(m,d)=>String.fromCodePoint(+d)).replace(/&amp;/g,'&'),
 async xlsx(buf,progreso){
  const z=await this.zip(buf),dec=this.ent,attr=(s,k)=>(new RegExp('\\b'+k+'="([^"]*)"').exec(s)||[])[1];
  const wb=await z.texto('xl/workbook.xml'),rel=await z.texto('xl/_rels/workbook.xml.rels');
  if(!wb)throw new Error('No parece un archivo de Excel válido.');
  const dest={};(rel?rel.match(/<Relationship\b[^>]*>/g)||[]:[]).forEach(r=>{const t=attr(r,'Target');dest[attr(r,'Id')]=t[0]=='/'?t.slice(1):'xl/'+t});
  const hojas=(wb.match(/<sheet\b[^>]*>/g)||[]).map((s,k)=>({nombre:dec(attr(s,'name')||'Hoja '+(k+1)),ruta:dest[attr(s,'r:id')]||`xl/worksheets/sheet${k+1}.xml`}));
  const ss=await z.texto('xl/sharedStrings.xml'),T=x=>dec([...x.replace(/<rPh\b[\s\S]*?<\/rPh>/g,'').matchAll(/<t\b[^>]*>([\s\S]*?)<\/t>/g)].map(m=>m[1]).join(''));
  const strs=ss?[...ss.matchAll(/<si\b[^>]*>([\s\S]*?)<\/si>/g)].map(m=>T(m[1])):[];
  const st=(await z.texto('xl/styles.xml'))||'',fm={};
  [...st.matchAll(/<numFmt [^>]*numFmtId="(\d+)"[^>]*formatCode="([^"]*)"/g)].forEach(m=>fm[m[1]]=m[2]);
  const xf=[...((st.match(/<cellXfs[\s\S]*?<\/cellXfs>/)||[''])[0]).matchAll(/<xf [^>]*?numFmtId="(\d+)"/g)].map(m=>+m[1]);
  const esF=i=>{const id=xf[i];if(id==null)return false;if((id>=14&&id<=22)||(id>=45&&id<=47))return true;return /[dy]/i.test((fm[id]||'').replace(/"[^"]*"|\[[^\]]*\]|\\./g,''))};
  const celda=(c,filas)=>{ // c = texto de una <c ...>...</c> con valor
   const ab=c.indexOf('>'),at=c.slice(0,ab),body=c.slice(ab+1),ref=/\br="([A-Z]+)(\d+)"/.exec(at);if(!ref)return;
   let col=0;for(const ch of ref[1])col=col*26+ch.charCodeAt(0)-64;col--;const row=+ref[2]-1;
   const t=attr(at,'t'),s=attr(at,'s'),v=(/<v>([\s\S]*?)<\/v>/.exec(body)||[])[1];let val='';
   if(t=='s')val=strs[+v]??'';else if(t=='inlineStr')val=T(body);else if(t=='e')val='';
   else if(t=='b')val=v=='1'?'VERDADERO':'FALSO';
   else if(v!==undefined){val=dec(v);
    if((!t||t=='n')&&val!==''&&!isNaN(+val))val=s!==undefined&&esF(+s)?new Date(Math.round((+val-25569)*864e5)).toISOString().slice(0,10):String(+(+val).toPrecision(15))}
   val=String(val).trim();if(val==='')return;(filas[row]??=[])[col]=val};
  const out=[];
  for(let k=0;k<hojas.length;k++){
   if(progreso)progreso(`Leyendo hoja ${k+1} de ${hojas.length}: ${hojas[k].nombre}…`);
   const filas=[];let buf='';const re=/<(?:v|is)>/g;
   const trabajar=fin=>{let pos=0,cut=null;re.lastIndex=0;let m;
    while((m=re.exec(buf))){const ini=buf.lastIndexOf('<c ',m.index);if(ini<pos){continue}
     const end=buf.indexOf('</c>',m.index);if(end<0){cut=ini;break}
     celda(buf.slice(ini,end+4),filas);pos=end+4;re.lastIndex=pos}
    buf=buf.slice(cut!==null?cut:Math.max(pos,buf.length-400))};
   await z.trozos(hojas[k].ruta,async t=>{buf+=t;trabajar(false)});
   const tb=this.detectar(filas);if(tb)out.push({nombre:hojas[k].nombre,...tb});
  }
  return out},
 // Encuentra la tabla principal de una hoja, ignorando títulos, notas laterales y columnas vacías
 esNum:x=>/^[$€£]?\s?-?\d[\d.,]*\s?%?$/.test(x)||/^\d{4}-\d{2}-\d{2}/.test(x),
 letra(c){let s='';c++;while(c>0){s=String.fromCharCode(65+(c-1)%26)+s;c=Math.floor((c-1)/26)}return s},
 detectar(filas){
  const val=(r,c)=>(filas[r]&&filas[r][c])||'',filled=(r,cs)=>cs.some(c=>val(r,c)!=='');
  const cub=[];let mejor=null;
  filas.forEach((row,r)=>{
   const cols=[];row.forEach((x,c)=>{if(x&&!this.esNum(x))cols.push(c)});if(!cols.length)return;
   const runs=[[cols[0]]];for(let k=1;k<cols.length;k++){if(cols[k]-cols[k-1]<=2)runs[runs.length-1].push(cols[k]);else runs.push([cols[k]])}
   const segs=[];
   for(const run of runs){
    const rango=[];for(let c=run[0];c<=run[run.length-1];c++)rango.push(c);
    let nr=0;while(filled(r+nr+1,rango))nr++;
    let cur=[];const partes=[cur];
    for(const c of rango){if(val(r,c)!==''){cur.push(c)}else{let n=0;for(let i=1;i<=nr;i++)if(val(r+i,c)!=='')n++;
      if(nr&&n>=Math.max(1,.3*nr))cur.push(c);else if(cur.length){cur=[];partes.push(cur)}}}
    const ps=partes.filter(p=>p.length);
    for(let i=0;i<ps.length;i++){ // une bloques separados por una columna vacía si no repiten encabezados
     const a=ps[i],b=ps[i+1];
     if(b&&a.length>1&&b.length>1&&b[0]-a[a.length-1]==2&&!a.some(c=>b.some(d=>val(r,c).toLowerCase()==val(r,d).toLowerCase()))){ps.splice(i,2,a.concat(b));i--}}
    segs.push(...ps)}
   for(const cs of segs){
    if(cub[r]&&cub[r][0]<=cs[0]&&cub[r][1]>=cs[cs.length-1])continue;
    let nr=0;while(filled(r+nr+1,cs)){nr++;const q=r+nr;cub[q]=cub[q]?[Math.min(cub[q][0],cs[0]),Math.max(cub[q][1],cs[cs.length-1])]:[cs[0],cs[cs.length-1]]}
    if(!nr)continue;const sc=nr*cs.length;if(!mejor||sc>mejor.sc)mejor={r,cs,nr,sc}}});
  if(!mejor)return null;
  const {r,cs,nr,sc}=mejor,filasD=[];
  for(let i=1;i<=nr;i++)filasD.push(cs.map(c=>val(r+i,c)));
  const util=cs.map((c,j)=>val(r,c)!==''||filasD.some(f=>f[j]!==''));
  const head=cs.filter((c,j)=>util[j]).map(c=>val(r,c)||'Columna '+this.letra(c));
  const data=filasD.map(f=>f.filter((x,j)=>util[j]));
  const vistos={};head.forEach((h,i)=>{vistos[h]=(vistos[h]||0)+1;if(vistos[h]>1)head[i]=`${h} (${vistos[h]})`});
  return {head,data,sc:data.length*head.length}},
 async leer(file,progreso){
  const ext=file.name.split('.').pop().toLowerCase();
  if(!['xlsx','xls','csv','tsv','json'].includes(ext))throw new Error(`El formato ".${ext}" no es compatible. Usa .xlsx, .xls, .csv, .tsv o .json.`);
  let hojas;
  if(ext=='xlsx')hojas=await this.xlsx(await file.arrayBuffer(),progreso);
  else{let rows;
   if(ext=='xls'){
    if(!window.XLSX)throw new Error('Los archivos .xls antiguos no se pueden leer aquí. Ábrelo en Excel y guárdalo como .xlsx o .csv.');
    const wb=XLSX.read(await file.arrayBuffer());rows=XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{header:1,defval:'',raw:false});
   }else{const t=await file.text();rows=ext=='json'?this.json(t):this.csv(t,ext=='tsv'?'\t':this.detectarSeparador(t))}
   const T=this.tabla(rows,file.name);hojas=[{nombre:'Datos',head:T.head,data:T.data,sc:T.data.length*T.head.length}]}
  hojas=hojas.filter(h=>h.data.length>=1&&h.head.length>=1);
  if(!hojas.length)throw new Error('No encontramos una tabla con datos en el archivo. Verifica que tenga encabezados en una fila y al menos un registro debajo.');
  let b=0;hojas.forEach((h,i)=>{if(h.sc>hojas[b].sc)b=i});
  return {nombre:file.name,head:hojas[b].head,data:hojas[b].data,avisos:[],hojas,hoja:b}},
 tabla(rows,nombre){ // CSV/JSON: primera fila no vacía = encabezados; se descartan columnas totalmente vacías
  rows=rows.filter(r=>r.some(c=>String(c).trim()!==''));
  if(rows.length<2)throw new Error('El archivo está vacío o solo tiene encabezados. Necesita al menos un registro de datos.');
  const W=Math.max(...rows.map(r=>r.length)),g=(r,i)=>String(r[i]??'').trim();
  const keep=[];for(let i=0;i<W;i++)if(rows.some(r=>g(r,i)!==''))keep.push(i);
  const head=keep.map(i=>g(rows[0],i)||'Columna '+this.letra(i));
  const vistos={};head.forEach((h,i)=>{vistos[h]=(vistos[h]||0)+1;if(vistos[h]>1)head[i]=`${h} (${vistos[h]})`});
  return {nombre,head,data:rows.slice(1).map(r=>keep.map(i=>g(r,i))),avisos:[]}}
};

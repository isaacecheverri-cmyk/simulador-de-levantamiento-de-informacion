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

 /* ---- Lector de .xlsx propio: funciona SIN internet (zip + XML) ---- */
 async inflar(u8){return new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer())},
 async zip(buf){
  const u=new Uint8Array(buf),v=new DataView(buf),dec=new TextDecoder(),f={};
  let e=u.length-22;while(e>=0&&v.getUint32(e,true)!==0x06054b50)e--;
  if(e<0)throw new Error('El archivo .xlsx está dañado o no es un Excel válido.');
  let p=v.getUint32(e+16,true);const n=v.getUint16(e+10,true);
  for(let i=0;i<n;i++){
   const met=v.getUint16(p+10,true),cs=v.getUint32(p+20,true),nl=v.getUint16(p+28,true),el=v.getUint16(p+30,true),cl=v.getUint16(p+32,true),off=v.getUint32(p+42,true);
   const d=off+30+v.getUint16(off+26,true)+v.getUint16(off+28,true);
   f[dec.decode(u.subarray(p+46,p+46+nl))]={met,data:u.subarray(d,d+cs)};p+=46+nl+el+cl}
  return async nombre=>{const x=f[nombre];return x?dec.decode(x.met===0?x.data:await this.inflar(x.data)):null}},
 async xlsx(buf){
  const z=await this.zip(buf),dec=t=>t.replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&apos;/g,"'").replace(/&#x([0-9a-f]+);/gi,(m,h)=>String.fromCodePoint(parseInt(h,16))).replace(/&#(\d+);/g,(m,d)=>String.fromCodePoint(+d)).replace(/&amp;/g,'&');
  const wb=await z('xl/workbook.xml'),rel=await z('xl/_rels/workbook.xml.rels');
  if(!wb)throw new Error('No parece un archivo de Excel válido.');
  const rid=(wb.match(/<sheet [^>]*r:id="([^"]+)"/)||[])[1];
  let tg=rid&&rel?((rel.match(/<Relationship [^>]*>/g)||[]).find(r=>r.includes(`Id="${rid}"`))||'').match(/Target="([^"]+)"/):null;
  tg=tg?(tg[1].startsWith('/')?tg[1].slice(1):'xl/'+tg[1]):'xl/worksheets/sheet1.xml';
  const sh=await z(tg);if(!sh)throw new Error('No se encontró la hoja de datos dentro del Excel.');
  const ss=await z('xl/sharedStrings.xml'),T=x=>dec([...x.matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map(m=>m[1]).join(''));
  const strs=ss?[...ss.matchAll(/<si\b[^>]*>([\s\S]*?)<\/si>/g)].map(m=>T(m[1])):[];
  const st=(await z('xl/styles.xml'))||'',fm={};
  [...st.matchAll(/<numFmt [^>]*numFmtId="(\d+)"[^>]*formatCode="([^"]*)"/g)].forEach(m=>fm[m[1]]=m[2]);
  const xf=[...((st.match(/<cellXfs[\s\S]*?<\/cellXfs>/)||[''])[0]).matchAll(/<xf [^>]*?numFmtId="(\d+)"/g)].map(m=>+m[1]);
  const esF=i=>{const id=xf[i];if(id==null)return false;if((id>=14&&id<=22)||(id>=45&&id<=47))return true;return /[dy]/i.test((fm[id]||'').replace(/"[^"]*"|\[[^\]]*\]|\\./g,''))};
  const rows=[];
  for(const m of sh.matchAll(/<c ([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)){
   const at=m[1],body=m[2]||'',ref=/r="([A-Z]+)(\d+)"/.exec(at);if(!ref)continue;
   let col=0;for(const ch of ref[1])col=col*26+ch.charCodeAt(0)-64;col--;const row=+ref[2]-1;
   const t=(/\bt="(\w+)"/.exec(at)||[])[1],s=(/\bs="(\d+)"/.exec(at)||[])[1],v=(/<v>([\s\S]*?)<\/v>/.exec(body)||[])[1];
   let val='';
   if(t=='s')val=strs[+v]??'';
   else if(t=='inlineStr')val=T(body);
   else if(t=='b')val=v=='1'?'VERDADERO':'FALSO';
   else if(v!==undefined){val=dec(v);if((!t||t=='n')&&s!==undefined&&esF(+s)&&!isNaN(+v))val=new Date(Math.round((+v-25569)*864e5)).toISOString().slice(0,10)}
   (rows[row]??=[])[col]=val}
  return rows.map(r=>Array.from(r,x=>x??''))},
 async leer(file){
  const ext=file.name.split('.').pop().toLowerCase();let rows;
  if(!['xlsx','xls','csv','tsv','json'].includes(ext))throw new Error(`El formato ".${ext}" no es compatible. Usa .xlsx, .xls, .csv, .tsv o .json.`);
  if(ext=='xlsx')rows=await this.xlsx(await file.arrayBuffer());
  else if(ext=='xls'){
   if(!window.XLSX)throw new Error('Los archivos .xls antiguos no se pueden leer aquí. Ábrelo en Excel y guárdalo como .xlsx o .csv.');
   const wb=XLSX.read(await file.arrayBuffer());
   rows=XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{header:1,defval:'',raw:false});
  }else{
   const t=await file.text();
   rows=ext=='json'?this.json(t):this.csv(t,ext=='tsv'?'\t':this.detectarSeparador(t));
  }
  return this.tabla(rows,file.name)},
 tabla(rows,nombre){
  rows=rows.filter(r=>r.some(c=>String(c).trim()!==''));
  if(rows.length<2)throw new Error('El archivo está vacío o solo tiene encabezados. Necesita al menos un registro de datos.');
  const avisos=[];
  const head=rows[0].map((h,i)=>{h=String(h).trim();if(!h){avisos.push(`La columna ${i+1} no tenía encabezado y se llamó "Columna_${i+1}".`);return 'Columna_'+(i+1)}return h});
  const data=rows.slice(1).map(r=>head.map((_,i)=>String(r[i]??'').trim()));
  const vistos={};head.forEach((h,i)=>{vistos[h]=(vistos[h]||0)+1;if(vistos[h]>1){head[i]=`${h}_${vistos[h]}`;avisos.push(`El encabezado "${h}" estaba repetido; se renombró a "${head[i]}".`)}});
  return {nombre,head,data,avisos}}
};


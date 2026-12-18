import {lessons} from './lessons.js'
// Each question references one section and one approved journal entry.
// lessons: [{title, sections:[{title,text}], exercises:[{title,text,questions:[
// {id, prompt, section:0, date, calculations:[{label,formula,result}],
// rows:[[0, debitAccountNumber, amount],[1, creditAccountNumber, amount]], explanation}
// ]}]}]. Use unique versioned question IDs. Amounts in DZD.
import {exercises,accounts} from './exercises.js'
lessons[0].exercises=exercises
export const content={accounts,lessons}

export function practice(quiz,data=content){
 const style=quiz.match(/<style>[\s\S]*?<\/style>/)?.[0]
 const journal=quiz.slice(quiz.indexOf('function journal()'),quiz.indexOf('function save()'))
  .replace(/^function records.*$/m,'').replace('saved[k]=false;','')
  .replace('2025/10/01', "'+esc(q.date)+'")
  .replace("+(k?8:4)+' نقاط", "+'10 نقاط")
  .replace("+' — '+t+", "+' — '+esc(t)+")
  .replace('حفظ القيد','تصحيح القيد')
  .replace('<h2>القيود المسجلة</h2>','')
  .replace('d=Math.abs(t[0]-t[1])','d=Math.round(Math.abs(t[0]-t[1])*100)/100')
 const script=browserSource.replace('/*journal*/',()=>journal)
 return `<!doctype html><html lang="ar" dir="rtl"><meta charset=utf-8>
 <meta name=viewport content="width=device-width,initial-scale=1">
 <title>مسار المحاسبة | Easycompta</title>${style}
 <style>article,p{white-space:pre-wrap}a{color:#125961}button{margin:4px}
 progress{width:100%;accent-color:#125961}tr.error td{background:#ffe2df}
 .lesson{border:1px solid #cfe5e4;border-radius:16px;padding:16px;margin:16px 0}
 .lesson h2{margin:0 0 6px}.lesson a{display:inline-block;padding:5px 0;margin-left:18px}
 .lesson details{border-top:1px solid #deebee;padding-top:10px}
 .sheet{display:block;width:100%;cursor:zoom-in}.sheet img{width:100%;height:auto}
 summary{cursor:pointer;font-weight:bold}details{margin:14px 0}.task{border-bottom:1px solid #cee3df;padding:12px 0}.task summary{color:#105a62}
 .task button{font-size:14px;text-align:right}.sheet img{max-height:65vh;object-fit:contain}
 #work label input{max-width:46%}.plan{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}
 #work .plan label{display:block;font-size:14px;min-width:0}#work .plan input{max-width:100%;width:100%}
 #work,#feedback{scroll-margin:12px} </style>
 <main><header>Easycompta · محاسبة مالية <a href="/">العودة للمنصة</a></header>
 <h1>الدروس والتمارين التفاعلية</h1><div id=progress></div>
 <div id=course></div><div id=work></div><div id=feedback role=status></div></main>
 <script>(${script})(${JSON.stringify(data).replaceAll('<','\\u003c')})</script></html>`
}

const browserSource=String.raw`function learn({accounts,lessons}){
 const $=id=>document.getElementById(id),v=$('work')
 const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
 const fmt=n=>n.toLocaleString('en-US',{maximumFractionDigits:2})
 const num=x=>{
  const s=String(x).trim().replace(/[٠-٩]/g,c=>c.charCodeAt(0)-1632).replace(/[٫,]/,'.')
  return !s?0:/^-?\d+(\.\d{1,2})?$/.test(s)?Number(s):NaN
 }
 const questions=lessons.flatMap(l=>l.exercises.flatMap(e=>e.questions)).filter(x=>x.calculations.length)
 const storage='easycompta:practice:v1'
 let done=[],persistent=true
 try{done=JSON.parse(localStorage.getItem(storage)||'[]')}catch{persistent=false}
 function progress(){
  const n=questions.filter(x=>done.includes(x.id)).length
  const level=['مبتدئ','متدرّب','متمكّن','متقدّم','متقن'][Math.floor(4*n/(questions.length||1))]
  $('progress').innerHTML='<article>'+level+' · '+n*10+' XP · '+n+' من '+questions.length+
   ' أسئلة مكتملة<progress max="'+(questions.length||1)+'" value="'+n+'"></progress><small>'+
   (persistent?'يُحفظ التقدم في هذا المتصفح':'تعذّر حفظ التقدم')+'</small></article>'
 }
 let advance,q,k=0,entries,notes,values,titles
 // The original journal uses inline event handlers.
 Object.assign(window,{journal,changed,add,calc,save})
 function sync(){Object.assign(window,{entries,k})}
 function stage(){scrollTo(0,0)}
 function records(){$('feedback').replaceChildren();v.querySelectorAll('.error').forEach(r=>r.classList.remove('error'))}
 /*journal*/
 function page(s){
  if(!s.image)return '<article>'+esc(s.text)+'</article>'
  return '<a class="sheet" href="'+s.image+'" target="_blank" rel="noopener"><img loading="lazy" alt="'+esc(s.title)+'" src="'+s.image+'"></a><a href="'+s.reference+'" target="_blank" rel="noopener">فتح الصفحة في PDF ↗</a>'
 }
 function menu(){
  progress()
  if(!questions.length)$('progress').innerHTML='<article>اختر عنوان الصفحة لقراءتها، واضغط على الصورة لتكبيرها. تتوفر النسخة الأصلية لكل درس بصيغة Word.</article>'
  v.replaceChildren()
  records()
  $('course').innerHTML=lessons.length?lessons.map((l,i)=>
   '<section class="lesson"><h2>'+esc(l.title)+'</h2>'+
   (l.pdf?'<a href="'+l.pdf+'" target="_blank" rel="noopener">قراءة PDF ↗</a><a download href="'+l.word+'">تنزيل Word</a>':'')+
   l.sections.map(s=>'<details><summary>'+esc(s.title)+'</summary>'+page(s)+'</details>').join('')+'</section>'+
   (l.exercises.length?'<h2>تمارين الوحدة</h2><a href="/book/book.pdf" target="_blank" rel="noopener">المجلة الأصلية · PDF</a><p>اختر تمرينًا ثم خطوة. كل خطوة مصححة تمنحك 10 نقاط مرة واحدة. التقريب إلى منزلتين.</p>':'')+
   l.exercises.map((e,j)=>'<details class=task><summary>'+esc(e.title)+' · '+e.questions.filter(x=>done.includes(x.id)).length+'/'+e.questions.filter(x=>x.calculations.length).length+'</summary>'+e.questions.map((x,h)=>
   '<button data-path="'+[i,j,h].join(',')+'">'+(h+1)+' · '+esc(x.prompt)+(done.includes(x.id)?' ✓':'')+'</button>').join('')+'</details>').join('')).join(''):
   '<h2>مكتبة الدروس</h2><article>لم تُضف دروس بعد. ستظهر هنا التمارين المرتبطة بكل درس.</article><a href="/quiz.html">فتح كويز الاهتلاك والتنازل ↗</a>'
  $('course').querySelectorAll('button').forEach(b=>b.onclick=()=>openQuestion(...b.dataset.path.split(',').map(Number)))
 }
 function openQuestion(i,j,h){
  const l=lessons[i],e=l.exercises[j]
  q=e.questions[h]
  advance=h+1<e.questions.length?()=>openQuestion(i,j,h+1):j+1<l.exercises.length?()=>openQuestion(i,j+1,0):menu
  scrollTo(0,0)
  const s=l.sections[q.section]
  $('course').innerHTML='<button id=back>كل الدروس</button><h2>'+esc(e.title)+'</h2>'+(e.image?'<a class="sheet" target="_blank" href="'+e.image+'"><img src="'+e.image+'" alt="'+esc(e.title)+'"></a>':'')+(e.text?'<article>'+esc(e.text)+'</article>':'')+'<h2>'+esc(q.prompt)+'</h2><details id=rule><summary>مراجعة الدرس · '+esc(s.title)+'</summary>'+page(s)+'</details>'
  $('back').onclick=menu
  titles=['دفتر اليومية'];entries=[[[0,0,''],[1,0,'']]];notes=[''];values=q.calculations.map(()=>'')
  sync();calc()
 }
 function calc(){
  records()
  if(!q.calculations.length){
   v.innerHTML='<label>إجابتك<textarea rows=6></textarea></label><button id=show>مقارنة بالدرس</button>'
   $('show').onclick=()=>{$('feedback').innerHTML='<article>'+esc(q.explanation)+'</article><button id=continue>متابعة</button>';$('continue').onclick=advance}
   return
  }
  v.innerHTML='<h2>الحسابات الأولية</h2><div class="'+(q.prompt.startsWith('مخطط')?'plan':'')+'">'+q.calculations.map(c=>'<label>'+esc(c.label)+'<input inputmode=decimal></label>').join('')+'</div><button class=primary id=next>'+(q.rows.length?'متابعة إلى دفتر اليومية':'تصحيح الحسابات')+'</button>'
  v.querySelectorAll('input').forEach((el,i)=>{el.value=values[i];el.oninput=()=>values[i]=el.value})
  $('next').onclick=()=>{
   const errors=q.calculations.filter((c,i)=>!values[i].trim()||num(values[i])!==c.result)
   if(errors.length)return report(errors.map(c=>esc(c.label)+' · <bdi>'+esc(c.formula)+' = '+fmt(c.result)+'</bdi>'))
   if(!q.rows.length)return complete()
   journal()
   v.scrollIntoView()
  }
 }
 function report(errors){
  $('feedback').innerHTML='<article class=bad>'+errors.join('<br>')+'</article><p>'+esc(q.explanation)+'</p><button id=review>راجع القاعدة في الدرس</button>'
  $('review').onclick=()=>{$('rule').open=true;$('rule').scrollIntoView()}
 }
 function save(){
  records()
  const remaining=q.rows.slice(),errors=[]
  entries[0].forEach(([side,a,m],i)=>{
   const index=remaining.findIndex(([s,b,x])=>s===side&&a===b&&num(m)===x&&x>0)
   if(index>=0){remaining.splice(index,1);return}
   v.querySelectorAll('td input')[i].closest('tr').classList.add('error')
   errors.push('السطر '+(i+1)+' · '+(remaining.some(([s,b])=>b===a&&side===s)?'راجع المبلغ':remaining.some(([,b])=>b===a)?'راجع جهة الحساب':'حساب خاطئ أو زائد'))
  })
  remaining.forEach(([s,a,m])=>errors.push('المطلوب '+(s?'دائن ':'مدين ')+a+' — '+esc(accounts[a])+' · '+fmt(m)+' دج'))
  if(!total())errors.push('القيد غير متوازن')
  if(errors.length)return report(errors)
  complete()
 }
 function complete(){
  if(!done.includes(q.id)){
   done.push(q.id)
   try{localStorage.setItem(storage,JSON.stringify(done))}catch{persistent=false}
  }
  progress()
  $('feedback').innerHTML='<article class=good>✓ إجابة صحيحة · 10/10</article><p>'+esc(q.explanation)+'</p><button id=finish>متابعة التمارين</button>'
  $('finish').onclick=advance
  $('feedback').scrollIntoView()
 }
 menu()
}
`

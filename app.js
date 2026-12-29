const KEY='tadbeer_v1';
const $=id=>document.getElementById(id);
const today=()=>new Date().toISOString().slice(0,10);
const money=n=>(Number(n)||0).toLocaleString('ar-MA',{minimumFractionDigits:2,maximumFractionDigits:2})+' د.م.';
let db=load();
function load(){try{return JSON.parse(localStorage.getItem(KEY))||{tasks:[],debts:[],transactions:[],zakat:[],notes:[],goals:[],budget:0,reflections:{},pin:''}}catch{return {tasks:[],debts:[],transactions:[],zakat:[],notes:[],goals:[],budget:0,reflections:{},pin:''}}}
function save(){localStorage.setItem(KEY,JSON.stringify(db));renderAll()}
function uid(){return Date.now().toString(36)+Math.random().toString(36).slice(2,7)}
function toast(s){let t=$('toast');t.textContent=s;t.classList.add('show');setTimeout(()=>t.classList.remove('show'),2400)}
function showPage(p){document.querySelectorAll('.page').forEach(x=>x.classList.toggle('active',x.id==='page-'+p));document.querySelectorAll('.nav-item').forEach(x=>x.classList.toggle('active',x.dataset.page===p));if(p==='reports')renderReports()}
document.querySelectorAll('.nav-item').forEach(b=>b.onclick=()=>showPage(b.dataset.page));
document.querySelectorAll('[data-goto]').forEach(b=>b.onclick=()=>showPage(b.dataset.goto));
$('todayLabel').textContent=new Intl.DateTimeFormat('ar-MA',{weekday:'long',day:'numeric',month:'long',year:'numeric'}).format(new Date());
function weekStartDate(d){let x=new Date(d+'T12:00:00');let day=(x.getDay()+6)%7;x.setDate(x.getDate()-day);return x.toISOString().slice(0,10)}
$('weekStart').value=weekStartDate(today());
function datePlus(s,n){let d=new Date(s+'T12:00:00');d.setDate(d.getDate()+n);return d.toISOString().slice(0,10)}
function priorityLabel(p){return ({critical:'قصوى',high:'مهمة',normal:'عادية',low:'اختيارية'})[p]||'عادية'}
function priorityClass(p){return 'p-'+(p||'normal')}
function isLate(t){return t.status!=='done'&&t.date<today()}
function openDialog(id){$(id).showModal()}
function closeDialog(id){$(id).close()}
function renderAll(){renderHome();renderTasks();renderDebts();renderFinance();renderZakat();renderNotes();renderReports()}
function renderHome(){
 const open=db.tasks.filter(t=>t.status!=='done'),late=open.filter(isLate),todayTasks=db.tasks.filter(t=>t.date===today());
 const owed=db.debts.filter(d=>d.type==='owed').reduce((s,d)=>s+Math.max(0,d.amount-d.paid),0),rec=db.debts.filter(d=>d.type==='receivable').reduce((s,d)=>s+Math.max(0,d.amount-d.paid),0);
 const month=today().slice(0,7),tx=db.transactions.filter(t=>t.date.startsWith(month)),exp=tx.filter(t=>t.type==='expense').reduce((s,t)=>s+t.amount,0),inc=tx.filter(t=>t.type==='income').reduce((s,t)=>s+t.amount,0);
 $('summaryCards').innerHTML=[['مهام اليوم',todayTasks.length,'منها '+todayTasks.filter(t=>t.status==='done').length+' مكتملة','#edf0f2'],['مهام متأخرة',late.length,'تحتاج إلى إعادة ترتيب','#fae8e6'],['ديون عليك',money(owed),'المتبقي من الالتزامات','#f3e7df'],['الفائض الشهري',money(inc-exp),'المداخيل ناقص المصاريف','#e8f1eb']].map(c=>`<div class="summary-card" style="--tint:${c[3]}"><small>${c[0]}</small><strong>${c[1]}</strong><span>${c[2]}</span></div>`).join('');
 $('todayTasks').innerHTML=todayTasks.length?todayTasks.sort((a,b)=>rank(b.priority)-rank(a.priority)).map(taskRow).join(''):'<div class="empty">لا توجد مهام مسجلة لهذا اليوم.</div>';
 bindTaskChecks();
 const due=db.debts.filter(d=>d.type==='owed'&&d.amount>d.paid&&d.due).sort((a,b)=>a.due.localeCompare(b.due)).slice(0,4);
 $('upcomingDebts').innerHTML=due.length?due.map(d=>`<div class="task-row"><div class="task-name"><b>${esc(d.person)}</b><span class="task-meta">الاستحقاق: ${d.due}</span></div><strong>${money(d.amount-d.paid)}</strong></div>`).join(''):'<div class="empty">لا توجد التزامات مؤرخة قريبة.</div>';
 $('financeSummary').innerHTML=`<div class="task-row"><span class="task-name">المداخيل هذا الشهر</span><b>${money(inc)}</b></div><div class="task-row"><span class="task-name">المصاريف هذا الشهر</span><b>${money(exp)}</b></div><div class="task-row"><span class="task-name">المتبقي من الميزانية</span><b>${db.budget?money(db.budget-exp):'لم تحدد ميزانية'}</b></div>`;
 $('dailyReflection').value=db.reflections[today()]||'';
}
function rank(p){return ({critical:4,high:3,normal:2,low:1})[p]||0}
function taskRow(t){return `<div class="task-row ${t.status==='done'?'done':''}"><input class="check task-check" type="checkbox" data-id="${t.id}" ${t.status==='done'?'checked':''}><div class="task-name">${esc(t.title)}<span class="task-meta">${t.time||'دون توقيت'} ${isLate(t)?'• متأخرة':''}</span></div><span class="priority ${priorityClass(t.priority)}">${priorityLabel(t.priority)}</span></div>`}
function bindTaskChecks(){document.querySelectorAll('.task-check').forEach(c=>c.onchange=()=>{let t=db.tasks.find(x=>x.id===c.dataset.id);if(t){t.status=c.checked?'done':'open';save();toast(c.checked?'أحسنت، تم إنجاز المهمة':'أعيد فتح المهمة')}})}
function renderTasks(){
 let start=$('weekStart').value||weekStartDate(today()),filter=$('taskFilter').value;
 $('weekGrid').innerHTML=Array.from({length:7},(_,i)=>{let date=datePlus(start,i),items=db.tasks.filter(t=>t.date===date).filter(t=>filter==='all'||(filter==='done'?t.status==='done':filter==='late'?isLate(t):t.status!=='done')).sort((a,b)=>rank(b.priority)-rank(a.priority));let label=new Intl.DateTimeFormat('ar-MA',{weekday:'long'}).format(new Date(date+'T12:00:00'));return `<div class="day-card ${date===today()?'today':''}"><div class="day-head"><span>${label}</span><small>${date}</small></div>${items.length?items.map(taskRow).join(''):'<div class="empty">لا توجد مهام</div>'}<button class="text-btn" data-newdate="${date}">＋ إضافة لهذا اليوم</button></div>`}).join('');
 bindTaskChecks();document.querySelectorAll('[data-newdate]').forEach(b=>b.onclick=()=>newTask(b.dataset.newdate));
}
$('weekStart').onchange=renderTasks;$('taskFilter').onchange=renderTasks;
function newTask(date=today()){ $('taskForm').reset();$('taskId').value='';$('taskDate').value=date;openDialog('taskDialog')}
$('addTaskBtn').onclick=()=>newTask();document.querySelector('[data-action="quick-task"]').onclick=()=>{showPage('tasks');newTask()};
$('taskForm').onsubmit=e=>{if(e.submitter?.id!=='saveTask')return;e.preventDefault();let id=$('taskId').value;let item={id:id||uid(),title:$('taskTitle').value.trim(),date:$('taskDate').value,time:$('taskTime').value,priority:$('taskPriority').value,reminder:$('taskReminder').value,details:$('taskDetails').value,status:'open'};if(!item.title||!item.date)return;if(id){let i=db.tasks.findIndex(x=>x.id===id);if(i>=0)item.status=db.tasks[i].status,db.tasks[i]=item}else db.tasks.push(item);closeDialog('taskDialog');save();toast('تم حفظ المهمة')};
function renderDebts(){
 let owed=db.debts.filter(d=>d.type==='owed').reduce((s,d)=>s+d.amount-d.paid,0),rec=db.debts.filter(d=>d.type==='receivable').reduce((s,d)=>s+d.amount-d.paid,0),count=db.debts.filter(d=>d.amount>d.paid).length;
 $('debtCards').innerHTML=[['إجمالي ما عليك',money(owed)],['إجمالي ما لك',money(rec)],['ديون غير مسوّاة',count]].map(x=>`<div class="summary-card"><small>${x[0]}</small><strong>${x[1]}</strong></div>`).join('');
 let f=$('debtFilter').value;
 $('debtRows').innerHTML=db.debts.filter(d=>f==='all'||d.type===f).map(d=>`<tr><td>${esc(d.person)}</td><td>${d.type==='owed'?'عليّ':'لي'}</td><td>${money(d.amount)}</td><td>${money(d.paid)}</td><td><b>${money(Math.max(0,d.amount-d.paid))}</b></td><td>${d.due||'—'}</td><td><span class="priority ${priorityClass(d.priority)}">${priorityLabel(d.priority)}</span></td><td><button class="table-action" data-pay="${d.id}">أداء/تحصيل</button><button class="table-action danger" data-del-debt="${d.id}">حذف</button></td></tr>`).join('')||'<tr><td colspan="8" class="empty">لا توجد ديون مسجلة.</td></tr>';
 document.querySelectorAll('[data-pay]').forEach(b=>b.onclick=()=>{let d=db.debts.find(x=>x.id===b.dataset.pay);$('paymentDebtId').value=d.id;$('paymentAmount').value='';$('paymentDate').value=today();openDialog('paymentDialog')});
 document.querySelectorAll('[data-del-debt]').forEach(b=>b.onclick=()=>{if(confirm('هل تريد حذف هذا الدين؟')){db.debts=db.debts.filter(x=>x.id!==b.dataset.delDebt);save()}});
}
$('debtFilter').onchange=renderDebts;$('addDebtBtn').onclick=()=>{$('debtForm').reset();$('debtId').value='';openDialog('debtDialog')};
$('debtForm').onsubmit=e=>{if(e.submitter?.id!=='saveDebt')return;e.preventDefault();db.debts.push({id:uid(),type:$('debtType').value,person:$('debtPerson').value.trim(),amount:+$('debtAmount').value,paid:0,due:$('debtDue').value,priority:$('debtPriority').value,note:$('debtNote').value});closeDialog('debtDialog');save();toast('تم تسجيل الدين')};
$('paymentForm').onsubmit=e=>{if(e.submitter?.id!=='savePayment')return;e.preventDefault();let d=db.debts.find(x=>x.id===$('paymentDebtId').value),amt=+$('paymentAmount').value;if(!d||amt<=0||amt>d.amount-d.paid){toast('تحقق من المبلغ؛ لا يمكن تجاوز الرصيد المتبقي');return}d.paid+=amt;db.transactions.push({id:uid(),type:d.type==='owed'?'expense':'income',title:(d.type==='owed'?'أداء دين: ':'تحصيل دين: ')+d.person,amount:amt,date:$('paymentDate').value,category:'الالتزامات'});closeDialog('paymentDialog');save();toast('تم تسجيل العملية وتحديث السجل المالي')};
function monthTx(){let m=today().slice(0,7);return db.transactions.filter(t=>t.date.startsWith(m))}
function renderFinance(){
 let tx=monthTx(),inc=tx.filter(t=>t.type==='income').reduce((s,t)=>s+t.amount,0),exp=tx.filter(t=>t.type==='expense').reduce((s,t)=>s+t.amount,0),balance=inc-exp;
 $('financeCards').innerHTML=[['المداخيل هذا الشهر',money(inc)],['المصاريف هذا الشهر',money(exp)],['الصافي',money(balance)]].map(x=>`<div class="summary-card"><small>${x[0]}</small><strong>${x[1]}</strong></div>`).join('');
 $('budgetInput').value=db.budget||'';let pct=db.budget?Math.min(100,exp/db.budget*100):0;
 $('budgetProgress').innerHTML=db.budget?`<div class="budget-progress"><span style="width:${pct}%"></span></div><small>${money(exp)} من ${money(db.budget)} — ${pct.toFixed(0)}% من السقف ${exp>db.budget?'• تجاوزت الميزانية':''}</small>`:'<div class="empty">حدد سقف الإنفاق الشهري لمتابعته هنا.</div>';
 let f=$('transactionFilter').value;
 $('transactionRows').innerHTML=db.transactions.filter(t=>f==='all'||t.type===f).sort((a,b)=>b.date.localeCompare(a.date)).map(t=>`<tr><td>${t.date}</td><td>${esc(t.title)}</td><td>${esc(t.category)}</td><td>${t.type==='income'?'مدخول':'مصروف'}</td><td>${money(t.amount)}</td><td><button class="table-action danger" data-del-tx="${t.id}">حذف</button></td></tr>`).join('')||'<tr><td colspan="6" class="empty">لا توجد حركات مالية.</td></tr>';
 document.querySelectorAll('[data-del-tx]').forEach(b=>b.onclick=()=>{if(confirm('حذف هذه الحركة؟')){db.transactions=db.transactions.filter(x=>x.id!==b.dataset.delTx);save()}});
}
$('transactionFilter').onchange=renderFinance;$('saveBudget').onclick=()=>{db.budget=Math.max(0,+$('budgetInput').value);save();toast('تم حفظ الميزانية')};
$('addTransactionBtn').onclick=()=>{$('transactionForm').reset();$('txDate').value=today();openDialog('transactionDialog')};
$('transactionForm').onsubmit=e=>{if(e.submitter?.id!=='saveTransaction')return;e.preventDefault();db.transactions.push({id:uid(),type:$('txType').value,title:$('txTitle').value.trim(),amount:+$('txAmount').value,date:$('txDate').value,category:$('txCategory').value});closeDialog('transactionDialog');save();toast('تم تسجيل الحركة')};
function zakatValues(){let cash=+$('zCash').value||0,trade=+$('zTrade').value||0,metals=+$('zMetals').value||0,rec=+$('zReceivable').value||0,nisab=+$('zNisab').value||0,total=cash+trade+metals+rec;return {total,due:total*.025,nisab,eligible:nisab>0&&total>=nisab}}
function renderZakat(){let z=zakatValues();$('zTotal').textContent=money(z.total);$('zDue').textContent=money(z.eligible?z.due:0);$('zStatus').textContent=z.nisab?z.eligible?'بلغ النصاب المدخل':'دون النصاب المدخل':'أدخل النصاب';$('zakatRows').innerHTML=db.zakat.sort((a,b)=>b.date.localeCompare(a.date)).map(x=>`<tr><td>${x.date}</td><td>${esc(x.note||'—')}</td><td>${money(x.amount)}</td><td>أداء مسجل</td><td><button class="table-action danger" data-del-z="${x.id}">حذف</button></td></tr>`).join('')||'<tr><td colspan="5" class="empty">لا توجد أداءات مسجلة.</td></tr>';document.querySelectorAll('[data-del-z]').forEach(b=>b.onclick=()=>{db.zakat=db.zakat.filter(x=>x.id!==b.dataset.delZ);save()})}
['zCash','zTrade','zMetals','zReceivable','zNisab'].forEach(id=>$(id).oninput=renderZakat);
$('saveZakatSnapshot').onclick=()=>{let z=zakatValues();db.notes.push({id:uid(),date:today(),text:`تقدير زكاة: مجموع المدخلات ${money(z.total)}، النصاب المدخل ${money(z.nisab)}، التقدير ${money(z.eligible?z.due:0)}. ${$('zNote').value}`});save();toast('حُفظ التقدير ضمن الملاحظات')};
$('addZakatBtn').onclick=()=>{$('zakatForm').reset();$('zPaidDate').value=today();openDialog('zakatDialog')};
$('zakatForm').onsubmit=e=>{if(e.submitter?.id!=='saveZakat')return;e.preventDefault();db.zakat.push({id:uid(),amount:+$('zPaidAmount').value,date:$('zPaidDate').value,note:$('zPaidNote').value});closeDialog('zakatDialog');save();toast('تم تسجيل أداء الزكاة')};
function renderNotes(){$('notesList').innerHTML=db.notes.slice().reverse().map(n=>`<div class="note-item"><div><small>${n.date}</small><div>${esc(n.text)}</div></div><button class="table-action danger" data-del-note="${n.id}">حذف</button></div>`).join('')||'<div class="empty">لا توجد ملاحظات بعد.</div>';$('goalsList').innerHTML=db.goals.map(g=>`<div class="goal-item"><span>${esc(g.text)} <small>• ${g.period}</small></span><button class="table-action danger" data-del-goal="${g.id}">حذف</button></div>`).join('')||'<div class="empty">أضف هدفاً تريد العمل عليه.</div>';document.querySelectorAll('[data-del-note]').forEach(b=>b.onclick=()=>{db.notes=db.notes.filter(n=>n.id!==b.dataset.delNote);save()});document.querySelectorAll('[data-del-goal]').forEach(b=>b.onclick=()=>{db.goals=db.goals.filter(g=>g.id!==b.dataset.delGoal);save()})}
$('saveNote').onclick=()=>{let t=$('noteText').value.trim();if(!t)return;db.notes.push({id:uid(),date:today(),text:t});$('noteText').value='';save();toast('تم حفظ الملاحظة')};
$('addGoal').onclick=()=>{let t=$('goalText').value.trim();if(!t)return;db.goals.push({id:uid(),text:t,period:$('goalPeriod').value});$('goalText').value='';save()};
$('saveReflection').onclick=()=>{db.reflections[today()]=$('dailyReflection').value;localStorage.setItem(KEY,JSON.stringify(db));toast('تم حفظ مراجعة اليوم')};
function renderReports(){let tx=monthTx(),inc=tx.filter(t=>t.type==='income').reduce((s,t)=>s+t.amount,0),exp=tx.filter(t=>t.type==='expense').reduce((s,t)=>s+t.amount,0),owed=db.debts.filter(d=>d.type==='owed').reduce((s,d)=>s+d.amount-d.paid,0),rec=db.debts.filter(d=>d.type==='receivable').reduce((s,d)=>s+d.amount-d.paid,0),tasks=db.tasks.filter(t=>t.date.startsWith(today().slice(0,7))),done=tasks.filter(t=>t.status==='done').length;$('reportContent').innerHTML=`<div class="report-box"><h3>الملخص المالي — الشهر الحالي</h3><p><span>المداخيل</span><b>${money(inc)}</b></p><p><span>المصاريف</span><b>${money(exp)}</b></p><p><span>الصافي</span><b>${money(inc-exp)}</b></p><p><span>سقف الميزانية</span><b>${db.budget?money(db.budget):'غير محدد'}</b></p></div><div class="report-box"><h3>الحقوق والالتزامات</h3><p><span>المتبقي عليك</span><b>${money(owed)}</b></p><p><span>المتبقي لك</span><b>${money(rec)}</b></p><p><span>عدد الديون المسجلة</span><b>${db.debts.length}</b></p></div><div class="report-box"><h3>إنجاز المهام — الشهر الحالي</h3><p><span>إجمالي المهام</span><b>${tasks.length}</b></p><p><span>المهام المكتملة</span><b>${done}</b></p><p><span>نسبة الإنجاز</span><b>${tasks.length?(done/tasks.length*100).toFixed(0):0}%</b></p></div><div class="report-box"><h3>الزكاة والأهداف</h3><p><span>أداءات الزكاة المسجلة</span><b>${db.zakat.length}</b></p><p><span>مجموع ما أُدّي</span><b>${money(db.zakat.reduce((s,z)=>s+z.amount,0))}</b></p><p><span>الأهداف الشخصية</span><b>${db.goals.length}</b></p></div>`}
$('printReport').onclick=()=>window.print();
$('exportCsv').onclick=()=>{let rows=[['date','title','category','type','amount'],...db.transactions.map(t=>[t.date,t.title,t.category,t.type,t.amount])];let csv='\ufeff'+rows.map(r=>r.map(x=>'"'+String(x).replaceAll('"','""')+'"').join(',')).join('\n');download('tadbeer-transactions.csv',csv,'text/csv;charset=utf-8')};
function download(name,data,type){let a=document.createElement('a'),url=URL.createObjectURL(new Blob([data],{type}));a.href=url;a.download=name;a.click();URL.revokeObjectURL(url)}
function esc(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
$('lockBtn').onclick=()=>{if(!db.pin){let p=prompt('أنشئ رمز دخول من 4 أرقام على الأقل:');if(p&&p.length>=4){db.pin=p;save();toast('تم تفعيل رمز الدخول')}else if(p)toast('الرمز قصير')}else{$('lockScreen').classList.remove('hidden');$('appLayout').classList.add('hidden');$('unlockPin').value=''}};
$('unlockBtn').onclick=()=>{if($('unlockPin').value===db.pin){$('lockScreen').classList.add('hidden');$('appLayout').classList.remove('hidden');$('lockError').textContent=''}else $('lockError').textContent='رمز الدخول غير صحيح'};
function backup(){let blob=new Blob([JSON.stringify(db,null,2)],{type:'application/json'});download('tadbeer-backup-'+today()+'.json',blob,'application/json')}
const settingsBtn=document.createElement('button');settingsBtn.className='nav-item';settingsBtn.innerHTML='⚙ <span>النسخ الاحتياطي</span>';settingsBtn.onclick=()=>{let choice=prompt('اكتب 1 لتصدير نسخة احتياطية، أو 2 لاستيراد نسخة محفوظة:');if(choice==='1')backup();if(choice==='2')$('importFile').click()};document.querySelector('.sidebar').append(settingsBtn);
const file=document.createElement('input');file.type='file';file.accept='application/json';file.id='importFile';file.hidden=true;file.onchange=async()=>{try{let data=JSON.parse(await file.files[0].text());if(!data.tasks||!data.debts||!data.transactions)throw Error();if(confirm('سيتم استبدال البيانات الحالية بالنسخة المختارة. هل تتابع؟')){db=data;save();toast('تم استرجاع النسخة الاحتياطية')}}catch{toast('تعذر قراءة ملف النسخة الاحتياطية')}};document.body.append(file);
if('serviceWorker' in navigator && location.protocol!=='file:')window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));
renderAll();

// Local reminders are checked while the app remains open.
let sentReminderKeys=new Set();
async function enableTaskNotifications(){
 if(!('Notification' in window)){toast('هذا المتصفح لا يدعم إشعارات النظام');return}
 const permission=await Notification.requestPermission();
 toast(permission==='granted'?'تم تفعيل إشعارات المهام':'لم يتم السماح بالإشعارات');
}
function checkTaskReminders(){
 if(!('Notification' in window)||Notification.permission!=='granted')return;
 const now=new Date();
 db.tasks.forEach(t=>{
  if(t.status==='done'||!t.date||!t.time||t.reminder==='none')return;
  const target=new Date(t.date+'T'+t.time+':00');
  const offset=t.reminder==='ontime'?0:Number(t.reminder);
  const fireAt=new Date(target.getTime()-offset*60000);
  const key=t.id+'_'+fireAt.toISOString();
  if(now>=fireAt&&now<new Date(fireAt.getTime()+60000)&&!sentReminderKeys.has(key)){
   sentReminderKeys.add(key);new Notification('تذكير من تدبير',{body:t.title,tag:key});
  }
 });
}
setInterval(checkTaskReminders,15000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)checkTaskReminders()});
const notifyButton=document.createElement('button');
notifyButton.className='nav-item';notifyButton.innerHTML='♧ <span>تفعيل إشعارات المهام</span>';
notifyButton.onclick=enableTaskNotifications;document.querySelector('.sidebar').append(notifyButton);

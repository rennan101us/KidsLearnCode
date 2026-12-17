const {chromium}=require('playwright');
(async()=>{
const b=await chromium.launch({}),p=await b.newPage({viewport:{width:Number(process.argv[2]),height:3000},deviceScaleFactor:2});
await p.route('**/ParentPortal.js',r=>r.fulfill({body:'',contentType:'application/javascript'}));
await p.route('**/config/firebase.js',r=>r.fulfill({body:'export const firestoreDb=null,doc=null,updateDoc=null,serverTimestamp=null',contentType:'application/javascript'}));
await p.goto('http://127.0.0.1:8837/parent-portal.html');
await p.evaluate(async()=>{
let {ParentDashboardView}=await import('/src/ui/ParentDashboardView.js')
document.querySelector('#section-dashboard').style.display='block';
let days={};for(let i=0;i<7;i++){let d=new Date();d.setDate(d.getDate()-i);days[d.toLocaleDateString('sv-SE')]=[19,24,39,26,18,41,31][i]}
new ParentDashboardView({}).renderChildProgress({id:'demo',nickname:'Misty',customAvatar:{name:'Misty',arcos:{skin:1,hair:1,color:1,eyes:2,top:1,hat:3,bag:2,laces:1}},email:'',level:5,xp:690,gold:165,playtimeByDay:days,dailyTimeLimitMinutes:60,codingProgress:{completedLessons:Array.from({length:11},(_,i)=>i+1),luaMastery:{totalLessons:25}}})
});await p.waitForTimeout(1300);await p.screenshot({path:'public/painel'+process.argv[2]+'.png',fullPage:true});await b.close()
})().catch(e=>{console.error(e);process.exit(1)})

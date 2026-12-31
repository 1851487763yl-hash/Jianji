// Example books live only in this tab. Keep the original persistent book's keys.
const modeQuery=new URLSearchParams(location.search).get('book')
let example=modeQuery==='demo'
try{if(!window.Duck&&!modeQuery)example=localStorage.getItem('duckV2')===null}catch{}
function storageForBook(){return example?sessionStorage:localStorage}
function bookLink(){
 return '<a class="bookLink" href="?book='+(example?'mine':'demo')+'">'+(example?'示例账本 · 切到我的账本':'我的账本 · 看示例')+' <span>›</span></a>'
}
function sampleBook(){
 A=['招商银行','工行信用卡','支付宝','微信','Plasma 卡','土耳其区','现金'].map((n,i)=>({n,t:['储蓄卡 · 3321','信用卡 · 8806','钱包','钱包','虚拟卡 · 0427','Apple Store','人民币'][i],v:[685000,-126000,184260,97000,50200,197,40114][i],due:0}))
 const cost=[[0,0,1590,2,'麦当劳'],[0,0,990,3,'瑞幸咖啡'],[1,1,600,2,'地铁'],[2,0,1800,3,'沙县小吃'],[3,4,19900,0,'健身月卡'],[4,2,36800,2,'运动鞋'],[5,5,4500,3,'电影票'],[6,3,9900,0,'手机话费'],[7,0,3641,2,'早餐和咖啡'],[9,1,48000,0,'高铁票'],[10,2,53700,0,'日用品'],[12,6,620000,0,'工资']]
 R=cost.map(([d,c,v,a,n])=>({d:dateAgo(d),c,v,a,n}))
 // Only the session-only demo includes a sample reimbursement.
 const trip=R.find(x=>x.n==='高铁票')
 claimMake(trip,36000,'公司差旅',true)
 trip.claim.events.push({id:claimId(),claimId:trip.claim.id,v:20000,d:dateAgo(2),a:0})
 A[0].v+=20000
 const prev=day(new Date(now.getFullYear(),now.getMonth()-1,1)).slice(0,7)
 for(const [d,c,v,a,n] of [[1,0,1990,2,'麦当劳'],[3,1,16000,3,'高铁票'],[4,0,2800,2,'瑞幸咖啡'],[6,2,38900,2,'优衣库'],[7,2,29200,0,'京东'],[9,4,19900,0,'健身月卡'],[10,6,620000,0,'工资'],[13,3,9900,0,'手机话费']])R.push({d:prev+'-'+String(d).padStart(2,'0'),c,v,a,n})
 budget=600000
 quick=[[0,1590,2,'麦当劳'],[0,990,3,'瑞幸咖啡'],[0,1800,2,'沙县小吃'],[1,300,2,'地铁']]
 const services=[['ChatGPT Plus',3,14000,0,4,2000],['Spotify',5,1800,2,5],['iCloud+',3,600,2,5],['Claude Pro',3,14000,4,4,2000],['健身房月卡',4,19900,7,0],['哔哩哔哩大会员',5,2500,10,2],['网易云音乐',5,1800,14,3],['Google AI Pro',3,13993,17,4,1999]]
 plans=services.map(([n,c,v,offset,a,usd=0],i)=>{
  const next=dateAgo(-offset)
  return {id:'sample-'+i,n,c,v,a,usd,rate:usd?7:0,next,anchor:+next.slice(-2),freq:'m',sub:i===4?'健身卡':i===5?'哔哩哔哩':n}
 })
}

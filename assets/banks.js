// Local logo files from @icongo/bl 1.2.0. Palette pairs are tuned for white type.
const bankThemes=[
 ['Boc','中国银行','中行|中国银行|中国银行股份|BOC','db6373','921330'],
 ['Icbc','工商银行','工行|工银|ICBC','dc5655','941320'],
 ['Abchina','农业银行','农行|农银|ABC','21b399','006455'],
 ['Ccb','建设银行','建行|建银|CCB','4a9cea','064494'],
 ['Bankcomm','交通银行','交行|交银|BOCOM','397fc4','0c3477'],
 ['Psbc','邮储银行','邮政储蓄|邮政银行|邮储|PSBC','40b879','006033'],
 ['Cmbchina','招商银行','招行|招银|CMB','f07481','a42139'],
 ['Citicbank','中信银行','中信|CITIC','df5b62','951228'],
 ['Pingan','平安银行','平安|PAB','f49247','c5450b'],
 ['Cgbchina','广发银行','广发|广东发展银行|CGB','e66267','9c072c'],
 ['Cmbc','民生银行','民生|CMBC','17aa87','005583'],
 ['Spdb','浦发银行','浦发|浦东发展银行|SPDB','4779d7','122974'],
 ['Cib','兴业银行','兴业|CIB','378fc5','053c7a'],
 ['Cebbank','光大银行','光大|CEB','a564c1','581b7d'],
 ['Hxb','华夏银行','华夏|HXB','df6356','a01821'],
 ['Czbank','浙商银行','浙商|CZBANK','db5165','901831'],
 ['Dongguanbank','东莞银行','东莞银行','e76165','a01924'],
 ['Drcbank','东莞农商银行','东莞农商|东莞农村商业银行','cc5164','761325'],
 ['Gzcb','广州银行','广州银行','ea6c5f','a32028'],
 ['Bankofbeijing','北京银行','北京银行','db5866','941129'],
 ['Bosc','上海银行','上海银行','427fce','0e3986'],
 ['Nbcb','宁波银行','宁波银行','f4ac43','bb5708'],
 ['Jsbchina','江苏银行','江苏银行','459ac8','084c97'],
 ['Hzbank','杭州银行','杭州银行','54b8df','076593'],
 ['Njcb','南京银行','南京银行','d85767','87172c'],
 ['Hsbc','汇丰银行','汇丰|HSBC','da5658','8e1121']
]
function bankOf(a){
 if(!a)return
 if(a.bank)return bankThemes.find(b=>b[0]===a.bank)
 const name=a.n.replace(/\s/g,'').toUpperCase()
 return bankThemes.find(b=>[b[1],...b[2].split('|')].some(alias=>/^[A-Z]+$/.test(alias)?new RegExp('(^|[^A-Z])'+alias+'([^A-Z]|$)').test(name):name.includes(alias)))
}
function bankBrand(b,n){
 return '<div class="brand"><span class="logo bankLogo"><img src="icons/bank/'+b[0]+'.svg" alt=""></span><b>'+esc(n)+'</b></div>'
}
function cardStyle(i){
 const b=bankOf(A[i])
 return b?'style="--a:#'+b[3]+';--b:#'+b[4]+'"':style(i)
}
function bankFields(a){
 const value=a.bank||''
 return '<div class="bankPreview" hidden></div><label>银行与卡面<select name="bank">'+opts({'':'按账户名自动匹配',...Object.fromEntries(bankThemes.map(b=>[b[0],b[1]])),plain:'其他账户 · 通用卡面'},value)+'</select></label>'
}
function previewBank(i){
 const form=dlg.querySelector('form'),{bank,n,t}=form.elements,preview=form.querySelector('.bankPreview')
 let last=bankOf(A[i])
 function update(){
  const b=bankOf({n:n.value,bank:bank.value})
  preview.hidden=!b
  if(!b)return
  preview.style.setProperty('--a','#'+b[3]);preview.style.setProperty('--b','#'+b[4])
  preview.innerHTML=bankBrand(b,n.value.trim()||b[1])+'<small>'+esc(b[1])+' · '+esc(t.value.trim()||'银行卡')+'</small>'
 }
 bank.onchange=()=>{
  const b=bankThemes.find(b=>b[0]===bank.value)
  if(b){
   if(!n.value.trim()||n.value.trim()===last?.[1])n.value=b[1]
   if(!t.value.trim()||t.value==='钱包')t.value='储蓄卡'
  }
  last=b;update()
 }
 n.oninput=t.oninput=update
 update()
}

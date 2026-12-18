import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
const db=createClient('https://bcjbfvbolpmyxgzavfte.supabase.co','sb_publishable_TcE0S-liR9csIr4-tKJ0fg_iLIeeTwM');
const $=id=>document.getElementById(id);
const money=n=>Number(n||0).toLocaleString('ru-RU')+' ₽';
let products=[], selected=new Map();

function categoryName(p,cats){return cats.find(c=>c.id===p.category_id)?.name||p.category||''}
function displayProductName(name){return String(name||'').replace(/бенто/gi,'мини');}
async function loadCatalog(){
 const [{data:cats,error:ce},{data:rows,error:pe},{data:allowed,error:ae}]=await Promise.all([
  db.from('product_categories').select('id,name,slug').eq('active',true),
  db.from('products').select('id,name,price,category,category_id,product_type_id,product_images(image_url,sort_order)').eq('active',true).order('sort_order').order('created_at'),
  db.from('set_builder_allowed_products').select('product_id').eq('active',true)
 ]);
 if(ce)throw ce;if(pe)throw pe;if(ae)throw ae;
 const allowedIds=new Set((allowed||[]).map(x=>x.product_id));
 products=(rows||[]).filter(p=>allowedIds.has(p.id) && !['Наборы','sets','Набор бенто + капкейки'].includes(categoryName(p,cats)) && !/^набор/i.test(p.name));
 if(!products.length){$('set-products').textContent='Сейчас нет доступных изделий для конструктора.';return}
 $('set-products').replaceChildren();
 for(const p of products){
  const card=document.createElement('article');card.className='set-product-card';
  const img=document.createElement('img');img.loading='lazy';img.decoding='async';img.fetchPriority='low';const originalImage=(p.product_images||[]).sort((a,b)=>a.sort_order-b.sort_order)[0]?.image_url||'assets/cake.svg';
  const optimizedImage=originalImage.includes('/storage/v1/object/public/')
   ? originalImage.replace('/storage/v1/object/public/','/storage/v1/render/image/public/')+(originalImage.includes('?')?'&':'?')+'width=520&quality=76&format=webp'
   : originalImage;
  img.onerror=()=>{if(img.dataset.fallbackAttempted!=='true'&&optimizedImage!==originalImage){img.dataset.fallbackAttempted='true';img.src=originalImage;}};
  img.src=optimizedImage;img.alt=displayProductName(p.name);
  const info=document.createElement('div');info.className='set-product-info';
  const title=document.createElement('h4');title.textContent=displayProductName(p.name);
  const price=document.createElement('b');price.textContent='от '+money(p.price);
  const btn=document.createElement('button');btn.type='button';btn.className='set-add';btn.textContent='Добавить';
  const options=document.createElement('div');options.className='set-product-options';options.hidden=true;
  btn.addEventListener('click',async()=>{
   if(selected.has(p.id)){selected.delete(p.id);btn.textContent='Добавить';btn.classList.remove('selected');options.hidden=true;renderSummary();return}
   btn.disabled=true;btn.textContent='Загружаем…';
   try{const item=await loadProductConfig(p);selected.set(p.id,item);renderProductOptions(item,options);options.hidden=false;btn.textContent='Убрать из набора';btn.classList.add('selected');renderSummary()}
   catch(e){console.error(e);btn.textContent='Повторить';alert('Не удалось загрузить характеристики товара: '+(e.message||e))}
   finally{btn.disabled=false}
  });
  info.append(title,price,btn);card.append(img,info,options);$('set-products').append(card);
 }
}
async function loadProductConfig(p){
 let links=[],packs=[];
 if(p.product_type_id){
  const [linkResult,packResult]=await Promise.all([
   db.from('product_type_option_groups').select('group_id,sort_order,required_override').eq('product_type_id',p.product_type_id).order('sort_order'),
   db.from('product_type_pack_sizes').select('quantity,label,price_delta,active,sort_order').eq('product_type_id',p.product_type_id).eq('active',true).order('sort_order')
  ]);
  if(linkResult.error)throw linkResult.error;if(packResult.error)throw packResult.error;
  links=linkResult.data||[];packs=packResult.data||[];
 }else if(p.category_id){
  const {data,error}=await db.from('category_option_groups').select('group_id,sort_order,required_override').eq('category_id',p.category_id).order('sort_order');if(error)throw error;links=data||[];
 }
 let groups=[];
 if(links.length){const {data,error}=await db.from('option_groups').select('id,name,description,input_type,required,sort_order,option_values(id,name,description,price_delta,sort_order,active)').in('id',links.map(x=>x.group_id)).eq('active',true).order('sort_order');if(error)throw error;
  groups=(data||[]).map(g=>({...g,required:links.find(x=>x.group_id===g.id)?.required_override??g.required,option_values:(g.option_values||[]).filter(v=>v.active).sort((a,b)=>a.sort_order-b.sort_order)})).sort((a,b)=>a.sort_order-b.sort_order);
 }
 return {product:p,groups,packs,state:{}};
}
function renderProductOptions(item,root){
 root.replaceChildren();
 if(!item.groups.length){const note=document.createElement('p');note.className='config-loading';note.textContent='Дополнительные параметры не заданы.';root.append(note);return}
 item.groups.forEach(g=>{
  const wrap=document.createElement('section');wrap.className='set-option-group';
  const h=document.createElement('h5');h.textContent=g.name+(g.required?' *':'');wrap.append(h);
  if(g.description){const d=document.createElement('p');d.textContent=g.description;wrap.append(d)}
  const type=g.input_type;let value=type==='multiple'?[]:type==='flavor_quantity'?{quantities:{},pack:'custom',customTotal:0}:type==='single'&&g.required&&g.option_values.length?g.option_values[0].id:'';
  if(type==='text'||type==='number'){
   const el=document.createElement(type==='text'?'textarea':'input');if(type==='number'){el.type='number';el.min='0';el.step='1'}el.placeholder='Укажите значение';el.addEventListener('input',()=>{item.state[g.id]=el.value;renderSummary()});wrap.append(el);value='';
  }else if(type==='flavor_quantity'){
   const pack=document.createElement('select');const custom=document.createElement('option');custom.value='custom';custom.textContent='Произвольное количество';pack.append(custom);
   item.packs.forEach(x=>{const o=document.createElement('option');o.value=x.quantity;o.textContent=x.label||('Набор '+x.quantity+' шт.');pack.append(o)});
   const qtys={};const sum=document.createElement('p');sum.className='flavor-total';sum.textContent='Выбрано: 0 шт.';
   pack.addEventListener('change',()=>{value.pack=pack.value;renderSummary()});wrap.append(pack);
   g.option_values.forEach(v=>{const row=document.createElement('label');row.className='flavor-quantity-row';const name=document.createElement('span');name.textContent=v.name+(Number(v.price_delta)>0?' (+'+money(v.price_delta)+'/шт.)':'');const input=document.createElement('input');input.type='number';input.min='0';input.step='1';input.value='0';input.addEventListener('input',()=>{qtys[v.id]=Math.max(0,Number(input.value)||0);value.quantities={...qtys};sum.textContent='Выбрано: '+Object.values(qtys).reduce((a,b)=>a+b,0)+' шт.';renderSummary()});row.append(name,input);wrap.append(row)});
   const customTotal=document.createElement('input');customTotal.type='number';customTotal.min='1';customTotal.step='1';customTotal.placeholder='Общее количество';customTotal.addEventListener('input',()=>{value.customTotal=Number(customTotal.value)||0;renderSummary()});pack.addEventListener('change',()=>{customTotal.hidden=pack.value!=='custom'});customTotal.hidden=true;wrap.append(customTotal,sum);item.state[g.id]=value;root.append(wrap);return;
  }else{
   g.option_values.forEach(v=>{const label=document.createElement('label');label.className='dynamic-option';const input=document.createElement('input');input.type=type==='single'?'radio':'checkbox';input.name='set-'+item.product.id+'-'+g.id;input.value=v.id;input.checked=type==='single'&&String(value)===v.id;const text=document.createElement('span');text.textContent=v.name+(Number(v.price_delta)?' (+'+money(v.price_delta)+')':'');label.append(input,text);input.addEventListener('change',()=>{if(type==='single')value=v.id;else{value=input.checked?[...value,v.id]:value.filter(x=>x!==v.id)}item.state[g.id]=value;renderSummary()});wrap.append(label)});
  }
  item.state[g.id]=value;root.append(wrap);
 });
}
function itemResult(item){
 let total=Number(item.product.price)||0,lines=[],valid=true;
 item.groups.forEach(g=>{const v=item.state[g.id];
  if(g.input_type==='flavor_quantity'){const entries=Object.entries(v?.quantities||{}).filter(([,n])=>n>0);const qty=entries.reduce((s,[,n])=>s+Number(n),0);if(g.required&&(!qty||entries.some(([,n])=>!Number.isInteger(n)||n<4)))valid=false;
   const pack=v?.pack!=='custom'?item.packs.find(x=>Number(x.quantity)===Number(v.pack)):null;
   if(pack&&qty!==Number(pack.quantity))valid=false;if(v?.pack==='custom'&&g.required&&(!Number.isInteger(v.customTotal)||v.customTotal!==qty))valid=false;
   total*=qty||1;if(pack)total+=Number(pack.price_delta)||0;
   entries.forEach(([id,n])=>{const opt=g.option_values.find(x=>x.id===id);if(opt){total+=Number(opt.price_delta||0)*n;lines.push(g.name+': '+opt.name+' — '+n+' шт.')}})
  }else if(g.input_type==='multiple'||g.input_type==='single'){const ids=Array.isArray(v)?v:(v?[v]:[]);if(g.required&&!ids.length)valid=false;ids.forEach(id=>{const opt=g.option_values.find(x=>x.id===id);if(opt){total+=Number(opt.price_delta)||0;lines.push(g.name+': '+opt.name)}})}
  else{if(g.required&&!String(v||'').trim())valid=false;if(String(v||'').trim())lines.push(g.name+': '+String(v).trim())}
 });
 return {total,valid,lines};
}
function renderSummary(){
 const root=$('set-summary');root.replaceChildren();let total=0;
 if(!selected.size){const p=document.createElement('p');p.className='config-loading';p.textContent='Пока ничего не добавлено.';root.append(p)}
 selected.forEach(item=>{const result=itemResult(item);total+=result.total;const row=document.createElement('div');row.className='summary-row';const name=document.createElement('b');name.textContent=displayProductName(item.product.name);const detail=document.createElement('span');detail.textContent=result.lines.join(' · ')||'Без дополнительных параметров';const price=document.createElement('b');price.textContent=money(result.total);row.append(name,detail,price);root.append(row)});
 $('set-total').textContent=money(total);
}
function readCart(){try{return JSON.parse(localStorage.getItem('stepcakes_cart')||'[]')}catch(e){return []}}
$('add-set-to-cart').addEventListener('click',()=>{if(!selected.size){alert('Добавьте в набор хотя бы одно изделие.');return}let valid=true;const entries=[];selected.forEach(item=>{const r=itemResult(item);if(!r.valid)valid=false;entries.push({id:'set-'+Date.now()+'-'+Math.random().toString(36).slice(2,8),type:'set-item',name:displayProductName(item.product.name),set_name:'Свой набор',details:r.lines,price:r.total,comment:$('set-note').value.trim(),added_at:new Date().toISOString()})});if(!valid){alert('Проверьте обязательные характеристики и количество изделий.');return}const cart=readCart();cart.push(...entries);localStorage.setItem('stepcakes_cart',JSON.stringify(cart));$('set-status').textContent='Свой набор добавлен в корзину. Можно продолжить покупки или перейти к оформлению.';const btn=$('add-set-to-cart');btn.textContent='Добавлено ✓';btn.disabled=true;setTimeout(()=>{btn.textContent='Добавить свой набор в корзину';btn.disabled=false},1600)});
loadCatalog().catch(e=>{console.error(e);$('set-products').textContent='Не удалось загрузить каталог: '+(e.message||e)});
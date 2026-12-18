import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const SUPABASE_URL='https://bcjbfvbolpmyxgzavfte.supabase.co';
const SUPABASE_KEY='sb_publishable_TcE0S-liR9csIr4-tKJ0fg_iLIeeTwM';
const db=createClient(SUPABASE_URL,SUPABASE_KEY);
const $=id=>document.getElementById(id);
const params=new URLSearchParams(location.search);
const requestedName=params.get('product')||'';
let product={id:null,name:requestedName||'Изделие на заказ',price:0,images:[]};
let optionGroups=[];
let productTypePackSizes=[];
const optionState={};
const fallbackAssets={
 'Моти':'moti','Бенто-торт S · 10 см':'bento-s','Бенто-торт M · 12 см':'bento-m',
 'Торт · 1 кг':'cake-1kg','Набор бенто + капкейки':'bento-set','Торт от 2 кг':'cake-2kg',
 'Пирожное «Картошка»':'potato','Капкейки':'cupcakes'
};
function setText(id,value){$(id).textContent=value;}
function money(value){return Number(value||0).toLocaleString('ru-RU')+' ₽';}

async function loadProduct(){
  const {data,error}=await db.from('products')
    .select('id,name,price,category,category_id,product_type_id,product_images(image_url,sort_order)')
    .eq('name',requestedName).eq('active',true).maybeSingle();
  if(error)throw error;
  if(!data)throw new Error('Изделие не найдено в активном каталоге');
  product={id:data.id,name:data.name,category_id:data.category_id,product_type_id:data.product_type_id||null,price:Number(data.price)||0,images:(data.product_images||[]).sort((a,b)=>a.sort_order-b.sort_order).map(x=>x.image_url)};
  setText('config-name',product.name);
  setText('config-price',money(product.price));
  const image=$('config-image');
  image.src=product.images[0]||('assets/'+(fallbackAssets[product.name]||'cake')+'.svg');
  image.alt=product.name;
}
async function loadOptions(){
  if(!product.id||!product.category_id)return;
  let links=[];
  if(product.product_type_id){
    const {data,error}=await db.from('product_type_option_groups')
      .select('group_id,sort_order,required_override').eq('product_type_id',product.product_type_id).order('sort_order');
    if(error)throw error;
    links=data||[];
    const {data:packs, error:packError}=await db.from('product_type_pack_sizes')
      .select('id,quantity,label,price_delta,active,sort_order').eq('product_type_id',product.product_type_id).eq('active',true).order('sort_order');
    if(packError)throw packError;
    productTypePackSizes=packs||[];
  }else{
    const {data,error}=await db.from('category_option_groups')
      .select('group_id,sort_order,required_override').eq('category_id',product.category_id).order('sort_order');
    if(error)throw error;
    links=data||[];
  }
  if(!links.length)return;
  const ids=links.map(x=>x.group_id);
  const {data:groups,error:groupError}=await db.from('option_groups')
    .select('id,name,description,input_type,required,sort_order,option_values(id,name,description,price_delta,sort_order,active)')
    .in('id',ids).eq('active',true).order('sort_order');
  if(groupError)throw groupError;
  optionGroups=(groups||[]).map(group=>{
    const link=links.find(x=>x.group_id===group.id);
    return {...group,categorySortOrder:link?.sort_order??0,required:link?.required_override??group.required,option_values:(group.option_values||[]).filter(v=>v.active).sort((a,b)=>a.sort_order-b.sort_order)};
  }).sort((a,b)=>a.categorySortOrder-b.categorySortOrder);
}
function renderOptions(){
  const root=$('dynamic-options');root.replaceChildren();
  if(!optionGroups.length){
    const note=document.createElement('p');note.className='config-loading';note.textContent='Для этого изделия пока нет дополнительных параметров. Вы можете описать пожелания в комментарии ниже.';
    root.append(note);return;
  }
  optionGroups.forEach((group,index)=>{
    const section=document.createElement('section');section.className='config-section';
    const heading=document.createElement('div');heading.className='section-title';
    const number=document.createElement('span');number.textContent=String(index+1).padStart(2,'0');
    const copy=document.createElement('div');const title=document.createElement('h3');title.textContent=group.name+(group.required?' *':'');
    const description=document.createElement('p');description.textContent=group.description|| (group.required?'Обязательный параметр':'Необязательно');
    copy.append(title,description);heading.append(number,copy);section.append(heading);
    const choices=document.createElement('div');choices.className=group.input_type==='single'?'choice-grid':'dynamic-option-list';
    if(group.input_type==='flavor_quantity'){
      const packWrap=document.createElement('div');packWrap.className='flavor-pack-wrap';
      const packLabel=document.createElement('label');packLabel.className='flavor-pack-label';packLabel.textContent='Размер набора';
      const packSelect=document.createElement('select');packSelect.id='option-'+group.id+'-pack';
      const custom=document.createElement('option');custom.value='custom';custom.textContent='Произвольное количество';packSelect.append(custom);
      productTypePackSizes.forEach(pack=>{const opt=document.createElement('option');opt.value=String(pack.quantity);opt.textContent=pack.label||('Набор '+pack.quantity+' шт.');packSelect.append(opt);});
      const customTotal=document.createElement('input');customTotal.type='number';customTotal.min='1';customTotal.step='1';customTotal.placeholder='Сколько всего штук?';customTotal.className='flavor-custom-total';
      const minimumNote=document.createElement('p');minimumNote.className='flavor-minimum-note';minimumNote.textContent='Минимум 4 штуки каждого выбранного вкуса. Можно выбрать несколько вкусов.';
      const total=document.createElement('div');total.className='flavor-total';total.textContent='Выбрано: 0 шт.';
      const quantityInputs=[];
      group.option_values.forEach(value=>{
        const row=document.createElement('label');row.className='flavor-quantity-row';
        const copy=document.createElement('span');copy.className='flavor-quantity-copy';
        const name=document.createElement('span');name.textContent=value.name;copy.append(name);
        if(Number(value.price_delta)>0){const surcharge=document.createElement('small');surcharge.className='flavor-surcharge';surcharge.textContent='Надбавка: +'+money(value.price_delta)+' / шт.';copy.append(surcharge);}
        const input=document.createElement('input');input.type='number';input.min='0';input.step='1';input.value='0';input.inputMode='numeric';input.setAttribute('aria-label','Количество: '+value.name);
        input.addEventListener('input',()=>{
          const quantities={};quantityInputs.forEach(item=>{quantities[item.id]=Math.max(0,Number(item.input.value)||0);});
          const sum=Object.values(quantities).reduce((a,b)=>a+b,0);
          optionState[group.id]={quantities,pack:packSelect.value,customTotal:Number(customTotal.value)||0};
          total.textContent='Выбрано: '+sum+' шт.'+(packSelect.value!=='custom'?' из '+packSelect.value:'');
          updateSummary();
        });
        quantityInputs.push({id:value.id,input,name:value.name});
        row.append(copy,input);packWrap.append(row);
      });
      const updateFlavorState=()=>{
        const quantities={};quantityInputs.forEach(item=>{quantities[item.id]=Math.max(0,Number(item.input.value)||0);});
        const sum=Object.values(quantities).reduce((a,b)=>a+b,0);
        optionState[group.id]={quantities,pack:packSelect.value,customTotal:Number(customTotal.value)||0};
        total.textContent='Выбрано: '+sum+' шт.'+(packSelect.value!=='custom'?' из '+packSelect.value:'');
        customTotal.hidden=packSelect.value!=='custom';
        updateSummary();
      };
      packSelect.addEventListener('change',updateFlavorState);customTotal.addEventListener('input',updateFlavorState);
      packLabel.append(packSelect);packWrap.prepend(packLabel);packWrap.append(minimumNote,customTotal,total);choices.append(packWrap);
      optionState[group.id]={quantities:{},pack:'custom',customTotal:0};
    }else if(group.input_type==='text'||group.input_type==='number'){
      const input=group.input_type==='number'?document.createElement('input'):document.createElement('textarea');
      input.id='option-'+group.id;
      if(group.input_type==='text'){
        input.rows=3;
        input.placeholder='Введите пожелания';
      }else{
        input.type='number';
        input.min='0';
        input.step='1';
        input.placeholder='Укажите количество';
      }
      input.required=group.required;input.addEventListener('input',()=>{optionState[group.id]=input.value;updateSummary();});
      choices.append(input);optionState[group.id]='';
    }else{
      const initial=group.input_type==='single'&&group.required&&group.option_values.length?[group.option_values[0].id]:[];
      optionState[group.id]=initial;
      group.option_values.forEach(value=>{
        const label=document.createElement('label');label.className='dynamic-option';
        const input=document.createElement('input');input.type=group.input_type==='single'?'radio':'checkbox';
        input.name='option-'+group.id;input.value=value.id;input.checked=initial.includes(value.id);
        input.required=group.input_type==='single'&&group.required&&!initial.length;
        const text=document.createElement('span');text.textContent=value.name+(Number(value.price_delta)?' (+'+money(value.price_delta)+')':'');
        const details=document.createElement('small');details.textContent=value.description||'';
        label.append(input,text);if(value.description)label.append(details);
        input.addEventListener('change',()=>{
          if(group.input_type==='single')optionState[group.id]=input.checked?[value.id]:[];
          else {const set=new Set(optionState[group.id]||[]);input.checked?set.add(value.id):set.delete(value.id);optionState[group.id]=Array.from(set);}
          updateSummary();
        });
        choices.append(label);
      });
    }
    section.append(choices);root.append(section);
  });
}
function selectedOptions(){
  const result=[];
  optionGroups.forEach(group=>{
    const selected=optionState[group.id];
    if(group.input_type==='text'||group.input_type==='number'){
      if(String(selected||'').trim())result.push({group:group.name,value:String(selected).trim(),price_delta:0});
      return;
    }
    if(group.input_type==='flavor_quantity'){
      const entries=Object.entries(selected?.quantities||{}).filter(([,qty])=>Number(qty)>0);
      if(entries.length){
        let flavorSurcharge=0;
        const parts=entries.map(([id,qty])=>{const value=group.option_values.find(x=>x.id===id);if(!value)return null;const extra=Number(value.price_delta)||0;flavorSurcharge+=Number(qty)*extra;return value.name+' — '+qty+' шт.'+(extra>0?' (+'+money(extra)+'/шт.)':'');}).filter(Boolean);
        const sum=entries.reduce((n,[,qty])=>n+Number(qty),0);
        result.push({group:group.name,value:parts.join(', ')+' (всего '+sum+' шт.)',price_delta:flavorSurcharge});
      }
      return;
    }
    (Array.isArray(selected)?selected:[]).forEach(id=>{
      const value=group.option_values.find(x=>x.id===id);
      if(value)result.push({group:group.name,value:value.name,price_delta:Number(value.price_delta)||0});
    });
  });
  return result;
}
function configuredQuantity(){
  const group=optionGroups.find(item=>item.input_type==='flavor_quantity');
  if(!group)return 1;
  const state=optionState[group.id];
  return Object.values(state?.quantities||{}).reduce((sum,value)=>sum+Math.max(0,Number(value)||0),0);
}
function selectedPack(){
  const group=optionGroups.find(item=>item.input_type==='flavor_quantity');
  const state=group?optionState[group.id]:null;
  if(!group||!state||state.pack==='custom')return null;
  return productTypePackSizes.find(pack=>Number(pack.quantity)===Number(state.pack))||null;
}
function calculateOrderTotal(chosen=selectedOptions()){
  const quantity=configuredQuantity();
  const hasQuantityGroup=optionGroups.some(group=>group.input_type==='flavor_quantity');
  const base=product.price*(hasQuantityGroup?quantity:1);
  const packExtra=Number(selectedPack()?.price_delta)||0;
  const extras=chosen.reduce((sum,item)=>sum+(Number(item.price_delta)||0),0);
  return base+packExtra+extras;
}
function updateSummary(){
  const chosen=selectedOptions();
  const quantity=configuredQuantity();
  const pack=selectedPack();
  const rows=[['Изделие',product.name],...chosen.map(x=>[x.group,x.value])];
  if(optionGroups.some(group=>group.input_type==='flavor_quantity')&&quantity>0){
    rows.splice(1,0,['Базовая стоимость',money(product.price)+' × '+quantity+' шт.']);
    if(pack)rows.splice(2,0,['Набор',(pack.label||('Набор '+pack.quantity+' шт.'))+(Number(pack.price_delta)>0?' (+'+money(pack.price_delta)+')':'')]);
  }
  $('summary-content').replaceChildren();
  rows.forEach(([label,value])=>{
    const row=document.createElement('div');row.className='summary-row';
    const a=document.createElement('span');a.textContent=label;const b=document.createElement('b');b.textContent=value;row.append(a,b);$('summary-content').append(row);
  });
  const total=calculateOrderTotal(chosen);
  setText('summary-price',money(total));
}
function validateOptions(){
  for(const group of optionGroups){
    if(!group.required)continue;
    const value=optionState[group.id];
    let valid;
    if(group.input_type==='flavor_quantity'){
      const quantities=Object.values(value?.quantities||{}).map(Number);
      const sum=quantities.reduce((a,b)=>a+(Number.isFinite(b)?b:0),0);
      const hasInvalidQuantity=quantities.some(qty=>!Number.isInteger(qty)||qty<0);
      const hasTooSmallFlavor=quantities.some(qty=>qty>0&&qty<4);
      const customTotal=Number(value?.customTotal);
      valid=sum>0&&!hasInvalidQuantity&&!hasTooSmallFlavor&&(value.pack==='custom'?Number.isInteger(customTotal)&&customTotal>=4&&sum===customTotal:sum===Number(value.pack));
      if(hasInvalidQuantity){alert('Количество должно быть целым числом.');return false;}
      if(sum>0&&hasTooSmallFlavor){alert('Минимальное количество каждого выбранного вкуса — 4 штуки.');return false;}
    }else valid=Array.isArray(value)?value.length>0:String(value||'').trim().length>0;
    if(!valid){const field=$('option-'+group.id);if(field){field.focus();field.reportValidity();}else alert('Выберите обязательный параметр: '+group.name);return false;}
  }
  return true;
}
async function initialize(){
  let loadingStep='загрузка товара';
  try{
    await loadProduct();
    loadingStep='загрузка характеристик категории';
    await loadOptions();
    loadingStep='отображение характеристик';
    renderOptions();
  }catch(error){
    console.error('Step Cakes configurator:',loadingStep,error);
    const detail=error?.message||String(error);
    $('dynamic-options').textContent='Ошибка: '+loadingStep+'. '+detail;
    $('send-order').disabled=true;
    $('form-status').textContent='Не удалось загрузить данные заказа. Отправка заявки временно недоступна. Сообщите нам текст ошибки.';
  }
  updateSummary();
}
initialize();

const today=new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,10);
$('order-date').min=today;
$('contact-method').addEventListener('change',()=>{
  $('customer-contact').placeholder=$('contact-method').value==='Телефон'?'Например, +7 900 000-00-00':'Ссылка на профиль или короткое имя ВКонтакте';
  $('customer-contact').inputMode=$('contact-method').value==='Телефон'?'tel':'text';
});
$('send-order').addEventListener('click',async()=>{
  const required=['order-date','order-size','customer-name','customer-contact','personal-consent'];
  for(const id of required){const el=$(id);if(!el.checkValidity()){el.reportValidity();el.focus();return;}}
  if(!validateOptions())return;
  const btn=$('send-order'),status=$('form-status');
  const chosen=selectedOptions();
  const basePrice=calculateOrderTotal(chosen);
  btn.disabled=true;btn.textContent='Отправляем заявку…';status.textContent='Пожалуйста, подождите. Не закрывайте страницу.';
  const fields={
    _subject:'Новая заявка Step Cakes — '+product.name,_template:'table',_honey:'',
    name:$('customer-name').value.trim(),contact_method:$('contact-method').value,
    contact:$('customer-contact').value.trim(),product:product.name,
    catalog_price:'от '+money(basePrice),
    options:chosen.map(x=>x.group+': '+x.value+(x.price_delta?' (+'+money(x.price_delta)+')':'')).join('; ')||'Не выбраны',
    design_note:$('design-note').value.trim()||'Не указаны',
    requested_date:$('order-date').value,size_or_quantity:$('order-size').value.trim(),
    consent:'Получено на сайте Step Cakes'
  };
  try{
    const response=await fetch('https://formsubmit.co/ajax/spetcakes@yandex.ru',{method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json'},body:JSON.stringify(fields)});
    let result={};try{result=await response.json();}catch(e){}
    if(!response.ok||result.success===false||result.success==='false')throw new Error(result.message||'Сервис не подтвердил приём заявки');
    status.textContent='Заявка передана сервису отправки. Настя свяжется с вами после получения письма и подтвердит заказ, дату и стоимость.';
    btn.textContent='Заявка отправлена ✓';$('vk-after-submit').hidden=false;btn.disabled=true;
  }catch(error){console.error('Step Cakes form error:',error);status.textContent='Не удалось отправить заявку. Проверьте подключение к интернету и попробуйте ещё раз или свяжитесь с Настей во ВКонтакте.';btn.disabled=false;btn.textContent='Повторить отправку';}
});

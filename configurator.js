const products=[
["Моти",200,"desserts","moti"],["Бенто-торт S · 10 см",2000,"cakes","bento-s"],["Бенто-торт M · 12 см",2500,"cakes","bento-m"],["Торт · 1 кг",3000,"cakes","cake-1kg"],["Набор бенто + капкейки",3750,"sets","bento-set"],["Торт от 2 кг",2800,"cakes","cake-2kg"],["Печенье «Мадлен»",150,"desserts","madeleine"],["Пирожное «Картошка»",250,"desserts","potato"],["Капкейки",2100,"sets","cupcakes"],["Царский кулич",1200,"seasonal","kulich"],["Клубничная пасха",1900,"seasonal","strawberry"],["Фисташковая пасха",2000,"seasonal","pistachio"],["Новогодний бокс S",1100,"sets","box-s"],["Новогодний бокс M",1500,"sets","box-m"],["Новогодний бокс L",2300,"sets","box-l"],["Торт в кружке",2700,"cakes","mug"]];
const params=new URLSearchParams(location.search);
const selected=products.find(p=>p[0]===params.get("product"))||products[1];
const isCake=selected[2]==="cakes"||selected[0]==="Набор бенто + капкейки"||selected[0]==="Капкейки";
const sponge=["Ванильные","Шоколадные","Красный бархат","Морковные"];
const filling=["Сметанно-сливочный крем","Шоколадный крем","Ягодная начинка","Фисташковый крем","Карамельная начинка"];
const designs=[["Минимализм","Чистые линии, лаконичный декор"],["Нежный","Пастельные оттенки и кремовые детали"],["Яркий","Яркие цвета и выразительные акценты"],["По референсу","Повторим идею по вашему фото"]];
const state={sponge:"Ванильные",filling:"Сметанно-сливочный крем",design:"Нежный"};
const $=id=>document.getElementById(id);
$("config-name").textContent=selected[0];
$("config-price").textContent=selected[1].toLocaleString("ru-RU")+" ₽";
$("config-image").src="assets/"+selected[3]+".svg";
$("config-image").alt=selected[0];
if(!isCake){$("sponge-section").hidden=true;$("filling-section").hidden=true}
function choices(target,values,key){
  $(target).innerHTML=values.map(v=>'<button type="button" class="choice '+(state[key]===v?"selected":"")+'" data-value="'+v+'">'+v+"</button>").join("");
  $(target).addEventListener("click",e=>{
    const b=e.target.closest("[data-value]");if(!b)return;
    state[key]=b.dataset.value;
    $(target).querySelectorAll(".choice").forEach(x=>x.classList.toggle("selected",x===b));
    updateSummary();
  });
}
choices("sponge-options",sponge,"sponge");
choices("filling-options",filling,"filling");
$("design-options").innerHTML=designs.map(d=>'<button type="button" class="design-choice '+(state.design===d[0]?"selected":"")+'" data-design="'+d[0]+'"><span class="design-swatch '+d[0]+'"></span><b>'+d[0]+"</b><small>"+d[1]+"</small></button>").join("");
$("design-options").addEventListener("click",e=>{
  const b=e.target.closest("[data-design]");if(!b)return;
  state.design=b.dataset.design;
  $("design-options").querySelectorAll(".design-choice").forEach(x=>x.classList.toggle("selected",x===b));
  updateSummary();
});
function updateSummary(){
  const rows=[["Изделие",selected[0]]];
  if(isCake)rows.push(["Коржи",state.sponge],["Начинка",state.filling]);
  rows.push(["Оформление",state.design]);
  $("summary-content").innerHTML=rows.map(r=>'<div class="summary-row"><span>'+r[0]+"</span><b>"+r[1]+"</b></div>").join("");
  $("summary-price").textContent="от "+selected[1].toLocaleString("ru-RU")+" ₽";
}
updateSummary();
const localToday=new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,10);
$("order-date").min=localToday;
$("contact-method").addEventListener("change",()=>{
  $("customer-contact").placeholder=$("contact-method").value==="Телефон"?"Например, +7 900 000-00-00":"Ссылка на профиль или короткое имя ВКонтакте";
  $("customer-contact").inputMode=$("contact-method").value==="Телефон"?"tel":"text";
});
$("send-order").addEventListener("click",async()=>{
  const required=["order-date","order-size","customer-name","customer-contact","personal-consent"];
  for(const id of required){const el=$(id);if(!el.checkValidity()){el.reportValidity();el.focus();return}}
  const contact=$("customer-contact").value.trim();
  if(!contact){$("customer-contact").focus();$("customer-contact").reportValidity();return}
  const btn=$("send-order"),status=$("form-status");
  btn.disabled=true;btn.textContent="Отправляем заявку…";
  status.textContent="Пожалуйста, подождите. Не закрывайте страницу.";
  const fields={
    _subject:"Новая заявка Step Cakes — "+selected[0],
    _template:"table",
    _honey:"",
    name:$("customer-name").value.trim(),
    contact_method:$("contact-method").value,
    contact:contact,
    product:selected[0],
    catalog_price:"от "+selected[1].toLocaleString("ru-RU")+" ₽",
    sponge:isCake?state.sponge:"Не применяется",
    filling:isCake?state.filling:"Не применяется",
    design:state.design,
    design_note:$("design-note").value.trim()||"Не указаны",
    requested_date:$("order-date").value,
    size_or_quantity:$("order-size").value.trim(),
    consent:"Получено на сайте Step Cakes"
  };
  try{
    const response=await fetch("https://formsubmit.co/ajax/spetcakes@yandex.ru",{
      method:"POST",
      headers:{"Content-Type":"application/json","Accept":"application/json"},
      body:JSON.stringify(fields)
    });
    let result={};
    try{result=await response.json()}catch(e){}
    if(!response.ok||result.success===false||result.success==="false")throw new Error(result.message||"Сервис не подтвердил приём заявки");
    status.textContent="Заявка передана сервису отправки. Настя свяжется с вами после получения письма и подтвердит заказ, дату и стоимость.";
    btn.textContent="Заявка отправлена ✓";
    $("vk-after-submit").hidden=false;
    btn.disabled=true;
  }catch(error){
    console.error("Step Cakes form error:",error);
    status.textContent="Не удалось отправить заявку. Проверьте подключение к интернету и попробуйте ещё раз или свяжитесь с Настей во ВКонтакте.";
    btn.disabled=false;btn.textContent="Повторить отправку";
  }
});

const items=[
["Моти",200,"desserts","Нежные рисовые пирожные с начинкой","moti"],
["Бенто-торт S · 10 см",2000,"cakes","Компактный торт с индивидуальной надписью","bento-s"],
["Бенто-торт M · 12 см",2500,"cakes","Больше места для любимой идеи и декора","bento-m"],
["Торт · 1 кг",3000,"cakes","Торт с тематическим оформлением на заказ","cake-1kg"],
["Набор бенто + капкейки",3750,"sets","Бенто-торт и капкейки в едином стиле","bento-set"],
["Торт от 2 кг",2800,"cakes","Праздничный торт с ягодным декором","cake-2kg"],
["Печенье «Мадлен»",150,"desserts","Нежное печенье в форме ракушек","madeleine"],
["Пирожное «Картошка»",250,"desserts","Шоколадное пирожное с ягодным декором","potato"],
["Капкейки",2100,"sets","Капкейки с кремом, ягодами и декором","cupcakes"],
["Царский кулич",1200,"seasonal","Праздничный кулич с нарядным оформлением","kulich"],
["Клубничная пасха",1900,"seasonal","Яркая клубничная пасха","strawberry"],
["Фисташковая пасха",2000,"seasonal","Фисташковая пасха с декором","pistachio"],
["Новогодний бокс S",1100,"sets","Небольшой праздничный набор печенья","box-s"],
["Новогодний бокс M",1500,"sets","Подарочный набор среднего размера","box-m"],
["Новогодний бокс L",2300,"sets","Большой набор сладостей к празднику","box-l"],
["Торт в кружке",2700,"cakes","Торт в оригинальной подарочной подаче","mug"]];
const grid=document.querySelector('#products');function render(f='all'){grid.innerHTML=items.filter(x=>f==='all'||x[2]===f).map(x=>`<article class="product"><img loading="lazy" src="assets/${x[4]}.svg" alt="${x[0]}"><h3>${x[0]}</h3><p>${x[3]}</p><strong>${x[1].toLocaleString('ru-RU')} ₽</strong><button data-name="${x[0]}" data-price="${x[1]}">Заказать ↗</button></article>`).join('')}render();document.querySelectorAll('.filters button').forEach(b=>b.addEventListener('click',()=>{document.querySelector('.filters .active').classList.remove('active');b.classList.add('active');render(b.dataset.filter)}));grid.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const msg=encodeURIComponent(`Здравствуйте! Хочу заказать: ${b.dataset.name} — ${b.dataset.price} ₽. Подскажите, пожалуйста, по начинкам, оформлению и ближайшим датам.`);window.open('https://vk.ru/step.cakes.nekrasovka','_blank','noopener')});document.querySelector('#menu').addEventListener('click',()=>{const n=document.querySelector('nav');n.style.display=n.style.display==='flex'?'none':'flex';n.style.position='absolute';n.style.top='68px';n.style.left='0';n.style.right='0';n.style.padding='22px';n.style.background='#faf7f2';n.style.flexDirection='column'});
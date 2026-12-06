const bentoGallery=[
"images/bento-10-sm/IMG_20261204_164313_427.jpg",
"images/bento-10-sm/IMG_20261204_164313_435.jpg",
"images/bento-10-sm/IMG_20261204_164313_436.jpg",
"images/bento-10-sm/IMG_20261204_164313_442.jpg",
"images/bento-10-sm/IMG_20261204_164313_443.jpg",
"images/bento-10-sm/IMG_20261204_164313_450.jpg",
"images/bento-10-sm/IMG_20261204_164313_452.jpg"
];
const cupcakesGallery=[\n"images/cupcakes/IMG_20261204_164609_673.jpg",\n"images/cupcakes/IMG_20261204_164609_674.jpg",\n"images/cupcakes/IMG_20261204_164609_676.jpg",\n"images/cupcakes/IMG_20261204_164609_678.jpg",\n"images/cupcakes/IMG_20261204_164609_685.jpg"\n];\nconst items=[
["Моти",200,"desserts","Нежные рисовые пирожные с начинкой","moti"],
["Бенто-торт S · 10 см",2000,"cakes","Компактный торт с индивидуальной надписью","bento-s",bentoGallery],
["Бенто-торт M · 12 см",2500,"cakes","Больше места для любимой идеи и декора","bento-m"],
["Торт · 1 кг",3000,"cakes","Торт с тематическим оформлением на заказ","cake-1kg"],
["Набор бенто + капкейки",3750,"sets","Бенто-торт и капкейки в едином стиле","bento-set"],
["Торт от 2 кг",2800,"cakes","Праздничный торт с ягодным декором","cake-2kg"],
["Печенье «Мадлен»",150,"desserts","Нежное печенье в форме ракушек","madeleine"],
["Пирожное «Картошка»",250,"desserts","Шоколадное пирожное с ягодным декором","potato"],
["Капкейки",2100,"sets","Капкейки с кремом, ягодами и декором","cupcakes",cupcakesGallery],
["Царский кулич",1200,"seasonal","Праздничный кулич с нарядным оформлением","kulich"],
["Клубничная пасха",1900,"seasonal","Яркая клубничная пасха","strawberry"],
["Фисташковая пасха",2000,"seasonal","Фисташковая пасха с декором","pistachio"],
["Новогодний бокс S",1100,"sets","Небольшой праздничный набор печенья","box-s"],
["Новогодний бокс M",1500,"sets","Подарочный набор среднего размера","box-m"],
["Новогодний бокс L",2300,"sets","Большой набор сладостей к празднику","box-l"],
["Торт в кружке",2700,"cakes","Торт в оригинальной подарочной подаче","mug"]];
const grid=document.querySelector('#products');
function render(f='all'){
grid.innerHTML=items.filter(x=>f==='all'||x[2]===f).map(x=>{
const gallery=x[5];
const image=gallery?gallery[0]:`assets/${x[4]}.svg`;
const photoView=gallery?`<div class="product-gallery" data-gallery="true"><img loading="lazy" src="${image}" alt="${x[0]}"><button class="gallery-arrow gallery-prev" type="button" aria-label="Предыдущее фото">‹</button><span class="gallery-count">1 / ${gallery.length}</span><button class="gallery-arrow gallery-next" type="button" aria-label="Следующее фото">›</button></div>`:`<img loading="lazy" src="${image}" alt="${x[0]}">`;
return `<article class="product" data-product="${x[0]}">${photoView}<h3>${x[0]}</h3><p>${x[3]}</p><strong>${x[1].toLocaleString('ru-RU')} ₽</strong><a class="product-order" href="configurator.html?product=${encodeURIComponent(x[0])}">Заказать ↗</a></article>`;
}).join('');
}
render();
grid.addEventListener('click',event=>{
const arrow=event.target.closest('.gallery-arrow');
if(!arrow)return;
const card=arrow.closest('.product-gallery');
const item=items.find(x=>x[0]===card.closest('.product').dataset.product);
if(!item||!item[5])return;
let index=Number(card.dataset.index||0);
index=(index+(arrow.classList.contains('gallery-next')?1:-1)+item[5].length)%item[5].length;
card.dataset.index=String(index);
card.querySelector('img').src=item[5][index];
card.querySelector('.gallery-count').textContent=`${index+1} / ${item[5].length}`;
});
let swipeStartX=0;
grid.addEventListener('touchstart',event=>{
const card=event.target.closest('.product-gallery');
if(card)swipeStartX=event.touches[0].clientX;
},{passive:true});
grid.addEventListener('touchend',event=>{
const card=event.target.closest('.product-gallery');
if(!card||!swipeStartX)return;
const delta=event.changedTouches[0].clientX-swipeStartX;
swipeStartX=0;
if(Math.abs(delta)<35)return;
const item=items.find(x=>x[0]===card.closest('.product').dataset.product);
if(!item||!item[5])return;
let index=Number(card.dataset.index||0);
index=(index+(delta<0?1:-1)+item[5].length)%item[5].length;
card.dataset.index=String(index);
card.querySelector('img').src=item[5][index];
card.querySelector('.gallery-count').textContent=`${index+1} / ${item[5].length}`;
},{passive:true});
document.querySelectorAll('.filters button').forEach(b=>b.addEventListener('click',()=>{
document.querySelector('.filters .active').classList.remove('active');b.classList.add('active');render(b.dataset.filter);
}));
document.querySelector('#menu').addEventListener('click',()=>{
const n=document.querySelector('nav');n.style.display=n.style.display==='flex'?'none':'flex';n.style.position='absolute';n.style.top='68px';n.style.left='0';n.style.right='0';n.style.padding='22px';n.style.background='#faf7f2';n.style.flexDirection='column';
});
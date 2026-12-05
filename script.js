const bentoGallery=[
"images/bento-10-sm/IMG_20261204_164313_427.jpg",
"images/bento-10-sm/IMG_20261204_164313_435.jpg",
"images/bento-10-sm/IMG_20261204_164313_436.jpg",
"images/bento-10-sm/IMG_20261204_164313_442.jpg",
"images/bento-10-sm/IMG_20261204_164313_443.jpg",
"images/bento-10-sm/IMG_20261204_164313_450.jpg",
"images/bento-10-sm/IMG_20261204_164313_452.jpg"
];
const items=[
["Моти",200,"desserts","Нежные рисовые пирожные с начинкой","moti"],
["Бенто-торт S · 10 см",2000,"cakes","Компактный торт с индивидуальной надписью","bento-s",bentoGallery],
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
const grid=document.querySelector('#products');
function render(f='all'){
grid.innerHTML=items.filter(x=>f==='all'||x[2]===f).map((x,i)=>{
const gallery=x[5];
const image=gallery?gallery[0]:`assets/${x[4]}.svg`;
const photoButton=gallery?`<button class="product-gallery" type="button" data-gallery="${items.indexOf(x)}" aria-label="Открыть галерею фотографий ${x[0]}"><img loading="lazy" src="${image}" alt="${x[0]}"><span>7 фото　↗</span></button>`:`<img loading="lazy" src="${image}" alt="${x[0]}">`;
return `<article class="product">${photoButton}<h3>${x[0]}</h3><p>${x[3]}</p><strong>${x[1].toLocaleString('ru-RU')} ₽</strong><a class="product-order" href="configurator.html?product=${encodeURIComponent(x[0])}">Заказать ↗</a></article>`;
}).join('');
}
render();
const galleryModal=document.createElement('div');
galleryModal.className='gallery-modal';
galleryModal.innerHTML=`<div class="gallery-dialog" role="dialog" aria-modal="true" aria-label="Фотографии бенто-торта"><button class="gallery-close" type="button" aria-label="Закрыть">×</button><button class="gallery-arrow gallery-prev" type="button" aria-label="Предыдущее фото">‹</button><img class="gallery-main" src="" alt="Бенто-торт 10 см"><button class="gallery-arrow gallery-next" type="button" aria-label="Следующее фото">›</button><div class="gallery-count"></div><div class="gallery-thumbs"></div></div>`;
document.body.appendChild(galleryModal);
let activeGallery=[],activePhoto=0;
function showPhoto(index){
activePhoto=(index+activeGallery.length)%activeGallery.length;
galleryModal.querySelector('.gallery-main').src=activeGallery[activePhoto];
galleryModal.querySelector('.gallery-count').textContent=`${activePhoto+1} / ${activeGallery.length}`;
galleryModal.querySelectorAll('.gallery-thumb').forEach((thumb,i)=>thumb.classList.toggle('active',i===activePhoto));
}
function closeGallery(){galleryModal.classList.remove('open');document.body.classList.remove('gallery-open');}
grid.addEventListener('click',event=>{
const trigger=event.target.closest('[data-gallery]');
if(!trigger)return;
const item=items[Number(trigger.dataset.gallery)];
activeGallery=item[5];activePhoto=0;
galleryModal.querySelector('.gallery-thumbs').innerHTML=activeGallery.map((src,i)=>`<button type="button" class="gallery-thumb" data-photo="${i}" aria-label="Фото ${i+1}"><img src="${src}" alt=""></button>`).join('');
showPhoto(0);galleryModal.classList.add('open');document.body.classList.add('gallery-open');
});
galleryModal.querySelector('.gallery-close').addEventListener('click',closeGallery);
galleryModal.querySelector('.gallery-prev').addEventListener('click',()=>showPhoto(activePhoto-1));
galleryModal.querySelector('.gallery-next').addEventListener('click',()=>showPhoto(activePhoto+1));
galleryModal.querySelector('.gallery-thumbs').addEventListener('click',event=>{
const thumb=event.target.closest('[data-photo]');
if(thumb)showPhoto(Number(thumb.dataset.photo));
});
galleryModal.addEventListener('click',event=>{if(event.target===galleryModal)closeGallery();});
document.addEventListener('keydown',event=>{
if(!galleryModal.classList.contains('open'))return;
if(event.key==='Escape')closeGallery();
if(event.key==='ArrowLeft')showPhoto(activePhoto-1);
if(event.key==='ArrowRight')showPhoto(activePhoto+1);
});
document.querySelectorAll('.filters button').forEach(b=>b.addEventListener('click',()=>{
document.querySelector('.filters .active').classList.remove('active');b.classList.add('active');render(b.dataset.filter);
}));
document.querySelector('#menu').addEventListener('click',()=>{
const n=document.querySelector('nav');n.style.display=n.style.display==='flex'?'none':'flex';n.style.position='absolute';n.style.top='68px';n.style.left='0';n.style.right='0';n.style.padding='22px';n.style.background='#faf7f2';n.style.flexDirection='column';
});
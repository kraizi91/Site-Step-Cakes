const bentoGallery=[
"images/bento-10-sm/IMG_20261204_164313_427.jpg",
"images/bento-10-sm/IMG_20261204_164313_435.jpg",
"images/bento-10-sm/IMG_20261204_164313_436.jpg",
"images/bento-10-sm/IMG_20261204_164313_442.jpg",
"images/bento-10-sm/IMG_20261204_164313_443.jpg",
"images/bento-10-sm/IMG_20261204_164313_450.jpg",
"images/bento-10-sm/IMG_20261204_164313_452.jpg"
];
const cupcakesGallery=[
"images/cupcakes/IMG_20261204_164609_673.jpg",
"images/cupcakes/IMG_20261204_164609_674.jpg",
"images/cupcakes/IMG_20261204_164609_676.jpg",
"images/cupcakes/IMG_20261204_164609_678.jpg",
"images/cupcakes/IMG_20261204_164609_685.jpg"
];
const motiGallery=[
"images/moti/IMG_20261204_164601_745.jpg",
"images/moti/IMG_20261204_164601_754.jpg",
"images/moti/IMG_20261204_164601_758.jpg",
"images/moti/IMG_20261204_164601_760.jpg",
"images/moti/IMG_20261204_164601_765.jpg",
"images/moti/IMG_20261204_164601_766.jpg"
];
const bento12Gallery=[
"images/bento-12-sm/IMG_20261206_125059_195.jpg",
"images/bento-12-sm/IMG_20261206_125059_198.jpg",
"images/bento-12-sm/IMG_20261206_125059_200.jpg",
"images/bento-12-sm/IMG_20261206_125059_204.jpg",
"images/bento-12-sm/IMG_20261206_125059_215.jpg",
"images/bento-12-sm/IMG_20261206_125059_218.jpg",
"images/bento-12-sm/IMG_20261206_125059_222.jpg",
"images/bento-12-sm/IMG_20261206_125059_224.jpg",
"images/bento-12-sm/IMG_20261206_125059_229.jpg"
];
const cake1kgGallery=[
"images/cake-1kg/IMG_20261206_125347_117.jpg",
"images/cake-1kg/IMG_20261206_125347_118.jpg",
"images/cake-1kg/IMG_20261206_125347_119.jpg",
"images/cake-1kg/IMG_20261206_125347_120.jpg",
"images/cake-1kg/IMG_20261206_125347_124.jpg",
"images/cake-1kg/IMG_20261206_125347_126.jpg"
];
const cake2kgGallery=[
"images/cake-2kg/IMG_20261206_125455_144.jpg",
"images/cake-2kg/IMG_20261206_125455_147.jpg",
"images/cake-2kg/IMG_20261206_125455_156.jpg",
"images/cake-2kg/IMG_20261206_125455_160.jpg",
"images/cake-2kg/IMG_20261206_125455_161.jpg",
"images/cake-2kg/IMG_20261206_125455_173.jpg"
];
const bentoSetGallery=[
"images/bento-set/IMG_20261206_124726_912.jpg",
"images/bento-set/IMG_20261206_124726_913.jpg",
"images/bento-set/IMG_20261206_124726_915.jpg",
"images/bento-set/IMG_20261206_124726_920.jpg"
];
const potatoGallery=[
"images/potato/IMG_20261206_124726_926.jpg",
"images/potato/IMG_20261206_124726_939.jpg",
"images/potato/IMG_20261206_124726_943.jpg",
"images/potato/IMG_20261206_124726_944.jpg"
];
const fallbackItems=[
["Моти",200,"desserts","Нежные рисовые пирожные с начинкой","moti",motiGallery],
["Бенто-торт S · 10 см",2000,"cakes","Компактный торт с индивидуальной надписью","bento-s",bentoGallery],
["Бенто-торт M · 12 см",2500,"cakes","Больше места для любимой идеи и декора","bento-m",bento12Gallery],
["Торт · 1 кг",3000,"cakes","Торт с тематическим оформлением на заказ","cake-1kg",cake1kgGallery],
["Набор бенто + капкейки",3750,"sets","Бенто-торт и капкейки в едином стиле","bento-set",bentoSetGallery],
["Торт от 2 кг",2800,"cakes","Праздничный торт с ягодным декором","cake-2kg",cake2kgGallery],
["Пирожное «Картошка»",250,"desserts","Шоколадное пирожное с ягодным декором","potato",potatoGallery],
["Капкейки",2100,"sets","Капкейки с кремом, ягодами и декором","cupcakes",cupcakesGallery],
];
let items=[...fallbackItems];
let activeFilter="all";

const grid=document.querySelector('#products');
function displayProductName(name){return String(name||'').replace(/бенто/gi,'мини');}
function render(f=activeFilter){
activeFilter=f;
grid.innerHTML=items.filter(x=>f==='all'||x[2]===f).map(x=>{
const gallery=x[5];
const image=gallery?gallery[0]:`assets/${x[4]}.svg`;
const title=displayProductName(x[0]);
const photoView=gallery?`<div class="product-gallery" data-gallery="true"><img loading="lazy" decoding="async" fetchpriority="low" src="${image}" alt="${title}"><button class="gallery-arrow gallery-prev" type="button" aria-label="Предыдущее фото">‹</button><span class="gallery-count">1 / ${gallery.length}</span><button class="gallery-arrow gallery-next" type="button" aria-label="Следующее фото">›</button></div>`:`<img loading="lazy" src="${image}" alt="${title}">`;
return `<article class="product" data-product="${x[0]}">${photoView}<h3>${title}</h3><p>${displayProductName(x[3])}</p><strong>${x[1].toLocaleString('ru-RU')} ₽</strong><a class="product-order" href="configurator.html?product=${encodeURIComponent(x[0])}">Заказать ↗</a></article>`;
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
document.querySelector('.filters').addEventListener('click',event=>{
const b=event.target.closest('button[data-filter]');if(!b)return;
document.querySelectorAll('.filters button').forEach(x=>x.classList.toggle('active',x===b));render(b.dataset.filter);
});
const siteHeader=document.querySelector('header');
const menuButton=document.querySelector('#menu');
const siteNav=siteHeader?.querySelector('nav');
if(siteHeader&&menuButton&&siteNav){
  const closeMenu=()=>{siteHeader.classList.remove('mobile-menu-open');menuButton.setAttribute('aria-expanded','false');};
  menuButton.setAttribute('aria-expanded','false');
  menuButton.setAttribute('aria-controls','site-navigation');
  siteNav.id='site-navigation';
  menuButton.addEventListener('click',()=>{
    const opened=siteHeader.classList.toggle('mobile-menu-open');
    menuButton.setAttribute('aria-expanded',String(opened));
  });
  siteNav.querySelectorAll('a').forEach(link=>link.addEventListener('click',closeMenu));
  document.addEventListener('click',event=>{if(!siteHeader.contains(event.target))closeMenu();});
  document.addEventListener('keydown',event=>{if(event.key==='Escape')closeMenu();});
  window.addEventListener('resize',()=>{if(window.innerWidth>600)closeMenu();});
}

// Управление праздничной каруселью: бесшовный бесконечный цикл.
function setupSeasonalSlider() {
  const track = document.querySelector('.seasonal-track');
  if (!track) return;

  if (track._seasonalTimer) window.clearInterval(track._seasonalTimer);
  if (track._seasonalScrollHandler) track.removeEventListener('scroll', track._seasonalScrollHandler);
  track.querySelectorAll('[data-loop-clone="true"]').forEach(node => node.remove());

  const originals = Array.from(track.querySelectorAll('.seasonal-slide'));
  const count = originals.length;
  if (count < 2) return;

  // Дублируем всю группу с обеих сторон: переход от последнего к первому
  // проходит по настоящей карточке-копии, а не через резкий возврат в начало.
  const makeClones = () => originals.map((slide) => {
    const clone = slide.cloneNode(true);
    clone.dataset.loopClone = 'true';
    clone.setAttribute('aria-hidden', 'true');
    clone.querySelectorAll('[id]').forEach(node => node.removeAttribute('id'));
    return clone;
  });
  track.prepend(...makeClones());
  track.append(...makeClones());

  let paused = false;
  let scrollEndTimer = 0;
  let resetting = false;

  function cards() {
    return Array.from(track.querySelectorAll('.seasonal-slide'));
  }

  function currentIndex() {
    const all = cards();
    const center = track.getBoundingClientRect().left + track.clientWidth / 2;
    let best = 0, distance = Infinity;
    all.forEach((card, i) => {
      const r = card.getBoundingClientRect();
      const d = Math.abs(r.left + r.width / 2 - center);
      if (d < distance) { distance = d; best = i; }
    });
    return best;
  }

  function jumpTo(index) {
    const target = cards()[index];
    if (!target) return;
    const left = track.scrollLeft + target.getBoundingClientRect().left - track.getBoundingClientRect().left;
    const oldSnap = track.style.scrollSnapType;
    const oldBehavior = track.style.scrollBehavior;
    track.style.scrollSnapType = 'none';
    track.style.scrollBehavior = 'auto';
    track.scrollLeft = left;
    track.style.scrollSnapType = oldSnap;
    track.style.scrollBehavior = oldBehavior;
  }

  function normalizePosition() {
    if (resetting) return;
    const index = currentIndex();
    if (index >= count * 2) {
      resetting = true;
      jumpTo(index - count);
      requestAnimationFrame(() => { resetting = false; });
    } else if (index < count) {
      resetting = true;
      jumpTo(index + count);
      requestAnimationFrame(() => { resetting = false; });
    }
  }

  function go(index) {
    const target = cards()[index];
    if (!target) return;
    const left = track.scrollLeft + target.getBoundingClientRect().left - track.getBoundingClientRect().left;
    track.scrollTo({ left, behavior: 'smooth' });
  }

  function next() {
    const index = currentIndex();
    go(index + 1);
  }

  function onScroll() {
    window.clearTimeout(scrollEndTimer);
    scrollEndTimer = window.setTimeout(normalizePosition, 140);
  }
  track._seasonalScrollHandler = onScroll;
  track.addEventListener('scroll', onScroll, { passive: true });

  // Стартуем на первом оригинальном слайде, оставляя копии до и после него.
  requestAnimationFrame(() => jumpTo(count));

  track.addEventListener('click', event => {
    if (event.target.closest('a,button')) return;
    next();
  });
  track.addEventListener('keydown', event => {
    if (event.target.closest('.seasonal-slide') && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault();
      next();
    }
  });
  track.addEventListener('mouseenter', () => { paused = true; });
  track.addEventListener('mouseleave', () => { paused = false; });
  track.addEventListener('focusin', () => { paused = true; });
  track.addEventListener('focusout', () => { paused = false; });
  track.addEventListener('touchstart', () => { paused = true; }, { passive: true });
  track.addEventListener('touchend', () => {
    window.setTimeout(() => { paused = false; }, 2500);
  }, { passive: true });

  track._seasonalTimer = window.setInterval(() => {
    if (!paused) next();
  }, 5000);
}
setupSeasonalSlider();

// Публичный праздничный слайдер: загружаем активные карточки из Supabase.
async function loadPublicSeasonalSlides() {
  const track = document.querySelector('.seasonal-track');
  if (!track) return;
  const signalSeasonalReady = () => window.dispatchEvent(new Event('stepcakes:seasonal-ready'));

  try {
    // Получаем слайды напрямую через REST API, не загружая Supabase JS SDK.
    // Это убирает дополнительный сетевой запрос к esm.sh перед запросом слайдов.
    const response = await fetch(
      'https://bcjbfvbolpmyxgzavfte.supabase.co/rest/v1/seasonal_slides?select=title,subtitle,image_url,sort_order,price_label&active=eq.true&order=sort_order.asc,created_at.asc',
      {
        headers: {
          apikey: 'sb_publishable_TcE0S-liR9csIr4-tKJ0fg_iLIeeTwM',
          Authorization: 'Bearer sb_publishable_TcE0S-liR9csIr4-tKJ0fg_iLIeeTwM'
        },
        cache: 'no-store'
      }
    );
    if (!response.ok) {
      console.error('Step Cakes: не удалось загрузить праздничные слайды:', response.status);
      signalSeasonalReady();
      return;
    }
    const data = await response.json();
    if (!Array.isArray(data) || data.length === 0) {
      signalSeasonalReady();
      return;
    }

    const fragment = document.createDocumentFragment();
    data.forEach((slide, slideIndex) => {
      const article = document.createElement('article');
      article.className = 'seasonal-slide';

      const art = document.createElement('div');
      art.className = 'seasonal-art seasonal-art--snow seasonal-art--database';

      if (slide.image_url) {
        const img = document.createElement('img');
        img.className = 'seasonal-admin-photo';
        const originalUrl = slide.image_url;
        // Для праздничных слайдов используем исходный публичный URL:
        // админ-панель уже проверяет его доступность, а промежуточный
        // image-transformation запрос на мобильных устройствах давал задержку.
        img.alt = slide.title || 'Праздничный слайд Step Cakes';
        img.loading = slideIndex === 0 ? 'eager' : 'lazy';
        img.fetchPriority = slideIndex === 0 ? 'high' : 'low';
        img.decoding = 'async';
        img.addEventListener('load', async () => {
          if (slideIndex !== 0) return;
          // load означает получение файла, но не гарантирует, что браузер
          // уже декодировал изображение и успел нарисовать его на экране.
          try {
            if (typeof img.decode === 'function') await img.decode();
          } catch (_) {
            // Если decode отклонён, продолжаем после двух кадров отрисовки.
          }
          requestAnimationFrame(() => {
            requestAnimationFrame(() => {
              // Небольшой запас после фактической отрисовки убирает
              // заметный пользователю короткий пустой кадр.
              window.setTimeout(signalSeasonalReady, 120);
            });
          });
        }, { once: true });
        img.addEventListener('error', () => {
          img.classList.add('seasonal-image-error');
          img.alt = 'Изображение временно недоступно';
          if (slideIndex === 0) signalSeasonalReady();
        }, { once: true });
        img.src = originalUrl;
        img.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:0;';
        art.append(img);
      } else {
        const ornament = document.createElement('span');
        ornament.className = 'seasonal-main';
        ornament.textContent = '✧ Step Cakes ✧';
        art.append(ornament);
      }

      const caption = document.createElement('div');
      caption.className = 'seasonal-caption';

      const label = document.createElement('span');
      label.textContent = 'НОВОГОДНЕЕ НАСТРОЕНИЕ · STEP CAKES';

      const heading = document.createElement('h3');
      heading.textContent = slide.title || 'Праздничное настроение';

      const description = document.createElement('p');
      description.textContent = slide.subtitle || '';

      const captionContent = document.createElement('div');
      captionContent.className = 'seasonal-caption-content';
      const copy = document.createElement('div');
      copy.className = 'seasonal-caption-copy';
      copy.append(heading, description);
      captionContent.append(copy);

      if (slide.price_label && slide.price_label.trim()) {
        const price = document.createElement('div');
        price.className = 'seasonal-price';
        price.textContent = slide.price_label.trim();
        captionContent.append(price);
      }

      caption.append(label, captionContent);
      article.append(art, caption);
      fragment.append(article);
    });

    track.replaceChildren(fragment);
    setupSeasonalSlider();

    const hint = document.querySelector('.seasonal-hint');
    if (hint) hint.textContent = 'Листайте в сторону, чтобы увидеть все новогодние слайды ✳';
  } catch (error) {
    console.error('Step Cakes: ошибка подключения праздничного слайдера:', error);
    signalSeasonalReady();
  }
}

// Не запускаем сетевые запросы к Supabase до первого отображения страницы.
function runWhenIdle(task) {
  if ('requestIdleCallback' in window) {
    window.requestIdleCallback(task, { timeout: 2200 });
  } else {
    window.setTimeout(task, 900);
  }
}
loadPublicSeasonalSlides();


// Динамический каталог из Supabase. При недоступности БД остаётся резервный каталог.
async function loadDynamicCatalog(){
  try{
    const {createClient}=await import('https://esm.sh/@supabase/supabase-js@2');
    const db=createClient('https://bcjbfvbolpmyxgzavfte.supabase.co','sb_publishable_TcE0S-liR9csIr4-tKJ0fg_iLIeeTwM');
    const [{data:categories,error:categoryError},{data:products,error:productError}]=await Promise.all([
      db.from('product_categories').select('id,name,slug,sort_order').eq('active',true).order('sort_order'),
      db.from('products').select('id,name,price,category,category_id,description,sort_order,product_images(image_url,sort_order)').eq('active',true).order('sort_order').order('created_at')
    ]);
    if(categoryError)throw categoryError;
    if(productError)throw productError;
    if(!products?.length)return;
    const fallbackByName=new Map(fallbackItems.map(item=>[item[0],item]));
    const categoryById=new Map((categories||[]).map(c=>[c.id,c]));
    items=products.map(p=>{
      const fallback=fallbackByName.get(p.name);
      const photos=(p.product_images||[]).sort((a,b)=>a.sort_order-b.sort_order).map(x=>x.image_url);
      const category=categoryById.get(p.category_id)?.slug||p.category||fallback?.[2]||'other';
      return [p.name,Number(p.price)||0,category,p.description||fallback?.[3]||'',fallback?.[4]||'cake',photos.length?photos:(fallback?.[5]||null)];
    });
    const filters=document.querySelector('.filters');
    filters.replaceChildren();
    const all=document.createElement('button');all.type='button';all.className='active';all.dataset.filter='all';all.textContent='Всё сладкое';filters.append(all);
    (categories||[]).forEach(category=>{
      if(!items.some(item=>item[2]===category.slug))return;
      const button=document.createElement('button');button.type='button';button.dataset.filter=category.slug;button.textContent=category.name;filters.append(button);
    });
    render('all');
  }catch(error){console.error('Step Cakes: динамический каталог недоступен, используем резервные данные.',error);}
}
runWhenIdle(loadDynamicCatalog);

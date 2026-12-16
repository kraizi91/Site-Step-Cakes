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
const items=[
["Моти",200,"desserts","Нежные рисовые пирожные с начинкой","moti",motiGallery],
["Бенто-торт S · 10 см",2000,"cakes","Компактный торт с индивидуальной надписью","bento-s",bentoGallery],
["Бенто-торт M · 12 см",2500,"cakes","Больше места для любимой идеи и декора","bento-m",bento12Gallery],
["Торт · 1 кг",3000,"cakes","Торт с тематическим оформлением на заказ","cake-1kg",cake1kgGallery],
["Набор бенто + капкейки",3750,"sets","Бенто-торт и капкейки в едином стиле","bento-set",bentoSetGallery],
["Торт от 2 кг",2800,"cakes","Праздничный торт с ягодным декором","cake-2kg",cake2kgGallery],
["Пирожное «Картошка»",250,"desserts","Шоколадное пирожное с ягодным декором","potato",potatoGallery],
["Капкейки",2100,"sets","Капкейки с кремом, ягодами и декором","cupcakes",cupcakesGallery],
];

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

// Публичный праздничный слайдер: загружаем активные карточки из Supabase.
async function loadPublicSeasonalSlides() {
  const track = document.querySelector('.seasonal-track');
  if (!track) return;

  try {
    const { createClient } = await import('https://esm.sh/@supabase/supabase-js@2');
    const supabase = createClient(
      'https://bcjbfvbolpmyxgzavfte.supabase.co',
      'sb_publishable_TcE0S-liR9csIr4-tKJ0fg_iLIeeTwM'
    );

    const { data, error } = await supabase
      .from('seasonal_slides')
      .select('title, subtitle, image_url, sort_order')
      .eq('active', true)
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: true });

    if (error) {
      console.error('Step Cakes: не удалось загрузить праздничные слайды:', error);
      return;
    }
    if (!data || data.length === 0) return;

    const fragment = document.createDocumentFragment();
    data.forEach((slide) => {
      const article = document.createElement('article');
      article.className = 'seasonal-slide';

      const art = document.createElement('div');
      art.className = 'seasonal-art seasonal-art--snow seasonal-art--database';

      if (slide.image_url) {
        const img = document.createElement('img');
        img.className = 'seasonal-admin-photo';
        img.src = slide.image_url;
        img.alt = slide.title || 'Праздничный слайд Step Cakes';
        img.loading = 'lazy';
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

      caption.append(label, heading, description);
      article.append(art, caption);
      fragment.append(article);
    });

    track.replaceChildren(fragment);

    // Автопрокрутка и переход к следующему слайду по нажатию.
    let seasonalTimer = null;
    let seasonalPaused = false;
    const seasonalSlides = () => Array.from(track.querySelectorAll('.seasonal-slide'));

    function goToSeasonalSlide(nextIndex) {
      const slides = seasonalSlides();
      if (slides.length < 2) return;
      const currentIndex = slides.reduce((best, slide, index) => {
        const distance = Math.abs(slide.offsetLeft - track.scrollLeft);
        return distance < best.distance ? { index, distance } : best;
      }, { index: 0, distance: Infinity }).index;
      const target = (nextIndex === undefined ? currentIndex + 1 : nextIndex) % slides.length;
      track.scrollTo({ left: slides[target].offsetLeft - slides[0].offsetLeft, behavior: 'smooth' });
    }

    function stopSeasonalAutoplay() {
      seasonalPaused = true;
      if (seasonalTimer) window.clearInterval(seasonalTimer);
      seasonalTimer = null;
    }

    function startSeasonalAutoplay() {
      seasonalPaused = false;
      if (seasonalTimer) window.clearInterval(seasonalTimer);
      if (seasonalSlides().length < 2) return;
      seasonalTimer = window.setInterval(() => {
        if (!seasonalPaused) goToSeasonalSlide();
      }, 5000);
    }

    track.querySelectorAll('.seasonal-slide').forEach((slide) => {
      slide.setAttribute('role', 'button');
      slide.setAttribute('tabindex', '0');
      slide.setAttribute('aria-label', 'Перейти к следующему праздничному слайду');
      slide.addEventListener('click', () => goToSeasonalSlide());
      slide.addEventListener('keydown', (event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          goToSeasonalSlide();
        }
      });
    });

    track.addEventListener('mouseenter', stopSeasonalAutoplay);
    track.addEventListener('mouseleave', startSeasonalAutoplay);
    track.addEventListener('focusin', stopSeasonalAutoplay);
    track.addEventListener('focusout', startSeasonalAutoplay);
    track.addEventListener('touchstart', stopSeasonalAutoplay, { passive: true });
    track.addEventListener('touchend', () => {
      window.setTimeout(startSeasonalAutoplay, 2500);
    }, { passive: true });
    startSeasonalAutoplay();
    const hint = document.querySelector('.seasonal-hint');
    if (hint) hint.textContent = 'Листайте в сторону, чтобы увидеть все новогодние слайды ✳';
  } catch (error) {
    console.error('Step Cakes: ошибка подключения праздничного слайдера:', error);
  }
}

loadPublicSeasonalSlides();

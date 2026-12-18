import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

// Укажите публичные URL и anon/publishable key своего проекта Supabase.
// Service role key НИКОГДА не размещайте в браузере или GitHub.
const SUPABASE_URL = 'https://bcjbfvbolpmyxgzavfte.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_TcE0S-liR9csIr4-tKJ0fg_iLIeeTwM';
const configured = !SUPABASE_URL.startsWith('YOUR_') && !SUPABASE_ANON_KEY.startsWith('YOUR_');
const $ = (id) => document.getElementById(id);
const loginView = $('login-view');
const dashboard = $('dashboard');
let supabase = null;

// Подключаем вкладки сразу, не ожидая ответа Supabase.
document.querySelectorAll('.tab').forEach(button => button.addEventListener('click', () => {
  document.querySelectorAll('.tab').forEach(tab => tab.classList.toggle('active', tab === button));
  ['products','categories','options','slides'].forEach(name => {
    const panel = $(name + '-panel');
    if (panel) panel.hidden = button.dataset.tab !== name;
  });
}));

function message(id, text) { $(id).textContent = text || ''; }

function openPhotoPreview(url, alt) {
  let overlay = $('photo-lightbox');
  if (!overlay) {
    overlay = document.createElement('div');
    overlay.id = 'photo-lightbox';
    overlay.className = 'photo-lightbox';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', 'Просмотр фотографии');
    const close = document.createElement('button');
    close.type = 'button'; close.className = 'photo-lightbox-close'; close.textContent = '×';
    close.setAttribute('aria-label', 'Закрыть просмотр');
    const image = document.createElement('img');
    image.className = 'photo-lightbox-image';
    image.addEventListener('click', event => event.stopPropagation());
    close.addEventListener('click', () => { overlay.hidden = true; });
    overlay.addEventListener('click', () => { overlay.hidden = true; });
    overlay.append(close, image);
    document.body.append(overlay);
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && !overlay.hidden) overlay.hidden = true;
    });
  }
  const image = overlay.querySelector('img');
  image.src = url; image.alt = alt || 'Фотография товара';
  overlay.hidden = false;
}
let pendingProductImageUrls = [];

function clearNewProductImagePreviews() {
  pendingProductImageUrls.forEach(url => URL.revokeObjectURL(url));
  pendingProductImageUrls = [];
  const preview = $('new-product-image-preview');
  if (preview) preview.replaceChildren();
}
function renderNewProductImagePreviews() {
  clearNewProductImagePreviews();
  const input = $('product-images');
  const preview = $('new-product-image-preview');
  const files = Array.from(input.files || []);
  if (!files.length) { preview.textContent = 'Новые фотографии появятся здесь до сохранения.'; return; }
  files.forEach((file, index) => {
    const url = URL.createObjectURL(file);
    pendingProductImageUrls.push(url);
    const card = document.createElement('div'); card.className = 'product-photo new-product-photo';
    const img = document.createElement('img'); img.src = url; img.alt = file.name; img.tabIndex = 0;
    img.title = 'Нажмите, чтобы увеличить';
    img.addEventListener('click', () => openPhotoPreview(url, file.name));
    img.addEventListener('keydown', event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); openPhotoPreview(url, file.name); } });
    const label = document.createElement('small'); label.textContent = file.name;
    const remove = document.createElement('button'); remove.type = 'button'; remove.className = 'danger'; remove.textContent = 'Убрать';
    remove.addEventListener('click', () => {
      const transfer = new DataTransfer();
      Array.from(input.files).forEach((selected, selectedIndex) => { if (selectedIndex !== index) transfer.items.add(selected); });
      input.files = transfer.files;
      renderNewProductImagePreviews();
    });
    card.append(img, label, remove); preview.append(card);
  });
}
$('product-images').addEventListener('change', renderNewProductImagePreviews);

function showLogin(text='') { dashboard.hidden = true; loginView.hidden = false; message('login-message', text); }
function showDashboard(user) { loginView.hidden = true; dashboard.hidden = false; $('account-label').textContent = user.email || 'Авторизованный администратор'; }


async function verifyAdmin(user) {
  const { data, error } = await supabase.from('admin_users').select('id').eq('id', user.id).maybeSingle();
  if (error || !data) {
    await supabase.auth.signOut();
    showLogin('У этого аккаунта нет прав администратора.');
    return false;
  }
  showDashboard(user);
  await Promise.all([loadCategories(), loadProducts(), loadSlides()]);
  return true;
}
async function checkSession() {
  const { data } = await supabase.auth.getSession();
  if (data.session?.user) await verifyAdmin(data.session.user);
}
$('login-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!supabase) return;
  const button = event.currentTarget.querySelector('button');
  button.disabled = true; message('login-message', 'Проверяем доступ…');
  const { data, error } = await supabase.auth.signInWithPassword({ email: $('email').value.trim(), password: $('password').value });
  button.disabled = false;
  if (error) { message('login-message', 'Не удалось войти. Проверьте email и пароль.'); return; }
  await verifyAdmin(data.user);
});
$('logout').addEventListener('click', async () => { await supabase.auth.signOut(); showLogin('Вы вышли из панели.'); });



async function loadProducts() {
  const { data, error } = await supabase.from('products').select('*').order('sort_order').order('created_at');
  if (error) { $('product-list').innerHTML = '<p class="muted">Не удалось загрузить товары. Проверьте настройки базы данных.</p>'; return; }
  $('product-list').replaceChildren();
  if (!data.length) { $('product-list').innerHTML = '<p class="muted">Товаров пока нет. Добавьте первый товар.</p>'; return; }
  data.forEach(product => {
    const row = document.createElement('article'); row.className = 'item';
    const copy = document.createElement('div'); copy.className = 'item-copy';
    const title = document.createElement('b'); title.textContent = product.name;
    const meta = document.createElement('small'); meta.textContent = product.price.toLocaleString('ru-RU') + ' ₽ · ' + (product.active ? 'На сайте' : 'Скрыт');
    copy.append(title, meta);
    const actions = document.createElement('div'); actions.className = 'item-actions';
    const edit = document.createElement('button'); edit.textContent = 'Изменить'; edit.addEventListener('click', () => editProduct(product));
    const toggle = document.createElement('button'); toggle.textContent = product.active ? 'Скрыть' : 'Показать'; toggle.addEventListener('click', () => toggleProduct(product));
    const del = document.createElement('button'); del.className = 'danger'; del.textContent = 'Удалить'; del.addEventListener('click', () => deleteProduct(product));
    actions.append(edit, toggle, del); row.append(copy, actions); $('product-list').append(row);
  });
}
async function loadProductTypeChoices(categoryId, selectedId=''){
  const select=$('product-type');if(!select)return;
  select.replaceChildren(new Option('Без отдельного вида',''));
  if(!categoryId)return;
  const {data,error}=await supabase.from('product_types').select('id,name').eq('category_id',categoryId).eq('active',true).order('sort_order').order('name');
  if(error){message('product-message','Не удалось загрузить виды изделий: '+error.message);return;}
  (data||[]).forEach(type=>select.add(new Option(type.name,type.id)));
  select.value=selectedId||'';
}
async function editProduct(product) {
  $('product-form').hidden = false; $('product-form-title').textContent = 'Редактировать товар';
  $('product-id').value = product.id; $('product-name').value = product.name; $('product-price').value = product.price;
  await loadCategories();
  $('product-category').value = product.category_id || '';
  await loadProductTypeChoices(product.category_id, product.product_type_id);
  $('product-order').value = product.sort_order || 0;
  $('product-description').value = product.description || ''; $('product-active').checked = product.active; $('product-images').value = '';
  $('product-form').scrollIntoView({ behavior: 'smooth', block: 'center' });
  await loadProductImages(product.id);
}
async function loadProductImages(productId) {
  const container = $('product-image-list');
  container.replaceChildren();
  const { data, error } = await supabase.from('product_images').select('id,image_url,sort_order').eq('product_id', productId).order('sort_order').order('created_at');
  if (error) { container.textContent = 'Не удалось загрузить фотографии: ' + error.message; return; }
  if (!data.length) { container.textContent = 'У этого товара пока нет фотографий.'; return; }
  data.forEach((photo, index) => {
    const row = document.createElement('div'); row.className = 'product-photo';
    const img = document.createElement('img'); img.src = photo.image_url; img.alt = 'Фото товара ' + (index + 1); img.tabIndex = 0; img.title = 'Нажмите, чтобы увеличить'; img.addEventListener('click', () => openPhotoPreview(photo.image_url, img.alt)); img.addEventListener('keydown', event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); openPhotoPreview(photo.image_url, img.alt); } });
    const label = document.createElement('small'); label.textContent = 'Фото ' + (index + 1);
    const controls = document.createElement('div'); controls.className = 'photo-actions';
    const up = document.createElement('button'); up.type = 'button'; up.textContent = '↑'; up.disabled = index === 0; up.title = 'Переместить выше';
    up.addEventListener('click', () => moveProductPhoto(data, index, -1));
    const down = document.createElement('button'); down.type = 'button'; down.textContent = '↓'; down.disabled = index === data.length - 1; down.title = 'Переместить ниже';
    down.addEventListener('click', () => moveProductPhoto(data, index, 1));
    const del = document.createElement('button'); del.type = 'button'; del.className = 'danger'; del.textContent = 'Удалить';
    del.addEventListener('click', () => deleteProductPhoto(photo));
    controls.append(up, down, del); row.append(img, label, controls); container.append(row);
  });
}
async function moveProductPhoto(photos, index, direction) {
  const next = index + direction;
  if (next < 0 || next >= photos.length) return;
  const reordered = [...photos];
  [reordered[index], reordered[next]] = [reordered[next], reordered[index]];
  for (let i = 0; i < reordered.length; i++) {
    const { error } = await supabase.from('product_images').update({ sort_order: i + 1 }).eq('id', reordered[i].id);
    if (error) { message('product-message', 'Не удалось изменить порядок: ' + error.message); return; }
  }
  await loadProductImages($('product-id').value);
}
async function deleteProductPhoto(photo) {
  if (!confirm('Удалить эту фотографию из галереи товара?')) return;
  const { error } = await supabase.from('product_images').delete().eq('id', photo.id);
  if (error) { message('product-message', 'Не удалось удалить фотографию: ' + error.message); return; }
  const marker = '/storage/v1/object/public/stepcakes-images/';
  const position = photo.image_url.indexOf(marker);
  if (position !== -1) {
    const storagePath = photo.image_url.slice(position + marker.length);
    await supabase.storage.from('stepcakes-images').remove([decodeURIComponent(storagePath)]);
  }
  await loadProductImages($('product-id').value);
}
function resetProductForm() { clearNewProductImagePreviews(); $('product-form').reset(); $('product-type').replaceChildren(new Option('Без отдельного вида','')); $('product-id').value = ''; $('product-active').checked = true; $('product-image-list').replaceChildren(); $('new-product-image-preview').textContent = 'Новые фотографии появятся здесь до сохранения.'; $('product-form').hidden = true; message('product-message',''); }
$('new-product').addEventListener('click', async () => { resetProductForm(); $('product-form').hidden = false; $('product-form-title').textContent = 'Новый товар'; await loadProductTypeChoices($('product-category').value,''); $('product-form').scrollIntoView({behavior:'smooth',block:'center'}); });
$('cancel-product').addEventListener('click', resetProductForm);
$('product-form').addEventListener('submit', async event => {
  event.preventDefault();
  const id = $('product-id').value;
  const selectedCategory = $('product-category').selectedOptions[0];
  const item = { name:$('product-name').value.trim(), price:Number($('product-price').value), category_id:$('product-category').value, product_type_id:$('product-type').value || null, category:selectedCategory?.dataset.slug || 'other', sort_order:Number($('product-order').value)||0, description:$('product-description').value.trim(), active:$('product-active').checked };
  let productId = id;
  if (id) {
    const { error } = await supabase.from('products').update(item).eq('id',id);
    if (error) { message('product-message','Не удалось сохранить товар: '+error.message); return; }
  } else {
    const { data, error } = await supabase.from('products').insert(item).select('id').single();
    if (error) { message('product-message','Не удалось создать товар: '+error.message); return; }
    productId = data.id;
  }
  const files = Array.from($('product-images').files || []);
  for (const file of files) {
    if (!['image/jpeg','image/png','image/webp'].includes(file.type) || file.size > 8*1024*1024) {
      message('product-message','Фото должны быть JPG, PNG или WebP размером до 8 МБ. Товар сохранён, неподходящие фото пропущены.');
      continue;
    }
    const safeName=file.name.toLowerCase().replace(/[^a-z0-9._-]/g,'-');
    const path='products/'+productId+'/'+crypto.randomUUID()+'-'+safeName;
    const upload=await supabase.storage.from('stepcakes-images').upload(path,file,{upsert:false});
    if (upload.error) { message('product-message','Товар сохранён, но фото загрузить не удалось: '+upload.error.message); continue; }
    const image_url=supabase.storage.from('stepcakes-images').getPublicUrl(path).data.publicUrl;
    const { error: imageError } = await supabase.from('product_images').insert({product_id:productId,image_url,sort_order:0});
    if (imageError) message('product-message','Товар сохранён, но запись фотографии не удалась: '+imageError.message);
  }
  resetProductForm(); await loadProducts(); message('global-message','Товар сохранён. Фото добавлены в галерею данных.');
});
async function toggleProduct(product) {
  const { error } = await supabase.from('products').update({active:!product.active}).eq('id',product.id);
  if (error) { message('global-message','Ошибка: '+error.message); return; } await loadProducts();
}
async function deleteProduct(product) {
  if (!confirm('Удалить товар «'+product.name+'»?')) return;
  const { error } = await supabase.from('products').delete().eq('id',product.id);
  if (error) { message('global-message','Ошибка: '+error.message); return; } await loadProducts();
}

async function loadSlides() {
  const { data, error } = await supabase.from('seasonal_slides').select('*').order('sort_order').order('created_at');
  if (error) { $('slide-list').innerHTML = '<p class="muted">Не удалось загрузить слайды. Проверьте настройки базы данных.</p>'; return; }
  $('slide-list').replaceChildren();
  if (!data.length) { $('slide-list').innerHTML = '<p class="muted">Слайдов пока нет. Добавьте первый.</p>'; return; }
  data.forEach(slide => {
    const row = document.createElement('article'); row.className = 'item';
    if (slide.image_url) { const img = document.createElement('img'); img.src = slide.image_url; img.alt = ''; row.append(img); }
    const copy = document.createElement('div'); copy.className = 'item-copy';
    const title = document.createElement('b'); title.textContent = slide.title;
    const meta = document.createElement('small'); meta.textContent = (slide.subtitle || '')+' · '+(slide.active?'На сайте':'Скрыт'); copy.append(title,meta);
    const actions = document.createElement('div'); actions.className = 'item-actions';
    const edit = document.createElement('button'); edit.textContent='Изменить'; edit.addEventListener('click',()=>editSlide(slide));
    const toggle = document.createElement('button'); toggle.textContent=slide.active?'Скрыть':'Показать'; toggle.addEventListener('click',async()=>{const r=await supabase.from('seasonal_slides').update({active:!slide.active}).eq('id',slide.id);if(r.error)message('global-message',r.error.message);else await loadSlides();});
    const del = document.createElement('button'); del.className='danger'; del.textContent='Удалить'; del.addEventListener('click',async()=>{if(!confirm('Удалить этот слайд?'))return;const r=await supabase.from('seasonal_slides').delete().eq('id',slide.id);if(r.error)message('global-message',r.error.message);else await loadSlides();});
    actions.append(edit,toggle,del); row.append(copy,actions); $('slide-list').append(row);
  });
}
let currentSlideImageUrl = '';
let slidePreviewObjectUrl = '';
function refreshSlidePreview() {
  $('slide-preview-title').textContent = $('slide-title').value.trim() || 'Название вашего слайда';
  $('slide-preview-subtitle').textContent = $('slide-subtitle').value.trim() || 'Подпись или описание появится здесь.';
  const price = $('slide-price-label').value.trim();
  $('slide-preview-price').textContent = price;
  $('slide-preview-price').hidden = !price;
}
function refreshSlidePreviewImage(url) {
  const image = $('slide-preview-image');
  const placeholder = $('slide-preview-placeholder');
  if (url) { image.src = url; image.hidden = false; placeholder.hidden = true; }
  else { image.removeAttribute('src'); image.hidden = true; placeholder.hidden = false; }
}
function clearSlidePreviewObjectUrl() {
  if (slidePreviewObjectUrl) URL.revokeObjectURL(slidePreviewObjectUrl);
  slidePreviewObjectUrl = '';
}
['slide-title','slide-subtitle','slide-price-label'].forEach(id => $(id).addEventListener('input', refreshSlidePreview));
$('slide-image').addEventListener('change', () => {
  clearSlidePreviewObjectUrl();
  const file = $('slide-image').files[0];
  if (file && file.type.startsWith('image/')) {
    slidePreviewObjectUrl = URL.createObjectURL(file);
    refreshSlidePreviewImage(slidePreviewObjectUrl);
  } else refreshSlidePreviewImage(currentSlideImageUrl);
});
function editSlide(slide) {
  $('slide-form').hidden=false; $('slide-form-title').textContent='Редактировать слайд'; $('slide-id').value=slide.id;
  $('slide-title').value=slide.title; $('slide-subtitle').value=slide.subtitle||''; $('slide-price-label').value=slide.price_label||''; $('slide-order').value=slide.sort_order||0;
  $('slide-active').checked=slide.active; $('slide-image').value=''; clearSlidePreviewObjectUrl(); currentSlideImageUrl=slide.image_url||''; refreshSlidePreviewImage(currentSlideImageUrl); refreshSlidePreview(); $('slide-form').scrollIntoView({behavior:'smooth',block:'center'});
}
function resetSlideForm(){ clearSlidePreviewObjectUrl(); currentSlideImageUrl=''; $('slide-form').reset(); $('slide-id').value=''; $('slide-active').checked=true; refreshSlidePreviewImage(''); refreshSlidePreview(); $('slide-form').hidden=true; message('slide-message',''); }
$('new-slide').addEventListener('click',()=>{resetSlideForm();$('slide-form').hidden=false;$('slide-form-title').textContent='Новый слайд';$('slide-form').scrollIntoView({behavior:'smooth',block:'center'});});
$('cancel-slide').addEventListener('click',resetSlideForm);
$('slide-form').addEventListener('submit',async event=>{
  event.preventDefault();
  const id=$('slide-id').value; const file=$('slide-image').files[0]; let image_url=null;
  if(file){
    if(!file.type.startsWith('image/')){message('slide-message','Выберите файл изображения.');return;}
    if(file.size>8*1024*1024){message('slide-message','Размер изображения не должен превышать 8 МБ.');return;}
    const safeName=file.name.toLowerCase().replace(/[^a-z0-9._-]/g,'-');
    const path='slides/'+crypto.randomUUID()+'-'+safeName;
    const upload=await supabase.storage.from('stepcakes-images').upload(path,file,{upsert:false});
    if(upload.error){message('slide-message','Не удалось загрузить фото: '+upload.error.message);return;}
    image_url=supabase.storage.from('stepcakes-images').getPublicUrl(path).data.publicUrl;
  }
  const item={title:$('slide-title').value.trim(),subtitle:$('slide-subtitle').value.trim(),price_label:$('slide-price-label').value.trim(),sort_order:Number($('slide-order').value)||0,active:$('slide-active').checked};
  if(image_url)item.image_url=image_url;
  const query=id?supabase.from('seasonal_slides').update(item).eq('id',id):supabase.from('seasonal_slides').insert(item);
  const {error}=await query;
  if(error){message('slide-message','Не удалось сохранить слайд: '+error.message);return;}
  resetSlideForm();await loadSlides();message('global-message','Слайд сохранён.');
});

function removeStrayPreviewNewline() {
  const preview = $('new-product-image-preview');
  const label = preview?.previousElementSibling;
  const help = label?.previousElementSibling;
  [help, label].forEach(node => {
    if (!node?.parentNode) return;
    Array.from(node.parentNode.childNodes).forEach(child => {
      if (child.nodeType === Node.TEXT_NODE && child.textContent.trim() === String.fromCharCode(92) + 'n') {
        child.remove();
      }
    });
  });
}
removeStrayPreviewNewline();


// Динамические категории и параметры конструктора.
function makeSlug(value) {
  const map = {'а':'a','б':'b','в':'v','г':'g','д':'d','е':'e','ё':'e','ж':'zh','з':'z','и':'i','й':'i','к':'k','л':'l','м':'m','н':'n','о':'o','п':'p','р':'r','с':'s','т':'t','у':'u','ф':'f','х':'h','ц':'ts','ч':'ch','ш':'sh','щ':'shch','ъ':'','ы':'y','ь':'','э':'e','ю':'yu','я':'ya'};
  return value.toLowerCase().split('').map(ch=>map[ch]??ch).join('').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'') || 'category';
}
let cachedCategories = [];
let cachedOptionGroups = [];
async function loadCategories() {
  const {data,error}=await supabase.from('product_categories').select('*').order('sort_order').order('name');
  if(error){message('global-message','Не удалось загрузить категории: '+error.message);return;}
  cachedCategories=data||[];
  const select=$('product-category');
  if(select){const current=select.value;select.replaceChildren(...cachedCategories.filter(c=>c.active).map(c=>{const o=document.createElement('option');o.value=c.id;o.textContent=c.name;o.dataset.slug=c.slug;return o;}));if(current)select.value=current;}
  if(select && !select.dataset.typeListener){select.addEventListener('change',()=>loadProductTypeChoices(select.value,''));select.dataset.typeListener='1';}
  renderCategoryList();
  renderOptionCategoryList();
}
function renderCategoryList(){
  const list=$('category-list');if(!list)return;list.replaceChildren();
  if(!cachedCategories.length){list.textContent='Категорий пока нет.';return;}
  cachedCategories.forEach(category=>{
    const row=document.createElement('article');row.className='item';
    const copy=document.createElement('div');copy.className='item-copy';
    const title=document.createElement('b');title.textContent=category.name;
    const meta=document.createElement('small');meta.textContent='Код: '+category.slug+' · '+(category.active?'Активна':'Скрыта');
    copy.append(title,meta);
    const actions=document.createElement('div');actions.className='item-actions';
    const rename=document.createElement('button');rename.textContent='Переименовать';rename.onclick=async()=>{const values=await openOptionDialog({title:'Переименовать категорию',nameLabel:'Название категории',nameValue:category.name,submitLabel:'Сохранить'});if(!values)return;const {error}=await supabase.from('product_categories').update({name:values.name}).eq('id',category.id);if(error)message('category-message',error.message);else await loadCategories();};
    const toggle=document.createElement('button');toggle.textContent=category.active?'Скрыть':'Показать';toggle.onclick=async()=>{const {error}=await supabase.from('product_categories').update({active:!category.active}).eq('id',category.id);if(error)message('category-message',error.message);else await loadCategories();};
    const del=document.createElement('button');del.type='button';del.textContent='Удалить';del.className='danger';del.onclick=async()=>{
      const {count,error:countError}=await supabase.from('products').select('id',{count:'exact',head:true}).eq('category_id',category.id);
      if(countError){message('category-message','Не удалось проверить товары категории: '+countError.message);return;}
      if(count>0){message('category-message','В этой категории есть товары. Сначала перенесите их в другую категорию или скройте категорию.');return;}
      if(!confirm('Удалить категорию «'+category.name+'»?'))return;
      const {error}=await supabase.from('product_categories').delete().eq('id',category.id);
      if(error)message('category-message','Не удалось удалить категорию: '+error.message);else{message('category-message','Категория удалена.');await loadCategories();}
    };
    actions.append(rename,toggle,del);row.append(copy,actions);list.append(row);
  });
}
$('category-form').addEventListener('submit',async event=>{
  event.preventDefault();const name=$('category-name').value.trim();
  let slug=makeSlug(name);const existing=cachedCategories.map(c=>c.slug);if(existing.includes(slug))slug+='-'+Date.now().toString().slice(-5);
  const {error}=await supabase.from('product_categories').insert({name,slug,sort_order:Number($('category-order').value)||0});
  if(error){message('category-message','Не удалось добавить категорию: '+error.message);return;}
  $('category-form').reset();$('category-order').value='10';message('category-message','Категория добавлена.');await loadCategories();
});
let selectedOptionCategoryId = null;
let selectedOptionProductTypeId = null;
let cachedProductTypes = [];
let cachedPackSizes = [];
function showOptionCategoryList(){
  $('option-category-view').hidden = false;
  $('option-category-editor').hidden = true;
  selectedOptionCategoryId = null;
  selectedOptionProductTypeId = null;
}
async function openOptionCategory(category){
  selectedOptionCategoryId = category.id;
  $('option-category-title').textContent = category.name;
  $('option-category-view').hidden = true;
  $('option-category-editor').hidden = false;
  $('option-group-form').hidden = true;
  message('option-group-message','');
  selectedOptionProductTypeId = null;
  $('category-group-wrap').append($('option-group-list'),$('new-option-group'),$('option-group-form'));
  const isDesserts = category.slug === 'desserts';
  const isSets = category.slug === 'sets' || category.name === 'Наборы';
  $('set-allowed-products').hidden = !isSets;
  if(isSets) await loadSetAllowedProducts();
  $('product-type-list-wrap').hidden = !isDesserts;
  $('product-type-group-wrap').hidden = true;
  $('category-group-wrap').hidden = isDesserts;
  $('new-option-group').hidden = isDesserts;
  if (isDesserts) await loadProductTypes(category.id);
  else await loadOptionGroups(category.id);
  $('option-category-editor').scrollIntoView({behavior:'smooth',block:'start'});
}
function renderOptionCategoryList(){
  const list=$('option-category-list');if(!list)return;list.replaceChildren();
  if(!cachedCategories.length){list.textContent='Категорий пока нет. Сначала добавьте категорию в разделе «Категории».';return;}
  cachedCategories.forEach(category=>{
    const row=document.createElement('article');row.className='item option-category-item';
    const copy=document.createElement('div');copy.className='item-copy';
    const title=document.createElement('b');title.textContent=category.name;
    const meta=document.createElement('small');meta.textContent=category.active?'Настройка характеристик этой категории':'Категория скрыта на сайте';
    copy.append(title,meta);
    const actions=document.createElement('div');actions.className='item-actions';
    const edit=document.createElement('button');edit.type='button';edit.className='primary compact';edit.textContent='Изменить';edit.addEventListener('click',()=>openOptionCategory(category));
    actions.append(edit);row.append(copy,actions);list.append(row);
  });
}
async function loadSetAllowedProducts(){
  const section=$('set-allowed-products');if(!section)return;
  section.hidden=false;
  message('set-allowed-products-message','Загружаем товары…');
  const [{data:products,error:productError},{data:allowed,error:allowedError}]=await Promise.all([
    supabase.from('products').select('id,name,price,category,category_id,active').order('sort_order').order('name'),
    supabase.from('set_builder_allowed_products').select('product_id,active,sort_order')
  ]);
  if(productError||allowedError){
    message('set-allowed-products-message','Не удалось загрузить настройки: '+(productError||allowedError).message+' Если таблица ещё не создана, выполните set-builder-allowed-products.sql в Supabase.');
    return;
  }
  const enabled=new Map((allowed||[]).map(row=>[row.product_id,row]));
  const list=$('set-allowed-products-list');list.replaceChildren();
  const candidates=(products||[]).filter(p=>p.active&&!/^набор/i.test(p.name));
  if(!candidates.length){list.textContent='Нет активных товаров для выбора.';return;}
  candidates.forEach(product=>{
    const row=document.createElement('article');row.className='item';
    const copy=document.createElement('div');copy.className='item-copy';
    const title=document.createElement('b');title.textContent=product.name;
    const meta=document.createElement('small');meta.textContent=Number(product.price||0).toLocaleString('ru-RU')+' ₽ · '+(product.category||'Товар');
    copy.append(title,meta);
    const label=document.createElement('label');label.className='check';label.style.margin='0';
    const check=document.createElement('input');check.type='checkbox';check.checked=enabled.has(product.id);
    const text=document.createElement('span');text.textContent=check.checked?'Разрешён в наборах':'Не добавлять';
    check.addEventListener('change',async()=>{
      check.disabled=true;
      const result=check.checked
        ? await supabase.from('set_builder_allowed_products').upsert({product_id:product.id,active:true,sort_order:enabled.get(product.id)?.sort_order||0},{onConflict:'product_id'})
        : await supabase.from('set_builder_allowed_products').delete().eq('product_id',product.id);
      check.disabled=false;
      if(result.error){check.checked=!check.checked;text.textContent=check.checked?'Разрешён в наборах':'Не добавлять';message('set-allowed-products-message','Не удалось сохранить: '+result.error.message);return;}
      if(check.checked)enabled.set(product.id,{product_id:product.id,active:true});else enabled.delete(product.id);
      text.textContent=check.checked?'Разрешён в наборах':'Не добавлять';
      message('set-allowed-products-message','Настройка сохранена.');
    });
    label.append(check,text);row.append(copy,label);list.append(row);
  });
  message('set-allowed-products-message','Отметьте нужные товары — настройки сохраняются автоматически.');
}
async function loadProductTypes(categoryId){
  const {data,error}=await supabase.from('product_types').select('*').eq('category_id',categoryId).order('sort_order').order('name');
  if(error){message('option-group-message','Не удалось загрузить виды изделий: '+error.message);return;}
  cachedProductTypes=data||[];
  renderProductTypes();
}
function renderProductTypes(){
  const list=$('product-type-list');list.replaceChildren();
  if(!cachedProductTypes.length){const empty=document.createElement('p');empty.className='empty-options';empty.textContent='В этой категории пока нет видов. Добавьте первый.';list.append(empty);return;}
  cachedProductTypes.forEach(type=>{
    const row=document.createElement('article');row.className='item';
    const copy=document.createElement('div');copy.className='item-copy';
    const title=document.createElement('b');title.textContent=type.name;
    const meta=document.createElement('small');meta.textContent=type.active?'Отдельные характеристики и настройки':'Скрыт';copy.append(title,meta);
    const actions=document.createElement('div');actions.className='item-actions';
    const open=document.createElement('button');open.className='primary compact';open.textContent='Характеристики';open.onclick=()=>openProductType(type);
    const rename=document.createElement('button');rename.textContent='Переименовать';rename.onclick=async()=>{const v=await openOptionDialog({title:'Изменить вид изделия',nameLabel:'Название',nameValue:type.name,submitLabel:'Сохранить'});if(!v)return;const {error}=await supabase.from('product_types').update({name:v.name}).eq('id',type.id);if(error)message('option-group-message',error.message);else await loadProductTypes(selectedOptionCategoryId);};
    const toggle=document.createElement('button');toggle.textContent=type.active?'Скрыть':'Показать';toggle.onclick=async()=>{const {error}=await supabase.from('product_types').update({active:!type.active}).eq('id',type.id);if(error)message('option-group-message',error.message);else await loadProductTypes(selectedOptionCategoryId);};
    actions.append(open,rename,toggle);row.append(copy,actions);list.append(row);
  });
}
async function openProductType(type){
  selectedOptionProductTypeId=type.id;
  $('product-type-title').textContent=type.name;
  $('product-type-list-wrap').hidden=true;
  $('product-type-group-wrap').hidden=false;
  $('category-group-wrap').hidden=false;
  $('new-option-group').hidden=false;
  await Promise.all([loadOptionGroups(selectedOptionCategoryId),loadPackSizes()]);
  $('product-type-group-wrap').append($('pack-size-manager'),$('option-group-list'),$('new-option-group'),$('option-group-form'));
}
async function loadPackSizes(){
  if(!selectedOptionProductTypeId)return;
  message('pack-size-message','Загружаем наборы…');
  const {data,error}=await supabase.from('product_type_pack_sizes')
    .select('id,quantity,label,price_delta,active,sort_order')
    .eq('product_type_id',selectedOptionProductTypeId)
    .order('sort_order').order('quantity');
  if(error){message('pack-size-message','Не удалось загрузить наборы: '+error.message);return;}
  cachedPackSizes=data||[];
  renderPackSizes();
  message('pack-size-message','');
}
function resetPackSizeForm(){
  $('pack-size-form').reset();
  $('pack-size-id').value='';
  $('pack-size-price').value='0';
  $('pack-size-form-title').textContent='Добавить набор';
  $('pack-size-form').querySelector('button[type="submit"]').textContent='Добавить набор';
  $('cancel-pack-size').hidden=true;
}
function renderPackSizes(){
  const list=$('pack-size-list');if(!list)return;list.replaceChildren();
  if(!cachedPackSizes.length){const empty=document.createElement('p');empty.className='empty-options';empty.textContent='Наборов пока нет. Добавьте первый ниже.';list.append(empty);return;}
  cachedPackSizes.forEach(pack=>{
    const row=document.createElement('article');row.className='pack-size-row';
    const copy=document.createElement('div');copy.className='item-copy';
    const title=document.createElement('b');title.textContent=pack.label||('Набор '+pack.quantity+' шт.');
    const meta=document.createElement('small');meta.textContent=pack.quantity+' шт. · '+(Number(pack.price_delta)>0?'доплата +'+Number(pack.price_delta).toLocaleString('ru-RU')+' ₽':'без надбавки')+(pack.active?'':' · скрыт');
    copy.append(title,meta);
    const actions=document.createElement('div');actions.className='pack-size-actions';
    const edit=document.createElement('button');edit.type='button';edit.textContent='Изменить';edit.addEventListener('click',()=>{
      $('pack-size-id').value=pack.id;$('pack-size-quantity').value=pack.quantity;
      $('pack-size-label').value=pack.label;$('pack-size-price').value=pack.price_delta;
      $('pack-size-form-title').textContent='Изменить набор';
      $('pack-size-form').querySelector('button[type="submit"]').textContent='Сохранить изменения';
      $('cancel-pack-size').hidden=false;
      $('pack-size-form').scrollIntoView({behavior:'smooth',block:'center'});
    });
    const toggle=document.createElement('button');toggle.type='button';toggle.textContent=pack.active?'Скрыть':'Показать';toggle.addEventListener('click',async()=>{
      const {error}=await supabase.from('product_type_pack_sizes').update({active:!pack.active}).eq('id',pack.id);
      if(error)message('pack-size-message','Не удалось изменить видимость: '+error.message);else await loadPackSizes();
    });
    const del=document.createElement('button');del.type='button';del.className='danger';del.textContent='Удалить';del.addEventListener('click',async()=>{
      if(!confirm('Удалить набор «'+(pack.label||pack.quantity+' шт.')+'»?'))return;
      const {error}=await supabase.from('product_type_pack_sizes').delete().eq('id',pack.id);
      if(error)message('pack-size-message','Не удалось удалить набор: '+error.message);else await loadPackSizes();
    });
    actions.append(edit,toggle,del);row.append(copy,actions);list.append(row);
  });
}
$('cancel-pack-size').addEventListener('click',resetPackSizeForm);
$('pack-size-form').addEventListener('submit',async event=>{
  event.preventDefault();
  if(!selectedOptionProductTypeId){message('pack-size-message','Сначала выберите вид изделия.');return;}
  const quantity=Number($('pack-size-quantity').value);
  const label=$('pack-size-label').value.trim();
  const price_delta=Number($('pack-size-price').value);
  if(!Number.isInteger(quantity)||quantity<1||!label||!Number.isFinite(price_delta)||price_delta<0){
    message('pack-size-message','Проверьте количество, подпись и надбавку.');return;
  }
  const id=$('pack-size-id').value;
  const duplicate=cachedPackSizes.find(pack=>pack.quantity===quantity&&pack.id!==id);
  if(duplicate){message('pack-size-message','Набор с таким количеством уже существует. Измените существующий набор.');return;}
  const payload={product_type_id:selectedOptionProductTypeId,quantity,label,price_delta,active:true,sort_order:id?(cachedPackSizes.find(pack=>pack.id===id)?.sort_order??cachedPackSizes.length):cachedPackSizes.length+1};
  const result=id
    ? await supabase.from('product_type_pack_sizes').update({quantity,label,price_delta}).eq('id',id)
    : await supabase.from('product_type_pack_sizes').insert(payload);
  if(result.error){message('pack-size-message','Не удалось сохранить набор: '+result.error.message);return;}
  resetPackSizeForm();message('pack-size-message','Набор сохранён.');await loadPackSizes();
});
$('new-product-type').addEventListener('click',async()=>{
  const v=await openOptionDialog({title:'Новый вид изделия',nameLabel:'Название вида',submitLabel:'Добавить'});
  if(!v)return;
  const slug=makeSlug(v.name);
  const {error}=await supabase.from('product_types').insert({category_id:selectedOptionCategoryId,name:v.name,slug,sort_order:cachedProductTypes.length+1});
  if(error){message('option-group-message','Не удалось добавить вид: '+error.message);return;}
  await loadProductTypes(selectedOptionCategoryId);
});
$('option-back-types').addEventListener('click',()=>{
  selectedOptionProductTypeId=null;
  $('product-type-group-wrap').hidden=true;
  $('product-type-list-wrap').hidden=false;
  $('category-group-wrap').hidden=true;
  $('new-option-group').hidden=true;
  $('option-group-form').hidden=true;
});
async function loadOptionGroups(categoryId){
  if(!categoryId){cachedOptionGroups=[];return;}
  const relation = selectedOptionProductTypeId ? 'product_type_option_groups' : 'category_option_groups';
  const foreignKey = selectedOptionProductTypeId ? 'product_type_id' : 'category_id';
  const ownerId = selectedOptionProductTypeId || categoryId;
  const {data:links,error:linkError}=await supabase.from(relation)
    .select('group_id,sort_order,required_override').eq(foreignKey,ownerId).order('sort_order');
  if(linkError){message('option-group-message','Не удалось загрузить характеристики: '+linkError.message);return;}
  const ids=(links||[]).map(x=>x.group_id);
  if(!ids.length){cachedOptionGroups=[];renderOptionGroups();return;}
  const {data:groups,error}=await supabase.from('option_groups')
    .select('id,name,description,input_type,required,active,sort_order,option_values(id,name,description,price_delta,active,sort_order)')
    .in('id',ids);
  if(error){message('option-group-message','Не удалось загрузить характеристики: '+error.message);return;}
  const linkOrder=new Map(links.map(link=>[link.group_id,link]));
  cachedOptionGroups=(groups||[]).map(group=>{
    const link=linkOrder.get(group.id);
    return {...group,categorySortOrder:link?.sort_order??0,required:link?.required_override??group.required};
  }).sort((a,b)=>a.categorySortOrder-b.categorySortOrder);
  renderOptionGroups();
}
async function saveOptionGroupOrder(groupIds){
  if(!selectedOptionCategoryId)return false;
  message('option-group-message','Сохраняем порядок…');
  const updates=await Promise.all(groupIds.map((groupId,index)=>
    supabase.from(selectedOptionProductTypeId ? 'product_type_option_groups' : 'category_option_groups').update({sort_order:index+1})
      .eq(selectedOptionProductTypeId ? 'product_type_id' : 'category_id',selectedOptionProductTypeId || selectedOptionCategoryId).eq('group_id',groupId)
  ));
  const failed=updates.find(result=>result.error);
  if(failed){
    message('option-group-message','Не удалось сохранить порядок: '+failed.error.message);
    await loadOptionGroups(selectedOptionCategoryId);
    return false;
  }
  cachedOptionGroups=groupIds.map(id=>cachedOptionGroups.find(group=>group.id===id)).filter(Boolean);
  renderOptionGroups();
  message('option-group-message','Порядок характеристик сохранён.');
  return true;
}
async function moveOptionGroup(groupId,direction){
  const index=cachedOptionGroups.findIndex(group=>group.id===groupId);
  const target=index+direction;
  if(index<0||target<0||target>=cachedOptionGroups.length)return;
  const reordered=[...cachedOptionGroups];
  [reordered[index],reordered[target]]=[reordered[target],reordered[index]];
  cachedOptionGroups=reordered;
  renderOptionGroups();
  await saveOptionGroupOrder(reordered.map(group=>group.id));
}
function enableOptionGroupDragging(list){
  let holdTimer=null,dragCard=null,dragStarted=false,startX=0,startY=0;
  const clearTimer=()=>{if(holdTimer!==null){clearTimeout(holdTimer);holdTimer=null;}};
  const finish=async()=>{
    clearTimer();
    document.removeEventListener('pointermove',onMove);
    document.removeEventListener('pointerup',finish);
    document.removeEventListener('pointercancel',finish);
    if(!dragCard)return;
    dragCard.classList.remove('is-dragging');
    dragCard.style.pointerEvents='';
    const changed=dragStarted;
    dragStarted=false;
    dragCard=null;
    if(changed){
      const ids=[...list.querySelectorAll('.option-group-card')].map(card=>card.dataset.groupId);
      await saveOptionGroupOrder(ids);
    }
  };
  const onMove=event=>{
    if(!dragCard)return;
    if(!dragStarted){
      if(Math.hypot(event.clientX-startX,event.clientY-startY)>14)clearTimer();
      return;
    }
    event.preventDefault();
    const under=document.elementFromPoint(event.clientX,event.clientY)?.closest('.option-group-card');
    if(under&&under!==dragCard&&under.parentElement===list){
      const rect=under.getBoundingClientRect();
      list.insertBefore(dragCard,event.clientY<rect.top+rect.height/2?under:under.nextSibling);
    }
  };
  list.querySelectorAll('.option-group-drag-handle').forEach(handle=>{
    handle.addEventListener('pointerdown',event=>{
      if(event.pointerType==='mouse'&&event.button!==0)return;
      if(dragCard)return;
      dragCard=handle.closest('.option-group-card');
      dragStarted=false;startX=event.clientX;startY=event.clientY;
      clearTimer();
      holdTimer=setTimeout(()=>{
        holdTimer=null;
        if(!dragCard)return;
        dragStarted=true;
        dragCard.classList.add('is-dragging');
        dragCard.style.pointerEvents='none';
      },350);
      document.addEventListener('pointermove',onMove,{passive:false});
      document.addEventListener('pointerup',finish);
      document.addEventListener('pointercancel',finish);
    });
  });
}
function openOptionDialog({title, nameLabel='Название', nameValue='', descriptionLabel='', descriptionValue='', priceValue=null, submitLabel='Сохранить'}) {
  return new Promise(resolve => {
    const overlay=document.createElement('div');overlay.className='admin-dialog-backdrop';
    const dialog=document.createElement('form');dialog.className='admin-dialog';
    const heading=document.createElement('h3');heading.textContent=title;
    const nameWrap=document.createElement('label');nameWrap.className='admin-dialog-field';nameWrap.textContent=nameLabel;
    const nameInput=document.createElement('input');nameInput.type='text';nameInput.value=nameValue;nameInput.maxLength=100;nameInput.required=true;nameWrap.append(nameInput);
    dialog.append(heading,nameWrap);
    let descriptionInput=null,priceInput=null;
    if(descriptionLabel){const wrap=document.createElement('label');wrap.className='admin-dialog-field';wrap.textContent=descriptionLabel;descriptionInput=document.createElement('textarea');descriptionInput.rows=3;descriptionInput.value=descriptionValue;descriptionInput.maxLength=250;wrap.append(descriptionInput);dialog.append(wrap);}
    if(priceValue!==null){const wrap=document.createElement('label');wrap.className='admin-dialog-field';wrap.textContent='Доплата, ₽';priceInput=document.createElement('input');priceInput.type='number';priceInput.min='0';priceInput.step='1';priceInput.value=String(priceValue);priceInput.required=true;wrap.append(priceInput);dialog.append(wrap);}
    const error=document.createElement('p');error.className='admin-dialog-error';error.hidden=true;dialog.append(error);
    const actions=document.createElement('div');actions.className='admin-dialog-actions';
    const cancel=document.createElement('button');cancel.type='button';cancel.className='secondary';cancel.textContent='Отмена';
    const save=document.createElement('button');save.type='submit';save.className='primary';save.textContent=submitLabel;
    actions.append(cancel,save);dialog.append(actions);overlay.append(dialog);document.body.append(overlay);
    const close=value=>{overlay.remove();resolve(value);};
    cancel.addEventListener('click',()=>close(null));overlay.addEventListener('click',event=>{if(event.target===overlay)close(null);});
    dialog.addEventListener('submit',event=>{event.preventDefault();if(priceInput&&(!Number.isFinite(Number(priceInput.value))||Number(priceInput.value)<0)){error.textContent='Укажите корректную доплату (не меньше 0).';error.hidden=false;return;}close({name:nameInput.value.trim(),description:descriptionInput?.value.trim()||'',price:priceInput?Number(priceInput.value):0});});
    nameInput.focus();
  });
}
function renderOptionGroups(){
  const list=$('option-group-list');if(!list)return;list.replaceChildren();
  if(!cachedOptionGroups.length){
    const empty=document.createElement('div');empty.className='empty-options';
    empty.textContent='В этой категории пока нет характеристик. Нажмите «+ Добавить характеристику», чтобы создать первую.';
    list.append(empty);return;
  }
  cachedOptionGroups.forEach(group=>{
    const card=document.createElement('article');card.className='option-group-card';card.dataset.groupId=group.id;
    const head=document.createElement('div');head.className='option-group-card-head';
    const copy=document.createElement('div');copy.className='item-copy';
    const title=document.createElement('b');title.textContent=group.name;
    const typeNames={single:'Один вариант',multiple:'Можно выбрать несколько',text:'Свободный текст',number:'Число',flavor_quantity:'Количество каждого вкуса'};
    const meta=document.createElement('small');meta.textContent=typeNames[group.input_type]+' · '+(group.required?'Обязательно':'Необязательно')+(group.active?'':' · Скрыта');
    copy.append(title,meta);
    const actions=document.createElement('div');actions.className='option-group-actions';
    const drag=document.createElement('button');drag.type='button';drag.className='option-group-drag-handle';drag.textContent='⠿';drag.title='Зажмите и перетащите для изменения порядка';drag.setAttribute('aria-label','Перетащить характеристику');
    const up=document.createElement('button');up.type='button';up.className='option-group-move';up.textContent='↑';up.title='Переместить выше';up.disabled=cachedOptionGroups.indexOf(group)===0;up.addEventListener('click',()=>moveOptionGroup(group.id,-1));
    const down=document.createElement('button');down.type='button';down.className='option-group-move';down.textContent='↓';down.title='Переместить ниже';down.disabled=cachedOptionGroups.indexOf(group)===cachedOptionGroups.length-1;down.addEventListener('click',()=>moveOptionGroup(group.id,1));
    const edit=document.createElement('button');edit.type='button';edit.textContent='Изменить';edit.addEventListener('click',async()=>{
      const values=await openOptionDialog({title:'Изменить характеристику',nameLabel:'Название характеристики',nameValue:group.name,descriptionLabel:'Подсказка для покупателя',descriptionValue:group.description||'',submitLabel:'Сохранить изменения'});if(!values)return;
      const {error}=await supabase.from('option_groups').update({name:values.name,description:values.description}).eq('id',group.id);
      if(error)message('option-group-message','Не удалось изменить характеристику: '+error.message);else await loadOptionGroups(selectedOptionCategoryId);
    });
    const toggle=document.createElement('button');toggle.type='button';toggle.textContent=group.active?'Скрыть':'Показать';toggle.addEventListener('click',async()=>{
      const {error}=await supabase.from('option_groups').update({active:!group.active}).eq('id',group.id);
      if(error)message('option-group-message','Не удалось изменить характеристику: '+error.message);else await loadOptionGroups(selectedOptionCategoryId);
    });
    const del=document.createElement('button');del.type='button';del.className='danger';del.textContent='Удалить';del.addEventListener('click',async()=>{
      if(!confirm('Удалить характеристику «'+group.name+'» вместе со всеми её вариантами?'))return;
      const {error}=await supabase.from('option_groups').delete().eq('id',group.id);
      if(error)message('option-group-message','Не удалось удалить характеристику: '+error.message);else await loadOptionGroups(selectedOptionCategoryId);
    });
    actions.append(drag,up,down,edit,toggle,del);head.append(copy,actions);card.append(head);
    if(['single','multiple','flavor_quantity'].includes(group.input_type)){
      const values=document.createElement('div');values.className='option-value-list';
      (group.option_values||[]).sort((a,b)=>a.sort_order-b.sort_order).forEach(value=>{
        const line=document.createElement('div');line.className='option-value-row';
        const label=document.createElement('span');label.className='option-value-name';label.textContent=value.name+(Number(value.price_delta)?' (+'+Number(value.price_delta).toLocaleString('ru-RU')+' ₽)':'')+(value.active?'':' · скрыт');
        const editValue=document.createElement('button');editValue.type='button';editValue.textContent='Изменить';editValue.addEventListener('click',async()=>{
          const values=await openOptionDialog({title:'Изменить вариант',nameLabel:'Название варианта',nameValue:value.name,descriptionLabel:'Описание (необязательно)',descriptionValue:value.description||'',priceValue:value.price_delta||0,submitLabel:'Сохранить изменения'});if(!values)return;
          const {error}=await supabase.from('option_values').update({name:values.name,description:values.description,price_delta:values.price}).eq('id',value.id);
          if(error)message('option-group-message','Не удалось изменить вариант: '+error.message);else await loadOptionGroups(selectedOptionCategoryId);
        });
        const toggleValue=document.createElement('button');toggleValue.type='button';toggleValue.textContent=value.active?'Скрыть':'Показать';toggleValue.addEventListener('click',async()=>{
          const {error}=await supabase.from('option_values').update({active:!value.active}).eq('id',value.id);
          if(error)message('option-group-message','Не удалось изменить вариант: '+error.message);else await loadOptionGroups(selectedOptionCategoryId);
        });
        const deleteValue=document.createElement('button');deleteValue.type='button';deleteValue.className='danger';deleteValue.textContent='Удалить';deleteValue.addEventListener('click',async()=>{
          if(!confirm('Удалить вариант «'+value.name+'»?'))return;
          const {error}=await supabase.from('option_values').delete().eq('id',value.id);
          if(error)message('option-group-message','Не удалось удалить вариант: '+error.message);else await loadOptionGroups(selectedOptionCategoryId);
        });
        line.append(label,editValue,toggleValue,deleteValue);values.append(line);
      });
      const addValue=document.createElement('button');addValue.type='button';addValue.className='secondary compact option-add-value';addValue.textContent='+ Добавить вариант';
      addValue.addEventListener('click',async()=>{
        const values=await openOptionDialog({title:'Добавить вариант',nameLabel:'Название варианта',descriptionLabel:'Описание (необязательно)',descriptionValue:'',priceValue:0,submitLabel:'Добавить вариант'});if(!values)return;
        const {error}=await supabase.from('option_values').insert({group_id:group.id,name:values.name,description:values.description,price_delta:values.price,sort_order:(group.option_values||[]).length});
        if(error)message('option-group-message','Не удалось добавить вариант: '+error.message);else await loadOptionGroups(selectedOptionCategoryId);
      });
      card.append(values,addValue);
    }else{
      const note=document.createElement('p');note.className='muted option-type-note';note.textContent=group.input_type==='text'?'Покупатель сможет ввести свой текст.':'Покупатель сможет указать число.';card.append(note);
    }
    list.append(card);
  });
  enableOptionGroupDragging(list);
}
$('new-option-group').addEventListener('click',()=>{
  $('option-group-form').hidden=false;
  $('option-group-form').scrollIntoView({behavior:'smooth',block:'center'});
  $('option-group-name').focus();
});
$('cancel-option-group').addEventListener('click',()=>{$('option-group-form').reset();$('option-group-form').hidden=true;message('option-group-message','');});
$('option-back-categories').addEventListener('click',showOptionCategoryList);
$('option-group-form').addEventListener('submit',async event=>{
  event.preventDefault();
  if(!selectedOptionCategoryId){message('option-group-message','Сначала выберите категорию.');return;}
  const item={name:$('option-group-name').value.trim(),description:$('option-group-description').value.trim(),input_type:$('option-group-type').value,required:$('option-group-required').checked,sort_order:cachedOptionGroups.length};
  const {data,error}=await supabase.from('option_groups').insert(item).select('id').single();
  if(error){message('option-group-message','Не удалось создать характеристику: '+error.message);return;}
  const linkTable = selectedOptionProductTypeId ? 'product_type_option_groups' : 'category_option_groups';
  const linkData = selectedOptionProductTypeId ? {product_type_id:selectedOptionProductTypeId,group_id:data.id,sort_order:cachedOptionGroups.length+1} : {category_id:selectedOptionCategoryId,group_id:data.id,sort_order:cachedOptionGroups.length+1};
  const {error:linkError}=await supabase.from(linkTable).insert(linkData);
  if(linkError){await supabase.from('option_groups').delete().eq('id',data.id);message('option-group-message','Не удалось привязать характеристику к категории: '+linkError.message);return;}
  $('option-group-form').reset();$('option-group-form').hidden=true;
  message('option-group-message','Характеристика добавлена. Теперь добавьте её варианты.');
  await loadOptionGroups(selectedOptionCategoryId);
});
// Запускаем Supabase только после регистрации всех обработчиков форм.
// Иначе медленная проверка сохранённой сессии может оставить формы без submit-handler,
// из-за чего браузер отправит форму обычным способом и перезагрузит страницу.
async function initializeAdmin() {
  if (!configured) {
    showLogin('Панель подготовлена. Для включения доступа сначала подключите проект Supabase по инструкции в README.');
    $('login-form').querySelector('button').disabled = true;
    return;
  }
  try {
    supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
    });
    supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) void verifyAdmin(session.user);
      else showLogin();
    });
    await checkSession();
  } catch (error) {
    console.error('Step Cakes admin initialization:', error);
    showLogin('Не удалось проверить вход. Обновите страницу и попробуйте ещё раз.');
  }
}
void initializeAdmin();

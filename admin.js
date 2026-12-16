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

if (!configured) {
  showLogin('Панель подготовлена. Для включения доступа сначала подключите проект Supabase по инструкции в README.');
  $('login-form').querySelector('button').disabled = true;
} else {
  supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
  await checkSession();
  supabase.auth.onAuthStateChange((_event, session) => {
    if (session?.user) void verifyAdmin(session.user);
    else showLogin();
  });
}

async function verifyAdmin(user) {
  const { data, error } = await supabase.from('admin_users').select('id').eq('id', user.id).maybeSingle();
  if (error || !data) {
    await supabase.auth.signOut();
    showLogin('У этого аккаунта нет прав администратора.');
    return false;
  }
  showDashboard(user);
  await Promise.all([loadProducts(), loadSlides()]);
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

document.querySelectorAll('.tab').forEach(button => button.addEventListener('click', () => {
  document.querySelectorAll('.tab').forEach(tab => tab.classList.toggle('active', tab === button));
  $('products-panel').hidden = button.dataset.tab !== 'products';
  $('slides-panel').hidden = button.dataset.tab !== 'slides';
}));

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
async function editProduct(product) {
  $('product-form').hidden = false; $('product-form-title').textContent = 'Редактировать товар';
  $('product-id').value = product.id; $('product-name').value = product.name; $('product-price').value = product.price;
  $('product-category').value = product.category; $('product-order').value = product.sort_order || 0;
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
function resetProductForm() { clearNewProductImagePreviews(); $('product-form').reset(); $('product-id').value = ''; $('product-active').checked = true; $('product-image-list').replaceChildren(); $('new-product-image-preview').textContent = 'Новые фотографии появятся здесь до сохранения.'; $('product-form').hidden = true; message('product-message',''); }
$('new-product').addEventListener('click', () => { resetProductForm(); $('product-form').hidden = false; $('product-form-title').textContent = 'Новый товар'; $('product-form').scrollIntoView({behavior:'smooth',block:'center'}); });
$('cancel-product').addEventListener('click', resetProductForm);
$('product-form').addEventListener('submit', async event => {
  event.preventDefault();
  const id = $('product-id').value;
  const item = { name:$('product-name').value.trim(), price:Number($('product-price').value), category:$('product-category').value, sort_order:Number($('product-order').value)||0, description:$('product-description').value.trim(), active:$('product-active').checked };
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

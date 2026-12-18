(function(){
  const loader=document.getElementById('site-preloader');
  if(!loader)return;

  let pageLoaded=document.readyState==='complete';
  // На главной странице ждём не только загрузку документа, но и первую
  // реальную фотографию праздничного слайдера.
  let seasonalReady=!document.querySelector('.seasonal-track');
  let hidden=false;

  function hideLoader(){
    if(hidden || !pageLoaded || !seasonalReady)return;
    hidden=true;
    loader.classList.add('is-hidden');
    window.setTimeout(()=>loader.remove(),500);
  }

  if(!pageLoaded) window.addEventListener('load',()=>{
    pageLoaded=true;
    hideLoader();
  },{once:true});

  if(!seasonalReady) window.addEventListener('stepcakes:seasonal-ready',()=>{
    seasonalReady=true;
    hideLoader();
  },{once:true});

  hideLoader();
  // Защита: не оставляем экран загрузки навсегда при проблемах сети.
  window.setTimeout(()=>{
    pageLoaded=true;
    seasonalReady=true;
    hideLoader();
  },12000);
})();
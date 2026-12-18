(function(){
  const loader=document.getElementById('site-preloader');
  if(!loader)return;
  let hidden=false;
  function hideLoader(){
    if(hidden)return;
    hidden=true;
    loader.classList.add('is-hidden');
    window.setTimeout(()=>loader.remove(),500);
  }
  if(document.readyState==='complete') hideLoader();
  else window.addEventListener('load',hideLoader,{once:true});
  // Safety fallback: never leave the page covered if a resource hangs.
  window.setTimeout(hideLoader,10000);
})();

// Layout behavior that CSS alone cannot do (#450). Consolidated from context-feedback-pass-3.js
// (syncHelpCard: the fixed "Need help?" card tracks the sidebar's measured width) and
// context-final-mobile.js (mobile help footer, mobile subnav pinning, and clearing the
// state-final-mobile-pending class that index.html's inline guard uses to hide the shell
// until the first render; the class keeps its old name so that guard did not have to change).
(() => {
  function syncHelpCard(){
    if(window.matchMedia('(max-width:760px)').matches) return;
    const sidebar=document.querySelector('.app-sidebar');
    const card=sidebar?.querySelector(':scope > .demo-help-button.state-help-card');
    if(!sidebar||!card) return;
    const rect=sidebar.getBoundingClientRect();
    const inset=18;
    card.style.left=`${Math.round(rect.left+inset)}px`;
    card.style.width=`${Math.max(0,Math.round(rect.width-inset*2))}px`;
  }

  function ensureMobileHelp(){
    const root=document.getElementById('viewRoot');
    const page=root?.querySelector('.page,.overview');
    if(!page)return;
    root.querySelectorAll('.state-mobile-help').forEach(el=>{if(el.parentElement!==page)el.remove();});
    if(page.querySelector('.state-mobile-help'))return;
    const help=document.createElement('footer');
    help.className='state-mobile-help';
    help.innerHTML='<button type="button" data-action="show-demo-help">Need help? How State works →</button>';
    page.appendChild(help);
  }

  function reveal(){
    // classList.remove rewrites the class attribute even when the class is absent, which
    // re-triggered every layer's observer each frame (#450).
    if(document.documentElement.classList.contains('state-final-mobile-pending')) document.documentElement.classList.remove('state-final-mobile-pending');
    if(window.__stateFinalMobileTimer){clearTimeout(window.__stateFinalMobileTimer);delete window.__stateFinalMobileTimer;}
  }

  // CSS position:sticky does not take effect for this element in this
  // layout (verified: even inline !important sticky + resetting every
  // overflow/transform/contain/filter property up the ancestor chain has
  // no effect, while position:fixed on the same element works normally).
  // This polyfills the same natural-until-scrolled-past behavior with a
  // sentinel + scroll listener instead of relying on sticky.
  let subnavSentinel=null;
  function syncSubnavSentinel(){
    const nav=document.getElementById('mobileProjectSubnav');
    if(!nav){subnavSentinel=null;return;}
    if(!subnavSentinel||subnavSentinel.nextElementSibling!==nav||subnavSentinel.parentElement!==nav.parentElement){
      subnavSentinel=nav.previousElementSibling&&nav.previousElementSibling.classList?.contains('mobile-subnav-sentinel')
        ? nav.previousElementSibling
        : document.createElement('div');
      subnavSentinel.className='mobile-subnav-sentinel';
      subnavSentinel.style.cssText='height:0;margin:0;padding:0;pointer-events:none';
      if(subnavSentinel.nextElementSibling!==nav) nav.parentElement.insertBefore(subnavSentinel,nav);
    }
    updateSubnavPin();
  }
  function updateSubnavPin(){
    const nav=document.getElementById('mobileProjectSubnav');
    if(!nav||!subnavSentinel)return;
    if(nav.hidden||window.matchMedia('(max-width:760px)').matches===false){
      if(nav.classList.contains('is-pinned')){nav.classList.remove('is-pinned');subnavSentinel.style.height='0';}
      return;
    }
    const shouldPin=subnavSentinel.getBoundingClientRect().top<=0;
    if(shouldPin&&!nav.classList.contains('is-pinned')){
      subnavSentinel.style.height=nav.offsetHeight+'px';
      nav.classList.add('is-pinned');
    }else if(!shouldPin&&nav.classList.contains('is-pinned')){
      nav.classList.remove('is-pinned');
      subnavSentinel.style.height='0';
    }
  }
  // Listen on document with capture:true, not just window: on some mobile
  // browsers (notably iOS Safari) the box that actually scrolls -- and so
  // the element the 'scroll' event fires on -- ends up being <body>, not
  // the window/document, once body has any non-'visible' overflow-x/-y
  // (this codebase sets html,body{overflow-x:hidden} for mobile, which
  // browsers then coerce the other axis to 'auto' on, making body its own
  // scroll container). A window-only listener silently never fires there.
  // capture:true on document catches the event during capture regardless
  // of which element it targets.
  // #612 (Paige, Nov 8): the phone tab strips fade at the right edge while more tabs are off-screen there, instead of
  // a "›" block that covered the edge tab's label. The fade is CSS (index.html); this only says whether it applies.
  function syncStripFades(){
    document.querySelectorAll('.mobile-primary-nav,.mobile-subnav').forEach(nav=>{
      // V3.1 (#729): the primary strip no longer scrolls (three tabs plus More), so it never fades.
      const more=getComputedStyle(nav).overflowX!=='visible'&&nav.scrollWidth-nav.clientWidth-nav.scrollLeft>1;
      if(nav.classList.contains('has-more-right')!==more)nav.classList.toggle('has-more-right',more);
    });
  }
  const onScroll=()=>{if(subnavSentinel)updateSubnavPin();syncStripFades();};
  document.addEventListener('scroll',onScroll,{passive:true,capture:true});
  window.addEventListener('scroll',onScroll,{passive:true});
  window.addEventListener('resize',onScroll,{passive:true});

  // V3.1 phone nav (#729, DEC-035): a "More" menu holds Notes, History and Settings. Choosing one navigates through the
  // app's own [data-view] handler; the menu closes on choice, outside click or Escape and returns focus to "More".
  function setMoreOpen(open,{focusToggle=false}={}){
    const toggle=document.querySelector('.mobile-more-toggle'), menu=document.getElementById('mobileMoreMenu');
    if(!toggle||!menu)return;
    menu.hidden=!open; toggle.setAttribute('aria-expanded',open?'true':'false');
    if(open)menu.querySelector('[data-view]')?.focus();
    else if(focusToggle)toggle.focus();
  }
  // #749: the skip link moves focus to the view's heading without touching the hash (the hash is the view route).
  document.addEventListener('click',e=>{
    if(!e.target.closest?.('[data-action="skip-to-content"]'))return;
    e.preventDefault();
    const target=document.querySelector('#viewRoot h1')||document.getElementById('viewRoot');
    if(!target)return;
    target.setAttribute('tabindex','-1'); target.focus({preventScroll:true}); target.scrollIntoView({block:'start'});
  });
  document.addEventListener('click',e=>{
    const toggle=e.target.closest?.('.mobile-more-toggle');
    if(toggle){setMoreOpen(toggle.getAttribute('aria-expanded')!=='true');return;}
    if(e.target.closest?.('#mobileMoreMenu [data-view]')){setMoreOpen(false);return;}
    if(!e.target.closest?.('.mobile-more'))setMoreOpen(false);
  });
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&document.getElementById('mobileMoreMenu')?.hidden===false){e.stopPropagation();setMoreOpen(false,{focusToggle:true});}
  },true);

  function run(){syncHelpCard();ensureMobileHelp();syncSubnavSentinel();syncStripFades();reveal();}
  let queued=false;
  const schedule=()=>{
    if(queued)return;
    queued=true;
    requestAnimationFrame(()=>{
      queued=false;
      syncHelpCard();
      ensureMobileHelp();
      syncSubnavSentinel();
      syncStripFades();
      reveal();
    });
  };
  // Each drawn view (the mobile help footer lives inside it; the subnav shows only on Current State) and each resize.
  // This replaced a MutationObserver over the whole document (Nov 5 cleanup, step 4).
  document.addEventListener('state:view-rendered',schedule);
  window.addEventListener('resize',schedule,{passive:true});
  const sidebar=document.querySelector('.app-sidebar');
  if(sidebar&&typeof ResizeObserver==='function')new ResizeObserver(syncHelpCard).observe(sidebar);
  window.addEventListener('resize',syncHelpCard,{passive:true});
  window.addEventListener('scroll',syncHelpCard,{passive:true});
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',run,{once:true});else run();
})();
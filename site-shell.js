(function(){const h=location.hostname;if(h==='ai-learning-rouge.vercel.app'||h==='authenticignorance.site'||h==='www.authenticignorance.site'){location.replace('https://www.contextswitch.tech'+location.pathname+location.search+location.hash);}})();

/* Shared behavior for the portfolio's standalone pages (every page except index.html,
   which carries its own script). Trimmed in #451: this file was a copy of the State app's
   shell (now implementation-context-prototype/state-shell.js) and most of it targeted
   elements portfolio pages do not have: the Ask drawer, Slack settings, the Notes toolbar,
   index.html's home/portfolio/learn sections (index.html never loaded this file), and a
   theme toggle that no longer exists. The final-freeze-polish.css it injected is gone too: none of its
   rules matched any page that loaded it. */
(()=>{
  /* Traffic analytics moved to site-analytics.js (Umami; docs/product/SITE_ANALYTICS.md), which every page loads. */

  /* The portfolio is light-only (#428); clear a dark class left by an older saved theme. */
  document.body.classList.remove('v88-dark');

  /* Mobile page picker. */
  const mobile=document.getElementById('v922MobileNav');
  /* The résumé is a PDF: open it in a new tab and put the picker back on the current page, so the page stays. */
  if(mobile){
    const current=(mobile.querySelector('option[selected]')||mobile.options[0]).value;
    /* These pages preselect their parent section (Applied Work or Library), which is a different page:
       tell the styled picker (site-mobile-nav.js) that choosing the preselected entry still navigates. */
    mobile.dataset.reselect='true';
    mobile.addEventListener('change',()=>{
      if(/\.pdf$/i.test(mobile.value)){ window.open(mobile.value,'_blank','noopener'); mobile.value=current; return; }
      location.href=mobile.value;
    });
  }
})();

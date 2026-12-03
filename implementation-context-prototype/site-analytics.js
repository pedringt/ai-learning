/* Site traffic analytics (Umami Cloud, free Hobby plan), shared by the portfolio and the State app.
   docs/product/SITE_ANALYTICS.md is the reference: what is collected, what never is, and the events.

   The same file is served twice: /site-analytics.js on www.contextswitch.tech and
   implementation-context-prototype/site-analytics.js on state.contextswitch.tech (the State Vercel project
   serves only that folder). state-site-analytics-tests.js fails if the two copies differ.

   Nothing is loaded or sent when any of these is true:
   - the page is not on a production host (staging, previews, localhost and file:// never count);
   - the browser sends Global Privacy Control or Do Not Track;
   - this browser opted out with ?nostats (or the older ?owner=true). ?stats (or ?owner=false) undoes it.
     The flag is per site: open each of www.contextswitch.tech and state.contextswitch.tech once.
   Events carry no typed text and no page content: event names and short fixed tokens only. */
(function(){
  'use strict';
  var WEBSITE_ID='238c100f-0a08-472c-9eb3-22acc2c795fa';
  var SCRIPT_SRC='https://cloud.umami.is/script.js';
  // One Umami website (the Hobby plan allows one); the tag tells the portfolio and State apart.
  var HOSTS={'www.contextswitch.tech':'portfolio','contextswitch.tech':'portfolio','state.contextswitch.tech':'state'};
  // paigeOwnerMode is the existing opt-out flag; State's first-party usage collector honours it too.
  var OPT_OUT_KEY='paigeOwnerMode';
  // Query parameters kept on page URLs. Everything else (and the #hash) is dropped before sending.
  var KEPT_PARAMS=['utm_source','utm_medium','utm_campaign','ref'];
  var CONTACT_HOSTS={'www.linkedin.com':'linkedin','linkedin.com':'linkedin','github.com':'github'};

  function optOutFromUrl(win){
    try{
      var params=new URLSearchParams(win.location.search);
      var off=params.has('nostats')||params.get('owner')==='true';
      var on=params.has('stats')||params.get('owner')==='false';
      if(off) win.localStorage.setItem(OPT_OUT_KEY,'true');
      else if(on) win.localStorage.removeItem(OPT_OUT_KEY);
      if(off||on){
        ['nostats','stats','owner'].forEach(function(k){params.delete(k);});
        var query=params.toString();
        win.history.replaceState(win.history.state,'',win.location.pathname+(query?'?'+query:'')+win.location.hash);
      }
    }catch(_){}
  }

  function blockReason(win){
    var tag=HOSTS[String(win.location.hostname||'').toLowerCase()];
    if(!tag) return 'host';
    var nav=win.navigator||{};
    if(nav.globalPrivacyControl===true) return 'gpc';
    if(nav.doNotTrack==='1'||win.doNotTrack==='1'||nav.msDoNotTrack==='1') return 'dnt';
    try{ if(win.localStorage.getItem(OPT_OUT_KEY)==='true') return 'opt-out'; }catch(_){}
    return null;
  }

  function trimUrl(raw,base){
    try{
      var url=new URL(raw,base);
      var kept=new URLSearchParams();
      KEPT_PARAMS.forEach(function(k){
        var v=url.searchParams.get(k);
        if(v) kept.set(k,v.toLowerCase().replace(/[^a-z0-9._-]/g,'').slice(0,40));
      });
      var query=kept.toString();
      return url.origin+url.pathname+(query?'?'+query:'');
    }catch(_){ return raw; }
  }

  // Umami calls this before every send: page URLs lose all but KEPT_PARAMS and the hash,
  // and the referrer is cut to its origin.
  function beforeSend(type,payload){
    if(!payload||typeof payload!=='object') return payload;
    var base=(typeof location!=='undefined'&&location.href)||undefined;
    if(payload.url) payload.url=trimUrl(payload.url,base);
    if(payload.referrer){
      try{ payload.referrer=new URL(payload.referrer).origin; }catch(_){ payload.referrer=''; }
    }
    return payload;
  }

  // Which tracked event (if any) a click on this link is. Returns [name, data] or null.
  function linkEvent(href,pageHost){
    var url;
    try{ url=new URL(href,'https://'+pageHost+'/'); }catch(_){ return null; }
    if(url.protocol==='mailto:') return ['contact_click',{type:'email'}];
    if(/\/resume\.pdf$/i.test(url.pathname)&&url.hostname===pageHost) return ['contact_click',{type:'resume'}];
    if(url.protocol!=='http:'&&url.protocol!=='https:') return null;
    var host=url.hostname.toLowerCase();
    if(host===pageHost) return null;
    if(host==='state.contextswitch.tech') return ['state_demo_click',null];
    if(CONTACT_HOSTS[host]&&!(host==='github.com'&&/\/(blob|tree)\//.test(url.pathname))) return ['contact_click',{type:CONTACT_HOSTS[host]}];
    if(HOSTS[host]) return null;
    return ['outbound_click',{host:host.replace(/^www\./,'').slice(0,60)}];
  }

  function start(win,doc){
    optOutFromUrl(win);
    if(blockReason(win)) return false;
    var tag=HOSTS[win.location.hostname.toLowerCase()];
    win.__siteAnalyticsBeforeSend=beforeSend;
    var s=doc.createElement('script');
    s.defer=true;
    s.src=SCRIPT_SRC;
    s.setAttribute('data-website-id',WEBSITE_ID);
    s.setAttribute('data-domains','www.contextswitch.tech,contextswitch.tech,state.contextswitch.tech');
    s.setAttribute('data-tag',tag);
    s.setAttribute('data-exclude-hash','true');
    s.setAttribute('data-do-not-track','true');
    s.setAttribute('data-before-send','__siteAnalyticsBeforeSend');
    doc.head.appendChild(s);

    // Events before the tracker has loaded wait here (at most 50) and go out in order once it has.
    var queue=[];
    function ready(){ return !!(win.umami&&typeof win.umami.track==='function'); }
    function flush(){
      while(queue.length&&ready()){ var q=queue.shift(); win.umami.track(q[0],q[1]||undefined); }
    }
    function track(name,data){
      if(queue.length<50) queue.push([name,data]);
      flush();
    }
    s.addEventListener('load',flush);
    win.siteTrack=track;

    // State keeps its own first-party usage events (context-analytics.js); Umami adds only page views there.
    if(tag!=='portfolio') return true;

    doc.addEventListener('click',function(e){
      var a=e.target&&e.target.closest&&e.target.closest('a[href]');
      if(!a) return;
      var ev=linkEvent(a.getAttribute('href'),win.location.hostname.toLowerCase());
      if(ev) track(ev[0],ev[1]);
    },true);

    win.addEventListener('beforeprint',function(){ track('print',null); });

    // Read depth: 25/50/75/100% of the page, each sent once per page view.
    var sent={};
    var scheduled=false;
    function measure(){
      scheduled=false;
      var el=doc.documentElement;
      var max=el.scrollHeight-win.innerHeight;
      var pct=max<=0?100:Math.round((win.scrollY||el.scrollTop)/max*100);
      [25,50,75,100].forEach(function(d){
        if(pct>=d&&!sent[d]){ sent[d]=true; track('read_depth',{depth:d}); }
      });
    }
    win.addEventListener('scroll',function(){
      if(!scheduled){ scheduled=true; (win.requestAnimationFrame||setTimeout)(measure); }
    },{passive:true});
    return true;
  }

  if(typeof module!=='undefined'&&module.exports){
    module.exports={start:start,blockReason:blockReason,optOutFromUrl:optOutFromUrl,beforeSend:beforeSend,trimUrl:trimUrl,linkEvent:linkEvent,HOSTS:HOSTS,WEBSITE_ID:WEBSITE_ID};
  }else{
    start(window,document);
  }
})();

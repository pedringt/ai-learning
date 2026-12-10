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
  // Second sink (Site Insights, Dec 10): Paige's own collector, a Cloudflare Worker. Empty means OFF: nothing is sent there.
  // Set it to the production collector's /collect URL only once that Worker exists and Paige has said go.
  // Portfolio pages only (State keeps its own usage events). Same opt-outs, same trimming, one short token per event.
  var COLLECTOR_URL='';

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

  // ---- Site Insights sink -------------------------------------------------------------------------------------
  // One short token from an event's data object: {depth:50} -> '50', {type:'email'} -> 'email'. Never free text.
  function propToken(data){
    if(!data||typeof data!=='object') return '';
    var k=Object.keys(data)[0];
    if(k===undefined) return '';
    var raw=String(data[k]).toLowerCase();
    if(/@|:\/\/|^www\./.test(raw)) return '';
    return raw.replace(/[^a-z0-9_.:-]/g,'_').slice(0,40);
  }

  function sinkPayload(win,type,name,data){
    var page=trimUrl(win.location.href,win.location.href),url;
    try{ url=new URL(page); }catch(_){ return null; }
    var p={type:type,path:url.pathname};
    ['utm_source','utm_medium','utm_campaign','ref'].forEach(function(k){ var v=url.searchParams.get(k); if(v) p[k]=v; });
    if(type==='pageview'){
      var ref=''; try{ ref=win.document&&win.document.referrer?new URL(win.document.referrer).origin:''; }catch(_){}
      if(ref) p.referrer=ref;
      if(win.screen&&win.screen.width&&win.screen.height) p.screen=Math.round(win.screen.width)+'x'+Math.round(win.screen.height);
      var nav=win.navigator||{}; if(nav.language) p.lang=String(nav.language).slice(0,12);
    }else{
      p.name=name;
      var t=propToken(data); if(t) p.prop=t;
    }
    return p;
  }

  // Fire and forget. sendBeacon first (survives the page closing), then a keepalive fetch. Failure is silent by design.
  function makeSink(win,url){
    if(!url) return function(){};
    return function(type,name,data){
      try{
        var p=sinkPayload(win,type,name,data); if(!p) return;
        var body=JSON.stringify(p),nav=win.navigator||{};
        if(typeof nav.sendBeacon==='function'&&nav.sendBeacon(url,body)) return;
        if(typeof win.fetch==='function') win.fetch(url,{method:'POST',body:body,keepalive:true,mode:'cors',credentials:'omit',headers:{'content-type':'text/plain'}}).catch(function(){});
      }catch(_){}
    };
  }

  // A scrubbed, once-per-kind error signal for the sink only (never sent to Umami). 'typeerror:town.js:812' at most.
  function errorToken(name,file,line){
    var n=String(name||'error').toLowerCase().replace(/[^a-z0-9]/g,'').slice(0,20)||'error';
    var f=String(file||'').split('?')[0].split('#')[0].split('/').pop().toLowerCase().replace(/[^a-z0-9._-]/g,'').slice(0,14);
    var l=parseInt(line,10); l=isFinite(l)&&l>0?String(l):'';
    return [n,f,l].filter(Boolean).join(':').slice(0,40);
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
    var sink=makeSink(win,tag==='portfolio'?COLLECTOR_URL:'');
    function track(name,data){
      if(queue.length<50) queue.push([name,data]);
      flush();
      sink('event',name,data);
    }
    s.addEventListener('load',flush);
    win.siteTrack=track;

    // State keeps its own first-party usage events (context-analytics.js); Umami adds only page views there.
    if(tag!=='portfolio') return true;

    sink('pageview');

    // Errors go to the Site Insights sink only: at most 5 distinct ones per page view, no message text, no URLs.
    var seenErr={},nErr=0;
    function reportError(name,file,line){
      var t=errorToken(name,file,line);
      if(!t||seenErr[t]||nErr>=5) return;
      seenErr[t]=true; nErr++;
      sink('event','client_error',{kind:t});
    }
    win.addEventListener('error',function(e){ reportError(e&&e.error&&e.error.name,e&&e.filename,e&&e.lineno); });
    win.addEventListener('unhandledrejection',function(e){ reportError('rejection','',0); });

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
    module.exports={start:start,blockReason:blockReason,optOutFromUrl:optOutFromUrl,beforeSend:beforeSend,trimUrl:trimUrl,linkEvent:linkEvent,HOSTS:HOSTS,WEBSITE_ID:WEBSITE_ID,propToken:propToken,sinkPayload:sinkPayload,makeSink:makeSink,errorToken:errorToken};
  }else{
    start(window,document);
  }
})();

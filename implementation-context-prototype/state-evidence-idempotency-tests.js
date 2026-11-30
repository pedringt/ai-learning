// #731 / DEC-036: Add Evidence resubmits are duplicate-safe, and a 503 without an evidence_id never shows its raw
// detail. Runs context-evidence-resilience.js in a VM with a fake fetch; no network, no model.
const fs=require('fs'),path=require('path'),vm=require('vm');
const src=fs.readFileSync(path.join(__dirname,'context-evidence-resilience.js'),'utf8');
const appSrc=fs.readFileSync(path.join(__dirname,'context-app.js'),'utf8');
let pass=0,fail=0;
function check(name,ok,detail=''){if(ok){pass++;console.log('ok',name);}else{fail++;console.error('FAIL',name,detail);}}

class FakeFormData{constructor(){this.fields=[];}append(k,v){this.fields.push([k,v]);}get(k){const f=this.fields.find(x=>x[0]===k);return f?f[1]:null;}}

function load({responses,storage,baseline=false,uuid=true}){
  const calls=[];
  let uuidCount=0;
  const store=storage||{};
  const window={
    STATE_API:{base:'http://api.test',guardProjectWrite(){},noteProjectUnavailable(){return false;}},
    crypto:uuid?{randomUUID:()=>`uuid-${++uuidCount}`}:undefined,
    sessionStorage:{getItem:k=>(k in store?store[k]:null),setItem:(k,v)=>{store[k]=String(v);}},
  };
  const document={
    getElementById:id=>id==='projectSwitcher'?{dataset:{projectId:'northstar'}}:null,
    body:{classList:{contains:c=>baseline&&c==='state-baseline-active'}},
    dispatchEvent(){},
  };
  const fetch=async(url,options)=>{
    const body=typeof options.body==='string'?JSON.parse(options.body):options.body;
    calls.push({url,body});
    const next=responses.shift();
    if(next instanceof Error)throw next;
    return {ok:next.status<300,status:next.status,json:async()=>next.body};
  };
  const context={window,document,fetch,FormData:FakeFormData,AbortController,setTimeout:()=>0,clearTimeout(){},CustomEvent:class{},Event:class{},console,JSON,Math,Date,Object,Array,String};
  vm.runInNewContext(src,context);
  return {api:window.STATE_API,test:window.STATE_EVIDENCE_RESILIENCE_TEST_API,calls,store};
}
const ok=(id)=>({status:201,body:{evidence_id:id,processing_status:'processed',reviews:[]}});
const keyOf=call=>call.body instanceof FakeFormData?call.body.get('idempotency_key'):call.body.idempotency_key;

(async()=>{
  // Resubmitting the same note after a failure reuses the key; after success a new submission gets a new key.
  {
    const raw='ANTHROPIC_API_KEY is required when STATE_PROVIDER=anthropic';
    const {api,calls}=load({responses:[{status:503,body:{detail:raw}},ok('e1'),ok('e2'),ok('e3')]});
    let err=null;
    try{await api.submitEvidence('Launch moved to May.','manual_note');}catch(e){err=e;}
    check('a 503 without evidence_id never surfaces the raw detail',err&&!err.message.includes('API_KEY')&&err.message===  'The analysis service could not complete this request. Please try again.',err&&err.message);
    check('that error carries no evidence_id',err&&err.evidenceId===null);
    await api.submitEvidence('Launch moved to May.','manual_note');
    check('the resubmit of the same note reuses the same idempotency key',keyOf(calls[0])==='uuid-1'&&keyOf(calls[1])==='uuid-1',JSON.stringify(calls.map(keyOf)));
    await api.submitEvidence('Launch moved to May.','manual_note');
    check('after a successful submit the same text gets a fresh key',keyOf(calls[2])==='uuid-2',keyOf(calls[2]));
    await api.submitEvidence('A different note.','manual_note');
    check('a different note gets its own key',keyOf(calls[3])==='uuid-3',keyOf(calls[3]));
    check('paste posts to the synchronous Evidence route',calls.every(c=>c.url==='http://api.test/api/evidence'));
  }
  // A timeout keeps the key, and it survives a page refresh through sessionStorage (stored as a hash, not text).
  {
    const storage={};
    const first=load({responses:[new (class extends Error{constructor(){super('aborted');this.name='AbortError';}})()],storage});
    let err=null;
    try{await first.api.submitEvidence('Pricing changed.','manual_note');}catch(e){err=e;}
    check('a timeout is reported as a timeout',err&&err.isTimeout===true);
    check('stored keys never include the note text',!JSON.stringify(storage).includes('Pricing changed'),JSON.stringify(storage));
    const second=load({responses:[ok('e9')],storage});
    await second.api.submitEvidence('Pricing changed.','manual_note');
    check('after a refresh, resubmitting the same note sends the original key',keyOf(second.calls[0])==='uuid-1',keyOf(second.calls[0]));
  }
  // "Saved, but not analyzed" (503 with evidence_id) keeps the key too, and the error keeps the evidence id.
  {
    const {api,calls}=load({responses:[{status:503,body:{detail:{code:'provider_error',evidence_id:'e5',error_details:{error_message:'The analysis service could not complete this request. Please try again.'}}}},{status:503,body:{detail:{code:'provider_error',evidence_id:'e5',error_details:{error_message:'x'}}}}]});
    let err=null;
    try{await api.submitEvidence('Owner changed.','manual_note');}catch(e){err=e;}
    check('a saved-but-not-analyzed error exposes evidenceId for Retry',err&&err.evidenceId==='e5');
    try{await api.submitEvidence('Owner changed.','manual_note');}catch(e){err=e;}
    check('resubmitting it reuses the key so the API returns the saved row',keyOf(calls[0])===keyOf(calls[1])&&err.evidenceId==='e5');
  }
  // An older backend that rejects the unknown field gets one resend without it.
  {
    const {api,calls}=load({responses:[{status:422,body:{detail:[{type:'extra_forbidden',loc:['body','idempotency_key'],msg:'Extra inputs are not permitted'}]}},ok('e6')]});
    const result=await api.submitEvidence('Older backend.','manual_note');
    check('older backend: resent once without the key',calls.length===2&&keyOf(calls[0])&&calls[1].body.idempotency_key===undefined&&result.evidence_id==='e6');
  }
  // Uploads send the key as a form field and reuse it for the same file.
  {
    const {api,calls}=load({responses:[{status:503,body:{detail:'raw config text'}},ok('e7')]});
    const file={name:'brief.md',size:42,lastModified:1700000000000};
    try{await api.uploadEvidence(file);}catch(_){/* expected */}
    await api.uploadEvidence(file);
    check('an upload resubmit reuses the form-field key',keyOf(calls[0])&&keyOf(calls[0])===keyOf(calls[1]),JSON.stringify(calls.map(keyOf)));
  }
  // Baseline paste uses the fast-ack route with the key.
  {
    const {api,calls}=load({responses:[{status:202,body:{evidence_id:'e8',processing_status:'pending',reviews:[]}}],baseline:true});
    await api.submitEvidence('Starting facts.','manual_note');
    check('Baseline paste sends the key to the fast-ack route',calls[0].url==='http://api.test/api/baseline/evidence'&&keyOf(calls[0])==='uuid-1');
  }
  // Without crypto.randomUUID (an insecure context) a fallback key is still generated.
  {
    const {api,calls}=load({responses:[ok('e10')],uuid:false});
    await api.submitEvidence('No crypto.','manual_note');
    check('a key is generated without crypto.randomUUID',typeof keyOf(calls[0])==='string'&&keyOf(calls[0]).length>10);
  }
  check('the Couldn’t analyze dialog never shows a raw 503 detail',appSrc.includes("error?.status===503&&!error?.payload?.detail?.error_details?.error_message")&&appSrc.includes("'The analysis service could not complete this request. Please try again.'"));

  console.log(`\n${pass} passed, ${fail} failed`);
  if(fail)process.exit(1);
})().catch(e=>{console.error('FAIL harness',e);process.exit(1);});

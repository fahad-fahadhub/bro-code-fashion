(async function(){'use strict';
var C=window.BCF,D=document,H=D.documentElement;
var cataloguePaused=H.hasAttribute('data-catalogue-paused');
var SB=cataloguePaused?null:window.supabase.createClient(C.supabaseUrl,C.supabasePublishableKey);
if(cataloguePaused){C.products=[];C.prices={};} else try {
 var q=await SB.from('products').select('id,name,product_code,description,price_inr,status,product_variants(id,sku,size,color,price_override_inr,is_active,inventory(quantity)),product_images(storage_path,image_type,alt_text,display_order)').eq('status','active').order('created_at',{ascending:false});
 if(q.error)throw q.error;
 C.products=(q.data||[]).map(function(r){
  var vs=(r.product_variants||[]).filter(function(v){return v.is_active}).map(function(v){return {id:v.id,sku:v.sku,size:v.size,color:v.color,price:v.price_override_inr==null?r.price_inr:v.price_override_inr,stock:0}});
  var ims=(r.product_images||[]).sort(function(a,b){return a.display_order-b.display_order}).map(function(i){return {k:i.image_type,label:i.alt_text||i.image_type,url:SB.storage.from('product-images').getPublicUrl(i.storage_path).data.publicUrl}});if(!ims.length){var imageKey=(r.product_code||'').replace(/^BCF-/,'').toLowerCase(),viewMap={SCORPION:['back'],THISDAY:['back'],BALANCE:['front','back'],LABLACK:['back'],MYTHIC:['front'],LABROWN:['back'],SILENCE:['front','back'],EAGLE:['front','back'],SPIDER:['front','back'],UNREAL:['front','back']},views=viewMap[imageKey.toUpperCase()]||['front'];ims=views.map(function(v){return {k:v,label:v==='front'?'Front print':'Back print',url:'assets/img/p-'+imageKey+'-'+v+'-800.webp'}})}
  return {id:r.id,code:r.product_code,name:r.name,colour:vs[0]&&vs[0].color||'',desc:r.description||'',views:ims.length?ims:[{k:'front',label:'Product image',url:''}],variants:vs,sizes:vs.map(function(v){return v.size}),price:r.price_inr};
 }).filter(function(p){return p.variants.length});
 C.prices={};C.products.forEach(function(p){C.prices[p.id]=p.price});
 await Promise.all(C.products.reduce(function(all,p){return all.concat(p.variants.map(async function(v){var av=await SB.rpc('get_variant_availability',{p_variant_id:v.id});if(av.error)throw av.error;v.stock=av.data&&av.data[0]?Number(av.data[0].available):0;}));},[]));
 var grid=D.querySelector('#shop .pgrid');
 if(grid)grid.innerHTML=C.products.map(function(p){var u=p.views[0].url;return '<li><article class="pcard"><button class="pimg" type="button" data-open="'+p.id+'">'+(u?'<img src="'+u+'" alt="'+p.name+'">':'<span>Image coming soon</span>')+'</button><div class="pinfo"><h3>'+p.name+'</h3><span class="c">'+p.colour+'</span><span class="price">'+(p.price==null?'Price unavailable':C.currency+Number(p.price).toLocaleString('en-IN'))+'</span><button class="btn" type="button" data-open="'+p.id+'">Choose size</button></div></article></li>'}).join('')||'<li>No published products yet.</li>';
} catch(e) { console.error('BCF catalogue load failed',e);var grid=D.querySelector('#shop .pgrid');if(grid)grid.innerHTML='<li>Catalogue temporarily unavailable.</li>'; }

function $(s,r){return (r||D).querySelector(s)}function $$(s,r){return [].slice.call((r||D).querySelectorAll(s))}
var RM=matchMedia('(prefers-reduced-motion: reduce)').matches;if(RM)H.classList.add('rm');
var store={get:function(k){try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}},set:function(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
var P={};C.products.forEach(function(p){P[p.id]=p});
var cart=(store.get('bcf_cart_v1')||[]).filter(function(l){return P[l.id]&&l.qty>0});
function price(id){var p=P[id];return p&&typeof p.price==='number'?p.price:null}
function linePrice(l){var p=P[l.id],v=p&&p.variants.find(function(x){return x.id===l.variantId});return v&&typeof v.price==='number'?v.price:price(l.id)}
function money(n){return C.currency+Number(n).toLocaleString('en-IN')}
function sizesOf(p){return p.sizes||C.sizes}
function img(id,v,w){var p=P[id],x=p&&p.views.find(function(a){return a.k===v})||p&&p.views[0];return x&&x.url||'assets/img/p-'+id+'-'+v+'-'+w+'.webp'}
function esc(s){return String(s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function wa(text){return 'https://wa.me/'+C.whatsapp+'?text='+encodeURIComponent(text)}
function track(ev,data){try{if(window.gtag)gtag('event',ev,data||{});if(window.fbq)fbq('trackCustom',ev,data||{})}catch(e){}}
/* ---------- analytics (only when IDs are filled in config.js) */
if(C.ga4){var s=D.createElement('script');s.async=true;s.src='https://www.googletagmanager.com/gtag/js?id='+C.ga4;D.head.appendChild(s);window.dataLayer=window.dataLayer||[];window.gtag=function(){dataLayer.push(arguments)};gtag('js',new Date());gtag('config',C.ga4)}
if(C.metaPixel){!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src='https://connect.facebook.net/en_US/fbevents.js';s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,D,'script');fbq('init',C.metaPixel);fbq('track','PageView')}
/* ---------- cart */
function save(){store.set('bcf_cart_v1',cart)}
function count(){return cart.reduce(function(a,l){return a+l.qty},0)}
function totals(){var amt=0,unknown=false;cart.forEach(function(l){var p=linePrice(l);if(p===null)unknown=true;else amt+=p*l.qty});return{amt:amt,unknown:unknown}}
function addLine(id,size,qty){var p=P[id],v=p&&p.variants.find(function(x){return x.size===size});if(!v)throw new Error('Size unavailable');var f=cart.filter(function(l){return l.id===id&&l.size===size})[0];if(f)f.qty=Math.min(20,f.qty+qty);else cart.push({id:id,size:size,variantId:v.id,qty:qty});save();render();track('add_to_cart',{item:id,size:size})}
function setQty(i,q){if(q<=0)cart.splice(i,1);else cart[i].qty=Math.min(20,q);save();render()}
function totalLine(){var t=totals();if(!cart.length)return '';if(t.unknown&&t.amt===0)return 'Price confirmed on WhatsApp';return money(t.amt)+(t.unknown?' + items priced on WhatsApp':'')}
function lineHTML(l,i,editable){var p=P[l.id],pr=linePrice(l);return '<li class="ln"><img src="'+img(l.id,p.views[0].k,480)+'" alt="" width="64" height="80"><div class="li"><b>'+esc(p.name)+'</b><span>Size '+esc(l.size)+'</span>'+(editable?'<div class="qty" role="group" aria-label="Quantity for '+esc(p.name)+' size '+esc(l.size)+'"><button type="button" data-q="-1" data-i="'+i+'" aria-label="Decrease">−</button><output>'+l.qty+'</output><button type="button" data-q="1" data-i="'+i+'" aria-label="Increase">+</button></div>':'<span>Qty '+l.qty+'</span>')+'</div><div class="lp">'+(pr===null?'<small>Price on WhatsApp</small>':money(pr*l.qty))+(editable?'<button type="button" class="rmv" data-rm="'+i+'" aria-label="Remove '+esc(p.name)+'">Remove</button>':'')+'</div></li>'}
function render(){
  var n=count();$$('[data-cart-count]').forEach(function(e){e.textContent=n;e.hidden=!n});
  var bl=$('#bag-lines'),ck=$('#co-lines');
  if(bl){bl.innerHTML=cart.length?cart.map(function(l,i){return lineHTML(l,i,true)}).join(''):'<li class="empty">Your bag is empty. Pick a tee from the drop.</li>';$('#bag-total').textContent=totalLine();$('#bag-go').disabled=!cart.length}
  if(ck){ck.innerHTML=cart.map(function(l,i){return lineHTML(l,i,true)}).join('');$('#co-total').textContent=totalLine()}
}
/* ---------- dialogs */
var lastFocus=null;
function open(d){lastFocus=D.activeElement;if(!d.open){d.showModal?d.showModal():d.setAttribute('open','')}H.classList.add('lock')}
function close(d){if(d.open){d.close?d.close():d.removeAttribute('open')}if(!$$('dialog[open]').length){H.classList.remove('lock');if(lastFocus&&lastFocus.focus)try{lastFocus.focus()}catch(e){}}}
$$('dialog').forEach(function(d){d.addEventListener('click',function(e){if(e.target===d)close(d)});d.addEventListener('close',function(){if(!$$('dialog[open]').length)H.classList.remove('lock')});$$('[data-close]',d).forEach(function(b){b.addEventListener('click',function(){close(d)})})});
/* ---------- product modal */
var pm=$('#pm'),cur=null,curSize=null,curView=0,curQty=1;
function openProduct(id){cur=P[id];if(!cur)return;curSize=null;curView=0;curQty=1;paintProduct();open(pm);track('view_item',{item:id})}
function paintProduct(){var p=cur,pr=price(p.id);
  $('#pm-img').src=img(p.id,p.views[curView].k,800);$('#pm-img').alt=p.name+' — '+p.views[curView].label;
  $('#pm-thumbs').innerHTML=p.views.map(function(v,i){return '<button type="button" class="'+(i===curView?'on':'')+'" data-v="'+i+'" aria-label="Show '+esc(v.label)+'"><img src="'+img(p.id,v.k,480)+'" alt="" width="64" height="80"></button>'}).join('');
  $('#pm-name').textContent=p.name;$('#pm-sub').textContent=p.colour;$('#pm-desc').textContent=p.desc;
  $('#pm-price').innerHTML=pr===null?'Price on WhatsApp':money(pr);
  $('#pm-sizes').innerHTML=p.variants.map(function(v){return '<label><input type="radio" name="size" value="'+esc(v.size)+'"'+(v.size===curSize?' checked':'')+(v.stock<1?' disabled':'')+'><span>'+esc(v.size)+(v.stock<1?' — Sold out':'')+'</span></label>'}).join('');
  $('#pm-q').textContent=curQty;$('#pm-err').textContent='';
  $('#pm-ask').href=wa('Hi Bro Code Fashion, I am interested in the '+p.name+' ('+p.code+'). Is it available?')}
pm.addEventListener('click',function(e){var t=e.target.closest('[data-v]');if(t){curView=+t.dataset.v;paintProduct();return}
  if(e.target.closest('[data-pq]')){curQty=Math.max(1,Math.min(20,curQty+(+e.target.closest('[data-pq]').dataset.pq)));$('#pm-q').textContent=curQty}});
pm.addEventListener('change',function(e){if(e.target.name==='size'){curSize=e.target.value;$('#pm-err').textContent=''}});
$('#pm-add').addEventListener('click',function(){if(!curSize){$('#pm-err').textContent='Please choose a size.';return}var v=cur.variants.find(function(x){return x.size===curSize});if(!v||v.stock<curQty){$('#pm-err').textContent='Not enough stock for this size.';return}addLine(cur.id,curSize,curQty);close(pm);toast(cur.name+' added to bag');openBag()});
$$('[data-open]').forEach(function(b){b.addEventListener('click',function(e){e.preventDefault();openProduct(b.dataset.open)})});
/* ---------- bag */
var bag=$('#bag');function openBag(){render();open(bag);track('view_cart')}
$$('[data-bag]').forEach(function(b){b.addEventListener('click',openBag)});
bag.addEventListener('click',function(e){var q=e.target.closest('[data-q]'),r=e.target.closest('[data-rm]');if(q){var i=+q.dataset.i;setQty(i,cart[i].qty+(+q.dataset.q))}if(r)setQty(+r.dataset.rm,0)});
$('#bag-go').addEventListener('click',function(){close(bag);openCheckout()});
/* ---------- checkout */
var co=$('#co'),form=$('#co-form');
function openCheckout(){if(!cart.length)return;$('#co-form-view').hidden=false;$('#co-done').hidden=true;render();var s=store.get('bcf_cust');if(s)['name','phone','address','city','state','pincode'].forEach(function(k){if(s[k]&&!form.elements[k].value)form.elements[k].value=s[k]});open(co);track('begin_checkout',{value:totals().amt})}
co.addEventListener('click',function(e){var q=e.target.closest('[data-q]'),r=e.target.closest('[data-rm]');if(q){var i=+q.dataset.i;setQty(i,cart[i].qty+(+q.dataset.q))}if(r)setQty(+r.dataset.rm,0);if(!cart.length&&!$('#co-form-view').hidden){close(co)}});
function normPhone(v){var d=String(v).replace(/\D/g,'');if(d.length===12&&d.indexOf('91')===0)d=d.slice(2);if(d.length===11&&d[0]==='0')d=d.slice(1);return d}
var rules={name:function(v){return v.trim().length>=2||'Enter your full name'},phone:function(v){return /^[6-9]\d{9}$/.test(normPhone(v))||'Enter a valid 10-digit mobile number'},address:function(v){return v.trim().length>=8||'Enter your full delivery address'},city:function(v){return v.trim().length>=2||'Enter your city'},state:function(v){return v.trim().length>=2||'Enter your state'},pincode:function(v){return /^\d{6}$/.test(v.trim())||'Enter a 6-digit pincode'}};
function validate(){var ok=true,first=null;Object.keys(rules).forEach(function(k){var el=form.elements[k],r=rules[k](el.value),er=$('#e-'+k);if(r===true){er.textContent='';el.removeAttribute('aria-invalid')}else{er.textContent=r;el.setAttribute('aria-invalid','true');ok=false;if(!first)first=el}});if(first)first.focus();return ok}
form.addEventListener('input',function(e){var n=e.target.name,er=n&&$('#e-'+n);if(er&&er.textContent){er.textContent='';e.target.removeAttribute('aria-invalid')}});
function orderId(){var d=new Date(),p=function(n){return ('0'+n).slice(-2)};return 'BCF-'+p(d.getDate())+p(d.getMonth()+1)+'-'+Math.random().toString(36).slice(2,6).toUpperCase()}
function buildMessage(id,c){var t=totals(),L=[];
  L.push('*New order — Bro Code Fashion*','Order ID: '+id,'Placed: '+new Date().toLocaleString('en-IN',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Kolkata'}),'','*Items*');
  cart.forEach(function(l,i){var p=P[l.id],pr=price(l.id);L.push((i+1)+') '+p.name+' ['+p.code+'] — Size '+l.size+' × '+l.qty+' — '+(pr===null?'price to be confirmed':money(pr*l.qty)))});
  L.push('','*Total:* '+(t.unknown?(t.amt?money(t.amt)+' + items priced on WhatsApp':'to be confirmed on WhatsApp'):money(t.amt)),'Delivery charges and payment: to be confirmed on WhatsApp','','*Customer details*','Name: '+c.name,'Phone: +91 '+c.phone,'Address: '+c.address,'City: '+c.city,'Pincode: '+c.pincode);
  if(c.notes)L.push('Notes: '+c.notes);
  L.push('','Please confirm availability, delivery charges and payment details. Thank you!');return L.join('\n')}
form.addEventListener('submit',async function(e){e.preventDefault();if(!cart.length||!validate())return;var btn=form.querySelector('[type="submit"]');btn.disabled=true;var c={name:form.elements.name.value.trim(),phone:normPhone(form.elements.phone.value),address:form.elements.address.value.trim(),city:form.elements.city.value.trim(),state:form.elements.state.value.trim(),pincode:form.elements.pincode.value.trim(),notes:form.elements.notes.value.trim()};try{var key=crypto.randomUUID?crypto.randomUUID():'bcf-'+Date.now()+'-'+Math.random().toString(36).slice(2);var r=await SB.rpc('create_whatsapp_order_request',{p_customer:{name:c.name,phone:c.phone,address_line1:c.address,city:c.city,state:c.state,pincode:c.pincode,country:'India'},p_items:cart.map(function(l){return{variant_id:l.variantId,quantity:l.qty}}),p_idempotency_key:key});if(r.error)throw r.error;var o=r.data||{},id=o.order_number||o.order_id,L=['*Bro Code Fashion order*','Order: '+id,'Reservation expires: '+new Date(o.expires_at).toLocaleString('en-IN',{timeZone:'Asia/Kolkata'}),'','*Items*'];cart.forEach(function(l){L.push(P[l.id].name+' — '+l.size+' × '+l.qty)});L.push('','Total: '+money(o.total_inr),'Name: '+c.name,'Phone: '+c.phone,'Address: '+c.address,'City: '+c.city,'State: '+c.state,'Pincode: '+c.pincode);if(c.notes)L.push('Notes: '+c.notes);var msg=L.join('\\n'),url=wa(msg);store.set('bcf_cust',c);store.set('bcf_last',{id:id,msg:msg,at:Date.now()});$('#done-id').textContent=id;$('#done-msg').textContent=msg;$('#done-open').href=url;$('#co-form-view').hidden=true;$('#co-done').hidden=false;cart.length=0;save();render();co.scrollTop=0;try{window.open(url,'_blank','noopener')}catch(x){}}catch(err){$('#e-address').textContent=err.message||'Order could not be created';toast(err.message||'Order failed')}finally{btn.disabled=false}});$('#done-copy').addEventListener('click',function(){var t=$('#done-msg').textContent,b=this;(navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(function(){b.textContent='Copied'},function(){var r=D.createRange();r.selectNodeContents($('#done-msg'));var s=getSelection();s.removeAllRanges();s.addRange(r);b.textContent='Select and copy the text'});setTimeout(function(){b.textContent='Copy order message'},2500)});
$('#done-more').addEventListener('click',function(){close(co);D.getElementById('shop').scrollIntoView({behavior:RM?'auto':'smooth'})});
/* ---------- toast */
var tt;function toast(m){var t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(tt);tt=setTimeout(function(){t.classList.remove('on')},2400)}
/* ---------- general enquiry links */
$$('[data-wa]').forEach(function(a){a.href=wa(a.dataset.wa||'Hi Bro Code Fashion!')});
/* ---------- reply status (IST) */
function istHour(){return +new Intl.DateTimeFormat('en-GB',{hour:'numeric',hour12:false,timeZone:'Asia/Kolkata'}).format(new Date())%24}
(function(){var h=istHour(),on=h>=9&&h<21;$$('[data-status]').forEach(function(e){e.textContent=on?'Replying now on WhatsApp':'Replies resume 9 AM';e.classList.toggle('on',on)})})();
/* ---------- hero video (after first paint, skipped for reduced motion / data saver) */
(function(){var v=$('#hv'),c=navigator.connection;if(!v||RM||(c&&c.saveData))return;
  function go(){var m=matchMedia('(max-width:760px)').matches;v.src=m?'assets/video/hero-720.mp4':'assets/video/hero-1080.mp4';v.addEventListener('playing',function(){v.classList.add('on')},{once:true});var p=v.play();if(p&&p.catch)p.catch(function(){})}
  if('requestIdleCallback' in window)requestIdleCallback(go,{timeout:1800});else setTimeout(go,900);
  D.addEventListener('visibilitychange',function(){if(D.hidden)v.pause();else if(v.src)v.play().catch(function(){})})})();
/* ---------- reveal / scrub / float */
var rv=$$('[data-r]');if(RM||!('IntersectionObserver' in window)){rv.forEach(function(e){e.classList.add('in')})}else{var io=new IntersectionObserver(function(es){es.forEach(function(x){if(x.isIntersecting){x.target.classList.add('in');io.unobserve(x.target)}})},{threshold:.1,rootMargin:'0px 0px -6% 0px'});rv.forEach(function(e){io.observe(e)})}
var sc=$$('[data-scrub]'),pg=$$('[data-prog]'),px=$$('[data-speed]'),tk=false;
function tick(){var vh=innerHeight,y=scrollY;
  sc.forEach(function(e){var r=e.getBoundingClientRect(),p=Math.min(1,Math.max(0,-r.top/Math.max(1,r.height-vh)));e.style.setProperty('--p',p.toFixed(4));var n=+e.dataset.steps;if(n){var i=Math.min(n-1,Math.floor(p*n));$$('[data-step]',e).forEach(function(s){var k=+s.dataset.step;if(s.dataset.mode==='cur')s.classList.toggle('cur',k===i);else s.classList.toggle('on',k<=i)})}});
  pg.forEach(function(e){var r=e.getBoundingClientRect();e.style.setProperty('--p',Math.min(1,Math.max(0,(vh*.72-r.top)/r.height)).toFixed(3))});
  if(!RM)px.forEach(function(e){if(y<vh*1.4)e.style.transform='translate3d(0,'+(y*parseFloat(e.dataset.speed)).toFixed(1)+'px,0)'});
  tk=false}
function rq(){if(!tk){tk=true;requestAnimationFrame(tick)}}
addEventListener('scroll',rq,{passive:true});addEventListener('resize',rq);tick();
/* ---------- embers */
(function(){var cv=$('#em');if(!cv)return;var ctx=cv.getContext('2d'),W,Hh,Dp,Pt=[];
  function rs(){Dp=Math.min(devicePixelRatio||1,2);var r=cv.getBoundingClientRect();W=cv.width=Math.round(r.width*Dp);Hh=cv.height=Math.round(r.height*Dp);Pt=[];var n=innerWidth<760?28:60;for(var i=0;i<n;i++)Pt.push({x:Math.random(),y:Math.random(),s:Math.random()*2+.6,v:Math.random()*.00006+.00002})}
  rs();addEventListener('resize',rs);var vis=true;if('IntersectionObserver' in window)new IntersectionObserver(function(e){vis=e[0].isIntersecting}).observe(cv);
  function dr(t){ctx.clearRect(0,0,W,Hh);Pt.forEach(function(p){var y=((p.y-t*p.v)%1+1)%1,x=p.x+Math.sin(t*.0004+p.s*9)*.015;ctx.globalAlpha=.2+.55*(1-y);ctx.fillStyle='#ffc46b';ctx.beginPath();ctx.arc(x*W,y*Hh,p.s*Dp,0,7);ctx.fill()})}
  function lp(t){if(vis)dr(t);requestAnimationFrame(lp)}if(RM)dr(4000);else requestAnimationFrame(lp)})();
/* ---------- prices + optional contact rows from config.js */
$$('[data-price]').forEach(function(e){var p=price(e.dataset.price);e.textContent=p===null?'Price on WhatsApp':money(p)});
$$('[data-contact]').forEach(function(li){var k=li.dataset.contact,v=C[k];if(!v)return;var a=$('a',li);a.textContent=k==='instagram'?'@'+v.replace(/^@/,''):v;a.href=k==='instagram'?'https://instagram.com/'+v.replace(/^@/,''):'mailto:'+v;if(k==='instagram'){a.target='_blank';a.rel='noopener'}li.hidden=false});
render();
})();

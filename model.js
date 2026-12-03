(function(root){
 const https=v=>{try{const u=new URL(v);return u.protocol==='https:'&&!u.username&&!u.password?u.href:'';}catch{return '';}};
 const affiliate=v=>{const s=https(v);if(!s)return '';const u=new URL(s);return (u.hostname==='coupa.ng'&&/^\/[a-z0-9]+$/i.test(u.pathname)&&!u.search&&!u.hash||u.hostname==='coupang.onelink.me'&&u.pathname==='/yowQ'&&!!u.search||u.hostname==='link.tw.coupang.com'&&u.pathname==='/re2/AFFSDP'&&!!u.searchParams.get('lptag')&&!!u.searchParams.get('pageKey'))?s:'';};
 const number=v=>typeof v==='number'&&Number.isFinite(v)&&v>0?v:null;
 function clean(raw){
  if(raw?.schemaVersion!==1||!Array.isArray(raw.products)||raw.products.length>10000)throw Error('請使用 CC好價搜尋匯出的網站商品 JSON，最多 10,000 件。');
  const ids=new Set();
  const products=raw.products.map(p=>{
   if(!p||typeof p.id!=='string'||!p.id||p.id.length>300||ids.has(p.id))throw Error('商品識別碼缺少或重複');ids.add(p.id);
   const noOriginal=['coupang-goldbox','coupang-partners','coupang-page'].includes(p.source)&&p.originalPrice===null;
   if(typeof p.title!=='string'||!p.title.trim()||!number(p.price)||(!noOriginal&&(!number(p.originalPrice)||p.price>=p.originalPrice))||p.verified!==true||!Number.isFinite(Date.parse(p.checkedAt)))throw Error('商品需有已核對的原價、特價與查價時間');
   const history=(Array.isArray(p.history)?p.history:[]).filter(h=>number(h.price)&&Number.isFinite(Date.parse(h.at))&&Date.parse(h.at)<=Date.parse(p.checkedAt)).map(h=>({price:h.price,at:new Date(h.at).toISOString()}));
   history.push({price:p.price,at:new Date(p.checkedAt).toISOString()});
   const unique=[...new Map(history.map(h=>[h.at,h])).values()].sort((a,b)=>a.at.localeCompare(b.at));
   return {id:p.id,stockStatus:['out-of-stock','in-stock'].includes(p.stockStatus)&&Number.isFinite(Date.parse(p.stockCheckedAt))?p.stockStatus:'unknown',stockCheckedAt:Number.isFinite(Date.parse(p.stockCheckedAt))?new Date(p.stockCheckedAt).toISOString():null,productUrl:(()=>{try{const u=new URL(p.productUrl);return ['www.tw.coupang.com','tw.coupang.com'].includes(u.hostname)&&u.protocol==='https:'&&u.pathname.startsWith('/products/')?u.href:'';}catch{return '';}})(),title:p.title.slice(0,300),category:String(p.category||'其他商品').slice(0,30),price:p.price,originalPrice:p.originalPrice,source:noOriginal?p.source:['user-screenshot','coupang-page','coupang-listing'].includes(p.source)?p.source:null,priceStatus:['no-discount','price-drop'].includes(p.priceStatus)?p.priceStatus:null,priceLabel:String(p.priceLabel||'').slice(0,160),displayFold:number(p.displayFold)&&p.displayFold<=10?p.displayFold:null,otherOffer:p.otherOffer&&number(p.otherOffer.price)&&number(p.originalPrice)&&p.otherOffer.price<=p.originalPrice?{price:p.otherOffer.price,label:String(p.otherOffer.label||'其他價格').slice(0,40),displayFold:number(p.otherOffer.displayFold)&&p.otherOffer.displayFold<=10?p.otherOffer.displayFold:null}:null,verified:true,checkedAt:new Date(p.checkedAt).toISOString(),image:https(p.image),affiliateUrl:affiliate(p.affiliateUrl),condition:String(p.condition||'').slice(0,500),history:unique.slice(-365)};
  });return {schemaVersion:1,updatedAt:raw.updatedAt||null,products};
 }
 function stale(p,now=Date.now()){return now-Date.parse(p.checkedAt)>86400000||Date.parse(p.checkedAt)>now+300000;}
 function low(p){return p.history.length>=2&&p.price<=Math.min(...p.history.map(h=>h.price));}
 function matches(p,{query='',category='',fold=10,tracked=false,watch={}}){return (!query||p.title.toLowerCase().includes(query.trim().toLowerCase()))&&(!category||p.category===category)&&(p.originalPrice===null?Number(fold)===10:p.price*10<=p.originalPrice*fold)&&(!tracked||Object.hasOwn(watch,p.id));}
 function category(title,fallback='其他商品'){const value=String(title);if(/飲料|奶茶|麥茶|可口可樂|汽水|茶飲|烏龍|紅茶|綠茶/.test(value))return '食品飲料';const rules=[["母嬰",/尿布|拉拉褲|褲型尿布|奶瓶|嬰兒|幼兒|奶嘴|嬰幼|奶粉|副食品|Pampers|幫寶適/i],["寵物用品",/貓砂|貓糧|狗糧|犬糧|寵物/],["3C家電",/鍵盤|滑鼠|耳機|充電|電池|電扇|電腦|手機|螢幕|平板|音箱|喇叭|家電|捕蚊|吸塵|電視|DJI|大疆|無人機|空拍|PlayStation|PS5|Xbox/i],["美妝保養",/保養|乳液|面膜|香水|洗髮|沐浴|防曬|精華|粉刺|護髮|髮膜|化妝|卸妝|潔顏|淨膚|粉底|遮瑕|水楊酸/],["清潔日用",/衛生紙|洗衣|清潔|漱口水|牙膏|牙刷|洗碗|垃圾袋|濕紙巾|濕巾|掃把/],["文具玩具",/玩具|磁力片|磁鐵書|筆袋|學習車|創意軌道|TOMICA|TOMY|TOYS|文具|原子筆|LEGO|樂高/i],["運動戶外",/瑜珈|瑜伽|健身|高爾夫|運動|露營|登山/],["居家廚房",/鍋|餐具|保鮮|收納|枕|棉被|床包|毛巾|便當盒|湯匙|湯麵碗|保溫杯|紙杯|波浪架|傢俱|螺絲起子|壓縮袋/],["服飾鞋包",/鞋|背包|手提包|襯衫|短袖|長袖|褲|襪|行李箱|斜肩包/],["食品飲料",/泡麵|炒麵|肉醬|餅乾|飲料|咖啡|茶飲|牛奶|罐頭|巧克力|堅果|白米|零食|泡菜|玉米|果汁|烏龍|紅茶|綠茶|豆漿|麥片|拉麵|拌麵|食用油|鮪魚|海苔|鱈魚香絲|甜菜根汁|能量飲料|口香糖|蘇打水|咖啡飲料/]];return rules.find(([,r])=>r.test(value))?.[0]||fallback;}
 const categories=['食品飲料','3C家電','母嬰','清潔日用','美妝保養','居家廚房','服飾鞋包','文具玩具','運動戶外','寵物用品','其他商品'];
 function foldLabel(p){if(p.originalPrice===null)return p.priceStatus==='no-discount'?'頁面未標示折扣':'折數待確認';return '約 '+Number((p.price/p.originalPrice*10).toFixed(2))+' 折';}
 const api={foldLabel,clean,affiliate,stale,low,matches,category,categories};root.CCStore=api;if(typeof module!=='undefined')module.exports=api;
})(globalThis);

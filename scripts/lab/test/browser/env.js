// Just enough of a browser to run the Lab's real modules in Node: elements that remember their text,
// storage, one clock that runs fast, and a chain (`net`) each test answers for.
class N { constructor(tag){this.tag=tag;this.kids=[];this.l={};this.dataset={};this.style={};this.classList={add(){},remove(){},toggle(){},contains(){return false}};this.attrs={};this.nodeType=1;this.isConnected=true;}
  append(...k){this.kids.push(...k.map(x=>x&&x.nodeType?x:T(String(x))));} replaceChildren(...k){this.kids=[];this.append(...k);}
  setAttribute(k,v){this.attrs[k]=v;} getAttribute(k){return this.attrs[k]??null;} removeAttribute(k){delete this.attrs[k];} toggleAttribute(){}
  addEventListener(t,f){(this.l[t] ||= []).push(f);} removeEventListener(){} dispatchEvent(){} fire(t){for(const f of this.l[t]||[])f({currentTarget:this,target:this,stopPropagation(){},preventDefault(){}});}
  querySelector(){return null;} querySelectorAll(){return [];} focus(){} scrollIntoView(){} remove(){} closest(){return null;} contains(){return false;}
  get firstChild(){return this.kids[0];}
  get textContent(){return this.kids.map(k=>k.textContent).join("");} set textContent(v){this.kids=v===""?[]:[T(v)];} }
const T=(s)=>({nodeType:3,textContent:s,kids:[]});
globalThis.N=N;
const store=new Map();
globalThis.localStorage={getItem:(k)=>store.has(k)?store.get(k):null,setItem:(k,v)=>store.set(k,String(v)),removeItem:(k)=>store.delete(k)};
globalThis.document={createElement:(t)=>new N(t),createElementNS:(_,t)=>new N(t),createTextNode:T,querySelector:()=>null,getElementById:()=>null,activeElement:new N("body"),body:new N("body"),documentElement:new N("html"),addEventListener(){},removeEventListener(){},visibilityState:"visible"};
globalThis.window=globalThis; globalThis.location={hash:"",search:"",hostname:"localhost",href:"http://localhost/"};
globalThis.addEventListener=()=>{}; globalThis.matchMedia=()=>({matches:false,addEventListener(){}});
globalThis.CustomEvent ||= class {}; 
Object.defineProperty(globalThis.navigator, "onLine", { value: true, configurable: true });
Object.defineProperty(globalThis.navigator, "locks", { value: undefined, configurable: true });
Object.defineProperty(globalThis.navigator, "hardwareConcurrency", { value: 2, configurable: true });
const wait = globalThis.setTimeout; // nothing here should take real seconds
globalThis.setTimeout = (f, ms, ...a) => wait(f, Math.min(ms || 0, 2), ...a);
/** The chain, as the test tells it: net.on(path fragment, answer). The last matching answer wins; none is a 404. */
export const net = { rules: [], sent: [], on(part, answer) { this.rules.unshift([part, answer]); return this; }, reset() { this.rules = []; this.sent = []; } };
globalThis.fetch = async (url, o = {}) => {
  url = String(url);
  if (o.method === "POST" && url.endsWith("/cosmos/tx/v1beta1/txs")) net.sent.push(url);
  for (const [part, answer] of net.rules) if (url.includes(part)) { const a = typeof answer === "function" ? await answer(url, o) : answer; return a instanceof Response ? a : J(a); }
  return J({ code: 5, message: "not found" }, 404);
};
export const PHRASE="abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about";
export const J=(b,s=200)=>new Response(JSON.stringify(b),{status:s,headers:{"content-type":"application/json"}});
export const HTML=(s)=>new Response("<html>bad gateway</html>",{status:s});

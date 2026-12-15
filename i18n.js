import {en} from './locales/en.js?v=7d9c3ce843c3';
let language='zh-CN';
const textSources=new Map(),attributeSources=[];
export const t = message => language==='en' ? (en[message]??message) : message;
function supportedLanguage(tag){
  const primary=tag?.split(/[-_]/,1)[0].toLowerCase();
  if(primary==='zh')return 'zh-CN';
  if(primary==='en')return 'en';
}
function browserLanguage(){
  const first=navigator.languages?.[0]||navigator.language;
  return first ? supportedLanguage(first)??'en' : 'zh-CN';
}
function rememberText(root){
  const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{acceptNode:node=>node.parentElement?.closest('script,style,svg,select,[data-dynamic]')?NodeFilter.FILTER_REJECT:NodeFilter.FILTER_ACCEPT});
  while(walker.nextNode()){const node=walker.currentNode;if(node.nodeValue.trim())textSources.set(node,node.nodeValue);}
}
export function initializeLanguage(onChange){
  rememberText(document.body);
  document.querySelectorAll('[aria-label],[alt],[placeholder]').forEach(el=>{for(const attribute of ['aria-label','alt','placeholder'])if(el.hasAttribute(attribute))attributeSources.push([el,attribute,el.getAttribute(attribute)]);});
  const title=document.title,description=document.querySelector('meta[name=description]'),originalDescription=description?.content;
  const select=document.querySelector('#language-select');
  let explicit=supportedLanguage(new URL(location.href).searchParams.get('lang'));
  let preference;
  try{preference=supportedLanguage(localStorage.getItem('sf-language'))}catch{}
  function apply(){
    language=explicit||preference||browserLanguage();
    document.documentElement.lang=language;
    select.value=language;
    for(const [node,source] of textSources){if(!node.isConnected)continue;const trimmed=source.trim();node.nodeValue=source.replace(trimmed,t(trimmed));}
    for(const [el,attribute,value] of attributeSources)el.setAttribute(attribute,t(value));
    document.title=t(title);if(description)description.content=t(originalDescription);
    // 仅在明确指定语言时沿用链接参数，让普通访问继续跟随浏览器。
    if(explicit)document.querySelectorAll('a[href]').forEach(link=>{
      const value=link.getAttribute('href');
      if(!value||value.startsWith('#')||link.origin!==location.origin)return;
      const target=new URL(link.href);
      if(!target.pathname.endsWith('.html')&&!target.pathname.endsWith('/'))return;
      target.searchParams.set('lang',explicit);
      link.href=target.href;
    });
    for(const [attribute,directory] of [['data-privacy','privacy'],['data-terms','terms']])document.querySelectorAll(`[${attribute}]`).forEach(link=>link.href=new URL(`${directory}/${language==='en'?'en.html':'zh-CN.html'}`,import.meta.url).href);
    onChange?.();
  }
  select?.addEventListener('change',()=>{
    explicit=select.value;
    try{localStorage.setItem('sf-language',explicit)}catch{}
    const url=new URL(location.href);
    url.searchParams.set('lang',explicit);
    history.replaceState(null,'',url);
    apply();
  });
  window.addEventListener('languagechange',()=>{
    if(!explicit&&!preference)apply();
  });
  apply();
}

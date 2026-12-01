// Display names for the three pipes (guest pages). Database codes stay PIPE-A / PIPE-B / PIPE-MAIN.
(function(){
  const NAMES={a:'Leyte Street',b:"Women's Club Street",main:'Mindanao Avenue'};
  const RULES=[[/PIPE[-\s]?MID\b|\bMID-01\b/gi,'Mindanao Avenue (middle)'],[/PIPE[-\s]?MAIN|\bMain\s+(?:pipe|street)\b/gi,NAMES.main],[/PIPE[-\s]?A\b|\bPipe\s+A\b|\bStreet\s+A\b/gi,NAMES.a],[/PIPE[-\s]?B\b|\bPipe\s+B\b|\bStreet\s+B\b/gi,NAMES.b]];
  const DUP=new RegExp('('+Object.values(NAMES).map(n=>n.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|')+')(?:\\s+\\1)+','gi');
  function streetName(text){let t=String(text??'');for(const [re,name] of RULES)t=t.replace(re,name);return t.replace(DUP,'$1');}
  window.flowguardStreet=streetName;
  function walk(root){
    const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{acceptNode:n=>/^(SCRIPT|STYLE|TEXTAREA|NOSCRIPT)$/.test(n.parentNode?.nodeName)?NodeFilter.FILTER_REJECT:NodeFilter.FILTER_ACCEPT});
    const hits=[];while(w.nextNode())hits.push(w.currentNode);
    for(const n of hits){const v=streetName(n.nodeValue);if(v!==n.nodeValue)n.nodeValue=v;}
  }
  let timer=0;
  function run(){timer=0;walk(document.body);}
  new MutationObserver(()=>{if(!timer)timer=setTimeout(run,60);}).observe(document.documentElement,{childList:true,subtree:true,characterData:true});
  document.addEventListener('DOMContentLoaded',run);
})();

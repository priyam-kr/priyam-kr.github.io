(() => {
  "use strict";
  const $ = (selector, root = document) => root.querySelector(selector);
  const all = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const root = document.documentElement, desk = $("#main"), tasks = $("#tasks");
  const narrow = matchMedia("(max-width:760px), (max-height:530px)");
  const labels = new Map(all("#main > [data-title]").map(s => [s.id,s.dataset.title]));
  const menu = $("#menu"), startMenu = $("#start-menu"), clock = $("#clock");
  const signalDelay = 5000;
  const surface=$("#surface");
  let booting = true, gesture, lastMenu, timer, alertTimer, audio;
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  let motion=read("motion")==="on" || (read("motion")!=="off" && !reduced.matches);
  let sound=false, currentSlide=0;
  function read(key) { try { return localStorage.getItem("pk-xp-"+key); } catch { return null; } }
  function store(key, value) { try { localStorage.setItem("pk-xp-"+key,value); } catch {} }
  function node(type, cls, text) {
    const n = document.createElement(type);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  }
  function icon(name) {
    if(name === "pc"){
      const img = node("img","ico");
      img.alt = ""; img.src = $(".welcome img").getAttribute("src");
      return img;
    }
    const svg = document.createElementNS("http://www.w3.org/2000/svg","svg");
    svg.classList.add("ico"); svg.setAttribute("aria-hidden","true");
    const use = document.createElementNS(svg.namespaceURI,"use");
    use.setAttribute("href","#i-"+name); svg.append(use);
    return svg;
  }
  function link(id, text = labels.get(id), pic = "") {
    const a = node("a","",text); a.href = "#"+id;
    if(pic) a.prepend(icon(pic));
    return a;
  }
  function action(id, text, pic = "") {
    const btn = node("button","",text); btn.dataset.action = id;
    if(pic) btn.prepend(icon(pic));
    return btn;
  }
  function notice(message) {
    $("#notice").textContent = message;
    clearTimeout(alertTimer);
    alertTimer = setTimeout(() => $("#notice").textContent = "",3400);
  }
  // Keep one transition per element. Fast clicks supersede earlier transitions.
  const transitions=new Map();
  function stopTransition(el){
    const effect=transitions.get(el);
    if(!effect)return;
    transitions.delete(el);
    effect.cancel();
    el.classList.remove("leaving");
  }
  function stopTransitions(){
    for(const el of transitions.keys())stopTransition(el);
  }
  window.addEventListener("beforeprint",stopTransitions);
  function animate(el, steps, time=230, delay=0, fill="backwards") {
    stopTransition(el);
    if(!motion || !el.animate || document.hidden)return;
    const effect=el.animate(steps,{duration:time,delay,fill,easing:"cubic-bezier(.2,.8,.2,1)"});
    transitions.set(el,effect);
    effect.onfinish=effect.oncancel=()=>{
      if(transitions.get(el)!==effect)return;
      transitions.delete(el);
      el.classList.remove("leaving");
      if(fill==="both" && effect.playState==="finished")effect.cancel();
    };
    return effect;
  }
  function reveal(items,offset=0){
    if(!motion)return;
    items.forEach((el,i)=>animate(el,[
      {opacity:0,transform:"translateY(12px) scale(.94)"},
      {opacity:1,transform:"none"}
    ],310,offset+i*34));
  }
  // Each view has its own entrance. Never replay a cascade down a page the
  // visitor has already scrolled, or alter any layout or scroll positions.
  function revealPanel(page,delay=0){
    if(!motion || scrollPane(page).scrollTop>8)return;
    const {view,id}=page;
    const selector=id==="top"?".welcome,.tiles a":
      id==="work"?"#finder,.case-card:not([hidden])":
      id==="toolkit"?".tool-list a":
      ":scope > :is(header,h2,h3,p,ul,ol,div):not([hidden])";
    const blocks=all(selector,view).slice(0,10);
    blocks.forEach((block,i)=>animate(block,[
      {opacity:.08,transform:"translateY(10px)"},
      {opacity:1,transform:"none"}
    ],300,delay+Math.min(i*37,222)));
  }
  function showDesktop(){
    if(!motion || !frame.hidden)return;
    reveal(all("#shortcuts a"),35);
    reveal(all(".signature > .ico,.signature strong,.signature .job,.featured header"),75);
    animate($("#taskbar"),[{transform:"translateY(100%)"},{transform:"none"}],330);
    reveal([$("#display")],110);
    reveal(all(".quick-contact a,.feature-list a"),145);
  }
  // The final bounds are always set by the regular desktop or phone layout.
  // Animate a transform back to those bounds without changing layout on every frame.
  function fromRect(from,to){
    return "translate("+(from.left-to.left)+"px,"+(from.top-to.top)+"px) scale("+
      from.width/to.width+"," +from.height/to.height+")";
  }
  // Scale around the clicked control, including shortcuts near the corners.
  function launchTransform(anchor,bounds){
    if(!anchor?.width || !anchor.height)return "translateY(32px) scale(.86)";
    const scale=narrow.matches ? .24 : .16;
    const x=anchor.left+anchor.width/2-bounds.left-scale*bounds.width/2;
    const y=anchor.top+anchor.height/2-bounds.top-scale*bounds.height/2;
    return "translate("+x+"px,"+y+"px) scale("+scale+")";
  }
  function enterWindow(w,restoring,source){
    if(!restoring)w.origin=source;
    if(!motion)return;
    const rect=w.el.getBoundingClientRect();
    const from=restoring?fromRect(w.task.getBoundingClientRect(),rect):launchTransform(source,rect);
    const duration=restoring?340:source?480:360;
    const opening=animate(w.el,[
      {opacity:.15,transform:from},
      {opacity:1,offset:.32},
      {opacity:1,transform:"none"}
    ],duration);
    // Keep the desktop behind a growing window until its last frame.
    if(opening){
      surface.classList.add("launching");
      const finish=()=>{
        if(w.opening===opening){surface.classList.remove("launching");w.opening=null;}
      };
      w.opening=opening;
      opening.finished.then(finish,finish);
      // A backgrounded browser can suspend the animation clock mid-launch.
      setTimeout(()=>{
        if(transitions.get(w.el)===opening)stopTransition(w.el);
        finish();
      },duration+150);
    }
    if(restoring)return;
    revealPanel(selected,source?145:75);
    animate(w.task,[{opacity:.1,transform:"translateY(18px)"},{opacity:1,transform:"none"}],330);
  }
  function leaveWindow(w,closing){
    const el=w.el;
    stopTransition(el);
    let effect;
    if(motion){
      const bounds=el.getBoundingClientRect();
      const target=closing?launchTransform(w.origin,bounds):fromRect(w.task.getBoundingClientRect(),bounds);
      const duration=closing?285:265;
      effect=animate(el,[
        {opacity:1,transform:"none",easing:"cubic-bezier(.46,0,.72,.48)"},
        {opacity:0,transform:target}
      ],duration,0,"both");
      if(effect){
        el.classList.add("leaving");
        // An offscreen frame can pause its animation timeline. Finish removing
        // this window even then, without canceling a subsequent reopen.
        setTimeout(()=>{
          if(transitions.get(el)===effect)stopTransition(el);
        },duration+70);
      }
    }
    // A departing window is immediately removed from navigation and hit testing.
    el.hidden=true;
    el.inert=true;
    return effect;
  }
  function chime() {
    if(!sound) return;
    try{
      audio ||= new AudioContext();
      if(audio.state === "suspended") audio.resume();
      const o = audio.createOscillator(), g = audio.createGain(), now = audio.currentTime;
      o.frequency.value = 660;
      g.gain.setValueAtTime(.045,now); g.gain.exponentialRampToValueAtTime(.0001,now+.14);
      o.connect(g); g.connect(audio.destination); o.start(); o.stop(now+.15);
    } catch { sound=false; notice("Sound is unavailable in this browser."); }
  }
  all("[data-pic]").forEach(e => e.prepend(icon(e.dataset.pic)));

  // Each section keeps its original DOM, form state and scroll position.
  // There is exactly one Explorer frame and one running task.
  const views=new Map(), tabs=new Map(), order=[];
  const frame=node("section","window"), task=node("button");
  const columns=$("#top .explorer"), folders=$("#folders");
  const strip=$("#folder-tabs"), path=$("#path");
  const bar=$("#chrome").content.firstElementChild.cloneNode(true);
  const status=$("#statusbar").content.firstElementChild.cloneNode(true);
  const explorer={el:frame,task,placed:false};
  let selected=null, currentTab=null;
  frame.hidden=task.hidden=true;
  frame.id="explorer-window"; frame.tabIndex=-1;
  task.dataset.task="explorer"; task.setAttribute("aria-controls",frame.id);
  tasks.append(task);
  $("[data-pic]",status).prepend(icon("desktop"));
  const tools=$(".toolbar");
  const foldersButton=$("[data-action=folders]",tools);
  const doneFolders=$("[data-action=done-folders]",folders);
  tools.append($(".address"));
  $("#top").append($(".home"));
  frame.append(bar,$(".menu-row"),tools,$("#folder-strip"),columns,status);
  desk.append(frame);
  const destinations=["top","work","toolkit","approach","about","profile","contact","bin","help"];
  for(const [id,title] of labels){
    const view=document.getElementById(id);
    view.hidden=true;
    if(id!=="top")view.classList.add("document");
    view.setAttribute("role","tabpanel");
    view.tabIndex=id==="top"?-1:0;
    const study=view.matches(".full-study");
    columns.append(view);
    views.set(id,{id,title,view,study,side:id==="top"});
    if(!path.querySelector('option[value="'+id+'"]')){
      const option=node("option","",study?"QA Expertise / "+title:title);
      option.value=id; path.append(option);
    }
    if(study)continue;
    const item=node("div","folder-item");
    item.setAttribute("role","presentation");
    const tab=node("button","folder-tab");
    tab.id="tab-"+id;tab.title=title;tab.dataset.folder=id;
    tab.setAttribute("role","tab");
    tab.setAttribute("aria-controls",id);
    tab.setAttribute("aria-label",title);
    tab.append(icon(view.dataset.icon),node("span","",title));
    const close=node("button","tab-close","×");
    close.dataset.remove=id;close.title="Close "+title+" tab";
    close.setAttribute("aria-label",close.title);
    item.append(tab,close);
    tabs.set(id,{id,tab,item,close,history:[],index:0});
  }
  function folderLink(id){
    const a=link(id,labels.get(id),views.get(id).view.dataset.icon);
    a.className="folder-link";return a;
  }
  $("#section-list div").append(...destinations.slice(0,7).map(folderLink));
  function clamp(n,low,high){return Math.max(low,Math.min(high,n));}
  function place(w,reset=false){
    const el=w.el;
    // CSS owns the entire phone layout, including the visual viewport safe areas.
    if(narrow.matches){
      for(const prop of ["left","top","width","height"])el.style.removeProperty(prop);
      w.placed=false;return;
    }
    const W=desk.clientWidth,H=desk.clientHeight;
    if(el.classList.contains("max")){w.placed=false;return;}
    const fresh=reset||!w.placed;
    const width=Math.min(W-24,fresh?clamp(W*.69,890,1040):el.offsetWidth,W>=990?W-216:W);
    const height=Math.min(H-24,fresh?clamp(H*.85,599,700):el.offsetHeight);
    const left=fresh?(W-width)/2:el.offsetLeft;
    const top=fresh?(H-height)/2:el.offsetTop;
    Object.assign(el.style,{width:Math.round(width)+"px",height:Math.round(height)+"px",
      left:Math.round(clamp(left,0,W-width))+"px",top:Math.round(clamp(top,0,H-height))+"px"});
    w.placed=true;
  }
  const compactExplorer=()=>columns.offsetWidth<=690;
  const foldersCoverPage=()=>folders.classList.contains("mobile-visible");
  function syncPanes(){
    if(!selected||frame.hidden)return;
    const small=compactExplorer();
    if(!small)folders.classList.remove("mobile-visible");
    const cover=foldersCoverPage();
    folders.hidden=small?!cover:!selected.side;
    selected.view.inert=cover;
    $("#section-list").hidden=selected.id==="top";
    foldersButton.setAttribute("aria-pressed",String(!folders.hidden));
    $("[data-action=back]",tools).disabled=!cover&&currentTab.index===0;
    $("[data-action=forward]",tools).disabled=cover||currentTab.index+1>=currentTab.history.length;
    setStatus();
  }
  function toggleFolders(){
    if(!selected||frame.hidden)return;
    const small=compactExplorer();
    if(small)folders.classList.toggle("mobile-visible");
    else selected.side=!selected.side;
    syncPanes();
    if(folders.hidden){
      stopTransition(folders);
      foldersButton.focus({preventScroll:true});
      return;
    }
    if(small){
      folders.scrollTop=0;
      doneFolders.focus({preventScroll:true});
    }
    // A covering panel must remain opaque and fill the window on every frame.
    const from=small?{transform:"scale(1.03)"}:{opacity:.2,transform:"translateX(-46px)"};
    animate(folders,[from,{opacity:1,transform:"none"}],335);
    reveal(all("details:not([hidden])",folders),50);
  }
  function fitTabs(revealCurrent=true){
    if(frame.hidden||!selected)return;
    const overflow=strip.scrollWidth>strip.clientWidth+1;
    const left=$("[data-action=scroll-left]"),right=$("[data-action=scroll-right]");
    // Test against the full strip width, including space occupied by visible arrows.
    const need=overflow && strip.scrollWidth>strip.clientWidth+left.offsetWidth+right.offsetWidth+1;
    left.hidden=right.hidden=!need;
    if(revealCurrent){
      const start=currentTab.item.offsetLeft,end=start+currentTab.item.offsetWidth;
      if(start<strip.scrollLeft)strip.scrollLeft=start;
      else if(end>strip.scrollLeft+strip.clientWidth)strip.scrollLeft=end-strip.clientWidth;
    }
    left.disabled=strip.scrollLeft<=1;
    right.disabled=strip.scrollLeft+strip.clientWidth>=strip.scrollWidth-1;
  }
  strip.addEventListener("scroll",()=>fitTabs(false),{passive:true});
  if(window.ResizeObserver)new ResizeObserver(()=>{syncPanes();fitTabs();}).observe(frame);
  function updateTasks(){
    const visible=!frame.hidden;
    for(const el of [frame,task])el.classList.toggle("active",visible);
    frame.classList.toggle("printing",visible);
    task.setAttribute("aria-pressed",String(visible));
    $("#surface").classList.toggle("busy",visible);
    $("#surface").inert=visible&&(narrow.matches||frame.classList.contains("max"));
    syncPanes();fitTabs();
  }
  function address(id){
    if(booting)return;
    const initial=document.body.dataset.initial;
    const dest=initial==="desktop"&&(!id||id==="top")
      ?location.pathname+location.search:"#"+(id||"desktop");
    if(location.hash===dest||(!location.hash && id===initial))return;
    try{window.history.replaceState(null,"",dest);}catch{}
  }
  function setStatus(){
    if(!selected)return;
    if(foldersCoverPage()){$("span",status).textContent="Folders";return;}
    const {id,title}=selected;
    $("span",status).textContent=id==="top"?"6 objects":id==="work"?$("#results").textContent:id==="bin"?"0 objects":title;
  }
  // Each top-level folder owns its history. Drilling into a related example
  // updates its panel, while opening a different folder creates a neighbor.
  function folderFor(page,source){
    if(!page.study)return page.id;
    const folder=source?.closest("#toolkit,#approach")?.id;
    if(folder)return folder;
    if(currentTab && ["toolkit","approach"].includes(currentTab.id) &&
       !frame.hidden && !source && views.get(currentTab.id).view.querySelector('a[href="#'+page.id+'"]')){
      return currentTab.id;
    }
    return "work";
  }
  function scrollPane(page){
    return page.id==="top"?$(".home",page.view):page.view;
  }
  function tabPositions(){
    if(!motion)return [];
    return Array.from(strip.children,item=>[item,item.offsetLeft]);
  }
  function settleTabs(positions){
    for(const [item,start] of positions){
      if(!item.isConnected)continue;
      const dx=start-item.offsetLeft;
      if(dx)animate(item,[{transform:"translateX("+dx+"px)"},{transform:"none"}],280);
    }
  }
  function attachTab(entry){
    const position=currentTab?order.indexOf(currentTab.id)+1:order.length;
    strip.insertBefore(entry.item,strip.children[position]||null);
    order.splice(position,0,entry.id);
    entry.history=[{id:entry.id,scroll:0}];
    entry.index=0;
    if(entry.id==="work"){
      $("#query").value="";$("#category").selectedIndex=0;find();
    }
  }
  function selectTab(entry,next,step,entering){
    const prior=selected, previousTab=currentTab;
    const isNew=!entry.item.isConnected;
    const positions=isNew&&!entering?tabPositions():[];
    if(prior){
      previousTab.history[previousTab.index].scroll=scrollPane(prior).scrollTop;
      if(prior!==next){
        if(prior.study)path.querySelector('option[value="'+prior.id+'"]').textContent="QA Expertise / "+prior.title;
        prior.view.hidden=true;
        prior.view.removeAttribute("aria-labelledby");
      }
      if(previousTab!==entry){
        previousTab.item.classList.remove("current");
        previousTab.tab.setAttribute("aria-selected","false");
        previousTab.close.tabIndex=previousTab.tab.tabIndex=-1;
      }
    }
    if(isNew)attachTab(entry);
    const {history}=entry;
    const {id,title,view}=next;
    if(step)entry.index+=step;
    else if(history[entry.index].id!==id){
      if(id===entry.id && history[entry.index-1]?.id===id)entry.index--;
      else{
        history.splice(++entry.index);
        history.push({id,scroll:0});
      }
    }
    selected=next;currentTab=entry;
    const {tab,item}=entry;
    view.hidden=false;
    view.setAttribute("aria-labelledby",tab.id);
    tab.setAttribute("aria-controls",id);
    tab.title=next.study?labels.get(entry.id)+" / "+title:title;
    scrollPane(next).scrollTop=history[entry.index].scroll;
    item.classList.add("current");
    tab.setAttribute("aria-selected","true");
    tab.tabIndex=entry.close.tabIndex=0;
    path.value=id;
    if(next.study)path.selectedOptions[0].textContent=tab.title;
    const up=$("[data-action=up]");
    up.title=id==="top"?"Up to Desktop":"Up to "+labels.get(next.study?entry.id:"top");
    up.setAttribute("aria-label",up.title);
    task.title=title;task.setAttribute("aria-label",title);
    frame.setAttribute("aria-label",title);
    for(const label of [$(".caption",bar),task])label.replaceChildren(icon(view.dataset.icon),node("span","",title));
    if(entering||!motion)return;
    settleTabs(positions);
    if(isNew)animate(item,[
      {opacity:.1,transform:"translateY(14px) scaleX(.65)"},
      {opacity:1,transform:"none"}
    ],320);
    if(prior===next)return;
    const left=step<0 || (previousTab===entry?!next.study:order.indexOf(previousTab.id)>order.indexOf(entry.id));
    const travel=(left?-1:1)*(narrow.matches?36:64);
    animate(view,[{opacity:.18,transform:"translateX("+travel+"px)"},{opacity:1,transform:"none"}],325);
    animate($(".caption .ico",bar),[{transform:"scale(.4) rotate(-20deg)"},{transform:"scale(1.23)"},{transform:"none"}],390);
    if(isNew || (next.study && !step))revealPanel(next,45);
  }
  function openView(id,{folder,focus=true,source=null,step=0}={}){
    const next=views.get(id);
    if(!next)return;
    const entry=tabs.get(folder||folderFor(next,source));
    const origin=source?.getBoundingClientRect();
    dismiss();
    folders.classList.remove("mobile-visible");
    const entering=frame.hidden,restoring=entering&&!task.hidden;
    if(entering)stopTransition(frame);
    if(task.hidden){
      clearTabs();
      setMaximized(true);
    }
    frame.hidden=task.hidden=frame.inert=false;
    if(entering)place(explorer);
    selectTab(entry,next,step,entering);
    address(id);updateTasks();
    if(focus)entry.tab.focus({preventScroll:true});
    if(entering){
      enterWindow(explorer,restoring,origin);
      if(focus)chime();
    }
  }
  function activateTab(folder){
    const entry=tabs.get(folder);
    openView(entry.history[entry.index].id,{folder});
  }
  function navigate(step){
    const target=currentTab?.history[currentTab.index+step];
    if(target)openView(target.id,{folder:currentTab.id,step});
  }
  function clearTabs(){
    if(selected){
      if(selected.study)path.querySelector('option[value="'+selected.id+'"]').textContent="QA Expertise / "+selected.title;
      selected.view.hidden=true;
      selected.view.removeAttribute("aria-labelledby");
    }
    strip.replaceChildren();
    order.length=0;currentTab=selected=null;
  }
  function closeTab(id){
    const position=order.indexOf(id);
    if(position<0)return;
    if(order.length===1){hideExplorer(true);return;}
    const positions=tabPositions();
    order.splice(position,1);tabs.get(id).item.remove();
    if(currentTab.id===id)activateTab(order[Math.min(position,order.length-1)]);
    else {updateTasks();currentTab.tab.focus({preventScroll:true});}
    settleTabs(positions);
  }
  function hideExplorer(close=false){
    if(frame.hidden)return;
    dismiss();gesture=null;
    const leaving=leaveWindow(explorer,close);
    if(close){
      task.hidden=true;explorer.placed=false;
      const cleanup=()=>{if(task.hidden)clearTabs();};
      if(leaving)leaving.finished.then(cleanup,cleanup);
      else cleanup();
    }
    updateTasks();address(null);
    (close?$("#start"):task).focus({preventScroll:true});
  }
  function desktop(){
    if(!frame.hidden)hideExplorer();
    else if(!task.hidden&&currentTab)activateTab(currentTab.id);
    else notice("Select a desktop icon to open a folder.");
  }
  function setMaximized(max){
    frame.classList.toggle("max",max);
    const button=$("[data-action=max]",bar);
    button.title=max?"Restore":"Maximize";
    button.setAttribute("aria-label",button.title);
  }
  function maximize(w){
    if(frame.hidden)return;
    stopTransition(w.el);
    const before=w.el.getBoundingClientRect();
    setMaximized(!w.el.classList.contains("max"));
    if(!w.el.classList.contains("max"))place(w);
    updateTasks();
    const after=w.el.getBoundingClientRect();
    animate(w.el,[{transform:fromRect(before,after)},{transform:"none"}],260);
  }
  // Some mobile browsers resize only the visual viewport when their controls
  // or keyboard appear. Respect pinch zoom instead of chasing its dimensions.
  const viewport=window.visualViewport;
  function fitViewport(){
    if(!narrow.matches || (viewport && Math.abs(viewport.scale-1)>.02)){
      root.style.removeProperty("--visible-height");
      return;
    }
    const height=viewport?.height||window.innerHeight;
    if(height>0)root.style.setProperty("--visible-height",Math.floor(height)+"px");
  }
  let fitFrame=0;
  function queueFit(){
    if(fitFrame)return;
    fitFrame=requestAnimationFrame(()=>{fitFrame=0;fitViewport();});
  }
  viewport?.addEventListener("resize",queueFit);
  window.addEventListener("pageshow",queueFit);
  window.addEventListener("orientationchange",queueFit);
  document.addEventListener("visibilitychange",()=>{if(!document.hidden)queueFit();});
  function resize(){
    fitViewport();queueFit();
    gesture=null;
    stopTransition(frame);
    if(!frame.hidden)place(explorer,true);
    dismiss();updateTasks();
  }
  window.addEventListener("resize",resize);
  document.addEventListener("dblclick",e=>{
    if(e.target.closest(".bar")&&!e.target.closest("button"))maximize(explorer);
  });
  document.addEventListener("pointerdown",e=>{
    if(!e.target.closest(".popup,[data-menu],#start,[data-action=clock]"))dismiss();
    const el=e.target.closest(".window");
    if(!el)return;
    const handle=e.target.closest(".bar,.grip");
    if(!handle||narrow.matches||el.classList.contains("max")||e.button!==0||e.target.closest("button"))return;
    stopTransition(el);
    gesture={el,handle,resize:handle.classList.contains("grip"),x:e.clientX,y:e.clientY,
      l:el.offsetLeft,t:el.offsetTop,w:el.offsetWidth,h:el.offsetHeight,ptr:e.pointerId};
    handle.setPointerCapture(e.pointerId);
  });
  document.addEventListener("pointermove",e=>{
    const g=gesture;
    if(!g||e.pointerId!==g.ptr)return;
    const dx=e.clientX-g.x,dy=e.clientY-g.y;
    if(g.resize){
      g.el.style.width=clamp(g.w+dx,356,desk.clientWidth-g.l)+"px";
      g.el.style.height=clamp(g.h+dy,260,desk.clientHeight-g.t)+"px";
      syncPanes();
    }else{
      g.el.style.left=clamp(g.l+dx,0,desk.clientWidth-g.w)+"px";
      g.el.style.top=clamp(g.t+dy,0,desk.clientHeight-g.h)+"px";
    }
  });
  for(const event of ["pointerup","pointercancel","lostpointercapture"])document.addEventListener(event,()=>gesture=null);
  strip.addEventListener("keydown",e=>{
    const tab=e.target.closest("[data-folder]");
    if(!tab || e.ctrlKey || e.altKey || e.metaKey)return;
    const i=order.indexOf(tab.dataset.folder);
    if(e.key==="Delete"){e.preventDefault();closeTab(tab.dataset.folder);return;}
    const next={ArrowLeft:(i+order.length-1)%order.length,ArrowRight:(i+1)%order.length,Home:0,End:order.length-1}[e.key];
    if(Number.isInteger(next)){e.preventDefault();activateTab(order[next]);}
  });
  function find(){
    const q=$("#query").value.trim().toLowerCase(), c=$("#category").value;
    let count=0;
    const appeared=[];
    for(const card of all("[data-case]")){
      const wasHidden=card.hidden;
      const doc=views.get(card.dataset.case).view;
      card.hidden=!!((c&&!card.dataset.category.split(" ").includes(c))||!doc.textContent.toLowerCase().includes(q));
      if(!card.hidden)count++;
      if(wasHidden && !card.hidden)appeared.push(card);
    }
    const result=count+" practice area"+(count===1?"":"s");
    $("#results").textContent=result;
    if(selected?.id==="work"){
      setStatus();
      reveal(appeared);
    }
    $("#empty").hidden=count>0;
  }
  $("#finder").addEventListener("input",find);
  $("#finder").addEventListener("reset",()=>requestAnimationFrame(find));
  $("#finder").addEventListener("submit",e=>{
    e.preventDefault();const matches=all("[data-case]:not([hidden])");
    if(matches.length===1)openView(matches[0].dataset.case);
  });
  function slide(n){
    clearTimeout(timer);currentSlide=n;
    all("[data-slide]").forEach((el,i)=>{
      el.hidden=i!==n;
      if(i===n && !frame.hidden&&!folders.hidden)
        animate(el,[{opacity:0,transform:"translateX(8px)"},{opacity:1,transform:"none"}],420);
    });
    all("[data-signal-tab]").forEach((b,i)=>b.setAttribute("aria-pressed",String(i===n)));
    if(motion&&!document.hidden)timer=setTimeout(()=>{
      if($(".lens a:focus")||$(".lens a:hover")){timer=setTimeout(()=>slide((currentSlide+1)%3),signalDelay);}
      else slide((currentSlide+1)%3);
    },signalDelay);
  }
  document.addEventListener("visibilitychange",()=>slide(currentSlide));
  function setTheme(dark){
    root.dataset.theme=dark?"dark":"luna";
    $('meta[name="theme-color"]').content=dark?"#121b46":"#165ad0";
    const name=dark?"Light mode":"Dark mode";
    for(const b of all("[data-action=theme]")){
      b.replaceChildren(icon(dark?"sun":"moon"));
      if(b.id==="phone-theme")b.setAttribute("aria-label",name);
      else b.append(document.createTextNode(name));
      b.title="Switch to "+name.toLowerCase();
      if(!booting)animate($(".ico",b),[{transform:"rotate(-95deg) scale(.45)"},{transform:"none"}],390);
    }
  }
  function setMotion(on){
    motion=on; root.dataset.motion=on?"on":"off";
    const label=on?"Pause motion":"Enable motion";
    const b=$(".dots [data-action=motion]");
    b.title=label;b.setAttribute("aria-label",label);b.textContent=on?"Ⅱ":"▶";
    $("#start-menu [data-action=motion]").replaceChildren(icon("media"),document.createTextNode(label));
    if(on)populateSky();
    else{
      stopTransitions();
      clearPointer();
      for(const ring of all(".tap-ring"))ring.remove();
    }
    slide(currentSlide);
  }
  const timepiece=$("#timepiece"), cal=$("#calendar");
  let monthShown, lastDay;
  function updateClock(){
    const now=new Date(), day=now.toDateString();
    const hours=now.getHours(), mins=now.getMinutes(), secs=now.getSeconds();
    $("#second").style.transform="rotate("+secs*6+"deg)";
    $("#minute").style.transform="rotate("+mins*6+"deg)";
    $("#hour").style.transform="rotate("+(hours*30+mins/2)+"deg)";
    if(day!==lastDay){
      lastDay=day;
      clock.title=now.toLocaleDateString("en-GB",{dateStyle:"full"});
      $("#weekday").textContent=now.toLocaleDateString("en-GB",{weekday:"long"});
      $("#today").textContent=now.toLocaleDateString("en-GB",{day:"numeric",month:"long",year:"numeric"});
      if(!cal.hidden)calendar(monthShown);
    }
    const time=now.toLocaleTimeString("en-US",{hour:"numeric",minute:"2-digit"});
    if(clock.textContent!==time){
      $("#digital").textContent=clock.textContent=time;
      clock.setAttribute("aria-label",time+", "+clock.title);
    }
  }
  function calendar(date=new Date()){
    const month=date.getMonth(), year=date.getFullYear(), now=new Date(), days=$(".dates",cal);
    monthShown=new Date(year,month,1);
    $("strong",cal).textContent=monthShown.toLocaleString("en-GB",{month:"long",year:"numeric"});
    days.replaceChildren();
    for(const d of ["Su","Mo","Tu","We","Th","Fr","Sa"])days.append(node("b","",d));
    const first=monthShown.getDay(),last=new Date(year,month+1,0).getDate();
    for(let d=1-first;d<=last;d++){
      const today=d===now.getDate() && month===now.getMonth() && year===now.getFullYear();
      const day=node("span",today?"today":"",d>0?String(d):"");
      if(today)day.setAttribute("aria-current","date");
      days.append(day);
    }
    cal.hidden=false;
    for(const b of [clock,timepiece])b.setAttribute("aria-expanded","true");
  }

  const gadgets=$("#gadgets");
  function setGadgets(show){
    gadgets.hidden=!show;
    $("#surface").classList.toggle("plain",!show);
    $("#start-menu [data-action=gadgets]").lastChild.textContent=show?"Hide clock":"Show clock";
    if(show)animate(gadgets,[{opacity:0,transform:"translateY(9px)"},{opacity:1,transform:"none"}]);
  }
  function desktopMenu(x,y){
    dismiss();
    menu.replaceChildren(link("top","My Portfolio"),action("search","Search QA expertise"),
      node("hr"),action("gadgets",gadgets.hidden?"Show clock":"Hide clock"),
      action("theme",root.dataset.theme==="dark"?"Light mode":"Dark mode"),
      action("motion",motion?"Pause motion":"Enable motion"),node("hr"),link("help","Help and Support"));
    menu.hidden=false;
    const rect=desk.getBoundingClientRect();
    menu.style.left=clamp(x,rect.left,rect.right-menu.offsetWidth)+"px";
    menu.style.top=clamp(y,rect.top,rect.bottom-menu.offsetHeight)+"px";
    menu.firstElementChild.focus({preventScroll:true});
  }
  document.addEventListener("contextmenu",e=>{
    if(!e.target.matches("body,#surface,#shortcuts,#gadgets,.showcase"))return;
    e.preventDefault();
    desktopMenu(e.clientX,e.clientY);
  });
  function dismiss(){
    for(const popup of all(".popup"))popup.hidden=true;
    if(lastMenu){lastMenu.classList.remove("selected");lastMenu.setAttribute("aria-expanded","false");lastMenu=null;}
    $("#start").setAttribute("aria-expanded","false");clock.setAttribute("aria-expanded","false");
    timepiece.setAttribute("aria-expanded","false");
  }
  function showMenu(b){
    // Use the final window position even if the user opens a menu mid-animation.
    stopTransition(frame);
    const rect=b.getBoundingClientRect();
    const options={
      File:[link("profile"),action("print","Print résumé…"),link("contact"),node("hr"),action("close-tab","Close tab"),action("close","Close window")],
      NewTab:destinations.map(folderLink),
      Edit:[action("copy","Copy email address"),action("search","Find a skill…")],
      View:[action("icons","Large icons"),action("list","List"),action("folders","Toggle folders"),action("show","Show Desktop")],
      Views:[action("icons","Large icons"),action("list","List")],
      Favorites:[link("automation-scripting"),link("crash-diagnostics"),link("database-migrations"),link("profile")],
      Tools:[link("toolkit"),action("theme",root.dataset.theme==="dark"?"Light mode":"Dark mode"),action("motion",motion?"Pause motion":"Enable motion")],
      Help:[link("help"),link("about")]
    };
    menu.replaceChildren(...options[b.dataset.menu]);menu.hidden=false;
    menu.style.top=clamp(rect.bottom,0,desk.clientHeight-menu.offsetHeight)+"px";
    menu.style.left=clamp(rect.left,0,innerWidth-menu.offsetWidth)+"px";
    lastMenu=b;b.classList.add("selected");b.setAttribute("aria-expanded","true");
    reveal(all("a,button",menu));
    menu.firstElementChild.focus({preventScroll:true});
  }
  async function copyEmail(){
    const mail=$("#email");
    try{await navigator.clipboard.writeText(mail.textContent);notice("Email address copied.");}
    catch{
      openView("contact");
      const range=document.createRange();range.selectNodeContents(mail);
      const selection=getSelection(); selection.removeAllRanges();selection.addRange(range);
      notice("Email selected. Use Copy on your device.");
    }
  }
  function doAction(id,btn){
    if(id==="previous"||id==="next"||id==="today"){
      calendar(id==="today"?new Date():new Date(monthShown.getFullYear(),monthShown.getMonth()+(id==="next"?1:-1),1));
      animate($(".dates",cal),[{opacity:.2,transform:"translateX("+(id==="previous"?-14:14)+"px)"},{opacity:1,transform:"none"}]);
      return;
    }
    const startOpen=!startMenu.hidden,calOpen=!cal.hidden;
    dismiss();
    switch(id){
      case "start":
        if(!startOpen){
          startMenu.hidden=false;$("#start").setAttribute("aria-expanded","true");
          animate(startMenu,[{opacity:.25,transform:"translateY(18px) scale(.94)"},{opacity:1,transform:"none"}]);
          for(const column of all(".start-grid > div",startMenu))reveal(all("a,button",column));
          $("a",startMenu).focus({preventScroll:true});
        }
        break;
      case "clock":
        if(!calOpen){calendar();$("[data-action=today]",cal).focus({preventScroll:true});}
        break;
      case "gadgets":setGadgets(gadgets.hidden);store("gadgets",gadgets.hidden?"off":"on");break;
      case "sound":
        sound=!sound;chime();btn.setAttribute("aria-pressed",String(sound));
        btn.title=sound?"Turn sound off":"Turn sound on";btn.setAttribute("aria-label",btn.title);
        notice("Window sounds "+(sound?"on":"off"));break;
      case "theme":setTheme(root.dataset.theme!=="dark");store("desktop-theme",root.dataset.theme);break;
      case "motion":setMotion(!motion);store("motion",root.dataset.motion);break;
      case "folders":case "done-folders":toggleFolders();break;
      case "list":case "icons":
        if(selected?.id!=="top"||foldersCoverPage())openView("top");
        $(".home").classList.toggle("list-view",id==="list");break;
      case "show":desktop();break;
      case "close":hideExplorer(true);break;
      case "close-tab":closeTab(currentTab.id);break;
      case "up":if(selected.id==="top")desktop();else openView(selected.study?currentTab.id:"top");break;
      case "scroll-left":case "scroll-right":
        strip.scrollBy({left:(id==="scroll-left"?-1:1)*Math.max(112,strip.clientWidth*.65),behavior:motion?"smooth":"auto"});break;
      case "min":hideExplorer();break;
      case "max":maximize(explorer);break;
      case "back":if(foldersCoverPage())toggleFolders();else navigate(-1);break;
      case "forward":navigate(1);break;
      case "go":openView(path.value);break;
      case "search":openView("work");$("#query").focus();$("#query").select();break;
      case "copy":copyEmail();break;
      case "print":openView("profile");window.print();break;
    }
  }
  document.addEventListener("click",e=>{
    const b=e.target.closest("a,button");
    if(!b)return;
    if(motion && !b.matches(":disabled")){
      if(e.detail===0 && e.isTrusted){
        const bounds=b.getBoundingClientRect();
        spark("tap-ring",bounds.left+bounds.width/2,bounds.top+bounds.height/2);
      }
      animate(b,[{scale:".93"},{scale:"1.035",offset:.55},{scale:"1"}],310);
    }
    if(b.dataset.task){
      dismiss();
      desktop();
    } else if(b.dataset.folder)activateTab(b.dataset.folder);
    else if(b.dataset.remove)closeTab(b.dataset.remove);
    else if(b.dataset.menu){
      const already=lastMenu===b;dismiss();if(!already)showMenu(b);
    } else if(b.dataset.action)doAction(b.dataset.action,b);
    else if(b.dataset.signalTab)slide(all("[data-signal-tab]").indexOf(b));
    else if(b.matches("a")){
      const id=b.hash.slice(1);
      if(b.getAttribute("href").startsWith("#") && views.has(id) && !e.ctrlKey && !e.metaKey && !e.shiftKey){
        e.preventDefault();openView(id,{source:b});
      }else dismiss();
    }
  });
  document.addEventListener("keydown",e=>{
    if(e.key==="Escape"){
      if(!menu.hidden){const b=lastMenu;dismiss();b?.focus();}
      else if(!startMenu.hidden){dismiss();$("#start").focus();}
      else if(!$("#calendar").hidden)dismiss();
      else if(e.target===$("#query")&&$("#query").value)return;
      else if(foldersCoverPage()&&!frame.hidden)toggleFolders();
      else if(!frame.hidden)closeTab(currentTab.id);
    }
    if(e.altKey&&e.key==="F3"){e.preventDefault();doAction("search");}
    const list=e.target.closest("#menu,#start-menu");
    if(list&&["ArrowDown","ArrowUp"].includes(e.key)){
      const nodes=all("a,button",list), d=e.key==="ArrowDown"?1:-1;
      e.preventDefault();nodes[(nodes.indexOf(e.target)+nodes.length+d)%nodes.length].focus();
    }
  });
  function route(){
    const raw=location.hash.slice(1)||document.body.dataset.initial;
    const id=({skills:"toolkit",process:"approach",experience:"about",main:"top"})[raw]||raw;
    if(id==="desktop"||(!views.has(id)&&document.body.dataset.initial==="desktop")){
      if(!frame.hidden)desktop();else updateTasks();
      return;
    }
    openView(views.has(id)?id:document.body.dataset.initial,{focus:false});
  }
  path.addEventListener("change",()=>openView(path.value));
  window.addEventListener("hashchange",route);
  const sky=$("#scenery");
  function populateSky(){
    if(sky.childElementCount)return;
    const points=document.createDocumentFragment();
    function sprinkle(kind,count,low,high){
      for(let i=0;i<count;i++){
        const dot=node("i",kind);
        dot.style.left=(Math.random()*98+1)+"%";
        dot.style.top=(low+Math.random()*(high-low))+"%";
        dot.style.setProperty("--period",(3+Math.random()*4).toFixed(2)+"s");
        dot.style.animationDelay=(-8*Math.random()).toFixed(2)+"s";
        points.append(dot);
      }
    }
    sprinkle("star",narrow.matches?22:46,1,43);
    sprinkle("firefly",narrow.matches?7:16,68,98);
    points.append(node("i","meteor"),node("i","meteor second-pass"));
    const flock=node("div","flock");
    for(let i=0;i<5;i++)flock.append(node("i","bird"));
    points.append(flock);
    sky.append(points);
  }

  // Cursor feedback is transient. Touch gets a tap ring and keeps native scrolling.
  const pointer=$("#pointer");
  let lastPoint=null, distance=0;
  function clearPointer(){
    root.classList.remove("using-mouse");
    lastPoint=null; distance=0;
    for(const n of all(".trail"))n.remove();
  }
  function spark(cls,x,y){
    const particle=node("i",cls);
    particle.setAttribute("aria-hidden","true");
    particle.style.left=x+"px";particle.style.top=y+"px";
    particle.addEventListener("animationend",()=>particle.remove(),{once:true});
    document.body.append(particle);
  }
  document.addEventListener("pointermove",e=>{
    if(!motion || e.pointerType!=="mouse"){
      if(lastPoint)clearPointer();
      return;
    }
    const x=e.clientX,y=e.clientY;
    pointer.style.transform="translate3d("+x+"px,"+y+"px,0)";
    pointer.classList.toggle("over",!!e.target.closest("button,a,select,summary"));
    const card=e.target.closest("#shortcuts a,.tiles a,.case-card,.feature-list a,.tool-list a");
    if(card && !gesture){
      const bounds=card.getBoundingClientRect();
      card.style.setProperty("--light-x",Math.round(x-bounds.left)+"px");
      card.style.setProperty("--light-y",Math.round(y-bounds.top)+"px");
    }
    root.classList.add("using-mouse");
    if(lastPoint&&!gesture){
      const length=Math.hypot(x-lastPoint.x,y-lastPoint.y);
      if(length<7 || e.timeStamp-lastPoint.time<16)return;
      distance+=length;
      const check=distance>=100;
      spark(check?"trail check":"trail",lastPoint.x,lastPoint.y);
      if(check)distance=0;
    }
    lastPoint={x,y,time:e.timeStamp};
  });
  root.addEventListener("pointerleave",clearPointer);
  window.addEventListener("blur",()=>{clearPointer();gesture=null;});
  document.addEventListener("pointerdown",e=>{
    if(e.pointerType!=="mouse"||e.target.closest("select"))clearPointer();
    if(!motion || e.button!==0 || e.target.closest("select,input,.grip"))return;
    if(e.pointerType==="mouse")animate($("#pointer svg"),[{transform:"scale(.78)"},{transform:"scale(1.22)"},{transform:"scale(1)"}]);
    if(e.target.closest("a,button,summary"))spark("tap-ring",e.clientX,e.clientY);
  });
  setTheme(read("desktop-theme")!=="luna");
  $("[data-action=sound]").setAttribute("aria-pressed","false");
  root.classList.add("xp");
  fitViewport();queueFit();
  updateClock();setInterval(()=>{if(!document.hidden)updateClock();},1000);
  document.addEventListener("visibilitychange",()=>{if(!document.hidden)updateClock();});
  route();booting=false;setMotion(motion);
  setGadgets(read("gadgets")!=="off");
  showDesktop();
  reduced.addEventListener?.("change",()=>{if(!read("motion"))setMotion(!reduced.matches);});
})();

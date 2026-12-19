(() => {
  "use strict";
  const $ = (selector, root = document) => root.querySelector(selector);
  const all = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const root = document.documentElement, desk = $("#main"), tasks = $("#tasks");
  const win = new Map();
  const narrow = matchMedia("(max-width:760px), (max-height:530px)");
  const labels = new Map(all("#main > [data-title]").map(s => [s.id,s.dataset.title]));
  const menu = $("#menu"), startMenu = $("#start-menu"), clock = $("#clock");
  const historyList = [], signalDelay = 5000;
  let booting = true, index = -1, z = 1, active = null, gesture, lastMenu, timer, alertTimer, audio;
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
  function showDesktop(){
    if(!motion || active)return;
    reveal(all("#shortcuts a"),35);
    reveal(all(".signature > .ico,.signature strong,.signature .job,.signature .enter"),75);
    animate($("#taskbar"),[{transform:"translateY(100%)"},{transform:"none"}],330);
    reveal([$("#display")],110);
  }
  // The final bounds are always set by the regular desktop or phone layout.
  // Animate a transform back to those bounds without changing layout on every frame.
  function fromRect(from,to){
    return "translate("+(from.left-to.left)+"px,"+(from.top-to.top)+"px) scale("+
      from.width/to.width+"," +from.height/to.height+")";
  }
  function enterWindow(w,restoring,source){
    if(!motion)return;
    const rect=w.el.getBoundingClientRect();
    const start=restoring?w.task.getBoundingClientRect():source;
    let from="translateY(24px) scale(.96)";
    if(start && start.width && start.height){
      if(restoring)from=fromRect(start,rect);
      else{
        const amount=narrow.matches ? .12 : .28;
        const x=(start.left+start.width/2-rect.left)*amount;
        const y=(start.top+start.height/2-rect.top)*amount;
        from="translate("+x+"px,"+y+"px) scale("+(1-amount)+")";
      }
    }
    animate(w.el,[{opacity:.08,transform:from},{opacity:1,transform:"none"}],restoring?290:260);
    if(restoring)return;
    const items=all(".tiles a,.case-card:not([hidden]),.tool-list a",w.view);
    reveal(items.length?items:all(":scope > .intro,:scope > h2,:scope > .commands",w.view),50);
    animate(w.task,[{opacity:.25,transform:"translateY(10px)"},{opacity:1,transform:"none"}]);
  }
  function leaveWindow(w,closing){
    const el=w.el;
    stopTransition(el);
    const visible=motion && (!narrow.matches || w===active);
    if(visible){
      const target=closing?"translate(5%,5%) scale(.90)":fromRect(w.task.getBoundingClientRect(),el.getBoundingClientRect());
      const effect=animate(el,[{opacity:1,transform:"none"},{opacity:0,transform:target}],closing?165:245,0,"both");
      if(effect)el.classList.add("leaving");
    }
    // A departing window is immediately removed from navigation and hit testing.
    el.hidden=true;
    el.inert=true;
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

  // Preserve the original documents and their link targets, even when opened offline.
  for(const [id,title] of labels){
    const view = document.getElementById(id);
    const el = node("section","window"); el.hidden=true; el.tabIndex=-1;
    el.setAttribute("aria-label",title); el.dataset.window=id;
    const bar = $("#chrome").content.firstElementChild.cloneNode(true);
    $(".caption",bar).append(icon(view.dataset.icon),node("span","",title));
    const task = node("button"); task.hidden=true; task.dataset.task=id; task.title=title;
    task.setAttribute("aria-label",title); task.append(icon(view.dataset.icon),node("span","",title));
    const status = $("#statusbar").content.firstElementChild.cloneNode(true);
    $("[data-pic]",status).prepend(icon("desktop"));
    $("span",status).textContent = id==="top"?"6 objects":id==="work"?"9 practice areas":id==="bin"?"0 objects":title;
    view.replaceWith(el);
    el.append(bar);
    if(id !== "top" && id !== "bin"){
      const nav = node("div","child-nav");
      nav.append(link("top","My Portfolio","pc"));
      if(view.matches(".full-study")) nav.append(link("work","QA Expertise","expertise"));
      else if(id!=="profile") nav.append(link("profile","My Résumé","resume"));
      if(id!=="contact") nav.append(link("contact","Contact Me","mail"));
      el.append(nav);
    }
    if(id !== "top"){
      view.classList.add("document"); view.tabIndex=0;
    }
    el.append(view,status); tasks.append(task);
    win.set(id,{el,bar,view,status,task,id,placed:false});
  }
  function clamp(n,low,high){ return Math.max(low,Math.min(high,n)); }
  function place(w, reset=false) {
    const el=w.el;
    // Mobile windows are constrained by CSS on all four sides. A measurement taken
    // before a browser toolbar settles must never become a permanent pixel offset.
    if(narrow.matches){
      for(const prop of ["left","top","width","height"])el.style.removeProperty(prop);
      w.placed=false;
      return;
    }
    if(el.classList.contains("max")) return;
    const W=desk.clientWidth, H=desk.clientHeight;
    const home=w.id==="top", fresh=reset||!w.placed;
    const delta=(Array.from(labels.keys()).indexOf(w.id)%4)*15;
    const preferredWidth=home?clamp(W*.67,878,1000):w.id==="work"?811:732;
    const preferredHeight=home?clamp(H*.82,H<641?521:588,675):w.id==="work"?clamp(H*.87,610,678):w.id==="bin"?285:w.id==="contact"?478:585;
    const width=Math.min(W-24,fresh?(w.id==="bin"?472:preferredWidth):el.offsetWidth,home&&W>=990?W-216:W);
    const height=Math.min(H-24,fresh?preferredHeight:el.offsetHeight);
    const left=fresh?(W-width)/2+(home?0:delta+5):el.offsetLeft;
    const top=fresh?(H-height)/2+(home?0:delta-9):el.offsetTop;
    Object.assign(el.style,{width:Math.round(width)+"px",height:Math.round(height)+"px",
      left:Math.round(clamp(left,0,W-width))+"px",top:Math.round(clamp(top,0,H-height))+"px"});
    w.placed=true;
  }
  function syncPanes(){
    const home=win.get("top");
    if(home.el.hidden)return;
    const small=home.el.clientWidth<=690;
    const side=$("#folders");
    if(!small)side.classList.remove("mobile-visible");
    $("[data-action=folders]").setAttribute("aria-pressed",small?side.classList.contains("mobile-visible"):!side.hidden);
  }
  function updateTasks() {
    const only=active?.id;
    win.forEach(w=>{
      const top=w.id===only;
      w.task.classList.toggle("active",top); w.el.classList.toggle("active",top);
      w.task.setAttribute("aria-pressed",String(top));
      w.el.inert=w.el.hidden||(narrow.matches&&!top);
      w.el.classList.toggle("printing",top);
    });
    $("#surface").classList.toggle("busy",!!active);
    $("#shortcuts").inert=!!active&&narrow.matches;
    $("#display").inert=!!active&&narrow.matches;
    $("[data-action=back]").disabled=index<=0;
    $("[data-action=forward]").disabled=index>=historyList.length-1;
    syncPanes();
  }
  function address(id){
    if(booting)return;
    const dest=document.body.dataset.initial==="desktop"&&(!id||id==="top")
      ?location.pathname+location.search:"#"+(id||"desktop");
    if(location.hash===dest||(!location.hash && id===document.body.dataset.initial))return;
    try { window.history.replaceState(null,"",dest); } catch {}
  }
  function raise(w,remember=true,focus=false){
    if(active!==w){ w.el.style.zIndex=String(++z); active=w; }
    if(remember && historyList[index]!==w.id){
      historyList.splice(++index); historyList.push(w.id);
    }
    address(w.id); updateTasks();
    if(focus) w.el.focus({preventScroll:true});
    const bounds=w.task.getBoundingClientRect(),area=tasks.getBoundingClientRect();
    if(bounds.right>area.right)tasks.scrollLeft+=bounds.right-area.right;
    if(bounds.left<area.left)tasks.scrollLeft-=area.left-bounds.left;
  }
  function openView(id,remember=true,focus=true,source=null){
    const w=win.get(id);
    if(!w)return;
    dismiss();
    $("#folders").classList.remove("mobile-visible");
    const restoring=w.el.hidden&&!w.task.hidden;
    stopTransition(w.el);
    if(w.task.hidden){ tasks.append(w.task); w.task.hidden=false; }
    const entering=w.el.hidden; w.el.hidden=false;
    if(entering)place(w);
    raise(w,remember,focus);
    if(entering) {
      enterWindow(w,restoring,source);
      if(focus)chime();
    }
  }
  function topVisible(){
    return [...win.values()].filter(w=>!w.el.hidden).sort((a,b)=>Number(b.el.style.zIndex)-Number(a.el.style.zIndex))[0];
  }
  function hide(w,close=false){
    if(!w)return;
    leaveWindow(w,close);
    if(close) {
      w.task.hidden=true;w.placed=false;
    }
    const next=topVisible();
    if(next)raise(next,true,true);
    else {active=null;updateTasks();address(null);$("#start").focus({preventScroll:true});}
  }
  let savedDesktop=[];
  function desktop(){
    const visible=[...win.values()].filter(w=>!w.el.hidden).sort((a,b)=>+a.el.style.zIndex - +b.el.style.zIndex);
    if(visible.length){
      savedDesktop=visible.map(w=>w.id);
      visible.forEach(w=>leaveWindow(w,false));active=null;address(null);updateTasks();
      $("#shortcuts a").focus({preventScroll:true});
    } else {
      const toRestore=savedDesktop.filter(id=>!win.get(id).task.hidden);
      if(!toRestore.length){
        notice("Select a desktop icon to open a window.");
        return;
      }
      toRestore.forEach(id=>openView(id,true,false));
    }
  }
  function maximize(w){
    stopTransition(w.el);
    const before=w.el.getBoundingClientRect();
    const max=w.el.classList.toggle("max");
    const b=$("[data-action=max]",w.el);
    b.title=max?"Restore":"Maximize"; b.setAttribute("aria-label",b.title);
    if(!max)place(w);syncPanes();
    const after=w.el.getBoundingClientRect();
    animate(w.el,[{transform:fromRect(before,after)},{transform:"none"}],260);
  }
  function toggleFolders(){
    const side=$("#folders");
    if(win.get("top").el.clientWidth<=690){side.hidden=false;side.classList.toggle("mobile-visible");}
    else side.hidden=!side.hidden;
    syncPanes();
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
    for(const w of win.values()){
      stopTransition(w.el);w.placed=false;if(!w.el.hidden)place(w,true);
    }
    dismiss();updateTasks();
  }
  window.addEventListener("resize",resize);
  document.addEventListener("dblclick",e=>{
    if(e.target.closest(".bar")&&!e.target.closest("button"))maximize(active);
  });
  document.addEventListener("pointerdown",e=>{
    if(!e.target.closest(".popup,[data-menu],#start,[data-action=clock]"))dismiss();
    const el=e.target.closest(".window");
    if(!el)return;
    const w=win.get(el.dataset.window);
    if(w!==active)raise(w);
    if(!e.target.closest("#folders,[data-action=folders]")){$("#folders").classList.remove("mobile-visible");syncPanes();}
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
  document.addEventListener("focusin",e=>{
    const el=e.target.closest(".window");
    if(el&&!el.hidden&&el!==active?.el)raise(win.get(el.dataset.window));
  });
  function find(){
    const q=$("#query").value.trim().toLowerCase(), c=$("#category").value;
    let count=0;
    for(const card of all("[data-case]")){
      const doc=win.get(card.dataset.case).view;
      card.hidden=!!((c&&!card.dataset.category.split(" ").includes(c))||!doc.textContent.toLowerCase().includes(q));
      if(!card.hidden)count++;
    }
    const result=count+" practice area"+(count===1?"":"s");
    $("#results").textContent=result;
    $("span",win.get("work").status).textContent=result;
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
      if(i===n && !win.get("top").el.hidden)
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
    if(!e.target.matches("body,#surface,#shortcuts,#gadgets"))return;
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
    const rect=b.getBoundingClientRect();
    const options={
      File:[link("profile"),action("print","Print résumé…"),link("contact"),action("close","Close")],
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
          reveal(all(".start-grid > div",startMenu));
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
      case "folders":toggleFolders();break;
      case "list":case "icons":$(".home").classList.toggle("list-view",id==="list");break;
      case "show":desktop();break;
      case "close":hide(active,true);break;
      case "min":hide(active);break;
      case "max":maximize(active);break;
      case "back":if(index>0)openView(historyList[--index],false);break;
      case "forward":if(index+1<historyList.length)openView(historyList[++index],false);break;
      case "go":openView($("#path").value);$("#path").value="top";break;
      case "search":openView("work");$("#query").focus();$("#query").select();break;
      case "copy":copyEmail();break;
      case "print":openView("profile");window.print();break;
    }
  }
  document.addEventListener("click",e=>{
    const b=e.target.closest("a,button");
    if(!b)return;
    if(b.dataset.task){
      dismiss();
      const w=win.get(b.dataset.task);
      if(active===w)hide(w);else openView(w.id);
    } else if(b.dataset.menu){
      const already=lastMenu===b;dismiss();if(!already)showMenu(b);
    } else if(b.dataset.action)doAction(b.dataset.action,b);
    else if(b.dataset.signalTab)slide(all("[data-signal-tab]").indexOf(b));
    else if(b.matches("a")){
      dismiss();
      if(b.getAttribute("href").startsWith("#")&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey){
        const id=b.hash.slice(1);if(!win.has(id))return;
        e.preventDefault();openView(id,true,true,b.getBoundingClientRect());
      }
    }
  });
  document.addEventListener("keydown",e=>{
    if(e.key==="Escape"){
      if(!menu.hidden){const b=lastMenu;dismiss();b?.focus();}
      else if(!startMenu.hidden){dismiss();$("#start").focus();}
      else if(!$("#calendar").hidden)dismiss();
      else if(e.target===$("#query")&&$("#query").value)return;
      else if(active)hide(active,true);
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
    if(id==="desktop"||(!win.has(id)&&document.body.dataset.initial==="desktop")){
      if(active)desktop();else updateTasks();
      return;
    }
    openView(win.has(id)?id:document.body.dataset.initial,true,false);
  }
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

document.documentElement.classList.add('js-ready');
const $=(s,root=document)=>root.querySelector(s), $$=(s,root=document)=>[...root.querySelectorAll(s)];
const reduceMotion=window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Subtle animated topographic particle field behind the hero portrait.
function initScene(){
  const canvas=$('#scene');
  if(!canvas||!window.THREE)return;
  try{
    const mobile=matchMedia('(max-width: 700px)').matches;
    const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const scene=new THREE.Scene();
    const camera=new THREE.PerspectiveCamera(42,1,.1,100);
    camera.position.set(0,5.9,12.4);
    camera.lookAt(0,0,0);
    const renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:false,powerPreference:'low-power'});
    renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,mobile?1:1.35));
    renderer.setClearColor(0x000000,0);
    const rings=mobile?42:82, dots=mobile?120:240, total=rings*dots;
    const positions=new Float32Array(total*3), colors=new Float32Array(total*3);
    const radii=new Float32Array(total), angles=new Float32Array(total);
    let n=0;
    for(let r=0;r<rings;r++){
      const radius=.28+(r/(rings-1))*5.3;
      for(let d=0;d<dots;d++){
        const angle=(d/dots)*Math.PI*2;
        radii[n]=radius; angles[n]=angle;
        const tone=.36+.43*(.5+.5*Math.sin(angle*5+radius*2.2));
        colors[n*3]=tone; colors[n*3+1]=tone; colors[n*3+2]=tone;
        n++;
      }
    }
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.BufferAttribute(positions,3).setUsage(THREE.DynamicDrawUsage));
    geometry.setAttribute('color',new THREE.BufferAttribute(colors,3));
    const points=new THREE.Points(geometry,new THREE.PointsMaterial({size:mobile?.026:.019,vertexColors:true,transparent:true,opacity:.8,depthWrite:false,sizeAttenuation:true}));
    const group=new THREE.Group(); group.add(points); scene.add(group);
    group.position.set(mobile?.1:1.25,-.2,0); group.rotation.set(-.12,0,0);
    const target={x:0,y:0}, mouse={x:0,y:0}; let frame=0, paused=document.hidden;
    function resize(){
      const rect=canvas.getBoundingClientRect(); if(!rect.width||!rect.height)return;
      renderer.setSize(rect.width,rect.height,false); camera.aspect=rect.width/rect.height; camera.updateProjectionMatrix();
    }
    resize();
    if('ResizeObserver' in window){const observer=new ResizeObserver(resize);observer.observe(canvas)}else window.addEventListener('resize',resize,{passive:true});
    window.addEventListener('pointermove',e=>{target.x=(e.clientX/innerWidth-.5)*.16;target.y=(e.clientY/innerHeight-.5)*.1},{passive:true});
    function render(time){
      frame=0; if(paused)return;
      const t=reduced?0:time*.00024;
      mouse.x+=(target.x-mouse.x)*.025; mouse.y+=(target.y-mouse.y)*.025;
      group.rotation.y=-.12+mouse.x; group.rotation.x=-.12+mouse.y;
      const attr=geometry.attributes.position;
      for(let i=0;i<total;i++){
        const a=angles[i], r=radii[i], phase=r*3.1-t*1.35+Math.sin(a*2+t*.25)*.66;
        const rr=r+.075*Math.sin(phase);
        const j=i*3; attr.array[j]=Math.cos(a)*rr;
        attr.array[j+1]=.34*Math.cos(phase)+.1*Math.sin(a*3-t*.35);
        attr.array[j+2]=Math.sin(a)*rr;
      }
      attr.needsUpdate=true; renderer.render(scene,camera);
      if(!reduced&&!document.hidden)frame=requestAnimationFrame(render);
    }
    function start(){if(!frame&&!document.hidden)frame=requestAnimationFrame(render)}
    document.addEventListener('visibilitychange',()=>{paused=document.hidden;if(paused){cancelAnimationFrame(frame);frame=0}else start()});
    render(performance.now());
  }catch(err){console.warn('Particle background unavailable; continuing without WebGL.',err)}
}
initScene();

// Natural document scrolling with shared navigation anchors and section reveals.
const loader=$('.loader'),finishLoad=()=>{setTimeout(()=>loader?.classList.add('done'),reduceMotion?0:450)};
function initRotatingHeadline(){
  const headline=$('.hero-display');
  if(!headline)return;
  const phrases=[['DIGITAL','MARKETER'],['VIDEO','EDITOR'],['AI WEB','DEVELOPER']];
  const gs=window.gsap;
  let phraseIndex=0, baseWidth=0, resizeFrame=0, timer=null, timerDeadline=0, remaining=3000, animating=false;
  let activeTimeline=null, activeAnimations=[];
  const cycleMs=3000, exitStagger=reduceMotion?0:0.03;
  const exitDuration=reduceMotion?0.25:0.35+8*exitStagger+.08;
  const nextDelay=Math.max(0,cycleMs-exitDuration*1000);
  const bezier=(x1,y1,x2,y2)=>progress=>{
    const cx=3*x1,bx=3*(x2-x1)-cx,ax=1-cx-bx;
    const cy=3*y1,by=3*(y2-y1)-cy,ay=1-cy-by;
    let t=progress;
    for(let i=0;i<5;i++){const x=((ax*t+bx)*t+cx)*t-progress,dx=(3*ax*t+2*bx)*t+cx;if(Math.abs(dx)<1e-5)break;t=Math.max(0,Math.min(1,t-x/dx))}
    return ((ay*t+by)*t+cy)*t;
  };
  const exitEase=bezier(.64,0,.78,0);
  function letters(selector){return $$(selector,headline)}
  function renderPhrase(index,fit=true){
    phraseIndex=index;
    const words=phrases[index], masks=$$('.hero-display-line',headline);
    headline.setAttribute('aria-label',words.join(' '));
    words.forEach((word,lineIndex)=>{
      const track=document.createElement('span');track.className='hero-title-track';
      [...word].forEach(char=>{const letter=document.createElement('span');letter.className='hero-title-letter';letter.textContent=char;letter.setAttribute('aria-hidden','true');track.append(letter)});
      masks[lineIndex].replaceChildren(track);
    });
    if(fit)applyFit();
  }
  function applyFit(){
    const masks=$$('.hero-display-line',headline),tracks=$$('.hero-title-track',headline);
    if(!tracks.length)return;
    const widths=tracks.map(track=>track.scrollWidth), naturalMax=Math.max(...widths);
    if(!baseWidth)baseWidth=naturalMax;
    const parentWidth=headline.parentElement?.clientWidth||baseWidth;
    const targetWidth=Math.max(1,Math.min(baseWidth,parentWidth));
    headline.style.width=`${targetWidth}px`;
    masks.forEach(mask=>{mask.style.width='100%'});
    const scale=Math.min(1,targetWidth/naturalMax);
    tracks.forEach(track=>track.style.transform=`scaleX(${scale})`);
  }
  function setTimer(delay){
    clearTimeout(timer);remaining=delay;
    if(document.hidden)return;
    timerDeadline=performance.now()+delay;
    timer=setTimeout(()=>{timer=null;remaining=0;leavePhrase()},delay);
  }
  function animate(direction,onComplete){
    const white=letters('.hero-display-white .hero-title-letter'),grey=letters('.hero-display-grey .hero-title-letter');
    const all=[...white,...grey];
    animating=true;
    if(gs){
      const timeline=gs.timeline({onComplete:()=>{activeTimeline=null;animating=false;onComplete?.()}});
      activeTimeline=timeline;
      if(reduceMotion){
        if(direction==='in')timeline.fromTo(all,{opacity:0},{opacity:1,duration:.25,stagger:.012,ease:'power1.out'});
        else timeline.to(all,{opacity:0,duration:.25,stagger:.012,ease:'power1.in'});
      }else if(direction==='in'){
        timeline.fromTo(white,{yPercent:110,opacity:0},{yPercent:0,opacity:1,duration:.4,stagger:.035,ease:bezier(.76,0,.24,1)},0);
        timeline.fromTo(grey,{yPercent:110,opacity:0},{yPercent:0,opacity:1,duration:.4,stagger:.035,ease:bezier(.76,0,.24,1)},.08);
      }else{
        timeline.to(white,{yPercent:-110,opacity:0,duration:.35,stagger:.03,ease:exitEase},0);
        timeline.to(grey,{yPercent:-110,opacity:0,duration:.35,stagger:.03,ease:exitEase},.08);
      }
      if(document.hidden)timeline.pause();
      return;
    }
    const options=(lineDelay,i)=>({duration:reduceMotion?250:(direction==='in'?400:350),delay:reduceMotion?i*12:lineDelay+i*(direction==='in'?35:30),easing:reduceMotion?'ease':(direction==='in'?'cubic-bezier(.76,0,.24,1)':'cubic-bezier(.64,0,.78,0)'),fill:'forwards'});
    activeAnimations=[];
    [white,grey].forEach((group,lineIndex)=>group.forEach((el,i)=>{
      const start=reduceMotion?{opacity:direction==='in'?0:1}:{transform:`translateY(${direction==='in'?110:0}%)`,opacity:direction==='in'?0:1};
      const end=reduceMotion?{opacity:direction==='in'?1:0}:{transform:`translateY(${direction==='in'?0:-110}%)`,opacity:direction==='in'?1:0};
      const animation=el.animate([start,end],options((!reduceMotion&&lineIndex===1)?80:0,i));
      if(document.hidden)animation.pause();activeAnimations.push(animation);
    }));
    Promise.all(activeAnimations.map(animation=>animation.finished.catch(()=>{}))).then(()=>{animating=false;activeAnimations=[];onComplete?.()});
  }
  function enterPhrase(initial=false){
    animate('in',()=>{if(initial)finishLoad()});
    setTimer(nextDelay);
  }
  function leavePhrase(){
    if(document.hidden)return;
    animate('out',()=>{renderPhrase((phraseIndex+1)%phrases.length);enterPhrase()});
  }
  function onVisibility(){
    if(document.hidden){
      if(timer){clearTimeout(timer);timer=null;remaining=Math.max(0,timerDeadline-performance.now())}
      activeTimeline?.pause();activeAnimations.forEach(animation=>animation.pause());
    }else{
      activeTimeline?.resume();activeAnimations.forEach(animation=>animation.play());
      if(!timer&&(remaining>0||!animating))setTimer(remaining>0?remaining:nextDelay);
    }
  }
  headline.style.width='max-content';
  phrases.forEach((_,index)=>{renderPhrase(index,false);headline.style.width='max-content';$$('.hero-title-track',headline).forEach(track=>track.style.transform='none');baseWidth=Math.max(baseWidth,...$$('.hero-title-track',headline).map(track=>track.scrollWidth))});
  renderPhrase(0,false);applyFit();
  window.addEventListener('resize',()=>{cancelAnimationFrame(resizeFrame);resizeFrame=requestAnimationFrame(applyFit)},{passive:true});
  document.addEventListener('visibilitychange',onVisibility);
  enterPhrase(true);
}
initRotatingHeadline();
function countStat(el){if(el.dataset.counted)return;el.dataset.counted='true';const end=Number(el.dataset.count)||0,suffix=el.dataset.suffix||'',duration=1100,start=performance.now();function tick(now){let p=Math.min(1,(now-start)/duration);p=1-Math.pow(1-p,3);const n=end*p;el.textContent=(end%1?n.toFixed(1):Math.round(n).toLocaleString('en-US'))+suffix;if(p<1)requestAnimationFrame(tick)}requestAnimationFrame(tick)}
if(window.gsap&&window.ScrollTrigger&&!reduceMotion){
  gsap.registerPlugin(window.ScrollTrigger);
  gsap.from('.hero-portrait img',{x:25,y:10,opacity:0,duration:1.05,ease:'power3.out',delay:.2});
  gsap.from('.hero-byline,.hero-divider,.hero-skill-caption,.hero-scroll-link,.hero-description',{y:14,opacity:0,duration:.65,stagger:.09,ease:'power2.out',delay:.58});
  $$('.reveal').forEach(el=>{if(el.closest('.hero'))return;gsap.fromTo(el,{y:22,opacity:0},{y:0,opacity:1,duration:.7,ease:'power2.out',scrollTrigger:{trigger:el,start:'top 89%',once:true},onStart:()=>el.classList.add('is-visible')})});
  $$('.stat strong').forEach(el=>ScrollTrigger.create({trigger:el,start:'top 91%',once:true,onEnter:()=>countStat(el)}));
}else{
  const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add('is-visible');if(entry.target.matches('.stat strong'))countStat(entry.target);observer.unobserve(entry.target)}}),{threshold:.12});
  $$('.reveal,.stat strong').forEach(el=>observer.observe(el));finishLoad();
}
setTimeout(finishLoad,2200);

// Cursor follows the pointer on devices that have a fine pointer.
if(matchMedia('(pointer:fine)').matches){const dot=$('.cursor-dot'),ring=$('.cursor-ring');let x=0,y=0,rx=0,ry=0;document.addEventListener('pointermove',e=>{x=e.clientX;y=e.clientY;dot.style.opacity=ring.style.opacity='1';dot.style.left=x+'px';dot.style.top=y+'px'});(function follow(){rx+=(x-rx)*.18;ry+=(y-ry)*.18;ring.style.left=rx+'px';ring.style.top=ry+'px';requestAnimationFrame(follow)})();$$('a,button,label,input,textarea').forEach(el=>{el.addEventListener('mouseenter',()=>ring.classList.add('hovering'));el.addEventListener('mouseleave',()=>ring.classList.remove('hovering'))})}

// Original mobile navigation menu toggle.
const menuButton=$('.menu-toggle'),nav=$('.desktop-nav');menuButton?.addEventListener('click',()=>{const open=nav.classList.toggle('open');menuButton.setAttribute('aria-expanded',String(open))});

// Local profile-photo preview. The image stays in this browser session and is not uploaded.
$('#profile-upload')?.addEventListener('change',e=>{const file=e.target.files?.[0];if(!file)return;if(!file.type.startsWith('image/'))return alert('Please choose an image file.');const img=$('#profile-preview');img.src=URL.createObjectURL(file);img.hidden=false;$('.portrait-placeholder').hidden=true});

// Project image upload adds a card after a few details are entered.
$('#project-upload')?.addEventListener('change',e=>{const file=e.target.files?.[0];if(!file)return;if(!file.type.startsWith('image/'))return alert('Please choose an image file.');const title=prompt('Project title:');if(!title?.trim()){e.target.value='';return}const category=prompt('Category (for example: META ADS · CAMPAIGN):','YOUR PROJECT')||'YOUR PROJECT';const description=prompt('One sentence about the project:','A project I’m proud of.')||'';const card=document.createElement('article');card.className='project-card reveal is-visible';card.dataset.category=category;const image=document.createElement('div');image.className='project-image';image.style.background='#191a16';const photo=document.createElement('img');photo.src=URL.createObjectURL(file);photo.alt=title.trim();photo.style.cssText='width:100%;height:100%;object-fit:cover';image.append(photo);const info=document.createElement('div');info.className='project-info';const copy=document.createElement('div'),cat=document.createElement('span'),h=document.createElement('h3'),p=document.createElement('p'),arrow=document.createElement('span');cat.className='project-category';cat.textContent=category.toUpperCase();h.textContent=title.trim();p.textContent=description;arrow.className='project-open';arrow.textContent='↗';copy.append(cat,h,p);info.append(copy,arrow);card.append(image,info);$('#project-grid').prepend(card);e.target.value=''});

// Editable example metrics persist in local storage on this device.
const stats=$$('.stat strong');try{const saved=JSON.parse(localStorage.getItem('navaneethStats')||'null');if(saved)stats.forEach((el,i)=>{if(saved[i]!==undefined){el.dataset.count=saved[i];const input=$(`[data-stat-edit="${i}"]`);if(input)input.value=saved[i]}})}catch{}
const editPanel=$('#edit-results');$('.edit-hint')?.addEventListener('click',()=>{editPanel.hidden=false});$('.close-edit')?.addEventListener('click',()=>{editPanel.hidden=true});$('.save-stats')?.addEventListener('click',()=>{const values=$$('[data-stat-edit]').map(input=>Number(input.value));if(values.some(n=>!Number.isFinite(n)||n<0)){alert('Enter a non-negative number for each stat.');return}stats.forEach((el,i)=>{el.dataset.count=values[i];el.dataset.counted='';countStat(el)});try{localStorage.setItem('navaneethStats',JSON.stringify(values))}catch{}editPanel.hidden=true});

// Testimonial carousel.
const quotes=$$('.quote-track blockquote');let quoteIndex=0;function showQuote(index){quotes[quoteIndex].classList.remove('active');quoteIndex=(index+quotes.length)%quotes.length;quotes[quoteIndex].classList.add('active');$('.quote-count').innerHTML=`${String(quoteIndex+1).padStart(2,'0')} <i>/</i> ${String(quotes.length).padStart(2,'0')}`}$('.quote-next')?.addEventListener('click',()=>showQuote(quoteIndex+1));$('.quote-prev')?.addEventListener('click',()=>showQuote(quoteIndex-1));

// No backend is configured: the form validates and opens a ready-to-send email draft.
$('#contact-form')?.addEventListener('submit',e=>{e.preventDefault();const form=e.currentTarget;if(!form.reportValidity())return;const data=new FormData(form),name=String(data.get('name')).trim(),email=String(data.get('email')).trim(),message=String(data.get('message')).trim();const subject=encodeURIComponent(`Portfolio enquiry from ${name}`),body=encodeURIComponent(`${message}\n\nFrom: ${name}\nEmail: ${email}`);const feedback=$('.form-feedback');feedback.textContent='Your email draft is ready. Add your email address in script.js to receive enquiries.';window.location.href=`mailto:hello@navaneeth.com?subject=${subject}&body=${body}`});
$('#year').textContent=new Date().getFullYear();

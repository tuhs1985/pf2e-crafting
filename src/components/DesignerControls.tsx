import { useLayoutEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";

export function Dialog({title,children,cancel,action}:{title:string;action?:ReactNode;children:ReactNode;cancel:()=>void}) {
  const ref=useRef<HTMLDialogElement>(null);
  useLayoutEffect(()=>{
    const dialog=ref.current!;
    dialog.showModal();
    dialog.querySelector<HTMLElement>(".choice")?.focus();
    return ()=>dialog.close();
  },[]);
  return <dialog className="designer layout-dialog" aria-label={title} ref={ref}
    onCancel={e=>{e.preventDefault();cancel()}}>
    <div className="design-heading"><h2>{title}</h2>{action}</div>
    {children}
  </dialog>;
}

// Pointer capture keeps drag events on the grip. No draft updates until a valid drop.
function beginDrag(event:PointerEvent, from:number, move:(to:number)=>void) {
  if (!event.isPrimary || event.button!==0 || document.body.classList.contains("layout-dragging")) return;
  const grip=event.currentTarget as HTMLElement;
  const source=grip.closest<HTMLElement>("[data-sort-row]")!;
  const rows=Array.from(source.parentElement!.querySelectorAll<HTMLElement>(":scope > [data-sort-row]"));
  if (rows.length<2) return;
  event.preventDefault();
  const id=event.pointerId;
  const scroller=source.closest<HTMLElement>(".composer-body,dialog") ??
    (window.matchMedia("(min-width:830px)").matches ? source.closest<HTMLElement>(".crafting-entry-pane") : null);
  const controller=new AbortController();
  const options={signal:controller.signal};
  const x0=event.clientX,y0=event.clientY;
  let x=x0,y=y0,to=from,active=false,frame=0;
  let marker:HTMLElement|undefined;
  function clearMarker() {
    marker?.classList.remove("insert-before","insert-after");
    marker=undefined;
  }
  function bounds() {
    return scroller?.getBoundingClientRect() ?? {top:0,bottom:innerHeight,left:0,right:innerWidth};
  }
  function locate() {
    clearMarker();
    to=from;
    const pane=bounds();
    const boxes=rows.map(row=>row.getBoundingClientRect());
    if (x<boxes[0].left-5 || x>boxes[0].right+5 ||
      y<Math.max(pane.top,boxes[0].top-10) || y>Math.min(pane.bottom,boxes[boxes.length-1].bottom+10)) return;
    const next=boxes.findIndex(box=>y<box.top+box.height/2);
    const slot=next<0?rows.length:next;
    to=slot>from?slot-1:slot;
    if (to===from) return;
    marker=rows[next<0?rows.length-1:next];
    marker.classList.add(next<0?"insert-after":"insert-before");
  }
  function scroll() {
    if (!source.isConnected) return cancel();
    const box=bounds();
    if (x>=box.left && x<=box.right && y>=box.top && y<=box.bottom) {
      const edge=Math.min(52,(box.bottom-box.top)/4);
      const delta=Math.min(0,y-box.top-edge)+Math.max(0,y-box.bottom+edge);
      if (delta) {
        (scroller ?? document.scrollingElement!).scrollTop+=delta/5;
        locate();
      }
    }
    frame=requestAnimationFrame(scroll);
  }
  function cancel() {
    controller.abort();
    cancelAnimationFrame(frame);
    clearMarker();
    document.body.classList.remove("layout-dragging");
    source.classList.remove("moving");
    if (grip.hasPointerCapture(id)) grip.releasePointerCapture(id);
  }
  grip.setPointerCapture(id);
  grip.addEventListener("pointermove",e=>{
    if (e.pointerId!==id) return;
    x=e.clientX; y=e.clientY;
    if (!active) {
      if (Math.hypot(x-x0,y-y0)<5) return;
      active=true;
      source.classList.add("moving");
      document.body.classList.add("layout-dragging");
      frame=requestAnimationFrame(scroll);
    }
    locate();
  },options);
  grip.addEventListener("pointerup",e=>{
    if (e.pointerId!==id) return;
    x=e.clientX; y=e.clientY;
    if (active) locate();
    cancel();
    if (to!==from) move(to);
  },options);
  grip.addEventListener("lostpointercapture",cancel,options);
  grip.addEventListener("pointercancel",cancel,options);
  window.addEventListener("resize",cancel,options);
  window.addEventListener("blur",cancel,options);
  window.addEventListener("keydown",e=>{
    if (e.key==="Escape") {e.preventDefault();cancel();}
  },options);
  window.addEventListener("pointerdown",cancel,{...options,capture:true});
}

type RowProps<T> = {
  items:T[]; index:number; name:string; change:(items:T[])=>void;
  expanded?:ReactNode; children:ReactNode; duplicate?:()=>void; remove?:()=>void; className?:string;
};

export function SortRow<T>({items,index,name,change,children,expanded,duplicate,remove,className=""}:RowProps<T>) {
  const group=useRef<HTMLDivElement>(null);
  const focus=useRef<{direction:string;to:number}|null>(null);
  useLayoutEffect(()=>{
    if (!focus.current) return;
    const list=group.current?.closest("[data-sort-row]")?.parentElement;
    const row=list?.querySelectorAll(":scope > [data-sort-row]")[focus.current.to];
    const target=row?.querySelector<HTMLButtonElement>("."+focus.current.direction+":enabled") ??
      row?.querySelector<HTMLButtonElement>(".sheet-layout-move button:enabled");
    target?.focus();
    focus.current=null;
  },[items]);
  function move(to:number) {
    const ordered=[...items];
    ordered.splice(to,0,...ordered.splice(index,1));
    focus.current={to,direction:to<index?"up":"down"};
    change(ordered);
  }
  return <div data-sort-row className={"design-row "+className}>
    {items.length>1 && <span className="drag-grip" title="Drag to reorder" aria-hidden="true"
      onPointerDown={e=>beginDrag(e,index,move)}/>}
    {children}
    {duplicate && <button aria-label={"Duplicate "+name} title="Duplicate" onClick={duplicate}>⧉</button>}
    {items.length>1 && <div className="sheet-layout-move" ref={group}>
      <button className="up" disabled={index===0} aria-label={"Move "+name+" up"} onClick={()=>move(index-1)}>↑</button>
      <button className="down" disabled={index===items.length-1} aria-label={"Move "+name+" down"} onClick={()=>move(index+1)}>↓</button>
      {remove && <button aria-label={"Remove "+name} onClick={remove}>×</button>}
    </div>}
    {items.length===1 && remove && <button aria-label={"Remove "+name} onClick={remove}>×</button>}
    {expanded}
  </div>;
}

type EditProps<T>={
  title:string; value:T; save:(next:T)=>void; cancel:()=>void; remove?:()=>void;
  sample:(value:T)=>ReactNode;
  validate?:(value:T)=>string; children:(value:T,update:(next:T)=>void)=>ReactNode;
};

export function EditDialog<T>({title,value,save,cancel,remove,validate,sample,children}:EditProps<T>) {
  const [steps,setSteps]=useState([value]);
  const current=steps[steps.length-1];
  const error=validate?.(current);
  return <Dialog title={title} cancel={cancel}
    action={<button disabled={steps.length===1} onClick={()=>setSteps(steps.slice(0,-1))}>Undo</button>}>
    <div className="composer-body">{children(current,next=>setSteps([...steps.slice(-50),next]))}</div>
    {sample(current)}
    {error && <small>{error}</small>}
    <div className="dialog-actions">
      {remove && <button className="remove" onClick={remove}>Remove</button>}
      <button onClick={cancel}>Cancel</button>
      <button className="primary" disabled={!!error} onClick={()=>save(current)}>Apply</button>
    </div>
  </Dialog>;
}

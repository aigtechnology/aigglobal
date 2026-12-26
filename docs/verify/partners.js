// Both the editor and the printable page use the issued coordinates.
export function renderPartners(award,items=[]){
 award.querySelectorAll(".partner-mark").forEach(el=>el.remove());
 award.classList.toggle("partner-top",items.some(p=>p.box.y<30));
 award.classList.toggle("partner-bottom",items.some(p=>p.box.y>30));
 return items.map(({url,label,size,box})=>{
  const mark=document.createElement("div");
  mark.className="partner-mark";
  mark.style.left=box.x+"cqw";
  mark.style.top=box.y+"cqw";
  const caption=document.createElement("span");
  caption.textContent=label;
  caption.style.fontSize=Math.min(1.13,23/Math.max(1,label.length))+"cqw";
  const img=document.createElement("img");
  img.alt=label?"Partner logo":"Authorized partner logo";
  img.draggable=false;
  img.referrerPolicy="no-referrer";
  img.style.height=size+"cqw";
  img.style.width=Math.min(24,size*3.6)+"cqw";
  img.src=url;
  mark.append(caption,img);
  award.append(mark);
  return mark;
 });
}
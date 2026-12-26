// Coordinates are hundredths of the certificate width, including the vertical axis.
export const positions=["top-center","top-left","top-right","bottom-left","bottom-center","bottom-right"];
export const defaults={position:"top-center",size:4.5,dx:0,dy:0};
export const bands={top:[3,12],bottom:[55.5,64.5]};
export function bounds(item){
 const [row,col]=item.position.split("-");
 const [a,b]=bands[row];
 const x={left:16,center:50,right:84}[col],y=(a+b)/2;
 const h=item.size+1.6;
 return {x,y,h,minX:15-x,maxX:85-x,minY:a+h/2-y,maxY:b-h/2-y};
}
export function layout(items){
 if(!Array.isArray(items)||items.length>6)throw Error("Use up to six partner logos.");
 const used=[],ids=new Set();
 return items.map(item=>{
  if(!item||typeof item.enabled!=="boolean"||!positions.includes(item.position))throw Error("Choose a logo position.");
  const {assetId,enabled,position,size,dx,dy}=item;
  if(typeof assetId!=="string"||!/^[a-zA-Z0-9_-]{1,128}$/.test(assetId)||ids.has(assetId))throw Error("Select each image only once.");
  ids.add(assetId);
  if(typeof item.label!=="string"||item.label.trim().length>32||/[\x00-\x1f]/.test(item.label))throw Error("Use a single line of up to 32 characters.");
  if(![size,dx,dy].every(Number.isFinite)||size<2||size>6.5)throw Error("Choose a logo height from 2 to 6.5.");
  const {x,y,h,minX,maxX,minY,maxY}=bounds(item);
  if(dx<minX-1e-6||dx>maxX+1e-6||dy<minY-1e-6||dy>maxY+1e-6)throw Error("Keep logos within the highlighted areas.");
  const box={x:x+dx,y:y+dy,h};
  if(enabled){
   if(used.some(p=>Math.abs(p.x-box.x)<24.5&&Math.abs(p.y-box.y)<(p.h+h)/2+.3))throw Error("Logos would overlap. Choose another position or offset.");
   used.push(box);
  }
  return {assetId,enabled,position,size,dx,dy,label:item.label.trim(),box};
 });
}
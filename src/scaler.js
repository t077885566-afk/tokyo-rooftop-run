// Chooses the picture size so that the display's 60 Hz are met. It steps down quickly and tries larger sizes
// again later, waiting longer each time that turned out to be too much.
export class Scaler{
 constructor(top,start=top,floor=.6){this.top=top;this.floor=Math.min(top,floor*top);this.scale=Math.max(this.floor,Math.min(top,start));this.calm=0;this.wait=4;this.tried=false}
 /** @param mean seconds per frame over the last window. Returns true when the size changed. */
 feed(mean){
  const old=this.scale
  if(mean>.0178){if(this.tried)this.wait=Math.min(64,this.wait*2);this.tried=false;this.calm=0;this.scale=Math.max(this.floor,this.scale*Math.max(.82,Math.sqrt(.0163/mean)))}
  else if(this.scale<this.top&&++this.calm>=this.wait){this.calm=0;this.tried=true;this.scale=Math.min(this.top,this.scale*1.06)}else if(this.calm>=2)this.tried=false
  if(Math.abs(this.scale-old)<.008){this.scale=old;return false}return true
 }
}

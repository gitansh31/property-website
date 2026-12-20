// Keep the printed panel and badge from the source photo in the web version.
const sharp = require('sharp');
const dir='public/assets/records/';
(async()=>{
  await sharp('private/retouched/portrait.png').resize(960).webp({quality:91}).toFile(dir+'portrait.webp');
  const {data:source,info:{width,height}}=await sharp(dir+'ipra.jpg').raw().toBuffer({resolveWithObject:true});
  const retouched=await sharp('private/retouched/award.png').resize(width,height,{fit:'fill'}).raw().toBuffer();
  const ramp=(value,edge)=>Math.min(1,Math.max(0,1-value/edge));
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const X=x/width*760,Y=y/height*564;
    const panel=ramp(Math.max(404-X,X-715,61-Y,Y-532),5);
    const badge=ramp(Math.hypot(X-152,Y-149)-86,7);
    const alpha=Math.max(panel,badge);
    for(let c=0;c<3;c++){
      const i=(y*width+x)*3+c;
      retouched[i]=Math.round(source[i]*alpha+retouched[i]*(1-alpha));
    }
  }
  const image=sharp(retouched,{raw:{width,height,channels:3}});
  await image.jpeg({quality:92,chromaSubsampling:'4:4:4'}).toFile(dir+'award.jpg');
  await image.resize(680).webp({quality:88}).toFile(dir+'award-thumb.webp');
})();

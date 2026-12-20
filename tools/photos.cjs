// Non-generative photo processing. Run from project root with Sharp 0.35.
// Source coordinates refer to 800px long-edge inspection copies.
const sharp = require('sharp');
const src = 'private/source/', dest='public/assets/records/';
const sat = (v,max=1) => Math.min(max,Math.max(0,v));
const smooth = (x,a,b) => {const t=sat((x-a)/(b-a));return t*t*(3-2*t)};
const mix = (a,b,k)=>a+(b-a)*k;
const settings = [
 ['ipra','144556',[22,24,798,23,797,599,23,599],2304,1710],
 ['nar','144759',[39,84,720,86,734,551,36,567],2400,1640],
 ['community','144821',[6,47,798,20,767,523,54,539],2400,1580],
 ['rera','154631',[0,37,594,14,591,775,40,784],1800,2370]
];
// Map the unit square to the photographed page, sampling original pixels.
function projection([x0,y0,x1,y1,x2,y2,x3,y3]){
  const a=x1-x2,b=x3-x2,c=x0-x1+x2-x3,d=y1-y2,e=y3-y2,f=y0-y1+y2-y3;
  const g=(c*e-b*f)/(a*e-b*d),h=(a*f-c*d)/(a*e-b*d);
  return (u,v)=>{
    const den=1+g*u+h*v;
    return [(x0+(x1-x0+g*x1)*u+(x3-x0+h*x3)*v)/den,
            (y0+(y1-y0+g*y1)*u+(y3-y0+h*y3)*v)/den];
  };
}
async function processPhoto([id,stamp,corners,width,height]){
  const {data,info}=await sharp(src+'20261220_'+stamp+'.jpg').removeAlpha().raw().toBuffer({resolveWithObject:true});
  const map=projection(corners), raw={width,height,channels:3}, out=Buffer.alloc(width*height*3);
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    let [sx,sy]=map(x/width,y/height);
    sx=sat(sx*5,info.width-2);sy=sat(sy*5,info.height-2);
    const i=3*(Math.floor(sy)*info.width+Math.floor(sx)),j=i+3*info.width;
    for(let k=0;k<3;k++)out[(y*width+x)*3+k]=Math.round(mix(mix(data[i+k],data[i+k+3],sx%1),mix(data[j+k],data[j+k+3],sx%1),sy%1));
  }
  // Broad paper / varnish brightness field, separate from lettering.
  const w=Math.round(width/6),h=Math.round(height/6);
  const mini=await sharp(out,{raw}).resize(w,h,{fit:'fill'}).raw().toBuffer();
  const small={width:w,height:h,channels:3};
  const fieldRaw=Buffer.alloc(mini.length);
  const radius=id==='ipra'?12:16;
  for(let channel=0;channel<3;channel++){
    for(let y=0;y<h;y++){
      const hist=new Int32Array(256);
      let n=0;
      function column(x,delta){
        if(x<0||x>=w)return;
        for(let row=Math.max(0,y-radius);row<=Math.min(h-1,y+radius);row++){
          hist[mini[3*(row*w+x)+channel]]+=delta;
          n+=delta;
        }
      }
      for(let x=0;x<radius;x++)column(x,1);
      for(let x=0;x<w;x++){
        column(x+radius,1);column(x-radius-1,-1);
        let rank=n*(id==='ipra'?.10:.85),index=0;
        while(rank>hist[index])rank-=hist[index++];
        fieldRaw[(y*w+x)*3+channel]=index;
      }
    }
  }
  const light=await sharp(fieldRaw,{raw:small}).blur(6).raw().toBuffer();
  const lighting=await sharp(light,{raw:small}).resize(width,height,{fit:'fill'}).raw().toBuffer();
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const i=(y*width+x)*3;
    const [X,Y]=map(x/width,y/height);
    const r=out[i],g=out[i+1],b=out[i+2];
    if(id==='nar' || id==='rera'){
      // Correct colour cast and gently level lighting across the page.
      const paper = id==='nar' ? [246,245,242] : [247,243,232];
      const coloured = id==='nar'?smooth(Math.max(r,g,b)-Math.min(r,g,b),32,68):0;
      const strength=id==='nar'? (1-coloured)*smooth(lighting[i+1],95,155):1;
      for(let k=0;k<3;k++){
        const pixel=out[i+k];
        let corrected=(pixel-12)*paper[k]/Math.max(86,lighting[i+k]-12);
        if(id==='nar'){
          const white=paper[k]+Math.min(2,(pixel-188)*.06);
          corrected=mix((pixel-15)*1.32,white,smooth(pixel,140,184));
        }
        out[i+k]=sat(mix(pixel*1.08,corrected,strength),255);
        if(id==='rera'){
          const gray=(g-12)*paper[k]/Math.max(86,lighting[i+1]-12);
          const ink=mix(gray,paper[k],.75*smooth(gray,202,240));
          out[i+k]=sat(mix(ink,corrected,Y>160?.08:.72),255);
        }
      }
    }
    if(id==='community'){
      // Suppress reflected white light locally in the red and yellow bands.
      const distance=Math.min(Math.hypot((X-358)/33,(Y-148)/42),Math.hypot((X-545)/32,(Y-134)/44));
      const mask=1-smooth(distance,.45,1.35);
      const yellow=smooth(Y,140+0.03*(X-350),143+0.03*(X-350));
      const goldInk=smooth(g-b,10,54);
      const veil=sat((b-44)/200)*mask*(Y>154?.46:.70);
      const targets=[mix(175,220,yellow),mix(28+158*goldInk,192,yellow),mix(56,63,yellow)];
      for(let k=0;k<3;k++){
        const pixel=out[i+k];
        const base=(pixel-10)*1.08;
        out[i+k]=sat(mix(base,targets[k],veil),255);
      }
    }
    if(id==='ipra'){
      // Lift contrast in areas obscured by the blue-white reflection.
      const frame=smooth(X,375,379)*(1-smooth(X,430,435)+smooth(X,750,755)+smooth(Y,565,570)+1-smooth(Y,81,86));
      const metal=Math.max(sat(frame),1-smooth(Math.hypot(X-178,Y-180),131,140),smooth(Y,437,475)*smooth(X,31,65)*(1-smooth(X,291,344)));
      const background=[65,23,35];
      const tint=[1.05,1,.93];
      for(let k=0;k<3;k++){
        const value=out[i+k];
        const dark=sat(lighting[i+k]-background[k],105)*.86;
        const adjusted=(value-dark)*238/(238-dark);
        const gold=(value-67)*1.39;
        let result=mix(adjusted,gold,metal)*tint[k];
        // Strongest reflections desaturate the burgundy wood. Reduce only
        // low-chroma highlights, protecting the printed portrait and metal.
        const head=smooth(X,531,551)*(1-smooth(X,633,646))*smooth(Y,244,270)*(1-smooth(Y,367,380));
        const wood=(1-smooth(X,373,378))*(1-metal);
        const woodShade=sat((g-26)/90)*(1-smooth(r-b,17,60));
        const goldPrint=smooth(g-b,1,35);
        const darkWood=[63,22,35][k]+(value-lighting[i+k])*.36;
        const shade=wood*woodShade*(1-goldPrint);
        result=mix(result,darkWood,shade*.94);
        const panel=smooth(X,430,437)*(1-smooth(X,746,753))*smooth(Y,82,88)*(1-smooth(Y,565,571));
        const glare=panel*(1-head)*(1-smooth(r-b,2,52))*smooth(g,38,100)*(1-goldPrint);
        result=mix(result,[61,29,43][k]+(value-lighting[i+k])*.27,glare*.84);
        out[i+k]=sat(result,255);
      }
    }
  }
  const photo=()=>sharp(out,{raw});
  await photo().jpeg({quality:94,chromaSubsampling:'4:4:4'}).toFile(dest+id+'.jpg');
  await photo().resize(680).webp({quality:87}).toFile(dest+id+'-thumb.webp');
  if(process.env.PROOFS)await photo().resize(760,760,{fit:'inside'}).jpeg({quality:94}).toFile(process.env.PROOFS+'/'+id+'.jpg');
}
(async()=>{
  await sharp(src+'IMG-20261220-WA0005.jpg').extract({left:34,top:153,width:319,height:262}).webp({quality:95}).toFile(dest+'devendra.webp');
  for(const set of settings) if(process.argv.length<3||process.argv.includes(set[0]))await processPhoto(set);
})();

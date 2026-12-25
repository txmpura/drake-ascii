// Original ASCII drawing, outside corner to nose. Each symbol gives the
// resting weight of a cell. Mirror the design, then vary the type on each side.
const eyeDrawing = [
  'WBB&&&&BWW@@@@@@@',
  'B%+:::i+o$%&BW@@@',
  '$%BWWW&$oi:.:+&WW',
  'BWW@@@@WWB&%o+o&B',
  'o+o$%&%$oo+o$%&BW',
  ':i:  ..   .:i+%BW',
  'B+:$@W&   i@@&i+B',
  'B&o:iW@+  +W@@W+&',
  'WWB%oi:..:i+o$&BW',
  'W@@@WWB&&%%&BWW@@'
];
const ink = ' .:i+o$%&BW@';

class AlbumArt {
  constructor(canvas, id) {
    this.id = id;
    this.chars = ".,:;-~=+*!?/iltruvxznoakpqbdh0O8964&%$#MBW@";
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', {alpha:false});
    this.running = false;
    this.time = 0;
    this.pointer = null;
    this.density = 6;
    this.frame = this.frame.bind(this);
    this.onVisibility = () => {
      cancelAnimationFrame(this.raf);
      this.last = 0;
      if (!document.hidden) this.frame(performance.now());
    };
    document.addEventListener('visibilitychange', this.onVisibility);
  }

  async load(url) {
    const image = new Image();
    image.src = url;
    await Promise.all([image.decode(), document.fonts.load('500 30px Plex')]);
    this.image = image;
    if (this.id==='habibti') {
      const src = document.createElement('canvas');
      src.width = src.height = image.width;
      const c = src.getContext('2d');
      c.drawImage(image,0,0,src.width,src.height);
      this.source = c.getImageData(0,0,src.width,src.height);
    }
    this.build();
    this.observer = new ResizeObserver(() => {
      if (!this.canvas.offsetWidth) return;
      if (this.columns !== this.columnCount()) this.build();
      else if (this.resize()) this.build();
    });
    this.observer.observe(this.canvas);
  }

  columnCount() {
    const detail = {'maid-of-honour':32,'some-sexy-songs-4-u':18,'her-loss':28,
      'honestly-nevermind':38,'certified-lover-boy':48,'dark-lane-demo-tapes':34,
      'care-package':60,'scorpion':32,'more-life':48,'views':40,
      'if-youre-reading-this-its-too-late':48,'nothing-was-the-same':26,
      'take-care':40,'thank-me-later':26,'so-far-gone':46}[this.id] || 0;
    return (this.canvas.offsetWidth < 500 ? 56 : 68) + this.density * 8 + detail;
  }

  resize() {
    const target = Math.min(1600, Math.max(760, this.canvas.offsetWidth * Math.max(1.6,devicePixelRatio)));
    const w = Math.round(target / (1.2*this.columns));
    const h = Math.round(w*1.6);
    const size = Math.round(w*this.columns*1.2);
    if (this.canvas.width===size && this.tapeFont?.w===w) return false;
    this.canvas.width = this.canvas.height = size;
    this.buffer = this.ctx.createImageData(size,size);
    this.pixels = new Uint32Array(this.buffer.data.buffer);
    this.tapeFont = this.fontTiles(w,h,0);
    return true;
  }

  // Cache individual glyphs at output resolution, never an entire part of the cover.
  fontTiles(w,h,band) {
    const tiles = document.createElement('canvas');
    tiles.width = this.chars.length*w;
    tiles.height = 32*h;
    const c = tiles.getContext('2d',{alpha:false});
    c.imageSmoothingQuality = 'high';
    if (this.ramps) {
      // Tint a single glyph row instead of storing a full-size atlas per color.
      for (let i=0;i<32;i++) {
        c.globalCompositeOperation='source-over';
        c.drawImage(this.atlas,0,i*h,tiles.width,h);
        c.globalCompositeOperation='multiply';
        c.fillStyle=this.ramps[band][i];
        c.fillRect(0,i*h,tiles.width,h);
      }
    } else {
      c.drawImage(this.atlas,0,band*32*32,this.atlas.width,32*32,0,0,tiles.width,tiles.height);
    }
    const pixels = new Uint32Array(c.getImageData(0,0,tiles.width,tiles.height).data.buffer);
    return {w,h,pixels,stride:tiles.width};
  }

  // Pre-rasterize the font in shades derived from the tape and the monochrome inset.
  makeAtlas(palette) {
    const atlas = document.createElement('canvas');

    atlas.width = this.chars.length * 20;
    atlas.height = palette.length * 32;
    const c = atlas.getContext('2d');
    c.font = '500 32px Plex,monospace';
    c.textAlign = 'center';
    palette.forEach((rgb,i) => {
      c.fillStyle = c.strokeStyle = 'rgb(' + rgb.join(',') + ')';
      c.lineWidth = .85;
      for (let j = 0; j < this.chars.length; j++) {
        c.fillText(this.chars[j],j*20+10,i*32+26);
        c.strokeText(this.chars[j],j*20+10,i*32+26);
      }
    });
    this.atlas = atlas;
  }

  // Sample the cover at cell resolution and keep separate type ramps for
  // neutral tones, warm highlights, cold shadows and red accents.
  buildCover() {
    const maid = this.id==='maid-of-honour';
    const towers = this.id==='some-sexy-songs-4-u';
    const dog = this.id==='for-all-the-dogs';
    const loss = this.id==='her-loss';
    const chrome = this.id==='honestly-nevermind';
    const emoji = this.id==='certified-lover-boy';
    const dark = this.id==='dark-lane-demo-tapes';
    const care = this.id==='care-package';
    const scorpion = this.id==='scorpion';
    const life = this.id==='more-life';
    const views = this.id==='views';
    const script = this.id==='if-youre-reading-this-its-too-late';
    const sky = this.id==='nothing-was-the-same';
    const gold = this.id==='take-care';
    const stencil = this.id==='thank-me-later';
    const hearts = this.id==='so-far-gone';
    const colorful = loss || chrome || emoji || dark || life || views || care || sky || gold || stencil;
    const cols = this.columnCount();
    const rows = Math.round(cols/1.6);
    const sample = document.createElement('canvas');
    sample.width = cols;
    sample.height = rows;
    const ctx = sample.getContext('2d');
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(this.image,0,0,cols,rows);
    const {data} = ctx.getImageData(0,0,cols,rows);
    const tones = Array.from({length:colorful?14:5},()=>[0,0,0]);
    const cells = [];
    let seed = 721;
    const random = () => (seed = (Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
    for (let k=0;k<data.length;k+=4) {
      const r=data[k], g=data[k+1], b=data[k+2];
      const peak=script ? 255-Math.min(r,g,b) : Math.max(r,g,b);
      if (peak<(dark?7:17)) continue;
      let band = r>g*1.65 && r>80 ? 4 : b>r*1.18 || g>r*1.16 ? 3 :
        r>g*1.13 ? 2 : r>b*1.06 ? 1 : 0;
      const range = peak-Math.min(r,g,b);
      if (colorful) {
        // Split saturated and pastel tones to keep the chrome and skin highlights.
        const hue = Math.atan2(Math.sqrt(3)*(g-b),2*r-g-b);
        band = range < peak*.09 ? 0 : range < peak*.26 ? 1 :
          2+(Math.round(hue*6/Math.PI)+12)%12;
      }
      const tone = tones[band];
      tone[0]+=script?255:r; tone[1]+=script?255:g; tone[2]+=script?255:b;
      let x=((k/4)%cols+.5)/cols, y=(Math.floor(k/4/cols)+.5)/rows;
      const edge = Math.min(x,y,1-x,1-y);
      const scatter = Math.max(0,1-edge*18);
      x+=(random()-.5)*scatter*.06;
      y+=(random()-.5)*scatter*.06;
      let value = Math.pow(peak/(dog?190:230),towers ? .61 : .8);
      if (this.id==='iceman') value = Math.pow(peak/202,.56);
      if (maid) {
        // Boost the portrait's midtone separation while keeping detail in the flowers.
        const portrait = Math.exp(-(((x-.47)/.24)**2 + ((y-.36)/.27)**2));
        value = (peak-60)/155 + portrait*(peak-152)/260;
      }
      if (loss) value=(.35*r+.5*g+.15*b-47)/170;
      if (chrome) value=Math.pow(peak/221,.72);
      if (dark) value=peak<28 ? (peak-7)/70 : .30+.72*(1-Math.exp(-(peak-28)/55));
      if (emoji) value=peak>243 && range<13 ? .17 : .26+.77*peak/255+.15*range/255;
      if (care) value=Math.pow(peak/210,.59);
      if (scorpion) value=Math.pow(peak/230,.72);
      if (life) value=Math.pow(peak/218,.67);
      if (views) value=Math.pow(peak/207,.85);
      if (script) value=Math.pow(peak/162,.65);
      if (sky) value=(.36*r+.4*g+.24*b+16)/225;
      if (gold) value=Math.pow(peak/220,.64);
      if (stencil) value=peak/255;
      if (hearts) value=Math.pow(peak/194,.7);
      const v = Math.min(1,Math.max(.03,(!colorful && band===4 ? 1 : value)*(1-.64*scatter)));
      cells.push({x,y,band,shade:Math.round(31*v),
        glyph:Math.min(this.chars.length-1,Math.floor((.85*v+.21*random())*this.chars.length)),
        phase:random()*6.28,speed:.6+random()*1.1,dx:0,dy:0});
    }
    if (!this.atlas) {
      this.ramps=tones.map(tone=>{
        const peak = Math.max(1,...tone);
        return Array.from({length:32},(_,i)=>'rgb('+tone.map(v=>255*i/31*v/peak).join(',')+')');
      });
      this.makeAtlas([[255,255,255]]);
    }
    this.columns=cols;
    this.resize();
    const {w,h}=this.tapeFont;
    const fonts=tones.map((_,i)=>i ? this.fontTiles(w,h,i) : this.tapeFont);
    for (const cell of cells) cell.font=fonts[cell.band];
    this.cells=cells;
    this.draw(0);
  }

  build() {
    if (!this.image || !this.canvas.offsetWidth) return;
    if (this.id!=='habibti') return this.buildCover();
    const {data,width} = this.source;
    let seed = 521;
    const random = () => ((seed = Math.imul(1664525,seed)+1013904223 >>> 0) / 4294967296);
    const clamp = (n,max=1) => Math.max(0,Math.min(max,n));
    const sample = (x,y) => 4 * (clamp(Math.floor(x*width),width-1) + width*clamp(Math.floor(y*width),width-1));
    const color = (i) => [data[i],data[i+1],data[i+2]];
    const palette = [];
    for (const [x,y] of [[.64,.35],[.501,.37]]) {
      const [r,g,b] = color(sample(x,y));
      for (let i=0;i<32;i++) {
        const t = i/31;
        palette.push([255*t, 255*t*(g/r)*(.79+.26*t), 255*t*(b/r)*(.58+.5*t)]);
      }
    }
    if (!this.atlas) this.makeAtlas(palette);
    const cells = [];
    this.columns = this.columnCount();
    this.resize();
    const cols = this.columns;
    const rows = Math.round(cols*this.tapeFont.w/this.tapeFont.h);
    // Align the opening to whole tape cells so the two type sizes meet neatly.
    const left = Math.round(.39*cols), right = cols-left;
    const top = Math.round(.349*rows), bottom = Math.round(.452*rows);
    const add = (x,y,value,font,highlight=false) => {
      const glyph = Math.floor(clamp((value*.85+random()*.29-.04)*this.chars.length,this.chars.length-1));
      cells.push({
        x,y,font,glyph,highlight,shade:Math.round(4+value*27),phase:random()*6.28,
        speed:.6+random()*1.1,dx:0,dy:0
      });
    };
    for (let j=Math.floor(-.09*rows); j<rows*1.09; j++) {
      for (let i=Math.floor(-.09*cols); i<cols*1.09; i++) {
        if (i>=left && i<right && j>=top && j<bottom) continue;
        let x = (i+.5)/cols, y = (j+.5)/rows;
        const edge = Math.min(x,y,1-x,1-y);
        const scatter = clamp((.055-edge)*8);
        if (edge<.03 && random() > Math.pow(clamp(1+edge*11),2.6)*.91) continue;
        const k = sample(x,y);
        const luma = data[k]*.3 + data[k+1]*.6 + data[k+2]*.1;
        const v = clamp((luma-150)/76 + (random()-.5)*.15);
        x += (random()-.5)*scatter*scatter*.048;
        y += (random()-.5)*scatter*scatter*.048;
        add(x,y,v*(1-scatter*.8),this.tapeFont);
      }
    }

    const half = Math.max(14,Math.round((right-left)*.66));
    const lines = Math.max(eyeDrawing.length,Math.round((bottom-top)*1.27));
    const scale = this.canvas.width/1.2;
    const w = Math.round((right-left)*scale/(cols*half*2));
    const h = Math.round((bottom-top)*scale/(rows*lines));
    this.eyeFont = this.fontTiles(w,h,1);
    for (let j=0;j<lines;j++) {
      const row = eyeDrawing[Math.round(j*(eyeDrawing.length-1)/(lines-1))];
      for (let i=0;i<half*2;i++) {
        const column = Math.min(i,half*2-i-1);
        const mark = row[Math.round(column*(row.length-1)/(half-1))];
        const v = Math.pow(ink.indexOf(mark)/(ink.length-1),.64);
        const x = (left+(i+.5)*(right-left)/(half*2))/cols;
        const y = (top+(j+.5)*(bottom-top)/lines)/rows;
        const highlight = j===Math.round(.66*(lines-1)) && i%half===Math.floor(half*.47);
        add(x,y,highlight ? 1 : v,this.eyeFont,highlight);
      }
    }
    this.cells = cells;
    this.draw(0);
  }

  setMotion(enabled) {
    this.running = enabled;
    this.pointer = null;
    this.onVisibility();
  }

  frame(now) {
    const elapsed = Math.min((now-(this.last || now))/1000,.08);
    this.last = now;
    if (this.running) {
      this.time += elapsed;
      if (this.pointer && this.pointer.until < this.time) this.pointer = null;
    }
    if (this.cells) this.draw(elapsed);
    if (this.running && !document.hidden) this.raf = requestAnimationFrame(this.frame);
  }

  draw(dt) {
    const ctx = this.ctx, size = this.canvas.width, scale = size / 1.2;
    const t = this.time, p = this.pointer;
    const relax = 1-Math.exp(-dt*9), push = 1-Math.exp(-dt*24);
    const {pixels} = this;
    pixels.fill(0xff000000);
    const breath = Math.sin(t*1.12);
    const maxChar = this.chars.length-1;
    for (const cell of this.cells) {
      const {pixels:tiles,stride,w,h} = cell.font;
      let {x,y,shade,glyph} = cell;
      if (this.running) {
        const wave = Math.sin(t*1.55 - y*8 + x*4);
        const glint = Math.sin(t*cell.speed*2 + cell.phase);
        let dx = 0, dy = 0, power = 0;
        if (p) {
          const a = x-p.x, b = y-p.y;
          const d2 = a*a+b*b;
          if (d2 < .023) {
            const d = Math.sqrt(d2)+.0001;
            power = (1-d/.152)**2;
            const force = power*(.006+cell.speed*.032);
            dx = force*(a/d + glint*.32);
            dy = force*(b/d + wave*.32);
          }
        }
        cell.dx += (dx-cell.dx)*(power ? push : relax);
        cell.dy += (dy-cell.dy)*(power ? push : relax);
        x += cell.dx + .0016 * wave;
        y += cell.dy + .0023 * breath * (y-.5) + .0007*glint;
        shade = Math.min(31,Math.max(1,Math.round(shade+1.55*wave+1.2*glint+breath+12*power)));
        glyph = Math.min(maxChar,Math.max(0,glyph+Math.round(1.4*glint+wave+glint*power*20)));
      } else {
        cell.dx = cell.dy = 0;
      }
      if (cell.highlight) glyph = this.chars.indexOf('*');
      const left = Math.round((x+.1)*scale-w/2);
      const top = Math.round((y+.1)*scale-h/2);
      if (left<0 || left+w>size || top<0 || top+h>size) continue;
      let dst = top*size + left, src = shade*h*stride + glyph*w;
      for (let row=0;row<h;row++,dst+=size,src+=stride) {
        for (let col=0;col<w;col++) {
          const pixel = tiles[src+col];
          if (pixel !== 0xff000000) pixels[dst+col] = pixel;
        }
      }
    }
    ctx.putImageData(this.buffer,0,0);
  }
}






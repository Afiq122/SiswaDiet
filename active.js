// Keep the map isolated from SiswaDiet's global SVG and touch styles.
let leafletReady;
function loadMapLibrary(){
  if(!leafletReady) leafletReady=new Promise((resolve,reject)=>{
    const s=document.createElement('script');
    s.src='leaflet.js';
    s.onload=()=>resolve(window.L);
    s.onerror=()=>{leafletReady=null;reject(Error('Map library unavailable'))};
    document.head.append(s);
  });
  return leafletReady;
}
class ActiveRoute extends HTMLElement {
  connectedCallback(){
    if(this.shadowRoot)return;
    this.attachShadow({mode:'open'}).innerHTML=`
      <link rel="stylesheet" href="leaflet.css">
      <link rel="stylesheet" href="active.css">
      <div id="canvas" hidden></div>
      <div id="fallback"><slot></slot></div>
      <button id="follow" hidden>Recenter</button>
      <button id="retry" hidden>Map offline · Retry</button>`;
    const get=id=>this.shadowRoot.getElementById(id);
    this.canvas=get('canvas');
    this.follow=get('follow');
    this.retry=get('retry');
    this.fallback=get('fallback');
    this.follow.onclick=()=>{
      this.follow.hidden=true;
      if(this.historyMode)this.fit();
      else this.map.setView(this.dot.getLatLng(),17);
    };
    this.retry.onclick=()=>{
      this.retry.hidden=true;
      if(this.map)this.tiles.redraw();
      else this.update(this.segments,this.accuracy,this.historyMode);
    };
  }
  disconnectedCallback(){
    queueMicrotask(()=>{
      if(this.isConnected)return;
      this.resize?.disconnect();
      this.map?.remove();
      this.map=null;
      this.last=null;
    });
  }
  async update(segments,accuracy,historyMode=false){
    this.segments=segments;
    this.accuracy=accuracy;
    this.historyMode=historyMode;
    const end=segments.findLast(g=>g.length)?.at(-1);
    if(!end||!this.isConnected||this.loading)return;
    if(!this.map){
      this.loading=true;
      let L;
      try{L=await loadMapLibrary()}catch{this.retry.hidden=false;return}finally{this.loading=false}
      if(!this.isConnected)return;
      this.canvas.hidden=false;
      this.fallback.hidden=true;
      this.map=L.map(this.canvas,{zoomSnap:1,scrollWheelZoom:false,zoomControl:false,attributionControl:true}).setView(end.slice(0,2),17);
      this.map.attributionControl.setPrefix(false);
      L.control.zoom({position:'topright'}).addTo(this.map);
      this.tiles=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{
        detectRetina:true,maxZoom:19,keepBuffer:1,updateWhenIdle:true,
        attribution:'© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>'
      }).on('tileerror',()=>{this.retry.hidden=false}).on('tileload',()=>{this.retry.hidden=true}).addTo(this.map);
      this.map.on('dragstart',()=>{this.follow.hidden=false});
      this.follow.textContent=historyMode?'Fit route':'Recenter';
      this.lines=L.featureGroup().addTo(this.map);
      const start=segments.find(g=>g.length)[0].slice(0,2);
      L.circleMarker(start,{radius:5,color:'#fff',weight:2,fillColor:'#28203d',fillOpacity:1}).addTo(this.map);
      this.ring=L.circle(start,{radius:0,color:'#7028ce',weight:1,opacity:.35,fillOpacity:.09}).addTo(this.map);
      this.dot=L.circleMarker(start,{radius:8,weight:3,color:'#fff',fillColor:'#6020ad',fillOpacity:1}).addTo(this.map);
      this.resize=new ResizeObserver(()=>this.map?.invalidateSize({pan:false}));
      this.resize.observe(this.canvas);
      this.drawn=[];
      this.render(L);
      if(historyMode)this.fit();
    }else this.render(window.L);
  }
  render(L){
    const end=this.segments.findLast(g=>g.length)?.at(-1);
    if(!end||this.last===end)return;
    this.last=end;
    this.segments.forEach((g,i)=>{
      if(!g.length)return;
      const row=this.drawn[i]??={count:0,
        base:L.polyline([],{color:'#fff',weight:8}).addTo(this.lines),
        path:L.polyline([],{color:'#7227bd',weight:5}).addTo(this.lines)};
      while(row.count<g.length){
        const point=g[row.count++].slice(0,2);
        row.base.addLatLng(point);
        row.path.addLatLng(point);
      }
    });
    const point=end.slice(0,2);
    this.dot.setLatLng(point).bringToFront();
    this.ring.setLatLng(point).setRadius(this.accuracy||0);
    if(!this.historyMode&&this.follow.hidden)this.map.panTo(point,{animate:true,duration:.45});
  }
  fit(){this.map.fitBounds(this.lines.getBounds(),{padding:[30,30],maxZoom:17})}
}
customElements.define('active-route',ActiveRoute);


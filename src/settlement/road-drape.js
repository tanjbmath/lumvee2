// Project each road triangle onto the very same planar terrain faces that
// players see. Following the analytic height only at strip vertices leaves
// short triangles of grass poking through at banks and over uneven lots.
const CELL=2;
const EPS=1e-7;
const orient=([ax,az],[bx,bz],x,z)=>(bx-ax)*(z-az)-(bz-az)*(x-ax);

function clip(poly,a,b,sign){
  if(!poly.length)return poly;
  const out=[];
  let p=poly.at(-1),prev=sign*orient(a,b,p[0],p[1]);
  for(const q of poly){
    const cur=sign*orient(a,b,q[0],q[1]);
    if((cur>=-EPS)!==(prev>=-EPS)){
      const t=Math.min(1,Math.max(0,prev/(prev-cur)));
      out.push(p.map((v,i)=>v+(q[i]-v)*t));
    }
    if(cur>=-EPS)out.push(q);
    p=q;prev=cur;
  }
  return out;
}
function gridRange(vertices,axis){
  const coords=vertices.map(p=>p[axis]);
  return [Math.floor(Math.min(...coords)/CELL),Math.floor(Math.max(...coords)/CELL)];
}
function eachCell(points,fn){
  const [x0,x1]=gridRange(points,0),[z0,z1]=gridRange(points,1);
  for(let x=x0;x<=x1;x++)for(let z=z0;z<=z1;z++)fn(x*4096+z);
}

// Points are [x,z,height] on the ground and [x,z,offset] on the road. The
// displayed offset stays the same on either side of a shared terrain edge.
export function createRoadDraper(position,index,fallback){
  const grid=new Map();
  for(let i=0;i<index.count;i+=3){
    const points=[0,1,2].map(n=>{
      const j=index.getX(i+n);
      return [position.getX(j),position.getZ(j),position.getY(j)];
    });
    const [a,b,c]=points,area=orient(a,b,c[0],c[1]);
    const face={points,sign:Math.sign(area),height(x,z){
      const u=orient(a,c,x,z)/-area,v=orient(a,b,x,z)/area;
      return a[2]+u*(b[2]-a[2])+v*(c[2]-a[2]);
    }};
    if(Math.abs(area)<EPS)continue;
    eachCell(points,key=>{
      const bucket=grid.get(key);
      if(bucket)bucket.push(face);else grid.set(key,[face]);
    });
  }
  function height(x,z){
    for(const f of grid.get(Math.floor(x/CELL)*4096+Math.floor(z/CELL))??[]){
      const [a,b,c]=f.points;
      if([orient(a,b,x,z),orient(b,c,x,z),orient(c,a,x,z)].every(d=>f.sign*d>=-EPS))return f.height(x,z);
    }
    return fallback(x,z);
  }
  function triangle(points,emit){
    const faces=new Set();
    eachCell(points,key=>{for(const face of grid.get(key)??[])faces.add(face);});
    let pieces=0;
    for(const f of faces){
      const [a,b,c]=f.points;
      const polygon=clip(clip(clip(points,a,b,f.sign),b,c,f.sign),c,a,f.sign);
      for(let i=1;i<polygon.length-1;i++){
        const p=polygon[0],q=polygon[i],r=polygon[i+1];
        if(Math.abs(orient(p,q,r[0],r[1]))<EPS)continue;
        for(const [x,z,offset] of [p,q,r])emit(x,f.height(x,z)+offset,z);
        pieces++;
      }
    }
    // No roads should reach beyond the terrain perimeter. Keep a safe fallback
    // instead of swallowing a future road laid on a map with a wider extent.
    if(!pieces)for(const [x,z,offset] of points)emit(x,height(x,z)+offset,z);
  }
  return {triangle,height};
}

// Reuse clipped vertices across neighbouring triangles of the same coat.
// Keep the index order stable so construction can still uncover whole pieces.
export function roadMeshData(){
  const positions=[], colors=[], indices=[], vertices=new Map();
  const keyPart=n=>Math.round(n*100000);
  return {positions,colors,indices,add(x,y,z,coat){
    const key=keyPart(x)+','+keyPart(y)+','+keyPart(z)+','+coat.r+','+coat.g+','+coat.b;
    let i=vertices.get(key);
    if(i===undefined){
      i=positions.length/3;
      vertices.set(key,i);
      positions.push(x,y,z);colors.push(coat.r,coat.g,coat.b);
    }
    indices.push(i);
  }};
}

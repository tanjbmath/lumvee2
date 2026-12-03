import * as THREE from 'three';

export const shootingStarSeconds=3.6;
const vertexShader=/* glsl */`
  uniform vec3 trailStart;
  uniform vec3 trailEnd;
  varying vec2 ribbon;
  varying float ribbonLength;
  void main() {
    vec4 start = viewMatrix * vec4(trailStart, 1.0);
    vec4 end = viewMatrix * vec4(trailEnd, 1.0);
    vec2 axis = end.xy - start.xy;
    ribbonLength = max(length(axis), 0.01);
    vec2 across = vec2(-axis.y, axis.x) / ribbonLength;
    // The ribbon lives high above Owlcrest, but faces the camera. Its core
    // stays legible when the player rotates the steep orthographic view.
    float along = mix(-0.025, 1.12, uv.x);
    float side = uv.y * 2.0 - 1.0;
    ribbon = vec2(along, side);
    vec4 point = mix(start, end, along);
    point.xy += across * side * 0.48;
    gl_Position = projectionMatrix * point;
  }`;

const fragmentShader=/* glsl */`
  uniform float fade;
  varying vec2 ribbon;
  varying float ribbonLength;
  void main() {
    float along = ribbon.x;
    float side = abs(ribbon.y);
    float taper = smoothstep(-0.015, 0.79, along);
    float body = taper * (1.0 - smoothstep(1.0, 1.024, along));
    float shell = (1.0 - smoothstep(0.0, mix(0.05, 0.94, taper), side)) * body;
    float spine = (1.0 - smoothstep(0.035, mix(0.075, 0.22, taper), side)) * body;
    vec2 headDelta = vec2((along - 1.0) * ribbonLength, ribbon.y * 0.48);
    float headDist = length(headDelta);
    float head = 1.0 - smoothstep(0.055, 0.165, headDist);
    float halo = 1.0 - smoothstep(0.09, 0.39, headDist);
    float intensity = fade * min(1.0, shell * 0.43 + spine * 0.69 + head + halo * 0.34);
    if (intensity <= 0.005) discard;
    vec3 color = mix(vec3(0.40, 0.68, 0.88), vec3(1.0, 0.49, 0.13), smoothstep(0.10, 0.9, along));
    color = mix(color, vec3(1.0, 0.92, 0.69), clamp(spine + head, 0.0, 1.0));
    gl_FragColor = vec4(color, intensity);
    #include <colorspace_fragment>
  }`;

// The head is just the bright end of the trail, not a literal star or object
// that lands in town. One two-triangle effect; no lights, textures, or particles.
export function createShootingStarVisual(scene,anchor){
  const routeStart=new THREE.Vector3(anchor.x-8.1,13.5,anchor.z-.82);
  const routeEnd=new THREE.Vector3(anchor.x+7.85,10.6,anchor.z+1.3);
  const mesh=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.ShaderMaterial({
    uniforms:{trailStart:{value:new THREE.Vector3()},trailEnd:{value:new THREE.Vector3()},fade:{value:0}},
    vertexShader,fragmentShader,transparent:true,depthWrite:false,
    blending:THREE.NormalBlending,side:THREE.DoubleSide,toneMapped:false,
  }));
  mesh.name='owlcrest-meteor-ribbon';
  mesh.position.set(anchor.x,12,anchor.z);
  mesh.frustumCulled=false; // The actual corners are transformed in the vertex shader.
  mesh.visible=false;
  scene.add(mesh);
  const smooth=THREE.MathUtils.smoothstep;
  const {trailStart,trailEnd,fade}=mesh.material.uniforms;
  function draw(age,reduced=false){
    mesh.visible=Number.isFinite(age)&&age>=0&&age<shootingStarSeconds;
    if(!mesh.visible)return;
    if(reduced){
      trailStart.value.lerpVectors(routeStart,routeEnd,.20);
      trailEnd.value.lerpVectors(routeStart,routeEnd,.80);
      fade.value=.84*smooth(age,0,.48)*(1-smooth(age,2.95,shootingStarSeconds));
      return;
    }
    // Fade in gently, sweep at a constant velocity, then let the tail linger.
    const progress=THREE.MathUtils.clamp((age-.25)/2.67,0,1);
    const tail=Math.max(0,progress-.36);
    trailStart.value.lerpVectors(routeStart,routeEnd,tail);
    trailEnd.value.lerpVectors(routeStart,routeEnd,progress);
    fade.value=smooth(age,.25,.71)*(1-smooth(age,2.64,shootingStarSeconds));
    mesh.visible=fade.value>.005;
  }
  return {draw,dispose(){
    mesh.removeFromParent();
    mesh.geometry.dispose();
    mesh.material.dispose();
  }};
}

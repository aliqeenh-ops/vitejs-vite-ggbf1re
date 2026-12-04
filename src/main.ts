import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import './style.css';
import { getTelemetry } from "./thingsboard";
const app = document.querySelector<HTMLDivElement>('#app')!;

app.innerHTML = `
<style>
*{box-sizing:border-box}
body{margin:0;background:#081426;color:white;font-family:Arial}
#solar-app{min-height:100vh;background:linear-gradient(145deg,#081426,#142d49);padding:22px}
.header{display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px}
.header h1{color:#facc15;margin:0;font-size:27px}
.header p{color:#b8c9dc}
.status{background:#123d34;color:#72f0bd;padding:10px 15px;border-radius:20px}
.layout{display:grid;grid-template-columns:minmax(0,2fr) minmax(260px,1fr);gap:18px;margin-top:20px}
.panel{background:#10243b;border:1px solid #28425f;border-radius:16px;padding:16px}
#scene{height:420px;width:100%;border-radius:12px;overflow:hidden;background:linear-gradient(#8bc9ee,#d8e9f5)}
#scene canvas{display:block}
.controls label{display:block;margin:18px 0 8px;color:#d7e5f4}
input[type=range]{width:100%;accent-color:#facc15}
.value{color:#facc15;font-weight:bold;float:right}
.metrics{display:grid;grid-template-columns:repeat(2,1fr);gap:12px;margin-top:16px}
.metric{background:#1b3551;border-radius:12px;padding:15px}
.metric small{color:#b8c9dc}
.metric strong{display:block;font-size:25px;margin-top:8px;color:#facc15}
.chart-title{margin-top:20px;color:#d7e5f4}
#message{color:#72f0bd;margin-top:15px}
@media(max-width:750px){.layout{grid-template-columns:1fr}#scene{height:330px}}
</style>

<div id="solar-app">
 <div class="header">
  <div>
   <h1>☀️ SolarTwin</h1>
   <p>3D Solar Panel Digital Twin Simulation</p>
  </div>
  <div class="status">● Simulation Running</div>
 </div>

 <div class="layout">
  <section class="panel">
   <h3>3D Solar Panel Model</h3>
   <div id="scene"></div>
   <p style="color:#b8c9dc">اسحبي بالفأرة لتدوير اللوح، واستخدمي العجلة للتقريب.</p>
  </section>

  <section class="panel controls">
   <h3>Environmental Controls</h3>

   <label>☀️ Sunlight Intensity <span class="value" id="sunValue">800</span></label>
   <input id="sun" type="range" min="0" max="1000" value="800">

   <label>🌑 Panel Shading <span class="value" id="shadeValue">0%</span></label>
   <input id="shade" type="range" min="0" max="80" value="0">

   <label>🌡️ Temperature <span class="value" id="tempValue">25°C</span></label>
   <input id="temp" type="range" min="15" max="60" value="25">

   <div class="metrics">
    <div class="metric"><small>Voltage</small><strong id="voltage">18.0 V</strong></div>
    <div class="metric"><small>Current</small><strong id="current">4.44 A</strong></div>
    <div class="metric"><small>Power</small><strong id="power">80 W</strong></div>
    <div class="metric"><small>Efficiency</small><strong id="efficiency">80%</strong></div>
   </div>

   <p id="message">✓ Panel operating normally</p>
  </section>
 </div>
</div>
`;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9bcce8);

const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
camera.position.set(8, 7, 10);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const sceneBox = document.getElementById('scene')!;
sceneBox.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;

scene.add(new THREE.AmbientLight(0xffffff, 0.65));

const sunLight = new THREE.DirectionalLight(0xffffff, 2);
sunLight.position.set(5, 9, 6);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(1024, 1024);
scene.add(sunLight);

const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(30, 30),
  new THREE.MeshStandardMaterial({ color: 0x64835b })
);
ground.rotation.x = -Math.PI / 2;
ground.position.y = -0.15;
ground.receiveShadow = true;
scene.add(ground);

// Solar panel frame
const panel = new THREE.Group();
panel.position.set(0, 1.6, 0);
panel.rotation.x = -0.35;
scene.add(panel);

const frame = new THREE.Mesh(
  new THREE.BoxGeometry(6.2, 3.2, 0.16),
  new THREE.MeshStandardMaterial({
    color: 0x9ca3af,
    metalness: 0.7,
    roughness: 0.3,
  })
);
frame.castShadow = true;
panel.add(frame);

const surface = new THREE.Mesh(
  new THREE.PlaneGeometry(6, 3),
  new THREE.MeshStandardMaterial({
    color: 0x123b76,
    metalness: 0.35,
    roughness: 0.3,
    side: THREE.DoubleSide,
  })
);
surface.position.z = 0.09;
panel.add(surface);

// Solar cell grid
const gridMaterial = new THREE.LineBasicMaterial({ color: 0x83c5f5 });
for (let x = -2.5; x <= 2.51; x += 1) {
  const line = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(x, -1.5, 0.105),
      new THREE.Vector3(x, 1.5, 0.105),
    ]),
    gridMaterial
  );
  panel.add(line);
}
for (let y = -1; y <= 1.01; y += 1) {
  const line = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-3, y, 0.105),
      new THREE.Vector3(3, y, 0.105),
    ]),
    gridMaterial
  );
  panel.add(line);
}

// Adjustable shade object
const shade = new THREE.Mesh(
  new THREE.BoxGeometry(2.2, 3.1, 0.12),
  new THREE.MeshStandardMaterial({ color: 0x263447 })
);
shade.position.set(-1.8, 0, 0.25);
shade.castShadow = true;
panel.add(shade);

const sunBall = new THREE.Mesh(
  new THREE.SphereGeometry(0.65, 32, 32),
  new THREE.MeshBasicMaterial({ color: 0xffd34e })
);
sunBall.position.set(5, 6, -3);
scene.add(sunBall);

function updateSize() {
  const w = sceneBox.clientWidth;
  const h = sceneBox.clientHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
}
window.addEventListener('resize', updateSize);
updateSize();

const sunSlider = document.getElementById('sun') as HTMLInputElement;
const shadeSlider = document.getElementById('shade') as HTMLInputElement;
const tempSlider = document.getElementById('temp') as HTMLInputElement;

function updateSimulation() {
  const irradiance = Number(sunSlider.value);
  const shading = Number(shadeSlider.value);
  const temperature = Number(tempSlider.value);

  const remaining = 1 - shading / 100;
  const temperatureFactor = Math.max(0.5, 1 - 0.004 * (temperature - 25));

  const power = ((100 * irradiance) / 1000) * remaining * temperatureFactor;
  const voltage =
    18 * (0.9 + (0.1 * irradiance) / 1000) * (1 - 0.002 * (temperature - 25));
  const current = voltage > 0 ? power / voltage : 0;
  const efficiency = power;

  document.getElementById('sunValue')!.textContent = String(irradiance);
  document.getElementById('shadeValue')!.textContent = shading + '%';
  document.getElementById('tempValue')!.textContent = temperature + '°C';

  document.getElementById('voltage')!.textContent = voltage.toFixed(1) + ' V';
  document.getElementById('current')!.textContent = current.toFixed(2) + ' A';
  document.getElementById('power')!.textContent = power.toFixed(1) + ' W';
  document.getElementById('efficiency')!.textContent =
    efficiency.toFixed(1) + '%';

  shade.visible = shading > 0;
  shade.scale.x = Math.max(0.15, shading / 35);
  shade.position.x = -2.5 + (shading / 80) * 2.5;

  sunLight.intensity = 0.2 + (irradiance / 1000) * 2.2;
  sunBall.visible = irradiance > 0;

  const message = document.getElementById('message')!;
  message.textContent =
    shading > 30
      ? '⚠️ Significant shading detected!'
      : irradiance < 200
      ? '⚠️ Low sunlight detected'
      : '✓ Panel operating normally';
}

sunSlider.addEventListener('input', updateSimulation);
shadeSlider.addEventListener('input', updateSimulation);
tempSlider.addEventListener('input', updateSimulation);
updateSimulation();

function animate() {
  requestAnimationFrame(animate);
  controls.update();
  renderer.render(scene, camera);
}
animate();
getTelemetry()
  .then((data) => {
    console.log("ThingsBoard telemetry:", data);
  })
  .catch((error) => {
    console.error("ThingsBoard error:", error);
  });
import * as THREE from
  "https://unpkg.com/three@0.170.0/build/three.module.js";

const container = document.querySelector("#threeScene");

const scene = new THREE.Scene();

const camera = new THREE.PerspectiveCamera(
  42,
  container.clientWidth / container.clientHeight,
  0.1,
  100
);

camera.position.set(0, 0, 8);

const renderer = new THREE.WebGLRenderer({
  antialias: true,
  alpha: true
});

renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(container.clientWidth, container.clientHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;

container.appendChild(renderer.domElement);

const network = new THREE.Group();
scene.add(network);

const colors = {
  core: 0x4c879d,
  source: 0x83b9ca,
  concept: 0xa9d3df,
  question: 0x6f8996,
  line: 0x6b9eb0
};

function createNode(position, color, size) {
  const geometry = new THREE.SphereGeometry(size, 32, 32);

  const material = new THREE.MeshStandardMaterial({
    color,
    roughness: 0.3,
    metalness: 0.12,
    emissive: color,
    emissiveIntensity: 0.12
  });

  const node = new THREE.Mesh(geometry, material);
  node.position.copy(position);
  network.add(node);

  return node;
}

const core = createNode(
  new THREE.Vector3(0, 0, 0),
  colors.core,
  0.48
);

const source = createNode(
  new THREE.Vector3(-2.2, 1.1, 0.2),
  colors.source,
  0.24
);

const concept = createNode(
  new THREE.Vector3(2.1, 0.9, 0.8),
  colors.concept,
  0.25
);

const question = createNode(
  new THREE.Vector3(-1.6, -1.4, 0.5),
  colors.question,
  0.23
);

const workspace = createNode(
  new THREE.Vector3(1.8, -1.3, -0.5),
  colors.source,
  0.23
);

function connect(first, second) {
  const geometry = new THREE.BufferGeometry().setFromPoints([
    first.position,
    second.position
  ]);

  const material = new THREE.LineBasicMaterial({
    color: colors.line,
    transparent: true,
    opacity: 0.45
  });

  network.add(new THREE.Line(geometry, material));
}

connect(core, source);
connect(core, concept);
connect(core, question);
connect(core, workspace);
connect(source, question);
connect(concept, workspace);

const ringGeometry = new THREE.TorusGeometry(
  2.8,
  0.008,
  12,
  160
);

const ringMaterial = new THREE.MeshBasicMaterial({
  color: 0x79afc2,
  transparent: true,
  opacity: 0.45
});

const ring = new THREE.Mesh(ringGeometry, ringMaterial);
ring.rotation.x = Math.PI / 2.4;
ring.rotation.z = -0.3;
network.add(ring);

scene.add(new THREE.AmbientLight(0xffffff, 1.8));

const light = new THREE.DirectionalLight(0xffffff, 3);
light.position.set(3, 4, 5);
scene.add(light);

const mouse = { x: 0, y: 0 };

window.addEventListener("pointermove", (event) => {
  mouse.x = (event.clientX / window.innerWidth - 0.5) * 2;
  mouse.y = (event.clientY / window.innerHeight - 0.5) * 2;
});

window.addEventListener("resize", () => {
  const width = container.clientWidth;
  const height = container.clientHeight;

  camera.aspect = width / height;
  camera.updateProjectionMatrix();

  renderer.setSize(width, height);
});

const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);

  const elapsed = clock.getElapsedTime();

  network.rotation.y += 0.0018;
  network.rotation.x = mouse.y * 0.08;
  network.rotation.z = mouse.x * 0.05;

  core.scale.setScalar(1 + Math.sin(elapsed * 2) * 0.06);
  ring.rotation.y += 0.0025;

  renderer.render(scene, camera);
}

animate();
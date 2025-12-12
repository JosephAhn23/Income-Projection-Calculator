// ===== Helpers =====
function clamp(n, min, max) {
  return Math.max(min, Math.min(max, n));
}

// ===== Score State =====
let scoreTarget = 0;
let scoreSmooth = 0;

// ===== Calculator =====
window.calculate = function () {
  const saas = clamp(Number(document.getElementById("saas").value) || 0, 0, 24);
  const projects = clamp(Number(document.getElementById("projects").value) || 0, 0, 24);
  const cgpa = clamp(Number(document.getElementById("cgpa").value) || 0, 0, 10);
  const bf = clamp(Number(document.getElementById("bf").value) || 0, 0, 60);

  const raw =
    (saas * 10) +
    (projects * 6) +
    (cgpa * 4) -
    (bf * 0.5);

  scoreTarget = Math.max(0, Math.round(raw * 1.5));

  document.getElementById("result").innerText =
    "Income Projection Score: " + scoreTarget;
};

// ===== Three.js Setup =====
const canvas = document.getElementById("bg");

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xf8fafc); // soft white

const camera = new THREE.PerspectiveCamera(
  60,
  window.innerWidth / window.innerHeight,
  0.1,
  1000
);
camera.position.z = 36;

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true
});
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

// ===== Lighting =====
scene.add(new THREE.AmbientLight(0xffffff, 0.9));

const light = new THREE.DirectionalLight(0xffffff, 0.6);
light.position.set(10, 20, 30);
scene.add(light);

// ===== Smooth Background Planes (NO GRID) =====
const planes = [];
for (let i = 0; i < 4; i++) {
  const geo = new THREE.PlaneGeometry(100, 100, 1, 1); // <- no segments
  const mat = new THREE.MeshStandardMaterial({
    color: 0xe5e7eb,
    roughness: 1,
    metalness: 0,
    transparent: true,
    opacity: 0.2
  });

  const plane = new THREE.Mesh(geo, mat);
  plane.rotation.x = -Math.PI / 2;
  plane.position.z = -30 - i * 14;
  scene.add(plane);
  planes.push(plane);
}

// ===== Gradient Shader Orb =====
const geometry = new THREE.IcosahedronGeometry(12, 64);

const material = new THREE.ShaderMaterial({
  uniforms: {
    time: { value: 0 },
    score: { value: 0 }
  },
  vertexShader: `
    uniform float time;
    uniform float score;
    varying vec3 vPos;

    void main() {
      vPos = position;

      float strength = clamp(score * 0.002, 0.0, 2.0);
      float wave =
        sin(position.y * 2.0 + time) *
        cos(position.x * 2.0 + time * 0.8);

      vec3 displaced = position + normal * wave * strength;

      gl_Position = projectionMatrix * modelViewMatrix * vec4(displaced, 1.0);
    }
  `,
  fragmentShader: `
    uniform float time;
    uniform float score;
    varying vec3 vPos;

    void main() {
      float g = sin(vPos.y * 0.15 + time * 0.6) * 0.5 + 0.5;

      vec3 a = vec3(0.45, 0.65, 1.0);
      vec3 b = vec3(0.85, 0.55, 1.0);
      vec3 base = mix(a, b, g);

      float boost = clamp(score * 0.004, 0.0, 0.6);
      vec3 color = base + boost;

      gl_FragColor = vec4(color, 1.0);
    }
  `
});

const orb = new THREE.Mesh(geometry, material);
scene.add(orb);

// ===== Mouse Parallax =====
let mx = 0, my = 0;
window.addEventListener("mousemove", (e) => {
  mx = (e.clientX / window.innerWidth - 0.5) * 2;
  my = (e.clientY / window.innerHeight - 0.5) * 2;
});

// ===== Animation Loop =====
function animate(t) {
  requestAnimationFrame(animate);

  const time = t * 0.001;

  scoreSmooth += (scoreTarget - scoreSmooth) * 0.08;

  material.uniforms.time.value = time;
  material.uniforms.score.value = scoreSmooth;

  orb.rotation.y += 0.002 + mx * 0.002;
  orb.rotation.x += 0.0015 + my * 0.002;

   

  renderer.render(scene, camera);
}

animate(0);

// ===== Resize =====
window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

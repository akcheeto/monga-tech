document.addEventListener('DOMContentLoaded', () => {
  if (window.innerWidth <= 600) {
    const magic = document.getElementById('magic');
    if (magic) magic.style.display = 'none';
    document.querySelectorAll('.ps-note').forEach(el => el.style.display = 'none');
    document.body.classList.add('mobile');
    return;
  }
});

const preload = () => {
  let manager = new THREE.LoadingManager();
  manager.onLoad = function () {
    const environment = new Environment(typo, particle);
  };

  var typo = null;
  const loader = new THREE.FontLoader(manager);
  loader.load('https://res.cloudinary.com/dydre7amr/raw/upload/v1612950355/font_zsd4dr.json', function (font) {
    typo = font;
  });

  const particle = new THREE.TextureLoader(manager).load(
    'https://res.cloudinary.com/dfvtkoboz/image/upload/v1605013866/particle_a64uzf.png'
  );
};

if (
  document.readyState === 'complete' ||
  (document.readyState !== 'loading' && !document.documentElement.doScroll)
)
  preload();
else document.addEventListener('DOMContentLoaded', preload);

class Environment {
  constructor(font, particle) {
    this.font = font;
    this.particle = particle;
    this.container = document.querySelector('#magic');
    this.scene = new THREE.Scene();
    this.createCamera();
    this.createRenderer();
    this.setup();
    this.bindEvents();
  }

  bindEvents() {
    window.addEventListener('resize', this.onWindowResize.bind(this));
  }

  setup() {
    this.createParticles = new CreateParticles(
      this.scene,
      this.font,
      this.particle,
      this.camera,
      this.renderer
    );
  }

  render() {
    this.createParticles.render();
    this.renderer.render(this.scene, this.camera);
  }

  createCamera() {
    this.camera = new THREE.PerspectiveCamera(
      65,
      this.container.clientWidth / this.container.clientHeight,
      1,
      10000
    );
    this.camera.position.set(0, 0, 100);
  }

  createRenderer() {
    this.renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
    this.renderer.setSize(this.container.clientWidth, this.container.clientHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.outputEncoding = THREE.sRGBEncoding;
    this.container.appendChild(this.renderer.domElement);
    this.renderer.setAnimationLoop(() => {
      this.render();
    });
  }

  onWindowResize() {
    this.camera.aspect = this.container.clientWidth / this.container.clientHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(this.container.clientWidth, this.container.clientHeight);
  }
}


class CreateParticles {
  constructor(scene, font, particleImg, camera, renderer) {
    this.scene = scene;
    this.font = font;
    this.particleImg = particleImg;
    this.camera = camera;
    this.renderer = renderer;

    this.raycaster = new THREE.Raycaster();
    this.mouse = new THREE.Vector2(-200, 200);
    this.colorChange = new THREE.Color();
    this.buttom = false;
    this.dirty = true; // only update GPU buffers when something changed

    this.data = {
      text: '    CREATE\nTHE FUTURE',
      amount: 800,
      particleSize: 1,
      particleColor: 0xffffff,
      textSize: 16,
      area: 250,
      ease: 0.05
    };

    this.setup();
    this.bindEvents();
  }

  setup() {
    const geometry = new THREE.PlaneGeometry(
      this.visibleWidthAtZDepth(100, this.camera),
      this.visibleHeightAtZDepth(100, this.camera)
    );
    const material = new THREE.MeshBasicMaterial({ color: 0x00ff00, transparent: true });
    this.planeArea = new THREE.Mesh(geometry, material);
    this.planeArea.visible = false;
    this.scene.add(this.planeArea);

    this.createText();
  }

  bindEvents() {
    document.addEventListener('mousedown', this.onMouseDown.bind(this));
    document.addEventListener('mouseup', this.onMouseUp.bind(this));

    // Throttled mousemove — once per frame max
    let moveQueued = false;
    document.addEventListener('mousemove', (event) => {
      if (moveQueued) return;
      moveQueued = true;
      requestAnimationFrame(() => {
        this.mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
        this.mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;
        this.dirty = true;
        moveQueued = false;
      });
    });
  }

  onMouseDown(event) {
    this.mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
    this.mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;

    const vector = new THREE.Vector3(this.mouse.x, this.mouse.y, 0.5);
    vector.unproject(this.camera);
    const dir = vector.sub(this.camera.position).normalize();
    const distance = -this.camera.position.z / dir.z;
    this.currenPosition = this.camera.position.clone().add(dir.multiplyScalar(distance));

    this.buttom = true;
    this.data.ease = 0.01;
    this.dirty = true;
  }

  onMouseUp() {
    this.buttom = false;
    this.data.ease = 0.14;
    this.dirty = true;
  }

  render() {
    this.raycaster.setFromCamera(this.mouse, this.camera);

    const intersects = this.raycaster.intersectObject(this.planeArea);
    if (intersects.length === 0) return;

    const pos = this.particles.geometry.attributes.position;
    const copy = this.geometryCopy.attributes.position;
    const colors = this.particles.geometry.attributes.customColor;
    const size = this.particles.geometry.attributes.size;

    const mx = intersects[0].point.x;
    const my = intersects[0].point.y;

    const ease = this.data.ease;
    const area = this.data.area;
    const areaSq = area * area;
    const isDown = this.buttom;
    let changed = false;

    const time = ((0.001 * performance.now()) % 12) / 12;
    const zigzagTime = (1 + Math.sin(time * 2 * Math.PI)) / 6;

    for (let i = 0, l = pos.count; i < l; i++) {
      const initX = copy.getX(i);
      const initY = copy.getY(i);
      const initZ = copy.getZ(i);

      let px = pos.getX(i);
      let py = pos.getY(i);
      let pz = pos.getZ(i);

      const dx = mx - px;
      const dy = my - py;

      // Squared distance — skip sqrt entirely
      const distSq = dx * dx + dy * dy;

      if (isDown) {
        if (distSq > 0.01) {
          const f = -area / distSq;
          const t = Math.atan2(dy, dx);
          px -= f * Math.cos(t);
          py -= f * Math.sin(t);
        }

        this.colorChange.setHSL(0.5 + zigzagTime, 1.0, 0.5);
        colors.setXYZ(i, this.colorChange.r, this.colorChange.g, this.colorChange.b);

        if (Math.abs(px - initX) > 70 || Math.abs(py - initY) > 70) {
          this.colorChange.setHSL(0.15, 1.0, 0.5);
          colors.setXYZ(i, this.colorChange.r, this.colorChange.g, this.colorChange.b);
        }
        changed = true;
      } else {
        if (distSq < areaSq && distSq > 0.01) {
          const f = -area / distSq;
          const t = Math.atan2(dy, dx);
          px += f * Math.cos(t);
          py += f * Math.sin(t);
          changed = true;
        }
      }

      // Ease back to origin
      const ex = (initX - px) * ease;
      const ey = (initY - py) * ease;
      const ez = (initZ - pz) * ease;

      if (Math.abs(ex) > 0.01 || Math.abs(ey) > 0.01 || Math.abs(ez) > 0.01) {
        px += ex;
        py += ey;
        pz += ez;
        changed = true;
      }

      pos.setXYZ(i, px, py, pz);
    }

    // Only push to GPU when something actually moved
    if (changed) {
      pos.needsUpdate = true;
      colors.needsUpdate = true;
      size.needsUpdate = true;
    }
  }

  createText() {
    let thePoints = [];
    let shapes = this.font.generateShapes(this.data.text, this.data.textSize);
    let geometry = new THREE.ShapeGeometry(shapes);
    geometry.computeBoundingBox();

    const xMid = -0.5 * (geometry.boundingBox.max.x - geometry.boundingBox.min.x);
    const yMid = (geometry.boundingBox.max.y - geometry.boundingBox.min.y) / 2.85;
    geometry.center();

    let holeShapes = [];

    for (let q = 0; q < shapes.length; q++) {
      let shape = shapes[q];
      if (shape.holes && shape.holes.length > 0) {
        for (let j = 0; j < shape.holes.length; j++) {
          let hole = shape.holes[j];
          holeShapes.push(hole);
        }
      }
    }

    shapes.push.apply(shapes, holeShapes);

    let colors = [];
    let sizes = [];

    for (let x = 0; x < shapes.length; x++) {
      let shape = shapes[x];
      const amountPoints = shape.type === 'Path' ? this.data.amount / 2 : this.data.amount;
      let points = shape.getSpacedPoints(amountPoints);

      points.forEach((element) => {
        const a = new THREE.Vector3(element.x, element.y, 0);
        thePoints.push(a);
        colors.push(this.colorChange.r, this.colorChange.g, this.colorChange.b);
        sizes.push(1);
      });
    }

    // Border particles
    const boxShape = new THREE.Shape();
    const sceneWidth = this.visibleWidthAtZDepth(this.camera.position.z, this.camera);
    const sceneHeight = this.visibleHeightAtZDepth(this.camera.position.z, this.camera);

    const width = sceneWidth * 0.09;
    const height = sceneHeight * 0.125;
    const radius = Math.min(width, height) * 0.15;

    boxShape.moveTo(-width / 2 + radius, -height / 2);
    boxShape.lineTo(width / 2 - radius, -height / 2);
    boxShape.quadraticCurveTo(width / 2, -height / 2, width / 2, -height / 2 + radius);
    boxShape.lineTo(width / 2, height / 2 - radius);
    boxShape.quadraticCurveTo(width / 2, height / 2, width / 2 - radius, height / 2);
    boxShape.lineTo(-width / 2 + radius, height / 2);
    boxShape.quadraticCurveTo(-width / 2, height / 2, -width / 2, height / 2 - radius);
    boxShape.lineTo(-width / 2, -height / 2 + radius);
    boxShape.quadraticCurveTo(-width / 2, -height / 2, -width / 2 + radius, -height / 2);

    const borderPoints = boxShape.getSpacedPoints(400);

    borderPoints.forEach((point) => {
      const vec = new THREE.Vector3(point.x - xMid, point.y - yMid - (yMid * 2.7), 0);
      thePoints.push(vec);
      colors.push(this.colorChange.r, this.colorChange.g, this.colorChange.b);
      sizes.push(1.5);
    });

    let geoParticles = new THREE.BufferGeometry().setFromPoints(thePoints);
    geoParticles.translate(xMid, yMid, 0);

    geoParticles.setAttribute('customColor', new THREE.Float32BufferAttribute(colors, 3));
    geoParticles.setAttribute('size', new THREE.Float32BufferAttribute(sizes, 1));

    const material = new THREE.ShaderMaterial({
      uniforms: {
        color: { value: new THREE.Color(0xffffff) },
        pointTexture: { value: this.particleImg }
      },
      vertexShader: document.getElementById('vertexshader').textContent,
      fragmentShader: document.getElementById('fragmentshader').textContent,
      blending: THREE.AdditiveBlending,
      depthTest: false,
      transparent: true
    });

    this.particles = new THREE.Points(geoParticles, material);
    this.scene.add(this.particles);

    this.geometryCopy = new THREE.BufferGeometry();
    this.geometryCopy.copy(this.particles.geometry);
  }

  visibleHeightAtZDepth(depth, camera) {
    const cameraOffset = camera.position.z;
    if (depth < cameraOffset) depth -= cameraOffset;
    else depth += cameraOffset;

    const vFOV = (camera.fov * Math.PI) / 180;
    return 2 * Math.tan(vFOV / 2) * Math.abs(depth);
  }

  visibleWidthAtZDepth(depth, camera) {
    const height = this.visibleHeightAtZDepth(depth, camera);
    return height * camera.aspect;
  }

  distance(x1, y1, x2, y2) {
    return Math.sqrt((x1 - x2) * (x1 - x2) + (y1 - y2) * (y1 - y2));
  }
}

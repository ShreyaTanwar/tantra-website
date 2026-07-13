import './style.css';
import * as THREE from 'three';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

// ==========================================
// 1. EXACT HERO SECTION PRESERVED
// ==========================================
const initThreeJS = () => {
  const canvas = document.querySelector('#webgl-canvas');
  if (!canvas) return;

  const scene = new THREE.Scene();
  // Ensure background is transparent to show the image behind
  // scene.background = new THREE.Color('#000000'); 

  const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
  camera.position.z = 5;

  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setClearColor(0x000000, 0); // Force completely transparent background

  const particlesGeometry = new THREE.BufferGeometry();
  const particlesCount = 20000; 
  
  const posArray = new Float32Array(particlesCount * 3);
  for(let i = 0; i < particlesCount * 3; i++) {
    posArray[i] = (Math.random() - 0.5) * 20;
  }
  
  particlesGeometry.setAttribute('position', new THREE.BufferAttribute(posArray, 3));
  
  const material = new THREE.PointsMaterial({
    size: 0.04,
    color: '#000000', 
    transparent: true,
    opacity: 0.8,
    blending: THREE.NormalBlending
  });

  const particlesMesh = new THREE.Points(particlesGeometry, material);
  scene.add(particlesMesh);

  let mouseX = 0;
  let mouseY = 0;

  document.addEventListener('mousemove', (event) => {
    mouseX = (event.clientX / window.innerWidth) - 0.5;
    mouseY = (event.clientY / window.innerHeight) - 0.5;
  });

  const clock = new THREE.Clock();

  const tick = () => {
    const elapsedTime = clock.getElapsedTime();

    particlesMesh.rotation.y = elapsedTime * 0.2;
    particlesMesh.rotation.z = elapsedTime * 0.05;

    // Only track X axis for mouse movement, so GSAP can control Y axis for scroll
    particlesMesh.position.x += (mouseX * 10 - particlesMesh.position.x) * 0.1;
    // particlesMesh.position.y += (-mouseY * 10 - particlesMesh.position.y) * 0.1;
    
    particlesMesh.rotation.y = elapsedTime * 0.1 + (mouseX * 0.5);
    particlesMesh.rotation.x = elapsedTime * 0.05 + (mouseY * 0.5);

    const positions = particlesGeometry.attributes.position.array;
    for(let i = 0; i < particlesCount; i++) {
      const i3 = i * 3;
      const x = positions[i3];
      const z = positions[i3 + 2];
      positions[i3 + 1] += Math.sin(elapsedTime * 3 + x * 2 + z) * 0.03 + (Math.random() - 0.5) * 0.01;
    }
    particlesGeometry.attributes.position.needsUpdate = true;

    renderer.render(scene, camera);
    window.requestAnimationFrame(tick);
  };
  tick();

  // Resize handler
  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  // 1. HERO ON-LOAD SEQUENCE
  const loadTl = gsap.timeline();
  
  loadTl.to('.hero-letter', 
    { opacity: 1, duration: 0.1, stagger: 0.15 }
  );

  // 1.5 HERO SCROLL SEQUENCE (Reveal image smoothly without fullscreen noise)
  const heroTl = gsap.timeline();
  
  heroTl
    .to('.hero-bg-image', { opacity: 1, duration: 0.1 }, 0) // Ensure Team Photo is ready behind everything
    .to(particlesMesh.position, { y: 20, duration: 1 }, 0) // Move particles UP dramatically with the scroll direction
    .to('.canvas-wrapper', { opacity: 0, duration: 0.7, ease: "power1.inOut" }, 0.4) // Delay fade out so user sees the scroll animation first
    .to('.masks-svgs-container', { opacity: 0, duration: 0.6, ease: "power1.inOut" }, 0.6); // Then fade out the black screen, revealing the full Team Photo

  ScrollTrigger.create({
    trigger: '.hero-section',
    start: 'top top',
    end: '+=800', // Shorter pin, just enough to dissolve
    pin: true,
    animation: heroTl,
    scrub: true
  });
};

// ==========================================
// 2. CINEMATIC ANIMATIONS
// ==========================================

const initAnimations = () => {
  
  // Custom Cursor
  const cursor = document.querySelector('.cursor');
  const follower = document.querySelector('.cursor-follower');
  let mouseX = window.innerWidth / 2, mouseY = window.innerHeight / 2;
  let followerX = mouseX, followerY = mouseY;

  document.addEventListener('mousemove', (e) => {
    mouseX = e.clientX; mouseY = e.clientY;
    gsap.to(cursor, { x: mouseX, y: mouseY, duration: 0 });
  });

  gsap.ticker.add(() => {
    followerX += (mouseX - followerX) * 0.15;
    followerY += (mouseY - followerY) * 0.15;
    gsap.set(follower, { x: followerX, y: followerY });
  });

  // Magnetic Elements
  const magneticEls = document.querySelectorAll('.magnetic');
  magneticEls.forEach(el => {
    el.addEventListener('mousemove', (e) => {
      const rect = el.getBoundingClientRect();
      const x = e.clientX - rect.left - rect.width / 2;
      const y = e.clientY - rect.top - rect.height / 2;
      gsap.to(el, { x: x * 0.4, y: y * 0.4, duration: 0.3, ease: 'power2.out' });
      follower.classList.add('active');
    });
    el.addEventListener('mouseleave', () => {
      gsap.to(el, { x: 0, y: 0, duration: 0.5, ease: 'elastic.out(1, 0.3)' });
      follower.classList.remove('active');
    });
  });

  // Hero scrolling is now handled in initThreeJS

  // 1.5 MOVE EDITORIAL GRID
  const moveGridTl = gsap.timeline();

  // Initial states
  gsap.set('.move-grid-frame', { gap: "0px", top: 0, left: 0, right: 0, bottom: 0 });
  gsap.set('.ui-layer .grid-panel', { borderColor: "transparent" });
  gsap.set('.corner-label, .hamburger-placeholder', { opacity: 0, y: 20 });
  
  // Animation Sequence
  moveGridTl
    // Draw the borders simultaneously
    .to('.ui-layer .grid-panel', { borderColor: "#B5FFDD", duration: 1, ease: "power2.inOut" }, 0)
    // Separate the panels (create the gap and margin)
    .to('.move-grid-frame', { gap: "12px", top: "20px", left: "20px", right: "20px", bottom: "20px", duration: 1.5, ease: "power3.inOut" }, "-=0.5")
    // Zoom the video slightly
    .fromTo('.move-grid-bg-video', { scale: 1 }, { scale: 1.1, duration: 3, ease: "power1.inOut" }, 0)
    // Fade in UI labels
    .to('.corner-label, .hamburger-placeholder', { opacity: 1, y: 0, duration: 0.5, stagger: 0.1 }, 1.0);

  ScrollTrigger.create({
    trigger: '.move-grid-section',
    start: 'top top',
    end: '+=2000',
    pin: true,
    animation: moveGridTl,
    scrub: 1
  });

  // 2. INTRODUCTION (BBDO Style Reveal)
  const introTl = gsap.timeline({
    scrollTrigger: {
      trigger: ".intro-section",
      start: "top top",
      end: "+=200%",
      scrub: true,
      pin: true
    }
  });
  
  introTl.to('.reveal-bbdo', { opacity: 1, y: 0, stagger: 0.1, duration: 1, ease: "power3.out" })
         .to('.reveal-bbdo-right', { opacity: 1, y: 0, stagger: 0.2, duration: 1, ease: "power3.out" }, 0.5);





  // 7. THE NOISE (Glitchy, offset scrolling)
  gsap.to('.flipped-n-svg', {
    y: 200, rotation: 15,
    scrollTrigger: {
      trigger: ".noise-section",
      start: "top bottom",
      end: "bottom top",
      scrub: true
    }
  });

  // 4. FEATURED WORK GRID
  gsap.to('.reveal-work', {
    y: 0,
    opacity: 1,
    stagger: 0.15,
    duration: 1,
    ease: "power3.out",
    scrollTrigger: {
      trigger: ".featured-work-grid-section",
      start: "top 60%"
    }
  });

  // 11. CULTURE (B&W to Color)
  ScrollTrigger.create({
    trigger: ".culture-section",
    start: "top center",
    onEnter: () => document.querySelector('.culture-bg-wrap').classList.add('color'),
    onLeaveBack: () => document.querySelector('.culture-bg-wrap').classList.remove('color')
  });

// 6. WORK WITH PURPOSE (Cinematic Sequence)
  let monolithRef = null;
  const purposeTl = gsap.timeline({
    scrollTrigger: {
      trigger: ".purpose-story-section",
      start: "top top",
      end: "+=500%", // Shorten overall scroll length to feel tighter
      scrub: true,
      pin: true,
      onUpdate: (self) => {
        // Rotate monolith in the final 20% of the timeline
        if (monolithRef && self.progress > 0.8) {
            const rotProgress = (self.progress - 0.8) / 0.2; 
            monolithRef.rotation.y = rotProgress * Math.PI * 2; 
        }
      }
    }
  });

  purposeTl
    // Phase 1: WORK appears, scales up to reveal video 1
    .to('.m-work', { opacity: 1, scale: 1, duration: 1 })
    .to('.m-work', { scale: 50, duration: 2, ease: "power2.in" })
    .to('.m-work', { opacity: 0, duration: 0.1 })
    
    // Phase 2: Switch to WITH and Video 2
    .to('.pv-1', { opacity: 0, duration: 0.5 }, "+=0.5")
    .to('.pv-2', { opacity: 1, duration: 0.5 }, "<")
    .to('.m-with', { opacity: 1, scale: 1, duration: 1 }, "<")
    .to('.m-with', { scale: 50, duration: 2, ease: "power2.in" })
    .to('.m-with', { opacity: 0, duration: 0.1 })

    // Phase 3: Switch to PURPOSE and Video 3
    .to('.pv-2', { opacity: 0, duration: 0.5 }, "+=0.5")
    .to('.pv-3', { opacity: 1, duration: 0.5 }, "<")
    .to('.m-purpose', { opacity: 1, scale: 1, duration: 1 }, "<")
    .to('.m-purpose', { scale: 50, duration: 2, ease: "power2.in" })
    .to('.m-purpose', { opacity: 0, duration: 0.1 })
    .to('.text-mask-overlay', { backgroundColor: 'transparent', duration: 0.1 }) // Fully reveal video

    // Phase 4: Philosophy Text over Fullscreen Video
    .to('.ps-1', { opacity: 1, duration: 1 }, "+=0.5")
    .to('.ps-1', { opacity: 0, duration: 1 }, "+=1")
    .to('.ps-2', { opacity: 1, duration: 1 })
    .to('.ps-2', { opacity: 0, duration: 1 }, "+=1")
    .to('.ps-3', { opacity: 1, duration: 1 })
    .to('.ps-3', { opacity: 0, duration: 1 }, "+=1")

    // Phase 5: Transition to 3D WebGL Monolith
    .to('.cinematic-masks-layer', { opacity: 0, duration: 1 })
    .to('.monolith-webgl-layer', { opacity: 1, duration: 1 }, "<")
    
    // Phase 6: Keep monolith visible and let it rotate (handled in onUpdate). 
    // We remove the opacity: 0 fade so the user doesn't scroll through empty black space.
    // The section will simply unpin and scroll up natively!
    .to({}, { duration: 3 });

// ==========================================
// 6.5 MONOLITH WEBGL SETUP
// ==========================================
const initMonolithWebGL = () => {
  const canvas = document.querySelector('#monolith-canvas');
  if (!canvas) return;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 100);
  camera.position.z = 8;

  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  const geometry = new THREE.BoxGeometry(2, 4, 2);
  
  const createTextMaterial = (text) => {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#111111';
    ctx.fillRect(0, 0, 512, 512);
    ctx.font = 'Bold 120px "Space Grotesk", sans-serif';
    ctx.fillStyle = '#B5FFDD';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 256, 256);
    
    // Subtle noise to simulate breathing particles inside letters
    for(let i=0; i<300; i++) {
        ctx.fillStyle = `rgba(181, 255, 221, ${Math.random()})`;
        ctx.fillRect(Math.random()*512, Math.random()*512, Math.random()*4, Math.random()*4);
    }
    
    const tex = new THREE.CanvasTexture(c);
    return new THREE.MeshStandardMaterial({
      color: 0x111111, roughness: 0.7, metalness: 0.3, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: 1
    });
  };

  const blankMat = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.7, metalness: 0.3 });
  const materials = [
    createTextMaterial('WORK'),   
    createTextMaterial('WITH'),   
    blankMat,                     
    blankMat,                     
    createTextMaterial('PURPOSE'), 
    blankMat                      
  ];

  monolithRef = new THREE.Mesh(geometry, materials);
  scene.add(monolithRef);

  const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
  scene.add(ambientLight);
  
  const pointLight = new THREE.PointLight(0xB5FFDD, 5, 20);
  pointLight.position.set(2, 2, 4);
  scene.add(pointLight);

  let mouseX = 0, mouseY = 0;
  document.addEventListener('mousemove', (e) => {
    mouseX = (e.clientX / window.innerWidth) - 0.5;
    mouseY = (e.clientY / window.innerHeight) - 0.5;
  });

  const clock = new THREE.Clock();
  const tick = () => {
    const elapsedTime = clock.getElapsedTime();
    pointLight.position.x += (mouseX * 10 - pointLight.position.x) * 0.1;
    pointLight.position.y += (-mouseY * 10 - pointLight.position.y) * 0.1;
    
    if(monolithRef) {
        monolithRef.rotation.x = mouseY * 0.3 + Math.sin(elapsedTime * 0.5) * 0.05;
        monolithRef.rotation.z = mouseX * 0.3;
    }

    renderer.render(scene, camera);
    window.requestAnimationFrame(tick);
  };
  tick();
  
  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });
};
initMonolithWebGL();

// ==========================================
// 8. LIVING STRATEGY NETWORK
// ==========================================
const initStrategyWebGL = () => {
  const canvas = document.querySelector('#strategy-canvas');
  if (!canvas) return;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 100);
  camera.position.z = 15;

  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  const particleCount = 800;
  const geometry = new THREE.BufferGeometry();
  const positions = new Float32Array(particleCount * 3);
  const nPositions = new Float32Array(particleCount * 3);
  
  for (let i = 0; i < particleCount; i++) {
    const r = 8 + Math.random() * 2;
    const theta = Math.random() * 2 * Math.PI;
    const phi = Math.acos(2 * Math.random() - 1);
    
    positions[i*3] = r * Math.sin(phi) * Math.cos(theta);
    positions[i*3+1] = r * Math.sin(phi) * Math.sin(theta);
    positions[i*3+2] = r * Math.cos(phi);

    let nx = -4, ny = (Math.random() - 0.5) * 10, nz = (Math.random() - 0.5) * 2;
    if (i > particleCount * 0.33) { 
        const t = Math.random();
        nx = -4 + t * 8;
        ny = 5 - t * 10;
        nz = (Math.random() - 0.5) * 2;
    }
    if (i > particleCount * 0.66) { 
        nx = 4;
        ny = (Math.random() - 0.5) * 10;
        nz = (Math.random() - 0.5) * 2;
    }
    
    nPositions[i*3] = nx;
    nPositions[i*3+1] = ny;
    nPositions[i*3+2] = nz;
  }
  
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const origPositions = positions.slice(); 

  const material = new THREE.PointsMaterial({ color: 0xB5FFDD, size: 0.1, transparent: true, opacity: 0.6 });
  const particles = new THREE.Points(geometry, material);
  scene.add(particles);

  const heroGeometry = new THREE.SphereGeometry(0.3, 16, 16);
  const heroMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const heroGroup = new THREE.Group();
  scene.add(heroGroup);

  const heroData = [
    { name: "STRATEGY", pos: new THREE.Vector3(-5, 4, 3) },
    { name: "CULTURE", pos: new THREE.Vector3(5, 5, 2) },
    { name: "PEOPLE", pos: new THREE.Vector3(-6, -2, 4) },
    { name: "DATA", pos: new THREE.Vector3(6, -3, 1) },
    { name: "DESIGN", pos: new THREE.Vector3(0, 6, 5) },
    { name: "MOTION", pos: new THREE.Vector3(0, -6, 2) },
    { name: "EXPERIENCE", pos: new THREE.Vector3(-4, 0, 7) },
    { name: "GROWTH", pos: new THREE.Vector3(4, 1, 6) }
  ];

  heroData.forEach(data => {
    const mesh = new THREE.Mesh(heroGeometry, heroMaterial);
    mesh.position.copy(data.pos);
    mesh.userData = { name: data.name };
    heroGroup.add(mesh);
  });

  const lineMaterial = new THREE.LineBasicMaterial({ color: 0xB5FFDD, transparent: true, opacity: 0.1 });
  const lineGeometry = new THREE.BufferGeometry();
  const lineMesh = new THREE.LineSegments(lineGeometry, lineMaterial);
  scene.add(lineMesh);

  const raycaster = new THREE.Raycaster();
  const mouse = new THREE.Vector2(-999, -999);
  const hoverUI = document.getElementById('hover-ui');
  const hoverLabel = document.getElementById('hover-label');
  
  document.addEventListener('mousemove', (e) => {
    mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
    mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;
    if (hoverUI) {
        hoverUI.style.left = e.clientX + 'px';
        hoverUI.style.top = e.clientY + 'px';
    }
  });

  let currentScrollProgress = 0;
  window.updateStrategyNetwork = (progress) => { currentScrollProgress = progress; };

  const clock = new THREE.Clock();
  const tick = () => {
    const elapsedTime = clock.getElapsedTime();
    const positions = particles.geometry.attributes.position.array;
    const linePositions = [];
    
    for(let i=0; i<particleCount; i++) {
        const idx = i*3;
        let morphFactor = 0;
        if (currentScrollProgress > 0.75) {
            morphFactor = (currentScrollProgress - 0.75) / 0.15; // Complete morphing by 0.90
            morphFactor = Math.max(0, Math.min(1, morphFactor));
        }

        const breatheX = Math.sin(elapsedTime + i) * 0.1;
        const breatheY = Math.cos(elapsedTime + i) * 0.1;

        positions[idx] = THREE.MathUtils.lerp(origPositions[idx] + breatheX, nPositions[idx], morphFactor);
        positions[idx+1] = THREE.MathUtils.lerp(origPositions[idx+1] + breatheY, nPositions[idx+1], morphFactor);
        positions[idx+2] = THREE.MathUtils.lerp(origPositions[idx+2], nPositions[idx+2], morphFactor);
    }
    particles.geometry.attributes.position.needsUpdate = true;

    if (currentScrollProgress < 0.75) {
        for(let i=0; i<heroGroup.children.length; i++) {
            const node = heroGroup.children[i];
            for(let j=0; j<particleCount; j+=20) { 
                const p = new THREE.Vector3(positions[j*3], positions[j*3+1], positions[j*3+2]);
                if (node.position.distanceTo(p) < 4) {
                    linePositions.push(node.position.x, node.position.y, node.position.z);
                    linePositions.push(p.x, p.y, p.z);
                }
            }
        }
    }
    lineGeometry.setAttribute('position', new THREE.Float32BufferAttribute(linePositions, 3));

    particles.rotation.y = elapsedTime * 0.1 + (currentScrollProgress * Math.PI * 2);
    heroGroup.rotation.y = elapsedTime * 0.1 + (currentScrollProgress * Math.PI * 2);

    raycaster.setFromCamera(mouse, camera);
    const intersects = raycaster.intersectObjects(heroGroup.children);
    
    if (intersects.length > 0) {
        if (hoverUI) {
            hoverUI.style.opacity = '1';
            hoverLabel.innerText = intersects[0].object.userData.name;
        }
        intersects[0].object.scale.set(1.5, 1.5, 1.5);
    } else {
        if (hoverUI) hoverUI.style.opacity = '0';
        heroGroup.children.forEach(c => c.scale.set(1, 1, 1));
    }

    if (currentScrollProgress > 0.90) {
        const explosion = (currentScrollProgress - 0.90) * 10;
        for(let i=0; i<particleCount; i++) {
            positions[i*3] += (Math.random() - 0.5) * explosion;
            positions[i*3+1] += (Math.random() - 0.5) * explosion;
            positions[i*3+2] += (Math.random() - 0.5) * explosion;
        }
        particles.geometry.attributes.position.needsUpdate = true;
    }

    // Fade out nodes and lines during morph
    if (currentScrollProgress > 0.70) {
        heroGroup.visible = false;
        lineMaterial.opacity = 0;
    } else {
        heroGroup.visible = true;
        lineMaterial.opacity = 0.1;
    }

    renderer.render(scene, camera);
    window.requestAnimationFrame(tick);
  };
  tick();
  
  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });
};
initStrategyWebGL();

  const strategyTl = gsap.timeline({
    scrollTrigger: {
      trigger: ".strategy-network-section",
      start: "top top",
      end: "+=500%",
      scrub: true,
      pin: true,
      onUpdate: (self) => {
         if (window.updateStrategyNetwork) {
             window.updateStrategyNetwork(self.progress);
         }
      }
    }
  });

  strategyTl
    .to('.strat-hero-text', { opacity: 1, duration: 1 })
    .to('.strat-hero-text', { opacity: 0, duration: 1 }, "+=1")
    
    .to('.s-seq-1', { opacity: 1, duration: 1 })
    .to('.s-seq-1', { opacity: 0, duration: 1 }, "+=1")
    .to('.s-seq-2', { opacity: 1, duration: 1 })
    .to('.s-seq-2', { opacity: 0, duration: 1 }, "+=1")
    .to('.s-seq-3', { opacity: 1, duration: 1 })
    .to('.s-seq-3', { opacity: 0, duration: 1 }, "+=1")
    .to('.s-seq-4', { opacity: 1, duration: 1 })
    .to('.s-seq-4', { opacity: 0, duration: 1 }, "+=1")
    .to('.s-seq-5', { opacity: 1, duration: 1 })
    .to('.s-seq-5', { opacity: 0, duration: 1 }, "+=1")
    
    .to({}, { duration: 2 }); // Allow time for particle explosion

  // ==========================================
  // 9. 3D PORTFOLIO GALLERY
  // ==========================================
  
  const projectPanels = document.querySelectorAll('.project-panel');
  projectPanels.forEach(panel => {
    const x = panel.getAttribute('data-x');
    const y = panel.getAttribute('data-y');
    const z = panel.getAttribute('data-z');
    panel.style.transform = `translate3d(${x}vw, ${y}vh, -${z}px)`;
  });

  const portfolioTl = gsap.timeline({
    scrollTrigger: {
      trigger: ".portfolio-3d-section",
      start: "top top",
      end: "+=600%", 
      scrub: 1,
      pin: true
    }
  });

  portfolioTl
    .to('.portfolio-huge-text', { opacity: 1, duration: 1 })
    .to('.portfolio-subhead', { opacity: 1, duration: 1 }, "<")
    .to('.portfolio-huge-text', { opacity: 0, scale: 1.5, duration: 2, ease: "power2.in" }, "+=1")
    .to('.portfolio-subhead', { opacity: 0, scale: 1.5, duration: 2, ease: "power2.in" }, "<")
    
    .to('.portfolio-world', { 
      z: 7500, 
      duration: 15, 
      ease: "none" 
    }, "-=1")

    .to('.project-panel', {
      x: 0,
      y: 0,
      opacity: 0,
      duration: 3,
      stagger: 0.2
    }, "-=4") 
    .to('.portfolio-move-text', { opacity: 1, scale: 1.2, duration: 2 }, "-=2");

  const portfolioWorld = document.querySelector('.portfolio-world');
  const modal = document.getElementById('case-study-modal');
  const modalClose = document.getElementById('case-study-close');
  const csMedia = document.querySelector('.cs-media');
  const csTitle = document.getElementById('cs-title');
  const csIndustry = document.getElementById('cs-industry');
  const csPhilosophy = document.getElementById('cs-philosophy');

  projectPanels.forEach(panel => {
    panel.addEventListener('mouseenter', () => {
      portfolioWorld.classList.add('hover-active');
      const video = panel.querySelector('video');
      if (video) video.play();
    });

    panel.addEventListener('mouseleave', () => {
      portfolioWorld.classList.remove('hover-active');
      const video = panel.querySelector('video');
      if (video) video.pause();
    });

    panel.addEventListener('click', () => {
      const mediaHTML = panel.querySelector('.panel-media').innerHTML;
      const title = panel.querySelector('h3').innerText;
      const industry = panel.querySelector('.industry').innerText;
      const philosophy = panel.querySelector('.philosophy').innerText;

      csMedia.innerHTML = mediaHTML;
      csTitle.innerText = title;
      csIndustry.innerText = industry;
      csPhilosophy.innerText = philosophy;

      const modalVid = csMedia.querySelector('video');
      if(modalVid) { modalVid.muted = true; modalVid.play(); }

      modal.classList.add('active');
    });
  });

  if (modalClose) {
    modalClose.addEventListener('click', () => {
      modal.classList.remove('active');
      const modalVid = csMedia.querySelector('video');
      if(modalVid) { modalVid.pause(); }
    });
  }

  // 12. VISION (Spotlight & Portal Zoom)
  const visionSection = document.querySelector('.vision-section');
  const spotlightLayer = document.querySelector('.vision-spotlight-layer');
  
  if(visionSection && spotlightLayer) {
    // Mouse tracking for spotlight
    visionSection.addEventListener('mousemove', (e) => {
      const rect = visionSection.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      spotlightLayer.style.setProperty('--mouse-x', `${x}px`);
      spotlightLayer.style.setProperty('--mouse-y', `${y}px`);
    });
    
    spotlightLayer.style.setProperty('--spotlight-size', '150px');
    let spotObj = { size: 150 };
    
    const visionTl = gsap.timeline({
      scrollTrigger: {
        trigger: ".vision-section",
        start: "top top",
        end: "+=250%",
        scrub: true,
        pin: true
      }
    });
    
    visionTl
      .to('.vision-word', { opacity: 1, y: 0, stagger: 0.2, duration: 1 }, 0)
      .to(spotObj, {
        size: 3000, 
        duration: 2, 
        ease: "power2.inOut",
        onUpdate: () => spotlightLayer.style.setProperty('--spotlight-size', `${spotObj.size}px`)
      }, "+=0.5")
      .to('.vision-outro', { opacity: 1, duration: 1 }, "-=1")
      .to(['.vision-base-layer', '.vision-spotlight-layer'], {
        scale: 80,
        opacity: 0,
        duration: 3,
        ease: "power3.in"
      }, "+=1");
  }

  // General Fade-Ups for all other sections
  const revealEls = document.querySelectorAll('.reveal-up');
  revealEls.forEach(el => {
    gsap.to(el, {
      opacity: 1, y: 0,
      duration: 1, ease: "power3.out",
      scrollTrigger: {
        trigger: el,
        start: "top 85%"
      }
    });
  });

};

window.addEventListener('DOMContentLoaded', () => {
  initThreeJS();
  initAnimations();
});

import * as THREE from 'three';
import {
  createStarfield,
  createEarthHorizon,
  createSpiralGalaxy,
} from './shaders.js';
import {
  buildHubbleModel,
  buildPrimaryMirrorAssembly,
  buildMicrometerComparison,
  buildNullCorrector,
  buildOpticalRayRig,
  buildAstronautAndCostar,
} from './models.js';

const WIDTH = 1080;
const HEIGHT = 1920;
const FPS = 30;

function easeInOutSine(x) {
  return -(Math.cos(Math.PI * x) - 1) / 2;
}

function easeOutCubic(x) {
  return 1 - Math.pow(1 - x, 3);
}

async function init() {
  const res = await fetch('./timeline.json');
  const timeline = await res.json();
  const SHOTS = timeline.shots;

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    preserveDrawingBuffer: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(1);
  renderer.setSize(WIDTH, HEIGHT, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.localClippingEnabled = true;
  document.body.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x030712);

  const camera = new THREE.PerspectiveCamera(44, WIDTH / HEIGHT, 0.1, 400);

  // Studio + Space Lighting
  const sunLight = new THREE.DirectionalLight(0xfff7e6, 3.2);
  sunLight.position.set(8, 10, 9);
  sunLight.castShadow = true;
  scene.add(sunLight);

  const earthFill = new THREE.DirectionalLight(0x38bdf8, 1.35);
  earthFill.position.set(-6, -10, 4);
  scene.add(earthFill);

  const rimLight = new THREE.DirectionalLight(0xfef08a, 0.9);
  rimLight.position.set(-8, 6, -10);
  scene.add(rimLight);

  const hemi = new THREE.HemisphereLight(0xc7d6e2, 0x0f172a, 0.85);
  scene.add(hemi);

  // Environment backdrop layers
  const stars = createStarfield(2400, 140);
  scene.add(stars);

  const earth = createEarthHorizon();
  earth.position.set(0, -31.5, -14);
  scene.add(earth);

  const galaxy = createSpiralGalaxy(8000);
  galaxy.position.set(0, 1.2, -16);
  galaxy.rotation.set(0.65, 0.25, -0.3);
  scene.add(galaxy);

  // Hero 3D Assemblies
  const hubble = buildHubbleModel();
  scene.add(hubble);

  const mirrorAssembly = buildPrimaryMirrorAssembly();
  scene.add(mirrorAssembly);

  const microRig = buildMicrometerComparison();
  scene.add(microRig);

  const nullCorrector = buildNullCorrector();
  scene.add(nullCorrector);

  const opticalRig = buildOpticalRayRig();
  scene.add(opticalRig);

  const servicing = buildAstronautAndCostar();
  scene.add(servicing);

  // Subtle cleanroom optical grid floor (for lab/polishing shots)
  const labGrid = new THREE.GridHelper(18, 24, 0x38bdf8, 0x1e293b);
  labGrid.position.y = -0.65;
  labGrid.material.transparent = true;
  labGrid.material.opacity = 0.35;
  scene.add(labGrid);

  const camPos = new THREE.Vector3();
  const lookAt = new THREE.Vector3();

  function hideAllProps() {
    hubble.visible = false;
    hubble.userData.setCutaway(false);
    hubble.userData.setBayOpen(0);
    hubble.userData.diagRingMat.opacity = 0;

    mirrorAssembly.visible = false;
    microRig.visible = false;
    nullCorrector.visible = false;
    opticalRig.visible = false;
    servicing.visible = false;
    labGrid.visible = false;

    earth.visible = false;
    galaxy.visible = false;
    stars.material.uniforms.uBlur.value = 0.0;
    stars.material.uniforms.uBrightness.value = 1.0;
  }

  function lerpCam(ax, ay, az, bx, by, bz, lxA, lyA, lzA, lxB, lyB, lzB, t) {
    camPos.set(
      THREE.MathUtils.lerp(ax, bx, t),
      THREE.MathUtils.lerp(ay, by, t),
      THREE.MathUtils.lerp(az, bz, t)
    );
    lookAt.set(
      THREE.MathUtils.lerp(lxA, lxB, t),
      THREE.MathUtils.lerp(lyA, lyB, t),
      THREE.MathUtils.lerp(lzA, lzB, t)
    );
    camera.position.copy(camPos);
    camera.lookAt(lookAt);
  }

  window.__TOTAL_FRAMES__ = timeline.totalFrames;

  window.__RENDER_FRAME__ = (frameIndex) => {
    const t = frameIndex / FPS;
    const shot =
      SHOTS.find((s) => frameIndex >= s.startFrame && frameIndex < s.endFrame) ||
      SHOTS[SHOTS.length - 1];
    const localT = THREE.MathUtils.clamp(
      (frameIndex - shot.startFrame) / Math.max(1, shot.endFrame - shot.startFrame),
      0,
      1
    );
    const e = easeInOutSine(localT);

    hideAllProps();

    // Update time uniforms
    stars.material.uniforms.uTime.value = t;
    earth.userData.earthMat.uniforms.uTime.value = t;
    mirrorAssembly.userData.mirrorMat.uniforms.uTime.value = t;
    hubble.userData.internalMirrorMat.uniforms.uTime.value = t;

    switch (shot.sceneId) {
      case 'hubble_orbit': {
        hubble.visible = true;
        earth.visible = true;
        hubble.position.set(0, 0.7, 0);
        hubble.rotation.set(0.18, -0.95 + e * 0.25, -0.14);
        lerpCam(6.2, 2.8, 14.5, 4.8, 2.2, 11.8, 0, 0.6, 0.0, 0, 0.65, 0.0, e);
        break;
      }

      case 'mirror_polish': {
        mirrorAssembly.visible = true;
        labGrid.visible = true;
        mirrorAssembly.position.set(0, -0.25, 0);
        const sweep = localT * Math.PI * 2.4;
        mirrorAssembly.userData.armGroup.rotation.y = sweep;
        mirrorAssembly.userData.mirrorMat.uniforms.uErrorMap.value = 0.0;
        mirrorAssembly.userData.mirrorMat.uniforms.uContours.value = 0.0;
        mirrorAssembly.userData.mirrorMat.uniforms.uScanAngle.value = sweep % (Math.PI * 2);
        lerpCam(4.8, 4.5, 6.8, 3.6, 3.1, 5.8, 0, 0.0, 0, 0, 0.0, 0, e);
        break;
      }

      case 'expectation_cosmos': {
        galaxy.visible = true;
        galaxy.position.set(0, 0.6, -11);
        galaxy.rotation.set(0.55, 0.15 + e * 0.2, -0.25);
        galaxy.material.uniforms.uSharpness.value = 1.0;
        galaxy.material.uniforms.uOpacity.value = 0.95;
        stars.material.uniforms.uBlur.value = 0.0;
        stars.material.uniforms.uBrightness.value = 1.5;
        lerpCam(0, 0.5, 5.8, 0, 0.6, 1.8, 0, 0.6, -11, 0, 0.6, -11, e);
        break;
      }

      case 'blurry_halo': {
        galaxy.visible = true;
        galaxy.position.set(0, 0.6, -11);
        // Transition sharply into soft blurry halos at localT ~ 0.35 ("Every star was surrounded by a soft, blurry halo")
        const blurAmount = THREE.MathUtils.smoothstep(localT, 0.28, 0.62);
        stars.material.uniforms.uBlur.value = blurAmount;
        stars.material.uniforms.uBrightness.value = 1.65;
        galaxy.material.uniforms.uSharpness.value = 1.0 - blurAmount * 0.92;
        galaxy.material.uniforms.uOpacity.value = 0.9;
        lerpCam(0, 0.6, 1.8, 0, 0.7, 0.4, 0, 0.6, -11, 0, 0.6, -11, e);
        break;
      }

      case 'mirror_cutaway_scan': {
        hubble.visible = true;
        earth.visible = true;
        hubble.userData.setCutaway(true);
        hubble.position.set(0, 0.7, 0);
        hubble.rotation.set(0.16, -0.35 + e * 0.25, -0.06);
        hubble.userData.diagRingMat.opacity = 0.75 + 0.25 * Math.sin(localT * 12.0);
        hubble.userData.internalMirrorMat.uniforms.uErrorMap.value = THREE.MathUtils.smoothstep(localT, 0.15, 0.65);
        hubble.userData.internalMirrorMat.uniforms.uContours.value = 0.85;
        lerpCam(4.8, 2.4, 11.2, 3.6, 2.0, 9.6, 0, 0.55, 0.2, 0, 0.55, 0.1, e);
        break;
      }

      case 'micrometer_profile': {
        microRig.visible = true;
        labGrid.visible = true;
        microRig.position.set(0, -0.55, 0);
        const hairReveal = easeOutCubic(THREE.MathUtils.clamp((localT - 0.30) / 0.35, 0, 1));
        microRig.userData.hairGroup.position.y = THREE.MathUtils.lerp(3.4, 1.15, hairReveal);
        microRig.userData.hairGroup.visible = localT > 0.26;
        lerpCam(0.4, 0.8, 8.0, 0.7, 0.7, 6.8, 0.3, 0.1, 0, 0.45, 0.15, 0, e);
        break;
      }

      case 'wrong_shape_contour': {
        mirrorAssembly.visible = true;
        labGrid.visible = true;
        mirrorAssembly.position.set(0, -0.15, 0);
        mirrorAssembly.userData.armGroup.visible = false;
        mirrorAssembly.userData.mirrorMat.uniforms.uErrorMap.value = 0.88;
        mirrorAssembly.userData.mirrorMat.uniforms.uContours.value = 1.0;
        mirrorAssembly.userData.mirrorMat.uniforms.uScanAngle.value = -1.0;
        lerpCam(0.0, 5.2, 5.4, 1.8, 4.0, 6.2, 0, 0.0, 0, 0, 0.0, 0, e);
        break;
      }

      case 'null_corrector': {
        nullCorrector.visible = true;
        labGrid.visible = true;
        nullCorrector.position.set(0, -0.15, 0);
        // Animate the 1mm spacer shifting out of position around localT = 0.45 ("one millimeter out of position")
        const misalign = easeOutCubic(THREE.MathUtils.clamp((localT - 0.35) / 0.32, 0, 1));
        nullCorrector.userData.setOffset(misalign);
        lerpCam(0.0, 0.5, 8.2, 0.3, -0.4, 6.4, 0, -0.1, 0, 0, -0.95, 0, e);
        break;
      }

      case 'wrong_reading_beam': {
        mirrorAssembly.visible = true;
        labGrid.visible = true;
        mirrorAssembly.position.set(0, -0.45, 0);
        mirrorAssembly.userData.armGroup.visible = true;
        const sweep = 0.6 + localT * Math.PI * 1.4;
        mirrorAssembly.userData.armGroup.rotation.y = sweep;
        mirrorAssembly.userData.mirrorMat.uniforms.uErrorMap.value = 0.95;
        mirrorAssembly.userData.mirrorMat.uniforms.uContours.value = 0.6;
        mirrorAssembly.userData.mirrorMat.uniforms.uScanAngle.value = sweep % (Math.PI * 2);
        lerpCam(3.8, 3.6, 6.6, 2.8, 2.4, 6.0, 0, 0.0, 0, 0.2, 0.0, 0, e);
        break;
      }

      case 'aberration_rays': {
        opticalRig.visible = true;
        opticalRig.position.set(0, -0.25, 0);
        // Outer rays spread out away from focal point
        const err = THREE.MathUtils.smoothstep(localT, 0.05, 0.45);
        opticalRig.userData.setState({ aberration: err, costarDeploy: 0 });
        lerpCam(0.0, 0.2, 9.2, 0.3, 0.3, 8.3, 0, 0.0, 0, 0, 0.2, 0, e);
        break;
      }

      case 'cant_replace_orbit': {
        hubble.visible = true;
        earth.visible = true;
        hubble.userData.setCutaway(localT > 0.42);
        hubble.userData.setBayOpen(THREE.MathUtils.smoothstep(localT, 0.55, 0.95));
        hubble.position.set(0, 0.75, 0);
        hubble.rotation.set(0.14, 0.65 - e * 0.35, 0.06);
        hubble.userData.diagRingMat.opacity = localT < 0.5 ? 0.85 * Math.abs(Math.sin(localT * 14)) : 0.0;
        lerpCam(5.8, 2.2, 12.8, 4.8, 1.8, 11.2, 0, 0.5, -0.5, 0.0, 0.5, -1.0, e);
        break;
      }

      case 'glasses_costar': {
        opticalRig.visible = true;
        opticalRig.position.set(0, -0.25, 0);
        // COSTAR lenses swing into optical path starting at localT = 0.22 ("New optics would bend the light...")
        const deploy = easeInOutSine(THREE.MathUtils.clamp((localT - 0.22) / 0.48, 0, 1));
        opticalRig.userData.setState({ aberration: 1.0, costarDeploy: deploy });
        lerpCam(0.2, 0.2, 8.8, -0.2, 0.4, 8.2, 0, 0.15, 0, 0, 0.25, 0, e);
        break;
      }

      case 'eva_servicing': {
        hubble.visible = true;
        earth.visible = true;
        servicing.visible = true;
        hubble.userData.setBayOpen(1.0);
        hubble.position.set(-0.9, 0.8, 0);
        hubble.rotation.set(0.08, 0.42, 0.02);

        // Attach servicing astronaut & COSTAR alignment directly facing Hubble's open +X aft bay
        servicing.position.set(-0.9, 0.8, 0);
        servicing.rotation.set(0.08, 0.42, 0.02);
        const slide = easeInOutSine(THREE.MathUtils.clamp((localT - 0.25) / 0.60, 0, 1));
        servicing.userData.costarBox.position.set(THREE.MathUtils.lerp(2.25, 1.05, slide), 0.0, -2.55);
        servicing.userData.astro.position.set(3.25 - slide * 0.45, 0.05 + Math.sin(localT * 4) * 0.06, -2.2);

        lerpCam(7.0, 2.4, 4.8, 5.8, 1.9, 3.4, 0.6, 0.65, -2.0, 0.3, 0.65, -2.1, e);
        break;
      }

      case 'sharp_payoff': {
        galaxy.visible = true;
        stars.material.uniforms.uBlur.value = 0.0;
        stars.material.uniforms.uBrightness.value = 1.6;
        galaxy.material.uniforms.uSharpness.value = 1.0;
        galaxy.material.uniforms.uOpacity.value = 1.0;

        if (localT < 0.52) {
          // Sharp stars + detailed spiral galaxy
          galaxy.position.set(0, 0.7, -10.5);
          galaxy.rotation.set(0.62, 0.2 + localT * 0.35, -0.22);
          lerpCam(0, 0.7, 3.8, 0, 0.9, 6.8, 0, 0.7, -10.5, 0, 0.7, -10.5, localT / 0.52);
        } else {
          // Pull back to reveal Hubble triumphantly orbiting Earth
          const pullT = easeInOutSine((localT - 0.52) / 0.48);
          hubble.visible = true;
          earth.visible = true;
          hubble.position.set(0, 0.8, 0);
          hubble.rotation.set(0.16, -0.95 + pullT * 0.25, -0.12);
          galaxy.position.set(-2.5, 6.2, -28);
          galaxy.scale.setScalar(0.5);
          lerpCam(4.8, 2.2, 11.2, 6.8, 3.0, 14.8, 0, 0.65, 0.0, 0, 0.6, 0.0, pullT);
        }
        break;
      }
    }

    renderer.render(scene, camera);
  };

  window.__SCENE_READY__ = true;
}

init();

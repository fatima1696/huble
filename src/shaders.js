import * as THREE from 'three';

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createStarfield(count = 2400, radius = 140) {
  const rng = mulberry32(19900424);
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const phases = new Float32Array(count);

  const palette = [
    new THREE.Color('#FFFFFF'),
    new THREE.Color('#DCEBFF'),
    new THREE.Color('#FFF2D6'),
    new THREE.Color('#93C5FD'),
  ];

  for (let i = 0; i < count; i++) {
    const u = rng();
    const v = rng();
    const theta = 2 * Math.PI * u;
    const phi = Math.acos(2 * v - 1);
    const r = radius * (0.75 + 0.25 * rng());

    positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
    positions[i * 3 + 2] = r * Math.cos(phi);

    const col = palette[Math.floor(rng() * palette.length)];
    colors[i * 3] = col.r;
    colors[i * 3 + 1] = col.g;
    colors[i * 3 + 2] = col.b;

    sizes[i] = (1.6 + Math.pow(rng(), 3.0) * 6.5);
    if (i < 42) {
      // Hero bright foreground stars so spherical aberration halos are unmistakable
      sizes[i] = 11.0 + rng() * 10.0;
    }
    phases[i] = rng() * Math.PI * 2;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uBlur: { value: 0 },
      uBrightness: { value: 1.0 },
    },
    vertexShader: /* glsl */ `
      attribute vec3 aColor;
      attribute float aSize;
      attribute float aPhase;
      uniform float uTime;
      uniform float uBlur;
      varying vec3 vColor;
      varying float vBlur;
      varying float vTwinkle;

      void main() {
        vColor = aColor;
        vBlur = uBlur;
        vTwinkle = 0.85 + 0.15 * sin(uTime * 1.4 + aPhase);
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        float blurScale = mix(1.0, 5.2, uBlur);
        gl_PointSize = aSize * blurScale * (120.0 / max(1.0, -mvPosition.z));
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uBrightness;
      varying vec3 vColor;
      varying float vBlur;
      varying float vTwinkle;

      void main() {
        vec2 p = gl_PointCoord - vec2(0.5);
        float d = length(p) * 2.0;
        if (d > 1.0) discard;

        // Sharp pinpoint vs spherical aberration soft halo ring
        float sharpCore = exp(-d * d * 18.0);
        float haloRing = exp(-pow((d - 0.52) * 3.4, 2.0)) * 0.55 + exp(-d * d * 3.2) * 0.45;
        float alpha = mix(sharpCore, haloRing, vBlur) * vTwinkle * uBrightness;

        gl_FragColor = vec4(vColor * alpha * 1.3, clamp(alpha, 0.0, 1.0));
      }
    `,
  });

  return new THREE.Points(geo, mat);
}

export function createEarthHorizon() {
  const group = new THREE.Group();

  const earthGeo = new THREE.SphereGeometry(28, 96, 64);
  const earthMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uSunDir: { value: new THREE.Vector3(0.7, 0.55, 0.45).normalize() },
    },
    vertexShader: /* glsl */ `
      varying vec3 vNormalWorld;
      varying vec3 vViewDir;
      varying vec3 vLocalPos;

      void main() {
        vLocalPos = position;
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vNormalWorld = normalize(mat3(modelMatrix) * normal);
        vViewDir = normalize(cameraPosition - worldPos.xyz);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uSunDir;
      varying vec3 vNormalWorld;
      varying vec3 vViewDir;
      varying vec3 vLocalPos;

      float hash(vec3 p) {
        p = fract(p * 0.3183099 + 0.1);
        p *= 17.0;
        return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
      }

      float noise(vec3 x) {
        vec3 i = floor(x);
        vec3 f = fract(x);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(mix(hash(i + vec3(0,0,0)), hash(i + vec3(1,0,0)), f.x),
              mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
          mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
              mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y),
          f.z
        );
      }

      float fbm(vec3 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 4; i++) {
          v += a * noise(p);
          p *= 2.1;
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 n = normalize(vNormalWorld);
        float ndotl = smoothstep(-0.15, 0.65, dot(n, uSunDir));
        float fresnel = pow(1.0 - max(0.0, dot(n, normalize(vViewDir))), 3.4);

        vec3 p = normalize(vLocalPos) * 4.5 + vec3(uTime * 0.008, 0.0, 0.0);
        float clouds = smoothstep(0.47, 0.72, fbm(p * 1.4));
        float land = smoothstep(0.52, 0.65, fbm(p * 0.8 + 4.2));

        vec3 ocean = vec3(0.03, 0.14, 0.36);
        vec3 continent = vec3(0.18, 0.25, 0.20);
        vec3 baseCol = mix(ocean, continent, land * 0.45);
        baseCol = mix(baseCol, vec3(0.92, 0.96, 1.0), clouds * 0.78);

        vec3 lit = baseCol * (0.06 + 0.94 * ndotl);
        vec3 atmo = vec3(0.22, 0.68, 1.0) * fresnel * (0.35 + 0.9 * ndotl);
        gl_FragColor = vec4(lit + atmo, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });

  const earth = new THREE.Mesh(earthGeo, earthMat);
  group.add(earth);

  // Thin outer atmospheric halo shell
  const atmoGeo = new THREE.SphereGeometry(28.55, 64, 48);
  const atmoMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.BackSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uSunDir: { value: new THREE.Vector3(0.7, 0.55, 0.45).normalize() },
    },
    vertexShader: /* glsl */ `
      varying vec3 vNormalWorld;
      varying vec3 vViewDir;
      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vNormalWorld = normalize(mat3(modelMatrix) * normal);
        vViewDir = normalize(cameraPosition - worldPos.xyz);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uSunDir;
      varying vec3 vNormalWorld;
      varying vec3 vViewDir;
      void main() {
        float rim = pow(clamp(0.55 - dot(-vNormalWorld, vViewDir), 0.0, 1.0), 2.5);
        float day = smoothstep(-0.2, 0.6, dot(-vNormalWorld, uSunDir));
        gl_FragColor = vec4(vec3(0.25, 0.72, 1.0) * rim * (0.2 + 0.8 * day), rim * 0.85);
      }
    `,
  });
  group.add(new THREE.Mesh(atmoGeo, atmoMat));
  group.userData = { earthMat, atmoMat };
  return group;
}

export function createMirrorSurfaceMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uErrorMap: { value: 0.0 },    // 0 = pure mirror, 1 = edge error heatmap
      uScanAngle: { value: -1.0 },  // >= 0 draws sweeping metrology scan line
      uContours: { value: 0.0 },    // 1 = interferogram contour rings
    },
    vertexShader: /* glsl */ `
      varying vec2 vLocalXZ;
      varying vec3 vNormalView;
      varying vec3 vViewPos;

      void main() {
        vLocalXZ = position.xz;
        vNormalView = normalize(normalMatrix * normal);
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mvPos.xyz;
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uErrorMap;
      uniform float uScanAngle;
      uniform float uContours;
      varying vec2 vLocalXZ;
      varying vec3 vNormalView;
      varying vec3 vViewPos;

      void main() {
        float r = clamp(length(vLocalXZ) / 2.2, 0.0, 1.0);
        vec3 n = normalize(vNormalView);
        vec3 v = normalize(vViewPos);
        vec3 l1 = normalize(vec3(0.5, 0.8, 0.6));
        vec3 l2 = normalize(vec3(-0.6, 0.5, -0.4));

        // Crisp aluminum/silver mirror reflection
        vec3 refl = reflect(-v, n);
        float skyGrad = 0.5 + 0.5 * refl.y;
        vec3 env = mix(vec3(0.12, 0.18, 0.28), vec3(0.75, 0.86, 0.98), skyGrad);
        float spec1 = pow(max(0.0, dot(reflect(-l1, n), v)), 64.0);
        float spec2 = pow(max(0.0, dot(reflect(-l2, n), v)), 40.0);
        vec3 baseMirror = env * 0.88 + vec3(1.0, 0.98, 0.92) * spec1 * 0.9 + vec3(0.45, 0.78, 1.0) * spec2 * 0.45;

        // Spherical aberration edge error heatmap (too flat at outer rim r > 0.65)
        float edgeError = smoothstep(0.55, 0.98, r);
        vec3 goodCol = vec3(0.08, 0.65, 0.88);
        vec3 warnCol = mix(vec3(0.98, 0.65, 0.12), vec3(0.96, 0.24, 0.12), smoothstep(0.75, 1.0, r));
        vec3 heat = mix(goodCol, warnCol, edgeError);
        vec3 col = mix(baseMirror, baseMirror * 0.45 + heat * 0.82, uErrorMap);

        // Interferogram concentric fringes (warped slightly at edge)
        if (uContours > 0.01) {
          float phase = r * 30.0 + pow(r, 4.0) * 7.0 - uTime * 0.8;
          float rings = smoothstep(0.35, 0.92, sin(phase));
          vec3 ringCol = mix(vec3(0.05, 0.82, 0.98), vec3(0.98, 0.36, 0.08), edgeError);
          col = mix(col * 0.42, ringCol, rings * uContours * 0.88);
        }

        // Radial metrology laser sweep
        if (uScanAngle >= 0.0) {
          float ang = atan(vLocalXZ.y, vLocalXZ.x);
          float diff = abs(atan(sin(ang - uScanAngle), cos(ang - uScanAngle)));
          float beam = smoothstep(0.12, 0.0, diff);
          col += vec3(0.2, 0.85, 1.0) * beam * 0.85;
        }

        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
}

export function createBeamMaterial(colorHex = '#FACC15', speed = 2.0) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(colorHex) },
      uSpeed: { value: speed },
      uOpacity: { value: 0.88 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uColor;
      uniform float uSpeed;
      uniform float uOpacity;
      varying vec2 vUv;

      void main() {
        float pulse = 0.65 + 0.35 * sin((vUv.x * 16.0) - uTime * uSpeed * 4.5);
        float edgeFade = smoothstep(0.0, 0.08, vUv.x) * smoothstep(1.0, 0.92, vUv.x);
        gl_FragColor = vec4(uColor * (1.1 + 0.5 * pulse), uOpacity * pulse * edgeFade);
      }
    `,
  });
}

export function createSpiralGalaxy(count = 7500) {
  const rng = mulberry32(19931202);
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);

  const coreCol = new THREE.Color('#FFE4A0');
  const armCol = new THREE.Color('#60A5FA');
  const knotCol = new THREE.Color('#F472B6');

  for (let i = 0; i < count; i++) {
    const r = Math.pow(rng(), 0.72) * 10.5;
    const arm = i % 2;
    const armAngle = arm * Math.PI + r * 0.75;
    const scatter = (rng() - 0.5) * (0.45 + r * 0.14);
    const angle = armAngle + scatter;

    positions[i * 3] = Math.cos(angle) * r;
    positions[i * 3 + 1] = (rng() - 0.5) * (0.85 * Math.exp(-r * 0.35) + 0.12);
    positions[i * 3 + 2] = Math.sin(angle) * r;

    const c = new THREE.Color().copy(coreCol).lerp(armCol, Math.min(1, r / 7.5));
    if (r > 2.2 && rng() < 0.14) c.lerp(knotCol, 0.7);
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;

    sizes[i] = (1.6 + rng() * 3.8) * (r < 1.8 ? 1.4 : 1.0);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));

  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uSharpness: { value: 1.0 },
      uOpacity: { value: 1.0 },
    },
    vertexShader: /* glsl */ `
      attribute vec3 aColor;
      attribute float aSize;
      uniform float uSharpness;
      varying vec3 vColor;
      varying float vSharpness;

      void main() {
        vColor = aColor;
        vSharpness = uSharpness;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        float sizeScale = mix(2.6, 1.0, uSharpness);
        gl_PointSize = aSize * sizeScale * (90.0 / max(1.0, -mvPos.z));
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uOpacity;
      varying vec3 vColor;
      varying float vSharpness;

      void main() {
        float d = length(gl_PointCoord - 0.5) * 2.0;
        if (d > 1.0) discard;
        float crisp = exp(-d * d * 8.0);
        float soft = exp(-d * d * 2.2) * 0.45;
        float a = mix(soft, crisp, vSharpness) * uOpacity;
        gl_FragColor = vec4(vColor * a * 1.25, a);
      }
    `,
  });

  return new THREE.Points(geo, mat);
}

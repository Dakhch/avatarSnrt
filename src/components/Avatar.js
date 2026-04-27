'use client';
import { useRef, useEffect } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export default function Avatar({ frames, isPlaying }) {
  const containerRef = useRef(null);
  const stateRef     = useRef({ frames: null, isPlaying: false, fi: 0 });

  // Mettre à jour state sans re-render Three.js
  useEffect(() => {
    stateRef.current.frames    = frames;
    stateRef.current.isPlaying = isPlaying;
    stateRef.current.fi        = 0;
  }, [frames, isPlaying]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // ── Renderer ──────────────────────────────────────────
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x0f172a, 1);
    renderer.shadowMap.enabled = true;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(renderer.domElement);

    // ── Scène ─────────────────────────────────────────────
    const scene  = new THREE.Scene();
    scene.fog    = new THREE.Fog(0x0f172a, 10, 25);

    // Caméra fixe — vue corps entier
    const camera = new THREE.PerspectiveCamera(
      45,
      container.clientWidth / container.clientHeight,
      0.1,
      100
    );
    camera.position.set(0, 1.2, 4.0);
    camera.lookAt(0, 0.8, 0);

    // ── Lumières ──────────────────────────────────────────
    scene.add(new THREE.AmbientLight(0xffffff, 1.0));
    const key = new THREE.DirectionalLight(0xfff5e0, 1.5);
    key.position.set(2, 5, 3);
    key.castShadow = true;
    scene.add(key);
    const fill = new THREE.DirectionalLight(0x4a90d9, 0.6);
    fill.position.set(-3, 2, 1);
    scene.add(fill);
    const rim = new THREE.DirectionalLight(0x60a5fa, 0.4);
    rim.position.set(0, 3, -3);
    scene.add(rim);

    // ── Sol ───────────────────────────────────────────────
    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(4, 64),
      new THREE.MeshLambertMaterial({ color: 0x1e293b })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    // ── Halo ──────────────────────────────────────────────
    const haloMesh = new THREE.Mesh(
      new THREE.CircleGeometry(0.7, 32),
      new THREE.MeshBasicMaterial({ color: 0x3b82f6, transparent: true, opacity: 0.2 })
    );
    haloMesh.rotation.x = -Math.PI / 2;
    haloMesh.position.y = 0.01;
    scene.add(haloMesh);

    // ── Bones ─────────────────────────────────────────────
    const bonesRef = { loaded: false, bones: null };

    // ── Charger GLB ───────────────────────────────────────
    const loader = new GLTFLoader();
    loader.load('/avatar.glb', (gltf) => {
      const model = gltf.scene;

      // Auto-scale
      const box    = new THREE.Box3().setFromObject(model);
      const size   = box.getSize(new THREE.Vector3());
      const center = box.getCenter(new THREE.Vector3());
      const scale  = 2.0 / Math.max(size.x, size.y, size.z);
      model.scale.setScalar(scale);
      model.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale);

      // Ombres + masquer cube Blender
      model.traverse((child) => {
        if (child.isMesh) {
          child.castShadow    = true;
          child.receiveShadow = true;
          const b = new THREE.Box3().setFromObject(child);
          const s = b.getSize(new THREE.Vector3());
          if (s.x > 2 && s.z > 2) child.visible = false;
        }
      });
      scene.add(model);

      // Mapper os Mixamo
      const all = {};
      model.traverse((c) => {
        if (c.isBone || c.type === 'Bone') all[c.name] = c;
      });

      bonesRef.bones = {
        _hips:      all['mixamorigHips'],
        _spine:     all['mixamorigSpine'],
        _spine1:    all['mixamorigSpine1'],
        _neck:      all['mixamorigNeck'],
        _head:      all['mixamorigHead'],
        _lUpperArm: all['mixamorigLeftArm'],
        _lForeArm:  all['mixamorigLeftForeArm'],
        _lHand:     all['mixamorigLeftHand'],
        _rUpperArm: all['mixamorigRightArm'],
        _rForeArm:  all['mixamorigRightForeArm'],
        _rHand:     all['mixamorigRightHand'],
        _lThumb1:   all['mixamorigLeftHandThumb1'],
        _lIndex1:   all['mixamorigLeftHandIndex1'],
        _lMiddle1:  all['mixamorigLeftHandMiddle1'],
        _lRing1:    all['mixamorigLeftHandRing1'],
        _lPinky1:   all['mixamorigLeftHandPinky1'],
        _rThumb1:   all['mixamorigRightHandThumb1'],
        _rIndex1:   all['mixamorigRightHandIndex1'],
        _rMiddle1:  all['mixamorigRightHandMiddle1'],
        _rRing1:    all['mixamorigRightHandRing1'],
        _rPinky1:   all['mixamorigRightHandPinky1'],
      };

      bonesRef.loaded = true;
      console.log('✅ Avatar chargé | lUpperArm:', !!bonesRef.bones._lUpperArm, '| rUpperArm:', !!bonesRef.bones._rUpperArm);
    }, undefined, (err) => {
      console.error('❌ Erreur GLB:', err);
      bonesRef.loaded = true;
    });

    // ── Helpers ───────────────────────────────────────────
    const lr = (bone, axis, target, alpha = 0.25) => {
      if (!bone) return;
      bone.rotation[axis] = THREE.MathUtils.lerp(bone.rotation[axis], target, alpha);
    };

    // Lire keypoint depuis frame (format dict ou array)
    const kp = (frame, key, idx) => {
      if (!frame) return new THREE.Vector3();
      if (!Array.isArray(frame) && typeof frame === 'object') {
        const pt = frame[key];
        if (!pt) return new THREE.Vector3();
        // Dataset MSL : valeurs entre -1.2 et 2.1
        return new THREE.Vector3(pt[0] * 1.5, -pt[1] * 1.5, (pt[2] || 0));
      }
      if (Array.isArray(frame) && frame[idx]) {
        const [x, y, z] = frame[idx];
        return new THREE.Vector3((x - 0.5) * 5, -(y - 0.5) * 5, z * 2);
      }
      return new THREE.Vector3();
    };

    // ── Boucle animation ──────────────────────────────────
    let lastT = 0, idleT = 0;
    const intv = 1000 / 30;
    let animId;

    const animate = (ts) => {
      animId = requestAnimationFrame(animate);

      // Halo pulse
      idleT += 0.016;
      haloMesh.material.opacity = 0.15 + Math.sin(idleT * 1.5) * 0.05;
      haloMesh.scale.setScalar(1 + Math.sin(idleT * 0.8) * 0.03);

      if (!bonesRef.loaded || !bonesRef.bones) {
        renderer.render(scene, camera);
        return;
      }

      const b  = bonesRef.bones;
      const st = stateRef.current;

      if (st.frames?.length > 0 && st.isPlaying) {
        if (ts - lastT > intv) {
          lastT = ts;
          const frame = st.frames[st.fi % st.frames.length];
          st.fi++;

          // Extraire keypoints
          const ls  = kp(frame, 'left_shoulder',  11);
          const rs  = kp(frame, 'right_shoulder', 12);
          const le  = kp(frame, 'left_elbow',     13);
          const re  = kp(frame, 'right_elbow',    14);
          const lw  = kp(frame, 'left_wrist',     15);
          const rw  = kp(frame, 'right_wrist',    16);
          const nos = kp(frame, 'nose',             0);

          // ── Bras gauche ──
          if (b._lUpperArm) {
            const dir = le.clone().sub(ls).normalize();
            lr(b._lUpperArm, 'z',  Math.atan2(dir.y, dir.x));
            lr(b._lUpperArm, 'x', -dir.z * 1.5);
            lr(b._lUpperArm, 'y',  dir.x * 0.3);
          }
          if (b._lForeArm) {
            const dir = lw.clone().sub(le).normalize();
            lr(b._lForeArm, 'z', Math.atan2(dir.y, dir.x) * 0.6);
            lr(b._lForeArm, 'x', -dir.z * 1.0);
          }
          if (b._lHand) {
            const dir = lw.clone().sub(le).normalize();
            lr(b._lHand, 'z',  dir.x * 0.5);
            lr(b._lHand, 'x', -dir.z * 0.4);
          }

          // ── Bras droit ──
          if (b._rUpperArm) {
            const dir = re.clone().sub(rs).normalize();
            lr(b._rUpperArm, 'z', -Math.atan2(dir.y, -dir.x));
            lr(b._rUpperArm, 'x', -dir.z * 1.5);
            lr(b._rUpperArm, 'y', -dir.x * 0.3);
          }
          if (b._rForeArm) {
            const dir = rw.clone().sub(re).normalize();
            lr(b._rForeArm, 'z', -Math.atan2(dir.y, -dir.x) * 0.6);
            lr(b._rForeArm, 'x', -dir.z * 1.0);
          }
          if (b._rHand) {
            const dir = rw.clone().sub(re).normalize();
            lr(b._rHand, 'z', -dir.x * 0.5);
            lr(b._rHand, 'x', -dir.z * 0.4);
          }

          // ── Tête ──
          if (b._head) {
            const mid = ls.clone().add(rs).multiplyScalar(0.5);
            const dir = nos.clone().sub(mid).normalize();
            lr(b._head, 'y',  dir.x * 0.3, 0.1);
            lr(b._head, 'x', -dir.y * 0.1, 0.1);
          }

          // ── Doigts main gauche ──
          const fL = [b._lThumb1, b._lIndex1, b._lMiddle1, b._lRing1, b._lPinky1];
          fL.forEach((bone, i) => {
            if (!bone) return;
            const hand = !Array.isArray(frame) ? frame.left_hand : null;
            if (hand && hand[i * 4] && hand[i * 4 + 1]) {
              const dir = new THREE.Vector3(...hand[i * 4 + 1])
                .sub(new THREE.Vector3(...hand[i * 4])).normalize();
              lr(bone, 'z',  dir.x * 1.0);
              lr(bone, 'x', -dir.y * 0.8);
            }
          });

          // ── Doigts main droite ──
          const fR = [b._rThumb1, b._rIndex1, b._rMiddle1, b._rRing1, b._rPinky1];
          fR.forEach((bone, i) => {
            if (!bone) return;
            const hand = !Array.isArray(frame) ? frame.right_hand : null;
            if (hand && hand[i * 4] && hand[i * 4 + 1]) {
              const dir = new THREE.Vector3(...hand[i * 4 + 1])
                .sub(new THREE.Vector3(...hand[i * 4])).normalize();
              lr(bone, 'z', -dir.x * 1.0);
              lr(bone, 'x', -dir.y * 0.8);
            }
          });
        }
      } else {
        // ── Idle breathing ────────────────────────────────
        const t  = ts * 0.001;
        const br = Math.sin(t * 0.9) * 0.006;
        if (b._spine)     b._spine.rotation.x  = br;
        if (b._spine1)    b._spine1.rotation.x = br * 0.5;
        if (b._lUpperArm) lr(b._lUpperArm, 'z',  0.15, 0.03);
        if (b._rUpperArm) lr(b._rUpperArm, 'z', -0.15, 0.03);
        if (b._lUpperArm) lr(b._lUpperArm, 'x',  0,    0.03);
        if (b._rUpperArm) lr(b._rUpperArm, 'x',  0,    0.03);
        if (b._lForeArm)  lr(b._lForeArm,  'z',  0,    0.03);
        if (b._rForeArm)  lr(b._rForeArm,  'z',  0,    0.03);
        if (b._lForeArm)  lr(b._lForeArm,  'x',  0,    0.03);
        if (b._rForeArm)  lr(b._rForeArm,  'x',  0,    0.03);
        if (b._head)      b._head.rotation.y = Math.sin(t * 0.3) * 0.02;
      }

      renderer.render(scene, camera);
    };

    requestAnimationFrame(animate);

    // Resize
    const onResize = () => {
      renderer.setSize(container.clientWidth, container.clientHeight);
      camera.aspect = container.clientWidth / container.clientHeight;
      camera.updateProjectionMatrix();
    };
    window.addEventListener('resize', onResize);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', onResize);
      if (container.contains(renderer.domElement)) container.removeChild(renderer.domElement);
      renderer.dispose();
    };
  }, []); // Ne se remonte qu'une seule fois

  return (
    <div ref={containerRef} className="w-full h-full relative">
      <div className="absolute bottom-3 left-3 text-xs text-blue-400 opacity-40 font-mono">
        HandTalk Avatar · Mixamo
      </div>
      <div className="absolute top-3 right-3 text-xs text-gray-500">
        {isPlaying ? '▶ Animation MSL' : '⏸ En attente'}
      </div>
    </div>
  );
}
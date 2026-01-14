
import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { CSS2DRenderer, CSS2DObject } from 'three/examples/jsm/renderers/CSS2DRenderer.js';
import { ModelData } from '../types';

interface Scene3DProps {
  model: ModelData;
  scale: number;
}

const Scene3D: React.FC<Scene3DProps> = ({ model, scale }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const labelRendererRef = useRef<CSS2DRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const meshRef = useRef<THREE.Mesh | null>(null);
  const boxHelperRef = useRef<THREE.BoxHelper | null>(null);
  const labelsRef = useRef<THREE.Group | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    // Scene Setup
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x121212);
    sceneRef.current = scene;

    // Camera Setup
    const camera = new THREE.PerspectiveCamera(
      45,
      containerRef.current.clientWidth / containerRef.current.clientHeight,
      0.1,
      10000
    );
    camera.position.set(150, 150, 150);
    cameraRef.current = camera;

    // Renderer Setup
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(containerRef.current.clientWidth, containerRef.current.clientHeight);
    renderer.setPixelRatio(window.devicePixelRatio);
    renderer.toneMapping = THREE.ReinhardToneMapping;
    renderer.toneMappingExposure = 1.2;
    containerRef.current.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // Label Renderer (CSS2D)
    const labelRenderer = new CSS2DRenderer();
    labelRenderer.setSize(containerRef.current.clientWidth, containerRef.current.clientHeight);
    labelRenderer.domElement.style.position = 'absolute';
    labelRenderer.domElement.style.top = '0px';
    labelRenderer.domElement.style.pointerEvents = 'none';
    containerRef.current.appendChild(labelRenderer.domElement);
    labelRendererRef.current = labelRenderer;

    // --- REFINED LIGHTING SETUP ---
    // Ambient light for general visibility
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.4);
    scene.add(ambientLight);

    // Primary Key Light (Warm, strong, from the front-top-right)
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.0);
    keyLight.position.set(200, 300, 200);
    scene.add(keyLight);

    // Rim Light (Cool, highlights edges from the back-left)
    const rimLight = new THREE.DirectionalLight(0x7fbfff, 0.6);
    rimLight.position.set(-200, 100, -200);
    scene.add(rimLight);

    // Fill Light (Neutral, softens shadows from the bottom-front)
    const fillLight = new THREE.DirectionalLight(0xffffff, 0.3);
    fillLight.position.set(0, -100, 100);
    scene.add(fillLight);

    // Spotlight to focus on the center/object
    const spotLight = new THREE.SpotLight(0xffffff, 0.5);
    spotLight.position.set(0, 500, 0);
    spotLight.angle = Math.PI / 6;
    spotLight.penumbra = 0.5;
    scene.add(spotLight);

    // Grid
    const grid = new THREE.GridHelper(500, 50, 0x333333, 0x222222);
    scene.add(grid);

    // Controls Setup with Custom Mouse Mappings
    const controls = new OrbitControls(camera, labelRenderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    
    controls.mouseButtons = {
      LEFT: THREE.MOUSE.PAN,
      MIDDLE: THREE.MOUSE.ROTATE,
      RIGHT: THREE.MOUSE.ROTATE
    };

    // Resize Handler
    const handleResize = () => {
      if (!containerRef.current || !cameraRef.current || !rendererRef.current || !labelRendererRef.current) return;
      const width = containerRef.current.clientWidth;
      const height = containerRef.current.clientHeight;
      cameraRef.current.aspect = width / height;
      cameraRef.current.updateProjectionMatrix();
      rendererRef.current.setSize(width, height);
      labelRendererRef.current.setSize(width, height);
    };
    window.addEventListener('resize', handleResize);

    // Animation Loop
    const animate = () => {
      requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
      labelRenderer.render(scene, camera);
    };
    animate();

    return () => {
      window.removeEventListener('resize', handleResize);
      renderer.dispose();
      if (containerRef.current) {
        if (renderer.domElement.parentNode) containerRef.current.removeChild(renderer.domElement);
        if (labelRenderer.domElement.parentNode) containerRef.current.removeChild(labelRenderer.domElement);
      }
    };
  }, []);

  const createLabel = (text: string, position: THREE.Vector3, color: string) => {
    const div = document.createElement('div');
    div.className = 'px-2 py-1 bg-black bg-opacity-80 text-white rounded border text-[12px] font-mono whitespace-nowrap pointer-events-none shadow-lg';
    div.style.borderColor = color;
    div.style.borderWidth = '2px';
    div.textContent = text;
    const label = new CSS2DObject(div);
    label.position.copy(position);
    return label;
  };

  useEffect(() => {
    if (!sceneRef.current || !model || !cameraRef.current) return;

    // Clear previous model, box, and labels
    if (meshRef.current) sceneRef.current.remove(meshRef.current);
    if (boxHelperRef.current) sceneRef.current.remove(boxHelperRef.current);
    if (labelsRef.current) sceneRef.current.remove(labelsRef.current);

    // Add scaled model with refined material for better detail
    const mesh = model.mesh.clone();
    mesh.scale.set(scale, scale, scale);
    
    // Enhance material for better detail viewing
    if (mesh.material instanceof THREE.MeshPhongMaterial) {
      mesh.material.shininess = 60;
      mesh.material.specular = new THREE.Color(0x333333);
    }
    
    sceneRef.current.add(mesh);
    meshRef.current = mesh;

    // Add Bounding Box
    const boxHelper = new THREE.BoxHelper(mesh, 0x00f2ff);
    sceneRef.current.add(boxHelper);
    boxHelperRef.current = boxHelper;

    // Calculate dimensions
    const box3 = new THREE.Box3().setFromObject(mesh);
    const size = box3.getSize(new THREE.Vector3());
    const center = box3.getCenter(new THREE.Vector3());
    const min = box3.min;
    const max = box3.max;

    // Labels Group
    const labelsGroup = new THREE.Group();
    
    // Width (X) Label
    labelsGroup.add(createLabel(
      `X: ${size.x.toFixed(2)}mm`, 
      new THREE.Vector3(center.x, min.y - 12, max.z + 8), 
      '#ef4444'
    ));

    // Height (Y) Label
    labelsGroup.add(createLabel(
      `Y: ${size.y.toFixed(2)}mm`, 
      new THREE.Vector3(min.x - 12, center.y, max.z + 8), 
      '#22c55e'
    ));

    // Depth (Z) Label
    labelsGroup.add(createLabel(
      `Z: ${size.z.toFixed(2)}mm`, 
      new THREE.Vector3(max.x + 8, min.y - 12, center.z), 
      '#3b82f6'
    ));

    sceneRef.current.add(labelsGroup);
    labelsRef.current = labelsGroup;

    // Auto-focus on first load
    const maxDim = Math.max(size.x, size.y, size.z);
    const fov = cameraRef.current.fov * (Math.PI / 180);
    let cameraZ = Math.abs(maxDim / 2 / Math.tan(fov / 2));
    cameraZ *= 2.0;

    if (Math.abs(scale - 1) < 0.001) {
        cameraRef.current.position.set(center.x + cameraZ, center.y + cameraZ, center.z + cameraZ);
        cameraRef.current.lookAt(center);
    }

  }, [model, scale]);

  return <div ref={containerRef} className="w-full h-full relative" />;
};

export default Scene3D;

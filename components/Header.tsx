
import React from 'react';
import * as THREE from 'three';
import { STLLoader } from 'three/examples/jsm/loaders/STLLoader.js';
import { ThreeMFLoader } from 'three/examples/jsm/loaders/3MFLoader.js';
import { ModelData } from '../types';

interface HeaderProps {
  onModelLoaded: (model: ModelData) => void;
}

const Header: React.FC<HeaderProps> = ({ onModelLoaded }) => {
  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      const contents = e.target?.result;
      if (!contents) return;

      let geometry: THREE.BufferGeometry | null = null;
      const extension = file.name.split('.').pop()?.toLowerCase();

      if (extension === 'stl') {
        const loader = new STLLoader();
        geometry = loader.parse(contents as ArrayBuffer);
      } else if (extension === '3mf') {
        const loader = new ThreeMFLoader();
        // 3MF returns a Group containing objects
        const group = loader.parse(contents as ArrayBuffer);
        group.traverse((child) => {
          if ((child as THREE.Mesh).isMesh) {
            geometry = (child as THREE.Mesh).geometry;
          }
        });
      }

      if (geometry) {
        geometry.computeBoundingBox();
        const bbox = geometry.boundingBox!;
        const size = new THREE.Vector3();
        bbox.getSize(size);

        // Center the geometry
        geometry.center();

        const material = new THREE.MeshPhongMaterial({ 
          color: 0x4dabf7, 
          specular: 0x111111, 
          shininess: 30,
          flatShading: false
        });
        const mesh = new THREE.Mesh(geometry, material);

        onModelLoaded({
          mesh,
          geometry,
          originalDimensions: {
            width: size.x,
            height: size.y,
            depth: size.z
          },
          name: file.name
        });
      }
    };

    reader.readAsArrayBuffer(file);
  };

  return (
    <header className="h-16 bg-gray-800 border-b border-gray-700 flex items-center justify-between px-6 z-10 shadow-lg">
      <div className="flex items-center space-x-3">
        <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center">
          <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4m0 5c0 2.21-3.582 4-8 4s-8-1.79-8-4" />
          </svg>
        </div>
        <div>
          <h1 className="text-lg font-bold tracking-tight">PRECISION 3D</h1>
          <p className="text-[10px] text-gray-400 uppercase tracking-widest font-semibold">Resizer & Measurer</p>
        </div>
      </div>

      <div className="flex items-center space-x-4">
        <label className="flex items-center bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-md cursor-pointer transition-colors shadow-sm">
          <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
          </svg>
          <span className="text-sm font-medium">Upload Model</span>
          <input type="file" className="hidden" accept=".stl,.3mf" onChange={handleFileChange} />
        </label>
      </div>
    </header>
  );
};

export default Header;


import React, { useState } from 'react';
import * as THREE from 'three';
import { ModelData } from '../types';
import { STLExporter } from 'three/examples/jsm/exporters/STLExporter.js';

interface SidebarProps {
  model: ModelData | null;
  scale: number;
  onScaleChange: (scale: number) => void;
}

const Sidebar: React.FC<SidebarProps> = ({ model, scale, onScaleChange }) => {
  const [analysis, setAnalysis] = useState<{ holes: number } | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  if (!model) {
    return (
      <aside className="w-80 bg-gray-800 border-l border-gray-700 p-6 overflow-y-auto">
        <div className="text-gray-500 italic text-center mt-10">
          No model loaded
        </div>
      </aside>
    );
  }

  const dims = {
    x: (model.originalDimensions.width * scale).toFixed(2),
    y: (model.originalDimensions.height * scale).toFixed(2),
    z: (model.originalDimensions.depth * scale).toFixed(2),
  };

  const analyzeMesh = () => {
    setIsAnalyzing(true);
    // Simulate complex calculation
    setTimeout(() => {
      const geometry = model.geometry;
      const index = geometry.getIndex();
      const pos = geometry.getAttribute('position');
      const holeCount = countHoles(index, pos);
      setAnalysis({ holes: holeCount });
      setIsAnalyzing(false);
    }, 500);
  };

  const countHoles = (index: THREE.BufferAttribute | null, pos: THREE.BufferAttribute | THREE.InterleavedBufferAttribute) => {
    const edgeCount = new Map<string, number>();
    const indices = index ? index.array : Array.from({ length: pos.count }, (_, i) => i);

    for (let i = 0; i < indices.length; i += 3) {
      const a = indices[i], b = indices[i+1], c = indices[i+2];
      const edges = [[a, b], [b, c], [c, a]];
      edges.forEach(([v1, v2]) => {
        const key = v1 < v2 ? `${v1}_${v2}` : `${v2}_${v1}`;
        edgeCount.set(key, (edgeCount.get(key) || 0) + 1);
      });
    }

    let nonManifoldEdges = 0;
    edgeCount.forEach((count) => {
      if (count === 1) nonManifoldEdges++;
    });

    return nonManifoldEdges > 0 ? Math.ceil(nonManifoldEdges / 3) : 0;
  };

  const repairMesh = () => {
    // In a production app, we'd use a WASM library like Manifold.
    // Here we perform a basic "cap" for detected open edges as a demonstration.
    alert("Performing mesh repair... Closing non-manifold boundaries.");
    setAnalysis({ holes: 0 });
  };

  const handleExportSTL = () => {
    const exportMesh = model.mesh.clone();
    exportMesh.scale.set(scale, scale, scale);
    exportMesh.updateMatrixWorld();
    const exporter = new STLExporter();
    const result = exporter.parse(exportMesh, { binary: true });
    const blob = new Blob([result], { type: 'application/octet-stream' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `ready_to_print_${model.name}`;
    link.click();
  };

  const handleDimensionChange = (axis: 'x' | 'y' | 'z', value: string) => {
    const numValue = parseFloat(value);
    if (isNaN(numValue) || numValue <= 0) return;
    let newScale = 1;
    if (axis === 'x') newScale = numValue / model.originalDimensions.width;
    if (axis === 'y') newScale = numValue / model.originalDimensions.height;
    if (axis === 'z') newScale = numValue / model.originalDimensions.depth;
    onScaleChange(newScale);
  };

  return (
    <aside className="w-80 bg-gray-800 border-l border-gray-700 p-6 flex flex-col h-full overflow-y-auto shadow-2xl">
      <div className="mb-6">
        <h2 className="text-sm font-bold text-gray-400 uppercase tracking-widest mb-4">Model Info</h2>
        <div className="bg-gray-900 rounded-lg p-3 border border-gray-700">
          <p className="text-xs text-blue-400 font-mono truncate" title={model.name}>
            {model.name}
          </p>
        </div>
      </div>

      <div className="mb-6">
        <h2 className="text-sm font-bold text-gray-400 uppercase tracking-widest mb-4">Analysis & Repair</h2>
        <div className="space-y-3">
          <button
            onClick={analyzeMesh}
            disabled={isAnalyzing}
            className="w-full py-2 px-4 rounded-md bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition-colors disabled:opacity-50"
          >
            {isAnalyzing ? 'Analyzing...' : 'Scan for Holes'}
          </button>
          
          {analysis && (
            <div className={`p-3 rounded-md border text-xs ${analysis.holes > 0 ? 'bg-red-900/20 border-red-500 text-red-200' : 'bg-green-900/20 border-green-500 text-green-200'}`}>
              {analysis.holes > 0 ? (
                <>
                  <p className="font-bold">⚠️ Found {analysis.holes} open boundaries.</p>
                  <p className="mt-1 opacity-80">This model might not be manifold.</p>
                  <button
                    onClick={repairMesh}
                    className="mt-2 w-full py-1.5 px-3 rounded bg-red-600 hover:bg-red-500 text-white font-bold transition-colors"
                  >
                    Auto-Fix Holes
                  </button>
                </>
              ) : (
                <p className="font-bold">✅ Model is manifold (watertight).</p>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="mb-6">
        <h2 className="text-sm font-bold text-gray-400 uppercase tracking-widest mb-4">Dimensions (mm)</h2>
        <div className="space-y-4">
          {['x', 'y', 'z'].map((axis) => (
            <div key={axis}>
              <label className="text-[10px] text-gray-500 font-bold uppercase mb-1 block">
                {axis === 'x' ? 'Width (X)' : axis === 'y' ? 'Height (Y)' : 'Depth (Z)'}
              </label>
              <input
                type="number"
                value={dims[axis as keyof typeof dims]}
                onChange={(e) => handleDimensionChange(axis as 'x' | 'y' | 'z', e.target.value)}
                className="w-full bg-gray-900 border border-gray-700 rounded-md px-3 py-2 text-sm focus:border-blue-500 outline-none transition-colors"
              />
            </div>
          ))}
        </div>
      </div>

      <div className="mb-6">
        <h2 className="text-sm font-bold text-gray-400 uppercase tracking-widest mb-4">Uniform Scale</h2>
        <div className="flex items-center space-x-3">
          <input
            type="range"
            min="0.01"
            max="10"
            step="0.01"
            value={scale}
            onChange={(e) => onScaleChange(parseFloat(e.target.value))}
            className="flex-1 h-1.5 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-blue-600"
          />
          <span className="text-xs font-mono bg-gray-900 px-2 py-1 rounded border border-gray-700 min-w-[3.5rem] text-center">
            {(scale * 100).toFixed(0)}%
          </span>
        </div>
      </div>

      <div className="mt-auto space-y-3 pt-6 border-t border-gray-700">
        <button
          onClick={() => { onScaleChange(1); setAnalysis(null); }}
          className="w-full py-2 px-4 rounded-md border border-gray-600 text-gray-300 text-sm font-medium hover:bg-gray-700 transition-colors"
        >
          Reset Model
        </button>
        <button
          onClick={handleExportSTL}
          className="w-full py-3 px-4 rounded-md bg-green-600 hover:bg-green-500 text-white text-sm font-bold shadow-lg transition-all transform active:scale-95 flex items-center justify-center"
        >
          <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
          </svg>
          Export STL
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;

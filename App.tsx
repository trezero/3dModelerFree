
import React, { useState, useCallback } from 'react';
import Scene3D from './components/Scene3D';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import { ModelData } from './types';

const App: React.FC = () => {
  const [model, setModel] = useState<ModelData | null>(null);
  const [scale, setScale] = useState<number>(1);

  const handleModelLoaded = useCallback((newModel: ModelData) => {
    setModel(newModel);
    setScale(1); // Reset scale on new model
  }, []);

  const handleScaleChange = useCallback((newScale: number) => {
    setScale(newScale);
  }, []);

  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden font-sans">
      <Header onModelLoaded={handleModelLoaded} />
      
      <div className="flex flex-1 relative overflow-hidden">
        <main className="flex-1 bg-[#1a1a1a] relative">
          {model ? (
            <Scene3D model={model} scale={scale} />
          ) : (
            <div className="flex flex-col items-center justify-center h-full text-gray-500">
              <svg className="w-24 h-24 mb-4 opacity-20" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
              </svg>
              <p className="text-xl">Upload an STL or 3MF file to begin</p>
              <p className="text-sm mt-2">Scale and measure with precision for 3D printing</p>
            </div>
          )}
        </main>

        <Sidebar 
          model={model} 
          scale={scale} 
          onScaleChange={handleScaleChange} 
        />
      </div>
    </div>
  );
};

export default App;

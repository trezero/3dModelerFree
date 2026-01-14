
import * as THREE from 'three';

export interface ModelDimensions {
  width: number;
  height: number;
  depth: number;
}

export interface ModelData {
  mesh: THREE.Mesh;
  geometry: THREE.BufferGeometry;
  originalDimensions: ModelDimensions;
  name: string;
}

export enum FileType {
  STL = 'STL',
  THREE_MF = '3MF'
}

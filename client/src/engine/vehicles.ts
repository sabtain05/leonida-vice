import * as THREE from 'three';
import { EngineProfile } from './audio';
import { MaterialLibrary } from './textures';

export type CarStyle = 'hypercar' | 'supercar' | 'track' | 'convertible' | 'police';

export interface CarSpec {
  id: string;
  name: string;

import type { Scene } from '../types.ts';
import { architecture, install, pull, lifecycle, vmVsContainer, namespaces } from './core.ts';
import { layers, buildCache, multiStage, portPublishing, bridgeDns, volumes, composeUp, registryFlow, firewall } from './more.ts';

export const SCENES: Record<string, Scene> = Object.fromEntries(
  [architecture, install, pull, lifecycle, vmVsContainer, namespaces, layers, buildCache, multiStage, portPublishing, bridgeDns, volumes, composeUp, registryFlow, firewall].map((s) => [s.id, s]),
);

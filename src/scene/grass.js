import * as THREE from 'three';
import { createBladeGeo, positionBladeMeshes } from '../../grass/geometry.js';
import { createNoise2D } from 'simplex-noise';

const noise2D = createNoise2D();

export function createGrass(scene, material, getTerrainHeight) {
    const grassChunks = [];
    const chunkSize = 25;
    const numChunks = 200 / chunkSize;

    for (let cx = 0; cx < numChunks; cx++) {
        for (let cz = 0; cz < numChunks; cz++) {
            const chunkX = -100 + cx * chunkSize;
            const chunkZ = -100 + cz * chunkSize;

            const lod = new THREE.LOD();

            const geometries = [
                { countMultiplier: 1, distance: 0 },
                { countMultiplier: 0.8, distance: 10 },
                { countMultiplier: 0.4, distance: 30 },
                { countMultiplier: 0.1, distance: 50 },
                { countMultiplier: 0.05, distance: 75 },
                { countMultiplier: 0, distance: 150 }
            ];

            geometries.forEach(({ countMultiplier, distance }) => {
                const bladeGeo = createBladeGeo();
                const instancedGrass = new THREE.InstancedMesh(
                    bladeGeo,
                    material,
                    Math.floor(bladeGeo.instanceCount * countMultiplier)
                );
                positionBladeMeshes(instancedGrass, getTerrainHeight, chunkX, chunkZ, chunkSize);
                lod.addLevel(instancedGrass, distance);
            });

            lod.position.set(chunkX + chunkSize / 2, 0, chunkZ + chunkSize / 2);
            scene.add(lod);
            grassChunks.push(lod);
        }
    }

    function update(camera) {
        for (let i = 0; i < grassChunks.length; i++) {
            grassChunks[i].update(camera);
        }
    }

    return { grassChunks, update };
}

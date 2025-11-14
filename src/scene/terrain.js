import * as THREE from 'three';
import { createNoise2D } from 'simplex-noise';

const noise2D = createNoise2D();

// Terrain heightmap function
export function getTerrainHeight(x, z) {
    const scale1 = 0.02; // Much smoother large rolling hills
    const scale2 = 0.08; // Gentler medium bumps
    const scale3 = 0.2;  // Softer small details

    const height1 = noise2D(x * scale1, z * scale1) * 2.0;
    const height2 = noise2D(x * scale2, z * scale2) * 0.75;
    const height3 = noise2D(x * scale3, z * scale3) * 0.25;

    return height1 + height2 + height3;
}

export function createTerrain() {
    const groundGeometry = new THREE.PlaneGeometry(200, 200, 100, 100);
    const positions = groundGeometry.attributes.position.array;

    for (let i = 0; i < positions.length; i += 3) {
        const x = positions[i];
        const y = positions[i + 1];
        const height = getTerrainHeight(x, -y);
        positions[i + 2] = height;
    }

    groundGeometry.computeVertexNormals();
    groundGeometry.attributes.position.needsUpdate = true;

    const groundMaterial = new THREE.MeshStandardMaterial({
        color: 0x2d5016,
        roughness: 0.9,
        metalness: 0.0,
        side: THREE.DoubleSide,
        depthWrite: true
    });

    const ground = new THREE.Mesh(groundGeometry, groundMaterial);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.01;

    return ground;
}

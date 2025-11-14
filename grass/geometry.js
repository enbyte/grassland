import * as THREE from 'three';
import { rand_range } from '../util/math.js';

const BLADES_PER_CHUNK = 40000; const GRASS_SEGMENTS_HIGH = 3;

const GRASS_WIDTH = 0.1;
const GRASS_HEIGHT = 0.45; const GRASS_THICKNESS = 0.1;
class SeededRandom {
    constructor(seed) {
        this.seed = seed;
    }

    next() {
        this.seed = (this.seed * 1664525 + 1013904223) % 4294967296;
        return this.seed / 4294967296;
    }
}


export function createBladeGeo() {
    const geo = new THREE.InstancedBufferGeometry();

    const vertices = [];
    const indices = [];
    const uvs = [];
    const normals = [];
    const colors = [];

    for (let i = 0; i <= GRASS_SEGMENTS_HIGH; i++) {
        const t = i / GRASS_SEGMENTS_HIGH;
        const y = t * GRASS_HEIGHT;
        const width = GRASS_WIDTH * (1 - t);
        const thickness = GRASS_THICKNESS * (1 - t);

        const curve = t * t * 0.05;
        const bottomColor = new THREE.Color(0x004400);
        const topColor = new THREE.Color(0x33ff33);
        const color = new THREE.Color().lerpColors(bottomColor, topColor, t);

        vertices.push(-width / 2 + curve, y, thickness / 2);
        uvs.push(0, t);
        normals.push(-0.707, 0, 0.707); colors.push(color.r, color.g, color.b);

        vertices.push(width / 2 + curve, y, thickness / 2);
        uvs.push(1, t);
        normals.push(0.707, 0, 0.707); colors.push(color.r, color.g, color.b);

        vertices.push(width / 2 + curve, y, -thickness / 2);
        uvs.push(1, t);
        normals.push(0.707, 0, -0.707); colors.push(color.r, color.g, color.b);

        vertices.push(-width / 2 + curve, y, -thickness / 2);
        uvs.push(0, t);
        normals.push(-0.707, 0, -0.707); colors.push(color.r, color.g, color.b);
    }

    for (let i = 0; i < GRASS_SEGMENTS_HIGH; i++) {
        const base = i * 4;
        const next = (i + 1) * 4;

        indices.push(base, base + 1, next);
        indices.push(base + 1, next + 1, next);

        indices.push(base + 2, base + 3, next + 2);
        indices.push(base + 3, next + 3, next + 2);

        indices.push(base, base + 3, next);
        indices.push(base + 3, next + 3, next);

        indices.push(base + 1, base + 2, next + 1);
        indices.push(base + 2, next + 2, next + 1);
    }

    geo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geo.setIndex(indices);

    const curveAmounts = new Float32Array(BLADES_PER_CHUNK);
    const heightScales = new Float32Array(BLADES_PER_CHUNK);
    const windOffsets = new Float32Array(BLADES_PER_CHUNK); const colorVariations = new Float32Array(BLADES_PER_CHUNK); for (let i = 0; i < BLADES_PER_CHUNK; i++) {
        curveAmounts[i] = rand_range(0, 0.15); heightScales[i] = rand_range(0.7, 1.3); windOffsets[i] = Math.random() * Math.PI * 2; colorVariations[i] = Math.random() * 0.3 - 0.15;
    }
    geo.setAttribute('curveAmount', new THREE.InstancedBufferAttribute(curveAmounts, 1));
    geo.setAttribute('heightScale', new THREE.InstancedBufferAttribute(heightScales, 1));
    geo.setAttribute('windOffset', new THREE.InstancedBufferAttribute(windOffsets, 1));
    geo.setAttribute('colorVariation', new THREE.InstancedBufferAttribute(colorVariations, 1));

    geo.instanceCount = BLADES_PER_CHUNK;

    return geo;
}


export function positionBladeMeshes(instancedMesh, getTerrainHeight, chunkX, chunkZ, chunkSize, randomSeed) {
    const dummy = new THREE.Object3D();
    const bladesPerSide = Math.sqrt(instancedMesh.count);
    const spacing = chunkSize / bladesPerSide;

    let bladeIndex = 0;

    let rand = new SeededRandom(randomSeed || Math.floor(Math.random() * 2 ** 32));

    for (let gx = 0; gx < bladesPerSide; gx++) {
        for (let gz = 0; gz < bladesPerSide; gz++) {
            const localX = (gx / bladesPerSide) * chunkSize;
            const localZ = (gz / bladesPerSide) * chunkSize;

            const jitterX = (rand.next() - 0.5) * spacing * 0.8;
            const jitterZ = (rand.next() - 0.5) * spacing * 0.8;

            const worldX = chunkX + localX + jitterX;
            const worldZ = chunkZ + localZ + jitterZ;

            const relativeX = localX + jitterX - chunkSize / 2;
            const relativeZ = localZ + jitterZ - chunkSize / 2;

            const y = getTerrainHeight ? getTerrainHeight(worldX, worldZ) : 0;

            const epsilon = 0.01;
            const p1 = new THREE.Vector3(worldX, y, worldZ);
            const p2 = new THREE.Vector3(worldX + epsilon, getTerrainHeight(worldX + epsilon, worldZ), worldZ);
            const p3 = new THREE.Vector3(worldX, getTerrainHeight(worldX, worldZ + epsilon), worldZ + epsilon);

            const v1 = p2.sub(p1);
            const v2 = p3.sub(p1);
            const terrainNormal = v2.cross(v1).normalize();

            const up = new THREE.Vector3(0, 1, 0);
            const quaternion = new THREE.Quaternion().setFromUnitVectors(up, terrainNormal);

            const randomRotation = new THREE.Quaternion().setFromAxisAngle(terrainNormal, rand.next() * Math.PI * 2);
            quaternion.multiply(randomRotation);

            dummy.position.set(relativeX, y, relativeZ);
            dummy.quaternion.copy(quaternion); dummy.updateMatrix();
            instancedMesh.setMatrixAt(bladeIndex, dummy.matrix);

            bladeIndex++;
        }
    }

    instancedMesh.instanceMatrix.needsUpdate = true;
}
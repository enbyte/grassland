import * as THREE from 'three';
import { createNoise2D } from 'simplex-noise';

const noise2D = createNoise2D();

// Generate wind noise texture (256x256)
const windTexSize = 256;
const windTexData = new Uint8Array(windTexSize * windTexSize * 4);

function updateWindTexture(time) {
    for (let y = 0; y < windTexSize; y++) {
        for (let x = 0; x < windTexSize; x++) {
            const idx = (y * windTexSize + x) * 4;
            const nx = x / windTexSize;
            const ny = y / windTexSize;
            const noise1 = noise2D(nx * 2 + time * 0.5, ny * 2);
            const noise2 = noise2D(nx * 6 + time * 0.75, ny * 6);
            const combined = noise1 * 0.7 + noise2 * 0.3;
            const value = Math.floor((combined + 1) * 127.5);
            windTexData[idx] = value;
            windTexData[idx + 1] = value;
            windTexData[idx + 2] = value;
            windTexData[idx + 3] = 255;
        }
    }
}

updateWindTexture(0);

const windTexture = new THREE.DataTexture(
    windTexData,
    windTexSize,
    windTexSize,
    THREE.RGBAFormat
);
windTexture.needsUpdate = true;
windTexture.wrapS = THREE.RepeatWrapping;
windTexture.wrapT = THREE.RepeatWrapping;

export function createGrassMaterial() {
    const material = new THREE.MeshStandardMaterial({
        side: THREE.DoubleSide,
        vertexColors: true,
        roughness: 0.2,
        metalness: 0.1,
        envMapIntensity: 1.5
    });

    material.onBeforeCompile = (shader) => {
        shader.uniforms.windTexture = { value: windTexture };
        shader.uniforms.windStrength = { value: 0.3 };
        shader.uniforms.windScale = { value: 0.05 };
        shader.uniforms.windDirection = { value: new THREE.Vector2(1.0, 0.3) };

        material.userData.shader = shader;

        shader.vertexShader = shader.vertexShader.replace(
            '#include <common>',
            `#include <common>
            attribute float curveAmount;
            attribute float heightScale;
            attribute float windOffset;
            attribute float colorVariation;
            uniform sampler2D windTexture;
            uniform float windStrength;
            uniform float windScale;
            uniform vec2 windDirection;
            varying float vColorVariation;`
        );

        shader.vertexShader = shader.vertexShader.replace(
            '#include <color_vertex>',
            `#include <color_vertex>
            vColorVariation = colorVariation;`
        );

        shader.vertexShader = shader.vertexShader.replace(
            '#include <begin_vertex>',
            `#include <begin_vertex>
            float t = uv.y;
            transformed.y *= heightScale;
            transformed.x += curveAmount * t * t;
            vec4 worldPos = modelMatrix * instanceMatrix * vec4(position, 1.0);
            vec2 windUV = worldPos.xz * windScale;
            float windNoise = texture2D(windTexture, windUV).r * 2.0 - 1.0;
            vec2 windVec = windDirection * windStrength * 0.7 + vec2(windNoise * windStrength * 0.3);
            transformed.x += windVec.x * t * t;
            transformed.z += windVec.y * t * t;`
        );

        shader.fragmentShader = shader.fragmentShader.replace(
            '#include <common>',
            `#include <common>
            varying float vColorVariation;`
        );

        shader.fragmentShader = shader.fragmentShader.replace(
            '#include <color_fragment>',
            `#include <color_fragment>
            diffuseColor.rgb += vColorVariation * vec3(0.2, 0.3, 0.2);`
        );
    };

    material.userData.windTexture = windTexture;
    material.userData.updateWindTexture = updateWindTexture;

    return material;
}

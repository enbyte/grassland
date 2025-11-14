import * as THREE from 'three';
import { createMovementController } from './src/controls/movement.js';
import { createTerrain, getTerrainHeight } from './src/scene/terrain.js';
import { createGrass } from './src/scene/grass.js';
import { createRain } from './src/scene/rain.js';
import { createGrassMaterial } from './src/materials/grassMaterial.js';
import { createPostprocessing } from './src/optimization/postprocessing.js';

import * as Stats from 'three/examples/jsm/libs/stats.module.js';

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);
renderer.setClearColor(0xFEFEFE);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
camera.position.set(0, 3.5, 5);

const movementController = createMovementController(camera, renderer.domElement, scene);

const ambientLight = new THREE.AmbientLight(0x6699aa, 0.4);
scene.add(ambientLight);

const directionalLight = new THREE.DirectionalLight(0x8899bb, 0.6);
directionalLight.position.set(-5, 10, 5);
scene.add(directionalLight);

const ground = createTerrain();
scene.add(ground);

const skyColor = new THREE.Color(0x4a5568);
const horizonColor = new THREE.Color(0x6b7280);
scene.background = skyColor;
scene.fog = new THREE.Fog(horizonColor, 20, 150);

const grassMaterial = createGrassMaterial();
const grass = createGrass(scene, grassMaterial, getTerrainHeight);
// const { rain, update: updateRain } = createRain(scene);

const listener = new THREE.AudioListener();
camera.add(listener);
const rainSound = new THREE.Audio(listener);
const audioLoader = new THREE.AudioLoader();
audioLoader.load('public/rain-sound.mp3', (buffer) => {
    rainSound.setBuffer(buffer);
    rainSound.setLoop(true);
    rainSound.setVolume(0.5);
    movementController.controls.addEventListener('lock', () => {
        if (!rainSound.isPlaying) rainSound.play();
    });
}, undefined, () => console.log('Rain sound not loaded'));

const composer = createPostprocessing(scene, camera, renderer);


const stats = new Stats.default();
document.body.appendChild(stats.dom);

let prevTime = performance.now();

function animate(time) {
    stats.begin(); 

    const timeSeconds = time * 0.001;
    const currentTime = performance.now();
    const delta = (currentTime - prevTime) / 1000;
    prevTime = currentTime;

    if (grassMaterial.userData.updateWindTexture) {
        grassMaterial.userData.updateWindTexture(timeSeconds * 0.5);
        grassMaterial.userData.windTexture.needsUpdate = true;
    }

    grass.update(camera);
    // updateRain(delta, camera.position);
    movementController.update(delta, getTerrainHeight);

    composer.render(delta);

    stats.end(); 
    requestAnimationFrame(animate);
}

window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    composer.setSize(window.innerWidth, window.innerHeight);
});

animate(performance.now());

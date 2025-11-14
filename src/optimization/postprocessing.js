import * as THREE from 'three';
import { EffectComposer, EffectPass, RenderPass } from 'postprocessing';

export function createPostprocessing(scene, camera, renderer) {
    const composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));

    // Add other passes here if needed in the future

    return composer;
}

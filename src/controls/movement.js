import * as THREE from 'three';
import { PointerLockControls } from 'three/examples/jsm/controls/PointerLockControls.js';

export function createMovementController(camera, domElement, scene) {
    const controls = new PointerLockControls(camera, domElement);
    scene.add(controls.getObject());

    const moveState = {
        forward: false,
        backward: false,
        left: false,
        right: false,
        up: false,
        down: false,
        flyMode: false,
        canJump: false
    };

    const velocity = new THREE.Vector3();
    const direction = new THREE.Vector3();
    const moveSpeed = 10.0;
    const jumpVelocity = 8.0;
    const gravity = 25.0;

    domElement.addEventListener('click', () => {
        controls.lock();
    });

    const onKeyDown = (event) => {
        switch (event.code) {
            case 'KeyW':
            case 'ArrowUp':
                moveState.forward = true;
                break;
            case 'KeyS':
            case 'ArrowDown':
                moveState.backward = true;
                break;
            case 'KeyA':
            case 'ArrowLeft':
                moveState.left = true;
                break;
            case 'KeyD':
            case 'ArrowRight':
                moveState.right = true;
                break;
            case 'Space':
                if (moveState.flyMode) {
                    moveState.up = true;
                } else if (moveState.canJump) {
                    velocity.y = jumpVelocity;
                    moveState.canJump = false;
                }
                break;
            case 'ShiftLeft':
            case 'ShiftRight':
                if (moveState.flyMode) {
                    moveState.down = true;
                }
                break;
            case 'KeyF':
                moveState.flyMode = !moveState.flyMode;
                console.log('Fly mode:', moveState.flyMode);
                break;
        }
    };

    const onKeyUp = (event) => {
        switch (event.code) {
            case 'KeyW':
            case 'ArrowUp':
                moveState.forward = false;
                break;
            case 'KeyS':
            case 'ArrowDown':
                moveState.backward = false;
                break;
            case 'KeyA':
            case 'ArrowLeft':
                moveState.left = false;
                break;
            case 'KeyD':
            case 'ArrowRight':
                moveState.right = false;
                break;
            case 'Space':
                moveState.up = false;
                break;
            case 'ShiftLeft':
            case 'ShiftRight':
                moveState.down = false;
                break;
        }
    };

    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('keyup', onKeyUp);

    function update(delta, getTerrainHeight) {
        if (controls.isLocked) {
            direction.z = Number(moveState.forward) - Number(moveState.backward);
            direction.x = Number(moveState.right) - Number(moveState.left);
            direction.normalize(); // ensures consistent movement speed in all directions

            // Correctly apply movement based on camera direction
            if (moveState.forward || moveState.backward) {
                velocity.z = direction.z * moveSpeed;
            } else {
                velocity.z = 0;
            }

            if (moveState.left || moveState.right) {
                velocity.x = direction.x * moveSpeed;
            } else {
                velocity.x = 0;
            }

            // Move the player
            controls.moveRight(velocity.x * delta);
            controls.moveForward(velocity.z * delta);

            if (moveState.flyMode) {
                // Flying logic
                velocity.y = 0; // No gravity in fly mode
                if (moveState.up) {
                    velocity.y = moveSpeed;
                } else if (moveState.down) {
                    velocity.y = -moveSpeed;
                }
                controls.getObject().position.y += velocity.y * delta;
            } else {
                // Ground logic (with gravity)
                velocity.y -= gravity * delta;
                controls.getObject().position.y += velocity.y * delta;

                const playerPos = controls.getObject().position;
                const terrainHeight = getTerrainHeight(playerPos.x, playerPos.z);

                if (playerPos.y < terrainHeight + 3.5) {
                    velocity.y = 0;
                    playerPos.y = terrainHeight + 3.5;
                    moveState.canJump = true;
                }
            }
        }
    }

    return { controls, update };
}

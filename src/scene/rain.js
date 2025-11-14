import * as THREE from 'three';

export function createRain(scene) {
    const rainCount = 8000;
    const rainRadius = 20; // Rain will only appear within a 20-unit radius of the player
    const rainGeometry = new THREE.BufferGeometry();
    const rainPositions = new Float32Array(rainCount * 3 * 2);
    const rainVelocities = new Float32Array(rainCount);

    for (let i = 0; i < rainCount; i++) {
        // Initialize particles at origin, they will be moved to player position in update
        rainPositions[i * 6] = 0;
        rainPositions[i * 6 + 1] = 0;
        rainPositions[i * 6 + 2] = 0;
        rainPositions[i * 6 + 3] = 0;
        rainPositions[i * 6 + 4] = -0.5;
        rainPositions[i * 6 + 5] = 0;

        rainVelocities[i] = 20 + Math.random() * 15;
    }

    rainGeometry.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
    rainGeometry.setAttribute('velocity', new THREE.BufferAttribute(rainVelocities, 1));

    const rainMaterial = new THREE.LineBasicMaterial({
        color: 0xcccccc,
        transparent: true,
        opacity: 0.4,
        linewidth: 1
    });

    const rain = new THREE.LineSegments(rainGeometry, rainMaterial);
    scene.add(rain);

    function update(delta, playerPosition) {
        const positions = rain.geometry.attributes.position.array;
        const velocities = rain.geometry.attributes.velocity.array;
        for (let i = 0; i < rainCount; i++) {
            const fallSpeed = velocities[i] * delta;

            positions[i * 6 + 1] -= fallSpeed;
            positions[i * 6 + 4] -= fallSpeed;

            // If raindrop is below ground or outside radius, reset it
            if (positions[i * 6 + 1] < 0) {
                const x = playerPosition.x + (Math.random() - 0.5) * rainRadius * 2;
                const y = playerPosition.y + Math.random() * 20 + 10; // Start above player
                const z = playerPosition.z + (Math.random() - 0.5) * rainRadius * 2;

                positions[i * 6] = x;
                positions[i * 6 + 1] = y;
                positions[i * 6 + 2] = z;

                positions[i * 6 + 3] = x;
                positions[i * 6 + 4] = y - 0.5;
                positions[i * 6 + 5] = z;
            }
        }
        rain.geometry.attributes.position.needsUpdate = true;
    }

    return { rain, update };
}

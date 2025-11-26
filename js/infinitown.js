// Versión simplificada del efecto Infinitown con Three.js
class Infinitown {
    constructor(container) {
        this.container = container;
        this.scene = null;
        this.camera = null;
        this.renderer = null;
        this.buildings = [];
        this.clock = new THREE.Clock();
        
        this.init();
        this.animate();
    }

    init() {
        // Configurar escena
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0x87CEEB); // Color cielo

        // Configurar cámara
        this.camera = new THREE.PerspectiveCamera(
            75,
            this.container.clientWidth / this.container.clientHeight,
            0.1,
            1000
        );
        this.camera.position.set(0, 15, 30);
        this.camera.lookAt(0, 0, 0);

        // Configurar renderer
        this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
        this.renderer.setSize(this.container.clientWidth, this.container.clientHeight);
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        this.container.appendChild(this.renderer.domElement);

        // Configurar luces
        this.setupLights();

        // Crear ciudad
        this.createCity();

        // Manejar redimensionamiento
        window.addEventListener('resize', () => this.onWindowResize());
    }

    setupLights() {
        // Luz ambiental
        const ambientLight = new THREE.AmbientLight(0x404040, 0.6);
        this.scene.add(ambientLight);

        // Luz direccional (sol)
        const directionalLight = new THREE.DirectionalLight(0xffffff, 1);
        directionalLight.position.set(50, 50, 25);
        directionalLight.castShadow = true;
        directionalLight.shadow.mapSize.width = 2048;
        directionalLight.shadow.mapSize.height = 2048;
        this.scene.add(directionalLight);
    }

    createCity() {
        // Crear suelo
        const groundGeometry = new THREE.PlaneGeometry(200, 200);
        const groundMaterial = new THREE.MeshLambertMaterial({ 
            color: 0x4a9c5f, // Verde pasto
            side: THREE.DoubleSide 
        });
        const ground = new THREE.Mesh(groundGeometry, groundMaterial);
        ground.rotation.x = Math.PI / 2;
        ground.receiveShadow = true;
        this.scene.add(ground);

        // Crear edificios
        this.createBuildings();
        
        // Crear árboles
        this.createTrees();
    }

    createBuildings() {
        const buildingColors = [
            0x2c3e50, 0x34495e, 0x7f8c8d, 0x95a5a6,
            0xbdc3c7, 0xecf0f1, 0xe74c3c, 0xe67e22
        ];

        for (let i = 0; i < 50; i++) {
            const width = 2 + Math.random() * 4;
            const height = 5 + Math.random() * 20;
            const depth = 2 + Math.random() * 4;
            
            const geometry = new THREE.BoxGeometry(width, height, depth);
            const material = new THREE.MeshLambertMaterial({ 
                color: buildingColors[Math.floor(Math.random() * buildingColors.length)]
            });
            
            const building = new THREE.Mesh(geometry, material);
            
            // Posicionar edificios en grid
            const x = (Math.floor(i / 10) - 5) * 15 + (Math.random() - 0.5) * 10;
            const z = (i % 10 - 5) * 15 + (Math.random() - 0.5) * 10;
            
            building.position.set(x, height / 2, z);
            building.castShadow = true;
            building.receiveShadow = true;
            
            this.buildings.push(building);
            this.scene.add(building);
        }
    }

    createTrees() {
        for (let i = 0; i < 30; i++) {
            const treeGroup = new THREE.Group();
            
            // Tronco
            const trunkGeometry = new THREE.CylinderGeometry(0.3, 0.4, 3, 8);
            const trunkMaterial = new THREE.MeshLambertMaterial({ color: 0x8B4513 });
            const trunk = new THREE.Mesh(trunkGeometry, trunkMaterial);
            trunk.position.y = 1.5;
            trunk.castShadow = true;
            
            // Copa del árbol
            const crownGeometry = new THREE.SphereGeometry(2, 8, 6);
            const crownMaterial = new THREE.MeshLambertMaterial({ color: 0x27ae60 });
            const crown = new THREE.Mesh(crownGeometry, crownMaterial);
            crown.position.y = 4;
            crown.castShadow = true;
            
            treeGroup.add(trunk);
            treeGroup.add(crown);
            
            // Posicionar árboles aleatoriamente
            const x = (Math.random() - 0.5) * 180;
            const z = (Math.random() - 0.5) * 180;
            treeGroup.position.set(x, 0, z);
            
            this.scene.add(treeGroup);
        }
    }

    animate() {
        requestAnimationFrame(() => this.animate());
        
        const delta = this.clock.getDelta();
        this.update(delta);
        this.renderer.render(this.scene, this.camera);
    }

    update(delta) {
        // Animación sutil de los edificios (crecimiento)
        this.buildings.forEach((building, index) => {
            building.rotation.y += delta * 0.1;
            building.position.y = building.geometry.parameters.height / 2 + Math.sin(Date.now() * 0.001 + index) * 0.5;
        });

        // Rotación suave de la cámara
        const time = Date.now() * 0.0005;
        this.camera.position.x = Math.cos(time) * 30;
        this.camera.position.z = Math.sin(time) * 30;
        this.camera.lookAt(0, 10, 0);
    }

    onWindowResize() {
        this.camera.aspect = this.container.clientWidth / this.container.clientHeight;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(this.container.clientWidth, this.container.clientHeight);
    }
}
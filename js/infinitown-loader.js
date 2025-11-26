// Cargador del efecto Infinitown real
class InfinitownLoader {
    constructor() {
        this.container = document.getElementById('infinitown-container');
        this.scriptLoaded = false;
        this.init();
    }

    init() {
        // Cargar Three.js primero
        this.loadScript('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js')
            .then(() => {
                console.log('Three.js loaded');
                // Cargar el script principal de Infinitown
                return this.loadScript('js/infinitown.js');
            })
            .then(() => {
                console.log('Infinitown script loaded');
                this.initializeInfinitown();
            })
            .catch(error => {
                console.error('Error loading scripts:', error);
                this.loadFallbackBackground();
            });
    }

    loadScript(src) {
        return new Promise((resolve, reject) => {
            const script = document.createElement('script');
            script.src = src;
            script.onload = resolve;
            script.onerror = reject;
            document.head.appendChild(script);
        });
    }

    initializeInfinitown() {
        if (typeof Infinitown !== 'undefined') {
            try {
                // Inicializar Infinitown con el contenedor
                new Infinitown(this.container);
                console.log('Infinitown initialized successfully');
            } catch (error) {
                console.error('Error initializing Infinitown:', error);
                this.loadFallbackBackground();
            }
        } else {
            console.error('Infinitown class not found');
            this.loadFallbackBackground();
        }
    }

    loadFallbackBackground() {
        console.log('Loading fallback background');
        this.container.style.background = 'linear-gradient(135deg, #1a4d2e 0%, #4a9c5f 100%)';
        this.container.innerHTML = '<div style="position:absolute; top:50%; left:50%; transform:translate(-50%,-50%); color:white; text-align:center;"><h3>Ciudad Sostenible</h3><p>Fondo ecológico alternativo</p></div>';
    }
}

// Inicializar cuando el DOM esté listo
document.addEventListener('DOMContentLoaded', () => {
    new InfinitownLoader();
});
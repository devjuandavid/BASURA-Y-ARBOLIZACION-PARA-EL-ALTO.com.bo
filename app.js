let map;
let realBinsLayer;
let userLayer;
let puntosCriticosLayer;

document.addEventListener("DOMContentLoaded", function() {
    map = L.map('map').setView([-16.5000, -68.1500], 14);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors',
        maxZoom: 19
    }).addTo(map);

    realBinsLayer = L.layerGroup().addTo(map);
    userLayer = L.layerGroup(); 
    puntosCriticosLayer = L.layerGroup().addTo(map);

    const overlays = {
        "Contenedores (OSM - Real)": realBinsLayer,
        "Puntos Críticos (GeoJSON)": puntosCriticosLayer
    };
    L.control.layers(null, overlays).addTo(map);

    const legend = L.control({position: 'bottomleft'});
    legend.onAdd = function (map) {
        const container = L.DomUtil.create('div', 'info legend');

        const header = document.createElement('div');
        header.style.display = 'flex';
        header.style.justifyContent = 'space-between';
        header.style.alignItems = 'center';

        const title = document.createElement('h4');
        title.textContent = 'Referencias';
        title.style.margin = '0';
        title.style.fontSize = '14px';
        title.style.fontWeight = '700';

        const btn = document.createElement('button');
        btn.innerHTML = '\u25B6'; 
        btn.title = 'Expandir leyenda';
        btn.style.background = 'transparent';
        btn.style.border = 'none';
        btn.style.cursor = 'pointer';
        btn.style.fontSize = '16px';

        header.appendChild(title);
        header.appendChild(btn);
        container.appendChild(header);

        const content = document.createElement('div');
        content.className = 'legend-content';
        content.style.marginTop = '8px';
        content.style.display = 'none';
        content.style.maxHeight = '240px';
        content.style.overflow = 'auto';

        const osmHtml = document.createElement('div');
        osmHtml.innerHTML = `
            <div style="margin-bottom:6px"><i style="background:#2e7d32; border-radius:50%"></i> Contenedor / Papelera (OSM)</div>
            <div style="margin-bottom:6px"><i style="background:#1565c0; border-radius:50%"></i> Punto de Reciclaje (OSM)</div>
            <div style="margin-bottom:6px"><i style="background:#4e342e; border-radius:50%"></i> Contenedor Grande (OSM)</div>
            <hr style="margin:6px 0; border:none; border-top:1px solid #eee;">
        `;
        content.appendChild(osmHtml);

        const critSection = document.createElement('div');
        critSection.className = 'legend-crit-section';
        content.appendChild(critSection);

        container.appendChild(content);

        L.DomEvent.disableClickPropagation(container);
        btn.addEventListener('click', () => {
            if (content.style.display === 'none') {
                content.style.display = '';
                btn.innerHTML = '\u25BC'; 
                btn.title = 'Contraer leyenda';
            } else {
                content.style.display = 'none';
                btn.innerHTML = '\u25B6';
                btn.title = 'Expandir leyenda';
            }
        });

        return container;
    };
    legend.addTo(map);

    async function loadLocalGeoJSON() {
        const baseColors = ['#d32f2f','#fb8c00','#8e24aa','#6a1b9a','#1565c0','#2e7d32','#0288d1','#26a69a','#fbc02d','#7b1fa2','#455a64'];

        let critCategories = [];
        let critCounts = {};
        const critCategoryLayers = {};
        try {
            const resp = await fetch('puntos_criticos_lpea.geojson');
            if (!resp.ok) throw new Error('No se pudo obtener puntos_criticos_lpea.geojson');
            const geo = await resp.json();

            const values = geo.features.map(f => (f.properties && f.properties.tipo_rs) ? String(f.properties.tipo_rs).trim() : 'sin_dato');
            critCategories = Array.from(new Set(values));

            critCategories.forEach((c, i) => {
                critCounts[c] = 0;
                critCategoryLayers[c] = L.layerGroup();
            });

            geo.features.forEach(feature => {
                const lat = feature.geometry && feature.geometry.coordinates ? feature.geometry.coordinates[1] : null;
                const lng = feature.geometry && feature.geometry.coordinates ? feature.geometry.coordinates[0] : null;
                if (lat === null || lng === null) return;

                const cat = (feature.properties && feature.properties.tipo_rs) ? String(feature.properties.tipo_rs).trim() : 'sin_dato';
                const color = baseColors[critCategories.indexOf(cat) % baseColors.length] || '#999';
                critCounts[cat] = (critCounts[cat] || 0) + 1;

                const marker = L.circleMarker([lat, lng], { radius: 7, fillColor: color, color: '#fff', weight:1, fillOpacity:0.95 });
                let html = '<b>Punto Crítico</b><br>';
                if (feature.properties) {
                    for (const key in feature.properties) {
                        html += `${key}: ${feature.properties[key]}<br>`;
                    }
                }
                marker.bindPopup(html);
                critCategoryLayers[cat].addLayer(marker);
            });

            puntosCriticosLayer.clearLayers();
            critCategories.forEach(c => puntosCriticosLayer.addLayer(critCategoryLayers[c]));
        } catch (err) {
            console.error('Error cargando puntos_criticos_lpea.geojson', err);
        }

        try {
            const legendDiv = document.querySelector('.info.legend');
            if (legendDiv) {
                const critSection = legendDiv.querySelector('.legend-crit-section');

                if (critSection) {
                    critSection.innerHTML = '';
                    const totalCrit = Object.values(critCounts).reduce((a,b)=>a+b,0) || 0;
                    const header = document.createElement('div');
                    header.style.fontWeight = '700';
                    header.style.marginBottom = '6px';
                    header.textContent = `Puntos Críticos (GeoJSON) — ${totalCrit} puntos`;
                    critSection.appendChild(header);

                    const list = document.createElement('div');
                    list.style.display = 'flex';
                    list.style.flexDirection = 'column';
                    list.style.gap = '6px';
                    list.style.marginBottom = '8px';

                    critCategories.forEach((c, i) => {
                        const color = baseColors[i % baseColors.length];
                        const count = critCounts[c] || 0;

                        const row = document.createElement('label');
                        row.style.display = 'flex';
                        row.style.alignItems = 'center';
                        row.style.gap = '8px';
                        row.style.cursor = 'pointer';

                        const chk = document.createElement('input');
                        chk.type = 'checkbox';
                        chk.checked = true;
                        chk.style.marginRight = '6px';

                        chk.addEventListener('change', () => {
                            try {
                                if (chk.checked) {
                                    puntosCriticosLayer.addLayer(critCategoryLayers[c]);
                                } else {
                                    puntosCriticosLayer.removeLayer(critCategoryLayers[c]);
                                }
                            } catch (err) { console.warn('Toggle error', err); }
                        });

                        const sw = document.createElement('i');
                        sw.style.background = color;
                        sw.style.width = '14px';
                        sw.style.height = '14px';
                        sw.style.borderRadius = '3px';
                        sw.style.display = 'inline-block';

                        const txt = document.createElement('span');
                        txt.style.fontSize = '12px';
                        txt.textContent = `${c} — ${count}`;

                        row.appendChild(chk);
                        row.appendChild(sw);
                        row.appendChild(txt);
                        list.appendChild(row);
                    });

                    critSection.appendChild(list);
                    const hr = document.createElement('hr');
                    hr.style.margin = '6px 0';
                    hr.style.border = 'none';
                    hr.style.borderTop = '1px solid #eee';
                    critSection.appendChild(hr);
                }

            }
        } catch(e) { console.warn('No se pudo actualizar visualmente la leyenda.', e); }

        try {
            let bounds = null;
            const extendBoundsFromLayer = (layer) => {
                try {
                    if (!layer) return;
                    if (typeof layer.getBounds === 'function') {
                        const b = layer.getBounds();
                        if (b && b.isValid && b.isValid()) {
                            bounds = bounds ? bounds.extend(b) : L.latLngBounds(b);
                        }
                    } else if (typeof layer.getLatLng === 'function') {
                        const ll = layer.getLatLng();
                        bounds = bounds ? bounds.extend(ll) : L.latLngBounds(ll, ll);
                    } else if (typeof layer.eachLayer === 'function') {
                        layer.eachLayer(sub => extendBoundsFromLayer(sub));
                    }
                } catch(e) { /* ignore */ }
            };

            extendBoundsFromLayer(puntosCriticosLayer);

            if (bounds) {
                map.fitBounds(bounds, {padding: [40,40]});
            }
        } catch(e) { /* ignore */ }

        try {
            if (typeof fetchRealData === 'function') fetchRealData();
        } catch(e) { /* ignore */ }
    }

    loadLocalGeoJSON();    
    const observerOptions = {
        root: null,
        rootMargin: '0px',
        threshold: 0.1
    };

    const observer = new IntersectionObserver((entries, observer) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('is-visible');
                
                        if (entry.target.id === 'mapa-section') {
                            setTimeout(() => {
                                map.invalidateSize();
                            }, 400);
                        }

                observer.unobserve(entry.target);
            }
        });
    }, observerOptions);

    const fadeElements = document.querySelectorAll('.fade-in-section');
    fadeElements.forEach(el => observer.observe(el));

    const ctxBar = document.getElementById('barChart').getContext('2d');
    new Chart(ctxBar, {
        type: 'bar',
        data: {
            labels: ['Santa Cruz', 'El Alto', 'La Paz', 'Cochabamba', 'Oruro'],
            datasets: [{
                label: 'Toneladas por Día (Aprox)',
                data: [1900, 700, 680, 600, 250],
                backgroundColor: ['rgba(46, 125, 50, 0.7)', 'rgba(102, 187, 106, 0.7)', 'rgba(102, 187, 106, 0.7)', 'rgba(102, 187, 106, 0.7)', 'rgba(165, 214, 167, 0.7)'],
                borderColor: '#1b5e20', borderWidth: 1
            }]
        },
        options: { responsive: true, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, title: { display: true, text: 'Toneladas / Día' } } } }
    });

    const ctxPie = document.getElementById('pieChart').getContext('2d');
    new Chart(ctxPie, {
        type: 'doughnut',
        data: {
            labels: ['Orgánico (55%)', 'Plásticos (12%)', 'Papel/Cartón (8%)', 'Vidrio (5%)', 'Otros (20%)'],
            datasets: [{
                data: [55, 12, 8, 5, 20],
                backgroundColor: ['#4CAF50', '#2196F3', '#FFC107', '#FF5722', '#9E9E9E'],
                hoverOffset: 4
            }]
        },
        options: { responsive: true, plugins: { legend: { position: 'bottom', labels: { boxWidth: 12 } } } }
    });
});

async function fetchRealData() {
    if (!map || !realBinsLayer) return;
    const loader = document.getElementById('loader');
    loader.style.opacity = '1';
    loader.style.display = 'flex';
    
    realBinsLayer.clearLayers();

    const bounds = map.getBounds();
    const south = bounds.getSouth();
    const west = bounds.getWest();
    const north = bounds.getNorth();
    const east = bounds.getEast();

    const query = `
        [out:json][timeout:25];
        (
          node["amenity"="waste_basket"](${south},${west},${north},${east});
          node["amenity"="waste_disposal"](${south},${west},${north},${east});
          node["amenity"="recycling"](${south},${west},${north},${east});
        );
        out body;
    `;

    const url = `https://overpass-api.de/api/interpreter?data=${encodeURIComponent(query)}`;
    const maxRetries = 3;
    let attempt = 0;
    
    while (attempt < maxRetries) {
        try {
            const response = await fetch(url);
            if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
            
            const data = await response.json();

            if (data.elements && data.elements.length > 0) {
                data.elements.forEach(element => {
                    let color = "#2e7d32"; 
                    let type = "Contenedor/Papelera (OSM)";

                    if (element.tags.amenity === "recycling") {
                        color = "#1565c0"; 
                        type = "Punto de Reciclaje (OSM)";
                    } else if (element.tags.amenity === "waste_disposal") {
                        color = "#4e342e"; 
                        type = "Contenedor Grande (OSM)";
                    }

                    const marker = L.circleMarker([element.lat, element.lon], {
                        radius: 6,
                        fillColor: color,
                        color: "#fff",
                        weight: 1,
                        opacity: 1,
                        fillOpacity: 0.8
                    });

                    let popupContent = `<b>${type}</b><br>`;
                    if (element.tags.name) popupContent += `Nombre: ${element.tags.name}<br>`;
                    if (element.tags.operator) popupContent += `Operador: ${element.tags.operator}<br>`;
                    if (element.tags.recycling_type) popupContent += `Tipo: ${element.tags.recycling_type}<br>`;
                    if (element.tags.description) popupContent += `Descripción: ${element.tags.description}<br>`;
                    
                    marker.bindPopup(popupContent);
                    realBinsLayer.addLayer(marker);
                });
                console.log(`Cargados ${data.elements.length} puntos reales de OSM.`);
            } else {
                 console.log("No se encontraron puntos de basura mapeados en OpenStreetMap en esta área visible.");
            }
            break; 

        } catch (error) {
            console.error("Error conectando a Overpass API. Reintento:", attempt + 1, error);
            attempt++;
            if (attempt >= maxRetries) {
                console.error("Fallo definitivo al cargar datos reales de Overpass API.");
            } else {
                const delay = Math.pow(2, attempt) * 1000;
                await new Promise(resolve => setTimeout(resolve, delay));
            }
        }
    }
    loader.style.opacity = '0';
    setTimeout(() => { loader.style.display = 'none'; }, 500);
    
}
window.fetchRealData = fetchRealData;

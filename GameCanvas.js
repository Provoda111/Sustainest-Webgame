class GameCanvas {
    constructor(canvasId, ui) {
        this.canvas = document.getElementById(canvasId);
        this.ctx = this.canvas.getContext('2d');
        
        // Pitää 32x32-pikseligrafiikan veitsenterävänä
        this.ctx.imageSmoothingEnabled = false;
        
        this.ui = ui;

        // Oletusmitat (vastaavat game_manager.py:n arvoja)
        this.cols = 32; // game_width
        this.rows = 28; // game_height
        this.tileSize = 32; // Kultainen 2:n potenssin ruutukoko (32x32 px)
        this.grid = [];

        // Ladataan 32x32 pikselikuvat assets-kansiosta
        this.sprites = {};
        this.loadSprites();

        // Kuunnellaan klikkauksia pelikentällä
        this.canvas.addEventListener('click', (event) => this.handleClick(event));

        // Käynnistetään ruudukko
        this.initGrid();
    }

    loadSprites() {
        const buildingTypes = [
            'grass', 'road', 'windmill', 'coal_plant', 'solar_panel',
            'water_tower', 'water_pump', 'water_treatment',
            'detached_house', 'row_house', 'apartment_building',
            'shop', 'factory'
        ];

        buildingTypes.forEach(type => {
            const img = new Image();
            img.src = `assets/${type}.png`;
            // Piirretään ruudukko uudelleen heti kun kuva latautuu
            img.onload = () => this.draw();
            this.sprites[type] = img;
        });
    }

    async initGrid() {
        try {
            const response = await fetch('http://127.0.0');
            const data = await response.json();

            if (data.success) {
                this.cols = data.game_width;
                this.rows = data.game_height;
                this.ui.showMessage(`Kartta ladattu palvelimelta (${this.cols}x${this.rows}).`);
            }
        } catch (error) {
            this.ui.showMessage('Palvelin ei vastaa – käytetään paikallista 32x28-testikarttaa.');
        }

        // Luodaan tyhjä 2D-lista
        this.grid = Array.from({ length: this.rows }, () => Array(this.cols).fill('grass'));

        // Asetetaan canvasin kooksi 1024 x 896 pikseliä (32*32 ja 28*32)
        this.canvas.width = this.cols * this.tileSize;
        this.canvas.height = this.rows * this.tileSize;
        
        // Varmistetaan ettei canvasin koon muutos nollaa pikseliterävyyttä
        this.ctx.imageSmoothingEnabled = false;

        this.draw();
    }

    handleClick(event) {
        const rect = this.canvas.getBoundingClientRect();
        const x = event.clientX - rect.left;
        const y = event.clientY - rect.top;

        // Muutetaan pikselit sarakkeeksi ja riviksi (jakajana 32)
        const col = Math.floor(x / this.tileSize);
        const row = Math.floor(y / this.tileSize);

        if (row < 0 || row >= this.rows || col < 0 || col >= this.cols) {
            return;
        }

        const tool = this.ui.selectedTool;

        if (tool === 'bulldoze') {
            this.grid[row][col] = 'grass';
        } else {
            this.grid[row][col] = tool;
        }

        this.draw();
    }

    draw() {
        // Varavärit siltä varalta, ettei kaikille rakennuksille ole vielä .png-kuvaa
        const fallbackColors = {
            grass: '#4caf50',
            road: '#555555',
            windmill: '#eceff1',
            coal_plant: '#37474f',
            solar_panel: '#1565c0',
            water_tower: '#4dd0e1',
            water_pump: '#0097a7',
            water_treatment: '#006064',
            detached_house: '#ffb74d',
            row_house: '#fb8c00',
            apartment_building: '#e65100',
            shop: '#ab47bc',
            factory: '#8d6e63'
        };

        for (let row = 0; row < this.rows; row++) {
            for (let col = 0; col < this.cols; col++) {
                const tileType = this.grid[row][col];
                const x = col * this.tileSize;
                const y = row * this.tileSize;

                // 1. Piirretään aina vihreä ruohopohja alle
                const grassSprite = this.sprites['grass'];
                if (grassSprite && grassSprite.complete && grassSprite.naturalWidth > 0) {
                    this.ctx.drawImage(grassSprite, x, y, this.tileSize, this.tileSize);
                } else {
                    this.ctx.fillStyle = '#4caf50';
                    this.ctx.fillRect(x, y, this.tileSize, this.tileSize);
                }

                // 2. Piirretään rakennus päälle (jos ruutu ei ole pelkkää ruohoa)
                if (tileType !== 'grass') {
                    const sprite = this.sprites[tileType];
                    if (sprite && sprite.complete && sprite.naturalWidth > 0) {
                        this.ctx.drawImage(sprite, x, y, this.tileSize, this.tileSize);
                    } else {
                        this.ctx.fillStyle = fallbackColors[tileType] || '#4caf50';
                        this.ctx.fillRect(x, y, this.tileSize, this.tileSize);
                    }
                }

                // 3. Hienovaraiset ruudukon ääriviivat
                this.ctx.strokeStyle = 'rgba(0, 0, 0, 0.15)';
                this.ctx.strokeRect(x, y, this.tileSize, this.tileSize);
            }
        }
    }
}

// KÄYNNISTETÄÄN PELI
const gameUI = new UI();
const gameCanvas = new GameCanvas('game-canvas', gameUI);

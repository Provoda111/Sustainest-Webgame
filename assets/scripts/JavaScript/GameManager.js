/*
Code Author: Gleb Balajev
Main purpose of this class is to interact with other classes and objects and maintain their interaction,
maintaining the game's correct work. This class sends to/gets from a server variables and other technical
information for game's correct work.
*/

import Building from './Building.js';

const SERVER_URL = 'http://127.0.0.1:3000';
const COOKIE_NAME = 'user_id';
const SHORT_ID_LENGTH = 12;
const SHORT_ID_REGEX = /^[0-9a-zA-Z]{12}$/;
const BLOCKED_USER_IDS = new Set(['TestCity0001']);

const BUILDING_COLORS = {
    road: '#5f6368',
    windmill: '#4fc3f7',
    coal_plant: '#424242',
    solar_panel: '#fbc02d',
    water_tower: '#29b6f6',
    water_pump: '#0288d1',
    water_treatment: '#00897b',
    detached_house: '#8d6e63',
    row_house: '#6d4c41',
    apartment_building: '#5d4037',
    shop: '#ab47bc',
    factory: '#78909c',
    water_plant: '#03a9f4',
    power_plant: '#ffb300',
    house: '#a1887f',
    park: '#66bb6a'
};

const BUILDING_IMAGES = {
    detached_house: 'assets/images/detached_house.png',
    row_house: 'assets/images/row_house.png',
    apartment_building: 'assets/images/apartment_building.png'
};

function getCookieValue(cookieName) {
    const prefix = `${cookieName}=`;
    for (const part of document.cookie.split('; ')) {
        if (part.startsWith(prefix)) {
            return decodeURIComponent(part.slice(prefix.length));
        }
    }
    return null;
}

function generateShortId(length = SHORT_ID_LENGTH) {
    const alphabet = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
    const randomBytes = new Uint8Array(length);
    crypto.getRandomValues(randomBytes);

    let result = '';
    for (let i = 0; i < length; i++) {
        result += alphabet[randomBytes[i] % alphabet.length];
    }
    return result;
}

function getOrCreateUserIdCookie(cookieName = COOKIE_NAME, days = 36500) {
    const existingValue = getCookieValue(cookieName);

    if (existingValue && SHORT_ID_REGEX.test(existingValue) && !BLOCKED_USER_IDS.has(existingValue)) {
        return existingValue;
    }

    const newId = generateShortId(SHORT_ID_LENGTH);
    const maxAge = days * 24 * 60 * 60;
    const secureFlag = window.location.protocol === 'https:' ? '; Secure' : '';

    document.cookie = `${cookieName}=${encodeURIComponent(newId)}; max-age=${maxAge}; path=/; SameSite=Lax${secureFlag}`;

    return newId;
}

function getServerUserId() {
    const requested = new URLSearchParams(window.location.search).get('user_cookie');

    if (requested && SHORT_ID_REGEX.test(requested) && !BLOCKED_USER_IDS.has(requested)) {
        const maxAge = 36500 * 24 * 60 * 60;
        const secureFlag = window.location.protocol === 'https:' ? '; Secure' : '';
        document.cookie = `${COOKIE_NAME}=${encodeURIComponent(requested)}; max-age=${maxAge}; path=/; SameSite=Lax${secureFlag}`;
        return requested;
    }

    return getOrCreateUserIdCookie();
}

export default class GameManager {
    constructor() {
        this.userCookie = getServerUserId();
        this.gameState = null;
        this.buildingCatalog = {};
        this.buildings = [];
        this.selectedTool = 'road';
        this.isBusy = false;
        this.uiInitialized = false;
        this.canvas = document.getElementById('game-canvas');
        this.context = this.canvas?.getContext('2d') ?? null;
        this.cellSize = 0;
        this.gridOrigin = { x: 0, y: 0 };
        this.buildingImages = {};

        for (const [type, source] of Object.entries(BUILDING_IMAGES)) {
            const image = new Image();
            image.addEventListener('load', () => this.draw());
            image.src = source;
            this.buildingImages[type] = image;
        }
    }

    async fetchWithServer(address, options = {}) {
        try {
            const response = await fetch(`${SERVER_URL}/${address}`, options);
            const data = await response.json().catch(() => null);
            if (!response.ok) {
                return { success: false, error: data?.error ?? `Server error ${response.status}` };
            }
            return data;
        }
        catch (error) {
            return { success: false, error: error.message };
        }
    }

    async createGameWorld() {
        this.updateStatus('Loading city...');
        const data = await this.fetchWithServer(
            `get_game_state?user_cookie=${encodeURIComponent(this.userCookie)}`
        );

        if (!data?.success) {
            this.updateStatus(`Could not load city: ${data?.error ?? 'server unavailable'}`);
            return;
        }

        this.gameState = data.game_state;
        this.buildingCatalog = data.building_catalog ?? {};
        this.buildings = (this.gameState.buildings ?? []).map((building) => new Building(building));
        this.setupCanvas();
        this.setupToolButtons();
        this.draw();
        this.updateStatus('City loaded');
    }

    setupCanvas() {
        if (!this.canvas || !this.context) {
            this.updateStatus('Canvas not found');
            return;
        }

        const width = this.gameState?.game_area?.width ?? 10;
        const height = this.gameState?.game_area?.height ?? 10;
        this.cellSize = Math.min(this.canvas.width / width, this.canvas.height / height);
        this.gridOrigin = {
            x: (this.canvas.width - this.cellSize * width) / 2,
            y: (this.canvas.height - this.cellSize * height) / 2
        };

        if (!this.canvas.dataset.clickReady) {
            this.canvas.dataset.clickReady = 'true';
            this.canvas.addEventListener('click', (event) => this.handleCanvasClick(event));
        }
    }

    setupToolButtons() {
        if (this.uiInitialized) {
            return;
        }
        this.uiInitialized = true;

        const buttons = document.querySelectorAll('.tool-btn');
        buttons.forEach((button) => {
            button.addEventListener('click', () => {
                buttons.forEach((item) => item.classList.remove('active'));
                button.classList.add('active');
                this.selectedTool = button.dataset.tool ?? 'road';
                this.updateStatus(`Selected: ${button.textContent.trim()}`);
            });
        });

        const activeButton = document.querySelector('.tool-btn.active');
        this.selectedTool = activeButton?.dataset.tool ?? 'road';
    }

    handleCanvasClick(event) {
        if (!this.gameState || !this.canvas || this.isBusy) {
            return;
        }

        const rect = this.canvas.getBoundingClientRect();
        const scaleX = this.canvas.width / rect.width;
        const scaleY = this.canvas.height / rect.height;
        const canvasX = (event.clientX - rect.left) * scaleX;
        const canvasY = (event.clientY - rect.top) * scaleY;
        const x = Math.floor((canvasX - this.gridOrigin.x) / this.cellSize);
        const y = Math.floor((canvasY - this.gridOrigin.y) / this.cellSize);
        const width = this.gameState.game_area.width;
        const height = this.gameState.game_area.height;

        if (x < 0 || x >= width || y < 0 || y >= height) {
            return;
        }

        if (this.selectedTool === 'bulldoze') {
            const building = this.buildings.find((item) => item.x === x && item.y === y);
            if (!building) {
                this.updateStatus('No building on this grid');
                return;
            }
            this.removeBuilding(building.building_id);
            return;
        }

        const grid = (this.gameState.grids ?? []).find((cell) => cell.x === x && cell.y === y);
        if (grid && !grid.canPlace) {
            this.updateStatus('Building cannot be placed on this grid');
            return;
        }
        if (grid?.hasBuilding) {
            this.updateStatus('Grid already contains a building');
            return;
        }
        if (!this.buildingCatalog[this.selectedTool]) {
            this.updateStatus(`Unknown building: ${this.selectedTool}`);
            return;
        }

        this.placeBuilding(this.selectedTool, x, y);
    }

    createBuildingId(buildingType) {
        const random = crypto.randomUUID
            ? crypto.randomUUID()
            : Math.random().toString(36).slice(2);
        return `${buildingType}_${random}`;
    }

    async placeBuilding(buildingType, x, y) {
        if (this.isBusy) {
            return;
        }
        this.isBusy = true;
        this.updateStatus(`Placing ${buildingType}...`);

        try {
            const data = await this.fetchWithServer('place_building', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    user_cookie: this.userCookie,
                    building_type: buildingType,
                    building_id: this.createBuildingId(buildingType),
                    x,
                    y
                })
            });

            if (!data?.success) {
                this.updateStatus(`Could not place building: ${data?.error ?? 'server unavailable'}`);
                return;
            }

            this.gameState = data.game_state;
            this.buildings = (this.gameState.buildings ?? []).map((building) => new Building(building));
            this.draw();
            this.refreshCityUi();
            this.updateStatus(`Placed ${this.buildingCatalog[buildingType]?.name ?? buildingType} at X:${x} Y:${y}`);
        }
        finally {
            this.isBusy = false;
        }
    }

    async removeBuilding(buildingId) {
        if (this.isBusy) {
            return;
        }
        this.isBusy = true;
        this.updateStatus('Removing building...');

        try {
            const data = await this.fetchWithServer('remove_building', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    user_cookie: this.userCookie,
                    building_id: buildingId
                })
            });

            if (!data?.success) {
                this.updateStatus(`Could not remove building: ${data?.error ?? 'server unavailable'}`);
                return;
            }

            this.gameState = data.game_state;
            this.buildings = (this.gameState.buildings ?? []).map((building) => new Building(building));
            this.draw();
            this.refreshCityUi();
            this.updateStatus('Building removed');
        }
        finally {
            this.isBusy = false;
        }
    }

    refreshCityUi() {
        if (window.city?.updateFromGameState) {
            window.city.updateFromGameState(this.gameState);
            return;
        }
        window.city?.updateAll?.().catch(() => {});
    }

    draw() {
        if (!this.context || !this.canvas) {
            return;
        }

        const ctx = this.context;
        const width = this.gameState?.game_area?.width ?? 10;
        const height = this.gameState?.game_area?.height ?? 10;
        const size = this.cellSize;
        const origin = this.gridOrigin;

        ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        ctx.fillStyle = '#4caf50';
        ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        for (let y = 0; y < height; y++) {
            for (let x = 0; x < width; x++) {
                const px = origin.x + x * size;
                const py = origin.y + y * size;
                ctx.fillStyle = (x + y) % 2 === 0 ? '#5cb860' : '#54ae58';
                ctx.fillRect(px, py, size, size);
                ctx.strokeStyle = 'rgba(0, 0, 0, 0.22)';
                ctx.lineWidth = 1;
                ctx.strokeRect(px + 0.5, py + 0.5, size - 1, size - 1);
            }
        }

        for (const building of this.buildings) {
            this.drawBuilding(ctx, building, size, origin);
        }

        ctx.strokeStyle = '#1b5e20';
        ctx.lineWidth = 3;
        ctx.strokeRect(origin.x, origin.y, width * size, height * size);
    }

    drawBuilding(ctx, building, size, origin) {
        const px = origin.x + building.x * size;
        const py = origin.y + building.y * size;
        const image = this.buildingImages[building.type];

        if (image?.complete && image.naturalWidth > 0) {
            ctx.drawImage(image, px + 4, py + 4, size - 8, size - 8);
            return;
        }

        const color = BUILDING_COLORS[building.type] ?? '#607d8b';
        ctx.fillStyle = color;
        ctx.fillRect(px + 4, py + 4, size - 8, size - 8);
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.55)';
        ctx.lineWidth = 2;
        ctx.strokeRect(px + 4, py + 4, size - 8, size - 8);

        ctx.font = `${Math.floor(size * 0.45)}px "Segoe UI Emoji", "Apple Color Emoji", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#ffffff';
        ctx.fillText(building.icon ?? this.buildingCatalog[building.type]?.icon ?? '?', px + size / 2, py + size / 2);
    }

    updateStatus(message) {
        const status = document.getElementById('status-message');
        if (status) {
            status.textContent = message;
        }
    }
}

const gameManager = new GameManager();
window.gameManager = gameManager;

gameManager.createGameWorld().catch((error) => {
    console.error('Could not start game:', error);
    gameManager.updateStatus(`Could not start game: ${error.message}`);
});

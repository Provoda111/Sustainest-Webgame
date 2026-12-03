/*
Code Author: Gleb Balajev
Main purpose of this class is to interact with other classes and objects and maintain their interaction,
maintaining the game's correct work. This class sends to/gets from a server variables and other technical
information for game's correct work.
*/

import Building from "./Building.js";

const SERVER_URL = "http://127.0.0.1:3000";

export default class GameManager {
    constructor() {
        this.userCookie = window.city?.userCookie ?? "";
        this.gameState = null;
        this.gameWidth = NaN;
        this.gameHeight = NaN;
        this.buildingCatalog = {};
        this.buildings = [];
        this.buildingsByKey = new Map();
        this.gridsByKey = new Map();
        this.selectedTool = "road";
        this.isBusy = false;
        this.uiInitialized = false;
        this.canvas = document.getElementById("game-canvas");
        this.context = this.canvas?.getContext("2d") ?? null;
        this.statusElement = document.getElementById("status-message");
        this.toolButtons = Array.from(document.querySelectorAll(".tool-btn"));
        this.cellSize = 0;
        this.gridOrigin = { x: 0, y: 0 };
        this.gridCanvas = document.createElement("canvas");
        this.gridContext = this.gridCanvas.getContext("2d");
        this.buildingFont = "";
        this.drawPending = false;
        this.canvasClickReady = false;
        this.buildingImages = {};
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
        this.updateStatus("Loading city...");
        const data = await this.fetchWithServer(
            `get_game_state?user_cookie=${encodeURIComponent(this.userCookie)}`
        );

        if (!data?.success) {
            this.updateStatus(`Could not load city: ${data?.error ?? "server unavailable"}`);
            window.city?.updateAll?.().catch(() => {});
            return;
        }

        this.buildingCatalog = data.building_catalog ?? {};
        this.loadBuildingImages();
        this.setGameState(data.game_state);
        this.setupCanvas();
        this.setupToolButtons();
        this.scheduleDraw();
        this.updateStatus("City loaded");
    }

    loadBuildingImages() {
        this.buildingImages = {};
        for (const [type, info] of Object.entries(this.buildingCatalog)) {
            if (!info.image) {
                continue;
            }
            const image = new Image();
            image.addEventListener("load", () => this.scheduleDraw());
            image.src = info.image;
            this.buildingImages[type] = image;
        }
    }

    setGameState(gameState) {
        this.gameState = gameState;
        this.gameWidth = gameState?.game_area?.width ?? 10;
        this.gameHeight = gameState?.game_area?.height ?? 10;
        this.buildings = (gameState?.buildings ?? []).map((building) => new Building(building));
        this.buildingsByKey.clear();
        for (const building of this.buildings) {
            this.buildingsByKey.set(`${building.x},${building.y}`, building);
        }
        this.gridsByKey.clear();
        for (const grid of gameState?.grids ?? []) {
            this.gridsByKey.set(`${grid.x},${grid.y}`, grid);
        }
    }

    setupCanvas() {
        if (!this.canvas || !this.context) {
            this.updateStatus("Canvas not found");
            return;
        }

        this.cellSize = Math.min(this.canvas.width / this.gameWidth, this.canvas.height / this.gameHeight);
        this.gridOrigin = {
            x: (this.canvas.width - this.cellSize * this.gameWidth) / 2,
            y: (this.canvas.height - this.cellSize * this.gameHeight) / 2
        };
        this.buildingFont = `${Math.floor(this.cellSize * 0.45)}px "Segoe UI Emoji", "Apple Color Emoji", sans-serif`;
        this.gridCanvas.width = this.canvas.width;
        this.gridCanvas.height = this.canvas.height;
        this.buildGridLayer();

        if (!this.canvasClickReady) {
            this.canvasClickReady = true;
            this.canvas.addEventListener("click", (event) => this.handleCanvasClick(event));
        }
    }

    buildGridLayer() {
        if (!this.gridContext) {
            return;
        }

        const ctx = this.gridContext;
        const size = this.cellSize;
        const origin = this.gridOrigin;

        ctx.clearRect(0, 0, this.gridCanvas.width, this.gridCanvas.height);
        ctx.fillStyle = "#4caf50";
        ctx.fillRect(0, 0, this.gridCanvas.width, this.gridCanvas.height);

        for (let y = 0; y < this.gameHeight; y++) {
            for (let x = 0; x < this.gameWidth; x++) {
                const px = origin.x + x * size;
                const py = origin.y + y * size;
                ctx.fillStyle = (x + y) % 2 === 0 ? "#5cb860" : "#54ae58";
                ctx.fillRect(px, py, size, size);
                ctx.strokeStyle = "rgba(0, 0, 0, 0.22)";
                ctx.lineWidth = 1;
                ctx.strokeRect(px + 0.5, py + 0.5, size - 1, size - 1);
            }
        }

        ctx.strokeStyle = "#1b5e20";
        ctx.lineWidth = 3;
        ctx.strokeRect(origin.x, origin.y, this.gameWidth * size, this.gameHeight * size);
    }

    setupToolButtons() {
        /*
        if (this.uiInitialized) {
            return;
        }*/
        this.uiInitialized = true;

        for (const button of this.toolButtons) {
            button.addEventListener("click", () => {
                for (const item of this.toolButtons) {
                    item.classList.remove("active");
                }
                button.classList.add("active");
                this.selectedTool = button.dataset.tool ?? "road";
                this.updateStatus(`Selected: ${button.textContent.trim()}`);
            });
        }

        const activeButton = this.toolButtons.find((button) => button.classList.contains("active"));
        this.selectedTool = activeButton?.dataset.tool ?? "road";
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

        if (x < 0 || x >= this.gameWidth || y < 0 || y >= this.gameHeight) {
            return;
        }

        const key = `${x},${y}`;

        if (this.selectedTool === "bulldoze") {
            const building = this.buildingsByKey.get(key);
            if (!building) {
                this.updateStatus("No building on this grid");
                return;
            }
            this.removeBuilding(building.building_id);
            return;
        }

        const grid = this.gridsByKey.get(key);
        if (grid && !grid.canPlace) {
            this.updateStatus("Building cannot be placed on this grid");
            return;
        }
        if (grid?.hasBuilding) {
            this.updateStatus("Grid already contains a building");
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
            const data = await this.fetchWithServer("place_building", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    user_cookie: this.userCookie,
                    building_type: buildingType,
                    building_id: this.createBuildingId(buildingType),
                    x,
                    y
                })
            });

            if (!data?.success) {
                this.updateStatus(`Could not place building: ${data?.error ?? "server unavailable"}`);
                return;
            }

            this.setGameState(data.game_state);
            this.scheduleDraw();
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
        this.updateStatus("Removing building...");

        try {
            const data = await this.fetchWithServer("remove_building", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    user_cookie: this.userCookie,
                    building_id: buildingId
                })
            });

            if (!data?.success) {
                this.updateStatus(`Could not remove building: ${data?.error ?? "server unavailable"}`);
                return;
            }

            this.setGameState(data.game_state);
            this.scheduleDraw();
            this.refreshCityUi();
            this.updateStatus("Building removed");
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

    scheduleDraw() {
        if (this.drawPending) {
            return;
        }
        this.drawPending = true;
        requestAnimationFrame(() => {
            this.drawPending = false;
            this.draw();
        });
    }

    draw() {
        if (!this.context || !this.canvas || this.gridCanvas.width === 0) {
            return;
        }

        const ctx = this.context;
        ctx.drawImage(this.gridCanvas, 0, 0);

        for (const building of this.buildings) {
            this.drawBuilding(ctx, building);
        }
    }

    drawBuilding(ctx, building) {
        const px = this.gridOrigin.x + building.x * this.cellSize;
        const py = this.gridOrigin.y + building.y * this.cellSize;
        const image = this.buildingImages[building.type];

        if (image?.complete && image.naturalWidth > 0) {
            ctx.drawImage(image, px + 4, py + 4, this.cellSize - 8, this.cellSize - 8);
            return;
        }

        ctx.fillStyle = "#607d8b";
        ctx.fillRect(px + 4, py + 4, this.cellSize - 8, this.cellSize - 8);
        ctx.strokeStyle = "rgba(0, 0, 0, 0.55)";
        ctx.lineWidth = 2;
        ctx.strokeRect(px + 4, py + 4, this.cellSize - 8, this.cellSize - 8);

        ctx.font = this.buildingFont;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = "#ffffff";
        ctx.fillText(building.icon ?? this.buildingCatalog[building.type]?.icon ?? "?", px + this.cellSize / 2, py + this.cellSize / 2);
    }

    updateStatus(message) {
        if (this.statusElement) {
            this.statusElement.textContent = message;
        }
    }
}

const gameManager = new GameManager();
window.gameManager = gameManager;

gameManager.createGameWorld().catch((error) => {
    console.error("Could not start game:", error);
    gameManager.updateStatus(`Could not start game: ${error.message}`);
});

/*
Code Author: Gleb Balajev
Main purpose of this class is to interact with other classes and objects and maintain their interaction,
maintaining the game's correct work. This class sends to/gets from a server variables and other technical
information for game's correct work
*/

import Grid from './Grid.js'
import Building from './Building.js'

class GameManager {
    constructor() {
        this.grids = [];
        this.buildings = [];
        this.city_parameters = ['city_population', 'water_production', 'water_consumption', 'electricity_production',
        'electricity_consumption', 'carbon_emission', 'carbon_emission_base', 'carbon_emission_index',
        'money_income', 'money_outcome'];
        this.gameState = null;
        this.buildingCatalog = {};
        this.selectedBuildingType = null;
        this.userCookie = null;
        this.uiInitialized = false;
        this.isBusy = false;
    }

    /**
     *
     */
    initialization() {
        this.renderCityParameters();
    }

    async fetchWithServer(address, options = {}) {
        const server_url = 'http://127.0.0.1:3000';

        try {
            const response = await fetch(`${server_url}/${address}`, options);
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
        console.log('Started to create a game world');
        this.userCookie = getServerUserId();
        this.updateUserCookieDisplay();
        this.updateStatus('Loading city...');

        const data = await this.fetchWithServer(`get_game_state?user_cookie=${encodeURIComponent(this.userCookie)}`);
        if (!data || !data.success) {
            this.updateStatus(`Could not load city: ${data?.error ?? 'server unavailable'}`);
            return;
        }

        this.gameState = data.game_state;
        this.buildingCatalog = data.building_catalog ?? {};
        this.buildings = (this.gameState.buildings ?? []).map(building => new Building(building));
        this.createGridCells(this.gameState.game_area.width, this.gameState.game_area.height);
        this.applyGameState();
        this.renderBuildingPalette();
        this.renderCityParameters();
        this.initializeUi();
        this.updateStatus('City loaded');
    }

    createGridCells(game_width, game_height) {
        const gridsElement = document.getElementById("grids");
        const fragment = document.createDocumentFragment();

        this.grids = [];
        gridsElement.style.setProperty('--game-width', String(game_width));
        gridsElement.style.setProperty('--game-height', String(game_height));
        gridsElement.replaceChildren();

        for (let y = 0; y < game_height; y++) {
            for (let x = 0; x < game_width; x++) {
                const new_grid = new Grid(x, y, true, false);
                new_grid.initGrid(document.createElement('div'));
                new_grid.html_element.addEventListener('click', () => this.handleGridClick(new_grid));
                new_grid.html_element.addEventListener('grid-remove-building', (event) => {
                    this.removeBuildingAt(event.detail.x, event.detail.y);
                });

                this.grids.push(new_grid);
                fragment.appendChild(new_grid.html_element);
            }
        }
        gridsElement.appendChild(fragment);
    }

    applyGameState() {
        if (!this.gameState) { return; }
        const stateGrids = new Map((this.gameState.grids ?? []).map(cell => [`${cell.x},${cell.y}`, cell]));
        const buildings = new Map(this.buildings.map(building => [building.building_id, building]));

        for (const grid of this.grids) {
            const stateGrid = stateGrids.get(`${grid.x_coordinate},${grid.y_coordinate}`) ?? {};
            grid.canPlace = stateGrid.canPlace !== false;
            grid.hasBuilding = Boolean(stateGrid.hasBuilding);
            grid.building = stateGrid.building_id ? buildings.get(stateGrid.building_id) : undefined;
            const symbol = grid.building
                ? (grid.building.icon ?? this.buildingCatalog[grid.building.type]?.icon ?? '?')
                : '';
            grid.html_element.textContent = symbol;
            grid.html_element.classList.toggle('grid-cell--occupied', grid.hasBuilding);
            if (grid.building) {
                grid.html_element.dataset.buildingType = grid.building.type;
                grid.html_element.title = `${grid.building.name} (X:${grid.x_coordinate} Y:${grid.y_coordinate})`;
            }
            else {
                delete grid.html_element.dataset.buildingType;
                grid.html_element.title = `X:${grid.x_coordinate} Y:${grid.y_coordinate}`;
            }
            grid.removeInfoBox();
        }
    }

    renderBuildingPalette() {
        const palette = document.getElementById('sustainest-building-palette');
        if (!palette) { return; }
        palette.replaceChildren();
        for (const [type, info] of Object.entries(this.buildingCatalog)) {
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'sustainest-building-button';
            button.dataset.buildingType = type;
            button.textContent = `${info.icon ?? '?'} ${info.name}`;
            button.title = info.description ?? '';
            button.addEventListener('click', () => this.selectBuildingType(type));
            palette.appendChild(button);
        }
    }

    selectBuildingType(type) {
        this.selectedBuildingType = type;
        document.querySelectorAll('.sustainest-building-button').forEach((button) => {
            button.classList.toggle('is-selected', button.dataset.buildingType === type);
        });
        const selected = document.getElementById('sustainest-selected-building');
        if (selected) {
            selected.textContent = `Selected: ${this.buildingCatalog[type]?.name ?? type}`;
        }
    }

    renderCityParameters() {
        const container = document.getElementById('sustainest-city-parameters');
        if (!container) { return; }
        container.replaceChildren();
        const parameters = this.gameState?.city_parameters ?? {};
        for (const [key, value] of Object.entries(parameters)) {
            const row = document.createElement('div');
            row.className = 'sustainest-parameter-row';
            const label = document.createElement('span');
            label.textContent = key.replaceAll('_', ' ');
            const parameterValue = document.createElement('strong');
            parameterValue.textContent = String(value);
            row.appendChild(label);
            row.appendChild(parameterValue);
            container.appendChild(row);
        }
        const electricityUse = document.getElementById('user_electricity_use');
        if (electricityUse) {
            electricityUse.textContent = `Electricity consumption: ${parameters.electricity_consumption ?? 0}`;
        }
        const electricityToAdd = document.getElementById('user_electricity_toadd');
        if (electricityToAdd) {
            electricityToAdd.textContent = `Electricity production: ${parameters.electricity_production ?? 0}`;
        }
    }

    updateStatus(message) {
        const status = document.getElementById('sustainest-status');
        if (status) {
            status.textContent = message;
        }
    }

    updateUserCookieDisplay() {
        const userCookie = document.getElementById('sustainest-user-cookie');
        if (userCookie) {
            userCookie.textContent = this.userCookie ?? '';
        }
    }

    initializeUi() {
        if (this.uiInitialized) { return; }
        this.uiInitialized = true;
        const reloadButton = document.getElementById('sustainest-reload-button');
        if (reloadButton) {
            reloadButton.addEventListener('click', () => this.reloadGameState());
        }
    }

    handleGridClick(grid) {
        if (this.isBusy) { return; }
        if (!this.selectedBuildingType) {
            this.updateStatus('Select a building first');
            return;
        }
        if (!grid.canPlace) {
            this.updateStatus('Building cannot be placed on this grid');
            return;
        }
        if (grid.hasBuilding) {
            this.updateStatus('Grid already contains a building');
            return;
        }
        this.placeBuilding(this.selectedBuildingType, grid.x_coordinate, grid.y_coordinate);
    }

    async placeBuilding(buildingType, x, y) {
        if (this.isBusy) { return; }
        this.isBusy = true;
        this.updateStatus(`Placing ${buildingType}...`);
        try {
            const data = await this.fetchWithServer('place_building', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    user_cookie: this.userCookie,
                    building_type: buildingType,
                    x: x,
                    y: y
                })
            });
            if (!data || !data.success) {
                this.updateStatus(`Could not place building: ${data?.error ?? 'server unavailable'}`);
                return;
            }
            this.gameState = data.game_state;
            this.buildings = (this.gameState.buildings ?? []).map(building => new Building(building));
            this.applyGameState();
            this.renderCityParameters();
            this.updateStatus(`Placed ${buildingType} at X:${x} Y:${y}`);
        }
        finally {
            this.isBusy = false;
        }
    }

    async removeBuildingAt(x, y) {
        if (this.isBusy) { return; }
        this.isBusy = true;
        this.updateStatus(`Removing building at X:${x} Y:${y}...`);
        try {
            const data = await this.fetchWithServer('remove_building', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    user_cookie: this.userCookie,
                    x: x,
                    y: y
                })
            });
            if (!data || !data.success) {
                this.updateStatus(`Could not remove building: ${data?.error ?? 'server unavailable'}`);
                return;
            }
            this.gameState = data.game_state;
            this.buildings = (this.gameState.buildings ?? []).map(building => new Building(building));
            this.applyGameState();
            this.renderCityParameters();
            this.updateStatus(`Removed building at X:${x} Y:${y}`);
        }
        finally {
            this.isBusy = false;
        }
    }

    reloadGameState() {
        return this.createGameWorld();
    }

    /**
     *
     * @param {number} amount
     * @param {string} type
     */
    changeCityParameter(amount, type) {
        if (isNaN(amount) || !this.gameState?.city_parameters) { return; }
        const actualValue = Number(this.gameState.city_parameters[type]);
        if (!Number.isFinite(actualValue)) { return; }
        this.gameState.city_parameters[type] = actualValue + Number(amount);
        this.renderCityParameters();
    }

    newBuildingOnMap(building) {
        this.buildings.push(building);
        console.log('New building appeared on map')
    }

    removeBuildingOnMap(building) {
        this.buildings = this.buildings.filter(item => item !== building);
        console.log(`Building ${building.name} has been removed`);
    }

    createSaveGame() {
        const userID = this.userCookie ?? getServerUserId();
        console.log("12-char user ID:", userID);
        return this.reloadGameState();
    }

}

const SHORT_ID_LENGTH = 12;
const SHORT_ID_REGEX = /^[0-9a-zA-Z]{12}$/;

function getCookieValue(cookieName) {
    const prefix = `${cookieName}=`;
    for (const part of document.cookie.split("; ")) {
        if (part.startsWith(prefix)) {
            return decodeURIComponent(part.slice(prefix.length));
        }
    }
    return null;
}

function generateShortId(length = SHORT_ID_LENGTH) {
    const alphabet = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
    const randomBytes = new Uint8Array(length);
    crypto.getRandomValues(randomBytes);

    let result = "";
    for (let i = 0; i < length; i++) {
        result += alphabet[randomBytes[i] % alphabet.length];
    }
    return result;
}

function getOrCreateUserIdCookie(
    cookieName = "user_id",
    days = 36500 // ~100 years
) {
    const existingValue = getCookieValue(cookieName);

    if (existingValue && SHORT_ID_REGEX.test(existingValue)) {
        return existingValue;
    }

    const newId = generateShortId(SHORT_ID_LENGTH);
    const maxAge = days * 24 * 60 * 60;
    const secureFlag = window.location.protocol === "https:" ? "; Secure" : "";

    document.cookie = `${cookieName}=${encodeURIComponent(newId)}; max-age=${maxAge}; path=/; SameSite=Lax${secureFlag}`;

    return newId;
}

function getServerUserId() {
    const requested = new URLSearchParams(window.location.search).get("user_cookie");

    if (requested && SHORT_ID_REGEX.test(requested)) {
        const maxAge = 36500 * 24 * 60 * 60;
        const secureFlag = window.location.protocol === "https:" ? "; Secure" : "";
        document.cookie = `user_id=${encodeURIComponent(requested)}; max-age=${maxAge}; path=/; SameSite=Lax${secureFlag}`;
        return requested;
    }

    return getOrCreateUserIdCookie();
}

const game_manager = new GameManager();

game_manager.createGameWorld().then();

game_manager.initialization();

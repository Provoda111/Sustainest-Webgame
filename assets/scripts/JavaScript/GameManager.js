import Grid from "./Grid.js";
import BuildingButton from "./BuildingButton.js";
import Building from "./Building.js";
import Time from "./Time.js";
import City from "./City.js"

class GameManager {
    static COOKIE_NAME = "user_cookie";
    static SHORT_ID_LENGTH = 12;
    static SHORT_ID_REGEX = /^[0-9A-Za-z]{12}$/;
    static BLOCKED_USER_IDS = new Set(["000000000000"]);

    constructor() {
        this.buildingButtons = [];
        this.selectedBuildingButton = null;
        this.selectedTool = null;
        this.cursorPreviewElement = null;
        this.grids = [];
        this.buildingCatalog = {};

        this.city = undefined;
        this.time = undefined;

        this.setupMapCursorPreview();
        this.setupGlobalInfoBoxClose();
    }

    async initGame() {
        const user_cookie = this.getServerUserId();
        const response = await this.fetchWithServer(`get_game_state?user_cookie=${encodeURIComponent(user_cookie)}`);
        const game_state = response.game_state;

        this.getBuildingCatalog();
        await this.createGameWorld(game_state.game_area.width, game_state.game_area.height);
        this.loadSaveGame(game_state);
    }

    renderBuildingIcon(element, icon) {
        element.replaceChildren();
        if (!icon) {
            return;
        }
        const isImagePath = /\.(png|jpe?g|gif|svg|webp)$/i.test(icon) || icon.includes("/");
        if (isImagePath) {
            const img = document.createElement("img");
            img.src = icon;
            img.alt = "";
            img.className = "building-icon-img";
            element.appendChild(img);
        } else {
            element.textContent = icon;
        }
    }

    loadSaveGame(game_state) {
        if (!game_state) {
            return;
        }

        const buildingMap = new Map();
        for (const bld of game_state.buildings || []) {
            buildingMap.set(bld.building_id, bld);
        }

        for (const savedGrid of game_state.grids || []) {
            const targetGrid = this.grids.find((g) => g.gridID === savedGrid.gridID);
            if (!targetGrid) {
                continue;
            }

            targetGrid.canPlace = Boolean(savedGrid.canPlace);
            targetGrid.html_element.dataset.canPlace = String(targetGrid.canPlace);

            if (savedGrid.hasBuilding && savedGrid.building_id) {
                const bldData = buildingMap.get(savedGrid.building_id);
                if (bldData) {
                    const catalogEntry = this.buildingCatalog[bldData.type] || {};
                    const restoredBuilding = new Building(
                        bldData.building_id,
                        bldData.type,
                        catalogEntry.category || bldData.category || "",
                        bldData.name || catalogEntry.name || bldData.type,
                        bldData.description || catalogEntry.description || "",
                        bldData.icon || catalogEntry.icon || "",
                        bldData.config || catalogEntry.config || {},
                        savedGrid.x,
                        savedGrid.y
                    );

                    targetGrid.canPlace = true;
                    targetGrid.addBuilding(restoredBuilding);
                    targetGrid.html_element.dataset.hasBuilding = "true";
                    targetGrid.html_element.dataset.canPlace = "false";
                    targetGrid.html_element.dataset.buildingId = restoredBuilding.building_id;
                    targetGrid.html_element.dataset.buildingType = restoredBuilding.type;
                    // void: building icon is shown on grid here
                    this.renderBuildingIcon(targetGrid.html_element, restoredBuilding.icon);
                }
            } else {
                targetGrid.hasBuilding = false;
                targetGrid.building = null;
                targetGrid.html_element.dataset.hasBuilding = "false";
                targetGrid.html_element.replaceChildren();
            }
        }
    }

    async fetchWithServer(address, options = {}) {
        //const server_url = "http://127.0.0.1:3000";
        const server_url = "https://sustainest-webgame.onrender.com/";
        try {
            const response = await fetch(`${server_url}/${address}`, options);
            if (!response.ok) {
                throw new Error("error");
            }
            const data = await response.json();
            return data;
        } catch (error) {
            throw new Error("error");
        }
    }

    async createGameWorld() {
        const data = await this.fetchWithServer('get_game_area');
        const game_width = data.game_width;
        const game_height = data.game_height;

        this.createGridCells(game_width, game_height);
    }

    createGridCells(game_width, game_height) {
        const gridsElement = document.getElementById("game-canvas");
        const fragment = document.createDocumentFragment();

        gridsElement.replaceChildren();
        this.grids = [];

        for (let y = 0; y < game_height; y++) {
            for (let x = 0; x < game_width; x++) {
                const new_grid = new Grid(x, y, true, false);
                new_grid.initGrid(document.createElement('div'));
                new_grid.html_element.id = `X:${x}_Y:${y}`;

                new_grid.html_element.addEventListener("click", () => {
                    this.checkGridAvailability(new_grid);
                });

                new_grid.html_element.addEventListener("grid-remove-building", () => {
                    this.deleteBuilding(new_grid);
                });

                this.grids.push(new_grid);
                fragment.appendChild(new_grid.html_element);
            }
        }
        gridsElement.appendChild(fragment);
        gridsElement.style.setProperty('--game-width', String(game_width));
        gridsElement.style.setProperty('--game-height', String(game_height));
    }

    async checkGridAvailability(grid) {
        if (!this.selectedBuildingButton || !this.selectedTool) {
            return;
        }

        const cost = Number(this.selectedBuildingButton.attachedBuilding.config?.cost ?? 0);
        if (!this.city.canAfford(cost)) {
            console.warn("Not enough money to place this building.");
            return;
        }

        const user_cookie = this.getServerUserId();
        const params = new URLSearchParams({
            gridID: grid.html_element.id,
            user_cookie: user_cookie
        });

        let grid_info;
        try {
            grid_info = await this.fetchWithServer(`get_grid_info?${params.toString()}`);
        } catch (error) {
            console.error("Could not check grid availability:", error);
            return;
        }

        if (grid_info && grid_info.canPlace && !grid_info.hasBuilding) {
            await this.registerNewBuilding(grid, this.selectedBuildingButton.attachedBuilding);
        }
    }

    checkSaveFile() {

    }

    checkForSaveFile() {
        const user_cookie = this.getOrCreateUserIdCookie();
        console.log(user_cookie);
        this.createSaveFile(user_cookie);
    }


    // TODO: CHANGE LOGIC
    async getBuildingCatalog() {
        const catalog = await this.fetchWithServer('get_building_catalog');
        this.buildingCatalog = catalog;
        this.createBuildingCatalog(catalog);
    }

    createBuildingCatalog(building_catalog) {
        const building_panel = document.getElementById('tools-panel');
        building_panel.replaceChildren();
        let building_categories = new Set();
        this.buildingButtons = [];

        for (const [buildingType, building] of Object.entries(building_catalog)) {
            const category = building.category.trim();
            const new_building = new Building(
                `${buildingType}-001`,
                buildingType,
                category,
                building.name,
                building.description,
                building.icon,
                building.config
            );

            const new_building_button = new BuildingButton(
                new_building,
                (clickedBtn) => this.selectBuildingButton(clickedBtn),
                building_panel
            );
            this.buildingButtons.push(new_building_button);

            if (!building_categories.has(category)) {
                building_categories.add(category);
                this.createBuildingCategory(building_panel, category);
            }

            const building_category_div = document.getElementById(`bld-category-${category}`);
            building_category_div.appendChild(new_building_button.html_element);
        }
    }

    selectBuildingButton(buttonInstance) {
        if (this.selectedBuildingButton === buttonInstance) {
            buttonInstance.setSelected(false);
            this.selectedBuildingButton = null;
            this.selectedTool = null;
            if (this.cursorPreviewElement) {
                this.cursorPreviewElement.style.display = "none";
            }
            return;
        }

        this.buildingButtons.forEach((btn) => btn.setSelected(false));
        buttonInstance.setSelected(true);
        this.selectedBuildingButton = buttonInstance;
        this.selectedTool = buttonInstance.attachedBuilding.type;

        if (this.cursorPreviewElement) {
            this.renderBuildingIcon(this.cursorPreviewElement, buttonInstance.attachedBuilding.icon || "");
        }
    }

    setupMapCursorPreview() {
        const mapArea = document.querySelector(".map-area");
        if (!mapArea) return;

        const preview = document.createElement("div");
        preview.className = "cursor-building-preview";
        preview.style.display = "none";
        document.body.appendChild(preview);
        this.cursorPreviewElement = preview;

        mapArea.addEventListener("mouseenter", () => {
            if (this.selectedBuildingButton) {
                this.renderBuildingIcon(preview, this.selectedBuildingButton.attachedBuilding.icon || "");
                preview.style.display = "block";
            }
        });

        mapArea.addEventListener("mousemove", (event) => {
            if (!this.selectedBuildingButton) {
                preview.style.display = "none";
                return;
            }
            preview.style.display = "block";
            preview.style.left = `${event.clientX + 12}px`;
            preview.style.top = `${event.clientY + 12}px`;
        });

        mapArea.addEventListener("mouseleave", () => {
            preview.style.display = "none";
        });
    }

    setupGlobalInfoBoxClose() {
        document.addEventListener("click", (event) => {
            const activeBtn = BuildingButton.activeInfoBoxButton;
            if (activeBtn && activeBtn.infoBoxElement) {
                if (!activeBtn.infoBoxElement.contains(event.target) && event.target !== activeBtn.html_element) {
                    activeBtn.removeInfoBox();
                }
            }

            const activeGrid = Grid.activeInfoBoxGrid;
            if (activeGrid && activeGrid.infoBoxElement) {
                if (!activeGrid.infoBoxElement.contains(event.target) && event.target !== activeGrid.html_element) {
                    activeGrid.removeInfoBox();
                }
            }
        });
    }

    createBuildingCategory(tools_panel, building_category) {
        const building_category_div = document.createElement('div');
        const building_category_heading = document.createElement('h3');

        building_category_div.id = `bld-category-${building_category}`;
        building_category_heading.className = 'building-category';
        building_category_heading.textContent = building_category.trim();

        building_category_div.appendChild(building_category_heading);
        tools_panel.appendChild(building_category_div);
    }

    async registerNewBuilding(grid, selected_building) {
        const building_id = `${selected_building.type}_${Date.now()}`;
        const new_building = new Building(
            building_id,
            selected_building.type,
            selected_building.category,
            selected_building.name,
            selected_building.description,
            selected_building.icon,
            selected_building.config,
            grid.x_coordinate,
            grid.y_coordinate
        );

        let response;
        try {
            response = await this.updateSaveFile(grid.html_element.id, new_building);
        } catch (error) {
            console.error("Building placement failed:", error);
            return;
        }

        if (response && response.game_state && response.game_state.city_parameters) {
            this.city.applyServerParameters(response.game_state.city_parameters);
        }

        grid.addBuilding(new_building);
        grid.html_element.dataset.canPlace = "false";
        grid.html_element.dataset.hasBuilding = "true";
        grid.html_element.dataset.buildingId = new_building.building_id;
        grid.html_element.dataset.buildingType = new_building.type;
        // void: building icon is shown on grid here
        this.renderBuildingIcon(grid.html_element, new_building.icon);
    }

    async deleteBuilding(grid) {
        if (!grid.hasBuilding || !grid.building) {
            return;
        }

        const user_cookie = this.getServerUserId();
        await this.fetchWithServer('remove_building', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                user_cookie: user_cookie,
                building_id: grid.building.building_id,
                x: grid.x_coordinate,
                y: grid.y_coordinate
            })
        });

        grid.removeBuilding();
    }

    async createSaveFile(user_cookie = this.getServerUserId()) {
        return await this.fetchWithServer('create_save_file', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                user_cookie: user_cookie
            })
        });
    }

    async updateSaveFile(gridID, building) {
        const user_cookie = this.getServerUserId();
        return await this.fetchWithServer('update_save_file', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                user_cookie: user_cookie,
                gridID: gridID,
                building: {
                    building_id: building.building_id,
                    type: building.type,
                    category: building.category,
                    name: building.name,
                    description: building.description,
                    icon: building.icon,
                    config: building.config,
                    x_pos: building.x_pos,
                    y_pos: building.y_pos
                }
            })
        });
    }

    setCookie(cookieName, value, days = 36500) {
        const maxAge = days * 24 * 60 * 60;
        const secureFlag = window.location.protocol === "https:" ? "; Secure" : "";
        document.cookie = `${cookieName}=${encodeURIComponent(value)}; max-age=${maxAge}; path=/; SameSite=Lax${secureFlag}`;
    }

    getCookieValue(cookieName) {
        const prefix = `${cookieName}=`;
        for (const part of document.cookie.split("; ")) {
            if (part.startsWith(prefix)) {
                return decodeURIComponent(part.slice(prefix.length));
            }
        }
        return null;
    }

    generateShortId(length = GameManager.SHORT_ID_LENGTH) {
        const alphabet = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
        const randomBytes = new Uint8Array(length);
        crypto.getRandomValues(randomBytes);

        let result = "";
        for (let i = 0; i < length; i++) {
            result += alphabet[randomBytes[i] % alphabet.length];
        }
        return result;
    }

    isValidUserId(id) {
        return Boolean(
            id &&
            GameManager.SHORT_ID_REGEX.test(id) &&
            !GameManager.BLOCKED_USER_IDS.has(id)
        );
    }

    getOrCreateUserIdCookie(cookieName = GameManager.COOKIE_NAME, days = 36500) {
        const existingValue = this.getCookieValue(cookieName);
        if (this.isValidUserId(existingValue)) {
            return existingValue;
        }

        const newId = this.generateShortId(GameManager.SHORT_ID_LENGTH);
        this.setCookie(cookieName, newId, days);
        return newId;
    }

    getServerUserId() {
        const requested = new URLSearchParams(window.location.search).get("user_cookie");
        if (this.isValidUserId(requested)) {
            this.setCookie(GameManager.COOKIE_NAME, requested);
            return requested;
        }

        return this.getOrCreateUserIdCookie();
    }
}

const game_manager = new GameManager();

const city = new City(game_manager);
const time = new Time(game_manager, city);
game_manager.city = city;
game_manager.time = time;

if (document.readyState === "loading") {
    window.addEventListener("DOMContentLoaded", () => {
        game_manager.initGame().then();
    });
} else {
    game_manager.initGame().then();
    time.GameOn();
    city.updateAllParameter();

    time.Play(game_manager, city);
}


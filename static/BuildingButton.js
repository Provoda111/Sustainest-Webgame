export default class BuildingButton {
    static activeInfoBoxButton = null;

    constructor(attachedBuilding, onSelectCallback = undefined, parent_element = undefined) {
        this.attachedBuilding = attachedBuilding;
        this.onSelectCallback = onSelectCallback;
        this.parent_element = parent_element;
        this.html_element = undefined;
        this.infoBoxElement = null;
        this.createElement();
    }

    createElement() {
        this.html_element = document.createElement("button");
        this.html_element.type = "button";
        this.html_element.textContent = `${this.attachedBuilding.name}`.trim();
        this.html_element.id = `button-${this.attachedBuilding.type}`;
        this.html_element.className = "tool-btn";
        this.html_element.dataset.tool = this.attachedBuilding.type;
        this.html_element.dataset.category = this.attachedBuilding.category;

        // Left-click: select building tool
        this.html_element.addEventListener("click", () => {
            if (typeof this.onSelectCallback === "function") {
                this.onSelectCallback(this);
            }
        });

        // Right-click: open building info box
        this.html_element.addEventListener("contextmenu", (event) => {
            event.preventDefault();
            this.createInfoBox();
        });
    }

    setSelected(isSelected) {
        this.html_element.classList.toggle("active", isSelected);
    }

    createInfoBox() {
        if (BuildingButton.activeInfoBoxButton && BuildingButton.activeInfoBoxButton !== this) {
            BuildingButton.activeInfoBoxButton.removeInfoBox();
        }
        if (this.infoBoxElement) {
            this.removeInfoBox();
            return;
        }

        const rect = this.html_element.getBoundingClientRect();
        const building = this.attachedBuilding;
        const config = building.config || {};
        const effects = config.effects || {};

        const box = document.createElement("div");
        box.className = "building-info-box";
        box.style.left = `${rect.right + 10}px`;
        box.style.top = `${rect.top}px`;

        const closeBtn = document.createElement("button");
        closeBtn.type = "button";
        closeBtn.className = "grid-cell-info-box-closeButton";
        closeBtn.textContent = "✕";
        closeBtn.addEventListener("click", () => this.removeInfoBox());
        box.appendChild(closeBtn);

        const title = document.createElement("h4");
        title.textContent = `${building.icon ?? ""} ${building.name}`.trim();
        box.appendChild(title);

        if (building.description) {
            const desc = document.createElement("p");
            desc.textContent = building.description;
            box.appendChild(desc);
        }

        const cost = document.createElement("p");
        cost.textContent = `Cost: ${config.cost ?? 0} €`;
        box.appendChild(cost);

        if (config.size) {
            const size = document.createElement("p");
            size.textContent = `Size: ${config.size.width}x${config.size.height}`;
            box.appendChild(size);
        }

        const effectLabels = {
            city_population: ["Population", "citizens"],
            water_production: ["Water production", "m³"],
            water_consumption: ["Water usage", "m³"],
            electricity_production: ["Electricity production", "MW"],
            electricity_consumption: ["Electricity usage", "MW"],
            money_income: ["Income", "€"],
            money_outcome: ["Upkeep", "€"],
            carbon_emission: ["CO2 emission", "t"]
        };

        const effectEntries = Object.entries(effects);
        if (effectEntries.length > 0) {
            const effectsHeader = document.createElement("p");
            effectsHeader.className = "building-info-section-title";
            effectsHeader.textContent = "Stats & Effects:";
            box.appendChild(effectsHeader);

            const list = document.createElement("ul");
            list.className = "building-info-effects";
            for (const [key, value] of effectEntries) {
                const [label, unit] = effectLabels[key] ?? [key, ""];
                const sign = value > 0 && key === "carbon_emission" ? "+" : "";
                const li = document.createElement("li");
                li.textContent = `${label}: ${sign}${value} ${unit}`.trim();
                list.appendChild(li);
            }
            box.appendChild(list);
        }

        document.body.appendChild(box);
        this.infoBoxElement = box;
        BuildingButton.activeInfoBoxButton = this;

        // Keep inside right/bottom viewport edges
        const boxRect = box.getBoundingClientRect();
        if (boxRect.right > window.innerWidth - 8) {
            box.style.left = `${Math.max(8, window.innerWidth - boxRect.width - 8)}px`;
        }
        if (boxRect.bottom > window.innerHeight - 8) {
            box.style.top = `${Math.max(8, window.innerHeight - boxRect.height - 8)}px`;
        }
    }

    removeInfoBox() {
        if (this.infoBoxElement) {
            this.infoBoxElement.remove();
            this.infoBoxElement = null;
        }
        if (BuildingButton.activeInfoBoxButton === this) {
            BuildingButton.activeInfoBoxButton = null;
        }
    }
}
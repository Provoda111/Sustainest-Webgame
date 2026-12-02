export default class Building {
    constructor(data = {}) {
        this.building_id = data.building_id ?? data.id ?? '';
        this.id = this.building_id;
        this.type = data.type ?? '';
        this.name = data.name ?? '';
        this.description = data.description ?? '';
        this.icon = data.icon ?? data.symbol ?? '?';
        this.config = data.config ?? {};
        this.x = Number(data.x ?? 0);
        this.y = Number(data.y ?? 0);
    }

    getEffects() {
        return this.config?.effects ?? {};
    }
}

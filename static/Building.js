export default class Building {
    /**
     * @param {string} building_id
     * @param {string} type
     * @param {string} category
     * @param {string} name
     * @param {string} description
     * @param {string} icon
     * @param {object} config
     * @param {number} [x_pos]
     * @param {number} [y_pos]
     */
    constructor(building_id, type, category, name, description, icon, config, x_pos = undefined, y_pos = undefined) {
        this.building_id = building_id;
        this.type = type;
        this.category = category;
        this.name = name;
        this.description = description;
        this.icon = icon;
        this.config = config;
        this.x_pos = x_pos;
        this.y_pos = y_pos;
    }
}
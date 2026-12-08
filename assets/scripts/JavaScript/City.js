const SERVER_URL = 'http://127.0.0.1:3000';
const COOKIE_NAME = 'user_id';
const SHORT_ID_LENGTH = 12;
const SHORT_ID_REGEX = /^[0-9a-zA-Z]{12}$/;
const BLOCKED_USER_IDS = new Set(['TestCity0001']);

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

/**
 * City handles the city parameter UI.
 *
 * Every display group in cityParameters points to one HTML element and lists
 * the server-side city parameters that are shown in that element.
 * parameterElements is the flat list of all city parameters and their elements.
 *
 * SERVER CONNECTION EXAMPLE
 * -------------------------
 * The server endpoint is:
 *
 *   GET http://127.0.0.1:3000/get_city_parameter
 *       ?user_cookie=<12-character-cookie>
 *       &parameter=water_consumption
 *
 * The server takes the cookie, opens
 * assets/data/saves/<cookie>-savegame.json and returns the requested
 * parameter from city_parameters.
 *
 * Response:
 * {
 *   "success": true,
 *   "parameter": "water_consumption",
 *   "value": 5,
 *   "parameters": { "water_consumption": 5 }
 * }
 *
 * Example method for updating one city parameter in City.js:
 *
 *   async updateWaterConsumption() {
 *       const value = await this.fetchParameter('water_consumption');
 *       this.changeValue('water_consumption', value);
 *   }
 *
 * You can also ask for several parameters at once:
 *
 *   GET /get_city_parameter?user_cookie=<cookie>
 *       &parameters=water_production,water_consumption
 *
 * The response then contains a "parameters" object with both values.
 */
export default class City {
    constructor() {
        this.userCookie = getServerUserId();
        this.parameters = {};

        this.parameterKeys = [
            'city_population',
            'water_production',
            'water_consumption',
            'electricity_production',
            'electricity_consumption',
            'carbon_emission',
            'carbon_emission_base',
            'carbon_emission_index',
            'money_income',
            'money_outcome'
        ];

        this.cityParameters = [
            {
                key: 'money',
                elementId: 'stat-money',
                parameters: ['money_income', 'money_outcome'],
                format: (values) => String(
                    Number(values.money_income ?? 0) - Number(values.money_outcome ?? 0)
                )
            },
            {
                key: 'population',
                elementId: 'stat-population',
                parameters: ['city_population'],
                format: (values) => String(values.city_population ?? 0)
            },
            {
                key: 'electricity',
                elementId: 'stat-electricity',
                parameters: ['electricity_production', 'electricity_consumption'],
                format: (values) => `${values.electricity_production ?? 0} / ${values.electricity_consumption ?? 0}`
            },
            {
                key: 'water',
                elementId: 'stat-water',
                parameters: ['water_production', 'water_consumption'],
                format: (values) => `${values.water_production ?? 0} / ${values.water_consumption ?? 0}`
            },
            {
                key: 'co2',
                elementId: 'stat-co2',
                parameters: ['carbon_emission'],
                format: (values) => String(values.carbon_emission ?? 0)
            }
        ];

        this.parameterElements = this.cityParameters.flatMap((binding) =>
            binding.parameters.map((parameter) => ({
                parameter,
                elementId: binding.elementId
            }))
        );
    }

    getElement(parameter) {
        const binding = this.parameterElements.find((item) => item.parameter === parameter);
        return binding ? document.getElementById(binding.elementId) : null;
    }

    async fetchParameters(parameters = this.parameterKeys) {
        const keys = Array.isArray(parameters) ? parameters : [parameters];
        const query = new URLSearchParams({ user_cookie: this.userCookie });
        if (keys.length === 1) {
            query.set('parameter', keys[0]);
        }
        else {
            query.set('parameters', keys.join(','));
        }

        const response = await fetch(`${SERVER_URL}/get_city_parameter?${query.toString()}`);
        const data = await response.json().catch(() => null);

        if (!response.ok || !data?.success) {
            throw new Error(data?.error ?? `Server error ${response.status}`);
        }

        return data.parameters ?? {};
    }

    async fetchParameter(parameter) {
        const values = await this.fetchParameters(parameter);
        return values[parameter];
    }

    /**
     * Updates one city parameter and refreshes the connected HTML element.
     *
     * Example:
     *   const value = await city.fetchParameter('water_consumption');
     *   city.changeValue('water_consumption', value);
     */
    changeValue(parameter, value) {
        this.parameters[parameter] = value;
        this.render();
        return value;
    }

    render() {
        for (const binding of this.cityParameters) {
            const element = document.getElementById(binding.elementId);
            if (!element) {
                continue;
            }
            element.textContent = binding.format(this.parameters);
        }
    }

    async updateParameter(parameter) {
        const values = await this.fetchParameters(parameter);
        Object.assign(this.parameters, values);
        this.render();
        return this.parameters[parameter];
    }

    updateFromGameState(gameState) {
        const parameters = gameState?.city_parameters ?? {};
        Object.assign(this.parameters, parameters);
        this.render();
        return this.parameters;
    }

    async updateAll() {
        const values = await this.fetchParameters(this.parameterKeys);
        Object.assign(this.parameters, values);
        this.render();
        return this.parameters;
    }

    updateValues() {
        return this.updateAll();
    }

    changeCityParameter(parameter, value) {
        return this.changeValue(parameter, value);
    }

    setStatus(message) {
        const status = document.getElementById('status-message');
        if (status) {
            status.textContent = message;
        }
    }
}

const city = new City();
window.city = city;

city.updateAll().catch((error) => {
    console.error('Could not load city parameters:', error);
    city.setStatus(`Could not load city: ${error.message}`);
});

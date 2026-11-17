/*
Code Author: Gleb Balajev
Main purpose of this class is to interact with other classes and objects and maintain their interaction,
maintaining the game's correct work
*/

const BACKEND_URL = 'http://127.0.0.1:3000';

function Update() {

}

function Test() {

}

// Initial calls (ensure DOM is loaded or call when needed)
getElectricityUse("user_electricity_use");
postElectricityUse(5.0);

async function fetchWithServer(address, options = {}) {
    try {
        const response = await fetch(address, options);
        if (!response.ok) {
            throw new Error('Virheellinen syöte');
        }
        const data = await response.json();
        console.log('Connection: successful', data);
        return data;
    } catch (error) {
        console.error('fetchWithServer error:', error);
        throw error;
    }
}

async function postWaterUse(water_to_add) {
    let waterInput = document.getElementById("user_water_use");
    let currentWater = waterInput ? parseFloat(waterInput.value) || 0 : 0;
    let new_water = currentWater + water_to_add;

    try {
        await fetchWithServer(`${BACKEND_URL}/post_water_use?water=${new_water}`);
    }
    catch (e) {
        console.error('error: ', e);
    }
}

async function getWaterUse() {
    try {
        await fetchWithServer(`${BACKEND_URL}/get_water_use`);
    }
    catch (e) {
        console.error('error: ', e);
    }
}

async function postElectricityUse(electricity_to_add) {
    let inputEl = document.getElementById("user_electricity_use");
    let currentVal = inputEl ? parseFloat(inputEl.value) || 0 : 0;
    let new_electricity = currentVal + electricity_to_add;

    try {
        const response = await fetch(`${BACKEND_URL}/get_electricity_use?electricity=${new_electricity}`);
        if (!response.ok) {
            throw new Error('Virheellinen syöte');
        }
        const data = await response.json();
        return data;
    } catch (e) {
        console.error('error:', e);
    }
}

/**
 * @param {string} electricityHTMLElement
 * @returns {Promise<number|undefined>}
 */
async function getElectricityUse(electricityHTMLElement) {
    try {
        const response = await fetch(`${BACKEND_URL}/post_electricity_use`);
        if (response.ok) {
            const data = await response.json();
            let electricity_use = data.electricity;

            // Update the HTML element safely
            const el = document.getElementById(electricityHTMLElement);
            if (el) {
                el.innerHTML = electricity_use;
            }
            return electricity_use;
        } else {
            throw new Error('Virheellinen syöte');
        }
    } catch (error) {
        console.error("Failed to fetch electricity use:", error);
    }
}
async function getSettingd() {
    try {
        const data = await fetchWithServer(`${BACKEND_URL}/get_settings`);
        const el = document.getElementById("user_settings");
        if (el && data) {
            el.innerHTML = JSON.stringify(data);
        }
        return data;
    }catch (e); {
        console.error('Failed to get settings:', e);
    }
}

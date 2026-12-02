import copy
import json
import os
import re
from datetime import datetime, timezone

from flask import Flask, jsonify, request
from flask_cors import CORS

app = Flask(__name__)
CORS(app)

game_width = 5
game_height = 5

registeredIDs = set()

path = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "data", "saves"))


def createjsonfile(user_cookie):
    os.makedirs(os.path.abspath(path), exist_ok=True)
    target = os.path.join(os.path.abspath(path), f"{user_cookie}-savegame.json")
    if not os.path.exists(target):
        with open(target, "w", encoding="utf-8") as f:
            json.dump({"registeredUserCookies": list(registeredIDs)}, f)

createjsonfile("John")

@app.route('/readjsonfile')
def readjsonfile():
    args = request.args
    user_cookie = args.get("user_cookie", type=str)
    what_to_read = args.get("what_to_read", type=str)
    os.makedirs(os.path.abspath(path), exist_ok=True)
    target = os.path.join(os.path.abspath(path), f"{user_cookie}-savegame.json")
    return "a"

@app.route("/get_game_area")
def get_game_area():
    global game_width, game_height
    return jsonify({
        "success": True,
        "game_width": game_width,
        "game_height": game_height,
    })

@app.errorhandler(404)
def page_not_found(error):
    return jsonify({"success": False, "error": error}), 404


@app.route("/")
def home():
    return "Welcome to the homepage!"


@app.route("/get_new_user")
def get_new_user():
    return "a"


def get_save_directory():
    return path


def is_valid_save_cookie(user_cookie):
    return isinstance(user_cookie, str) and re.fullmatch(r"[0-9A-Za-z]{12}", user_cookie) is not None


def get_building_catalog():
    return {
        "water_plant": {
            "name": "Water production plant",
            "description": "Produces water for the city.",
            "icon": "💧",
            "config": {
                "size": {"width": 1, "height": 1},
                "cost": 120,
                "effects": {
                    "water_production": 30,
                    "electricity_consumption": 6,
                    "carbon_emission": 2,
                    "money_outcome": 12
                }
            }
        },
        "power_plant": {
            "name": "Power plant",
            "description": "Produces electricity for the city.",
            "icon": "⚡",
            "config": {
                "size": {"width": 1, "height": 1},
                "cost": 180,
                "effects": {
                    "electricity_production": 50,
                    "carbon_emission": 20,
                    "money_outcome": 15
                }
            }
        },
        "house": {
            "name": "House",
            "description": "Adds citizens and increases city consumption.",
            "icon": "🏠",
            "config": {
                "size": {"width": 1, "height": 1},
                "cost": 80,
                "effects": {
                    "city_population": 10,
                    "water_consumption": 5,
                    "electricity_consumption": 8,
                    "carbon_emission": 1,
                    "money_income": 20
                }
            }
        },
        "shop": {
            "name": "Shop",
            "description": "Creates income and uses city resources.",
            "icon": "🛒",
            "config": {
                "size": {"width": 1, "height": 1},
                "cost": 100,
                "effects": {
                    "money_income": 25,
                    "electricity_consumption": 10,
                    "water_consumption": 4,
                    "carbon_emission": 3
                }
            }
        },
        "park": {
            "name": "Park",
            "description": "Reduces carbon emission and improves the city.",
            "icon": "🌳",
            "config": {
                "size": {"width": 1, "height": 1},
                "cost": 60,
                "effects": {
                    "carbon_emission": -5,
                    "water_consumption": 2,
                    "money_outcome": 4
                }
            }
        },
        "factory": {
            "name": "Factory",
            "description": "Creates income but increases pollution.",
            "icon": "🏭",
            "config": {
                "size": {"width": 1, "height": 1},
                "cost": 200,
                "effects": {
                    "money_income": 40,
                    "electricity_consumption": 18,
                    "water_consumption": 10,
                    "carbon_emission": 25
                }
            }
        }
    }


def get_default_city_parameters():
    return {
        "city_population": 0,
        "water_production": 0,
        "water_consumption": 0,
        "electricity_production": 0,
        "electricity_consumption": 0,
        "carbon_emission": 0,
        "carbon_emission_base": 0,
        "carbon_emission_index": 0,
        "money_income": 0,
        "money_outcome": 0
    }


def recalculate_city_parameters(buildings):
    catalog = get_building_catalog()
    parameters = get_default_city_parameters()
    carbon_emission_base = 0
    for building in buildings:
        config = building.get("config")
        effects = config.get("effects") if isinstance(config, dict) else None
        if not isinstance(effects, dict):
            effects = building.get("effects")
        if not isinstance(effects, dict):
            catalog_config = catalog.get(building.get("type"), {}).get("config", {})
            effects = catalog_config.get("effects", {})
        for key, value in effects.items():
            if key == "carbon_emission":
                carbon_emission_base += value
            elif key in parameters:
                parameters[key] += value
    carbon_emission_index = (
        parameters["electricity_production"] / 100 +
        parameters["electricity_consumption"] / 100 +
        parameters["water_production"] / 100 +
        parameters["water_consumption"] / 100
    )
    parameters["carbon_emission_base"] = carbon_emission_base
    parameters["carbon_emission_index"] = round(carbon_emission_index, 2)
    parameters["carbon_emission"] = round(carbon_emission_base * carbon_emission_index, 2)
    return parameters


def build_grids(width, height, buildings, existing_grids):
    occupied = {}
    for building in buildings:
        occupied[(building["x"], building["y"])] = building["building_id"]
    existing = {}
    if isinstance(existing_grids, list):
        for grid in existing_grids:
            if not isinstance(grid, dict):
                continue
            try:
                existing[(int(grid.get("x")), int(grid.get("y")))] = grid
            except (TypeError, ValueError):
                continue
    grids = []
    for y in range(height):
        for x in range(width):
            source = existing.get((x, y), {})
            building_id = occupied.get((x, y))
            grids.append({
                "x": x,
                "y": y,
                "gridID": source.get("gridID", f"X:{x}_Y:{y}"),
                "canPlace": bool(source.get("canPlace", True)),
                "hasBuilding": building_id is not None,
                "building_id": building_id
            })
    return grids


def normalize_game_state(state, user_cookie):
    source = state if isinstance(state, dict) else {}
    game_area = source.get("game_area") if isinstance(source.get("game_area"), dict) else {}
    try:
        width = int(game_area.get("width", game_width))
    except (TypeError, ValueError):
        width = game_width
    try:
        height = int(game_area.get("height", game_height))
    except (TypeError, ValueError):
        height = game_height
    if width < 1 or width > 100:
        width = game_width
    if height < 1 or height > 100:
        height = game_height
    buildings = source.get("buildings") if isinstance(source.get("buildings"), list) else []
    catalog = get_building_catalog()
    normalized_buildings = []
    occupied = set()
    building_ids = set()
    for building in buildings:
        if not isinstance(building, dict):
            continue
        building_type = building.get("type")
        if building_type not in catalog:
            continue
        try:
            x = int(building.get("x"))
            y = int(building.get("y"))
        except (TypeError, ValueError):
            continue
        if x < 0 or x >= width or y < 0 or y >= height:
            continue
        if (x, y) in occupied:
            continue
        building_id = str(building.get("building_id") or "").strip()
        if not building_id or building_id in building_ids:
            continue
        config = building.get("config")
        if not isinstance(config, dict):
            config = copy.deepcopy(catalog[building_type]["config"])
        if not isinstance(config.get("effects"), dict):
            config["effects"] = copy.deepcopy(catalog[building_type]["config"]["effects"])
        normalized_buildings.append({
            "building_id": building_id,
            "type": building_type,
            "name": building.get("name") or catalog[building_type]["name"],
            "description": building.get("description") or catalog[building_type]["description"],
            "icon": building.get("icon") or catalog[building_type]["icon"],
            "x": x,
            "y": y,
            "config": config
        })
        occupied.add((x, y))
        building_ids.add(building_id)
    normalized = {
        "save_version": 1,
        "user_cookie": user_cookie,
        "created_at": source.get("created_at", datetime.now(timezone.utc).isoformat()),
        "updated_at": source.get("updated_at", datetime.now(timezone.utc).isoformat()),
        "game_area": {
            "width": width,
            "height": height
        },
        "city_parameters": recalculate_city_parameters(normalized_buildings),
        "buildings": normalized_buildings,
        "grids": build_grids(width, height, normalized_buildings, source.get("grids"))
    }
    return normalized


def read_game_state(user_cookie):
    directory = get_save_directory()
    os.makedirs(directory, exist_ok=True)
    target = os.path.join(directory, f"{user_cookie}-savegame.json")
    if not os.path.exists(target):
        state = normalize_game_state({}, user_cookie)
        write_game_state(user_cookie, state)
        return state
    with open(target, "r", encoding="utf-8") as file:
        state = json.load(file)
    return normalize_game_state(state, user_cookie)


def write_game_state(user_cookie, state):
    directory = get_save_directory()
    os.makedirs(directory, exist_ok=True)
    target = os.path.join(directory, f"{user_cookie}-savegame.json")
    state["user_cookie"] = user_cookie
    state["updated_at"] = datetime.now(timezone.utc).isoformat()
    with open(target, "w", encoding="utf-8") as file:
        json.dump(state, file, ensure_ascii=False, indent=2)


def get_request_user_cookie(payload=None):
    if isinstance(payload, dict):
        return payload.get("user_cookie")
    return request.args.get("user_cookie")


def json_error(message, status_code):
    return jsonify({"success": False, "error": message}), status_code


@app.route("/get_game_state")
def get_game_state():
    user_cookie = get_request_user_cookie()
    if not is_valid_save_cookie(user_cookie):
        return json_error("Invalid user_cookie", 400)
    try:
        state = read_game_state(user_cookie)
        return jsonify({
            "success": True,
            "game_state": state,
            "building_catalog": get_building_catalog()
        })
    except Exception as error:
        return json_error(str(error), 500)


@app.route("/place_building", methods=["POST"])
def place_building():
    payload = request.get_json(silent=True) or {}
    user_cookie = get_request_user_cookie(payload)
    building_type = payload.get("building_type")
    building_id = payload.get("building_id")
    if not is_valid_save_cookie(user_cookie):
        return json_error("Invalid user_cookie", 400)
    if not isinstance(building_id, str) or not building_id.strip() or len(building_id) > 100:
        return json_error("Invalid building_id", 400)
    building_id = building_id.strip()
    catalog = get_building_catalog()
    if building_type not in catalog:
        return json_error("Unknown building_type", 400)
    try:
        x = int(payload.get("x"))
        y = int(payload.get("y"))
    except (TypeError, ValueError):
        return json_error("Invalid coordinates", 400)
    try:
        state = read_game_state(user_cookie)
        width = state["game_area"]["width"]
        height = state["game_area"]["height"]
        if x < 0 or x >= width or y < 0 or y >= height:
            return json_error("Coordinates outside game area", 400)
        grid = next((cell for cell in state["grids"] if cell["x"] == x and cell["y"] == y), None)
        if grid is None:
            return json_error("Grid not found", 404)
        if not grid["canPlace"]:
            return json_error("Building cannot be placed on this grid", 409)
        if grid["hasBuilding"]:
            return json_error("Grid already contains a building", 409)
        if any(building["building_id"] == building_id for building in state["buildings"]):
            return json_error("building_id already exists", 409)
        state["buildings"].append({
            "building_id": building_id,
            "type": building_type,
            "name": catalog[building_type]["name"],
            "description": catalog[building_type]["description"],
            "icon": catalog[building_type]["icon"],
            "x": x,
            "y": y,
            "config": copy.deepcopy(catalog[building_type]["config"])
        })
        grid["hasBuilding"] = True
        grid["building_id"] = building_id
        state["city_parameters"] = recalculate_city_parameters(state["buildings"])
        write_game_state(user_cookie, state)
        return jsonify({"success": True, "game_state": state})
    except Exception as error:
        return json_error(str(error), 500)


@app.route("/remove_building", methods=["POST"])
def remove_building():
    payload = request.get_json(silent=True) or {}
    user_cookie = get_request_user_cookie(payload)
    if not is_valid_save_cookie(user_cookie):
        return json_error("Invalid user_cookie", 400)
    building_id = payload.get("building_id")
    try:
        state = read_game_state(user_cookie)
        target = None
        if building_id:
            target = next((building for building in state["buildings"] if building["building_id"] == building_id), None)
        else:
            try:
                x = int(payload.get("x"))
                y = int(payload.get("y"))
            except (TypeError, ValueError):
                return json_error("Invalid coordinates", 400)
            target = next((building for building in state["buildings"] if building["x"] == x and building["y"] == y), None)
        if target is None:
            return json_error("Building not found", 404)
        state["buildings"] = [building for building in state["buildings"] if building["building_id"] != target["building_id"]]
        for grid in state["grids"]:
            if grid.get("building_id") == target["building_id"]:
                grid["hasBuilding"] = False
                grid["building_id"] = None
        state["city_parameters"] = recalculate_city_parameters(state["buildings"])
        write_game_state(user_cookie, state)
        return jsonify({"success": True, "game_state": state})
    except Exception as error:
        return json_error(str(error), 500)


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=3000, debug=True, use_reloader=True)
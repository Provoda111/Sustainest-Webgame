import copy
import json
import os
import re
from datetime import datetime, timezone

from flask import Flask, jsonify, request, send_from_directory
from flask_cors import CORS

app = Flask(__name__)
CORS(app)

game_width = 10
game_height = 10
STARTING_MONEY_BALANCE = 100

registeredIDs = set()

path = os.path.abspath(os.path.join(os.path.dirname(__file__), "assets/scripts", "..", "data", "saves"))
default_path = os.path.abspath(os.path.join(os.path.dirname(__file__), "assets/scripts", "..", "data", "default", "default-savegame.json"))
building_catalog_path = os.path.abspath(os.path.join(
    os.path.dirname(__file__), "assets/scripts", "..", "data", "configs", "default", "building-catalog.json"
))

_building_catalog_cache = None
_building_catalog_mtime = None


def createjsonfile(user_cookie):
    os.makedirs(os.path.abspath(path), exist_ok=True)
    target = os.path.join(os.path.abspath(path), f"{user_cookie}-savegame.json")
    if not os.path.exists(target):
        with open(target, "w", encoding="utf-8") as f:
            json.dump({"registeredUserCookies": list(registeredIDs)}, f)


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
        "game_width": game_width,
        "game_height": game_height,
    })




@app.errorhandler(404)
def page_not_found(error):
    return jsonify({
        "success": False,
        "error": getattr(error, "description", str(error)) or "Not found",
    }), 404


@app.route("/create_save_file", methods=["POST"])
def create_save_file():
    payload = request.get_json(silent=True) or {}
    user_cookie = get_request_user_cookie(payload)
    if not is_valid_save_cookie(user_cookie):
        return json_error("Invalid user_cookie", 400)
    try:
        state = read_game_state(user_cookie)
        return jsonify({"success": True, "game_state": state})
    except Exception as error:
        return json_error(str(error), 500)


@app.route("/get_grid_info", methods=["GET"])
def get_grid_info():
    user_cookie = get_request_user_cookie()
    grid_id = request.args.get("gridID", "")
    if not is_valid_save_cookie(user_cookie):
        return json_error("Invalid user_cookie", 400)
    if not grid_id:
        return json_error("Missing gridID", 400)
    try:
        state = read_game_state(user_cookie)
        for grid in state.get("grids", []):
            if grid.get("gridID") == grid_id:
                return jsonify(grid)
        return json_error("Grid not found", 404)
    except Exception as error:
        return json_error(str(error), 500)


@app.route("/update_save_file", methods=["POST"])
def update_save_file():
    payload = request.get_json(silent=True) or {}
    user_cookie = get_request_user_cookie(payload)
    grid_id = payload.get("gridID", "")
    building = payload.get("building") or {}

    if not is_valid_save_cookie(user_cookie):
        return json_error("Invalid user_cookie", 400)
    if not grid_id or not building:
        return json_error("Missing gridID or building", 400)

    catalog = get_building_catalog()
    catalog_entry = catalog.get(building.get("type"))
    if catalog_entry is None:
        return json_error("Unknown building_type", 400)
    cost = catalog_entry.get("config", {}).get("cost", 0)

    try:
        state = read_game_state(user_cookie)

        target_grid = None
        for grid in state.get("grids", []):
            if grid.get("gridID") == grid_id:
                target_grid = grid
                break

        if target_grid is None:
            return json_error("Grid not found", 404)

        if not target_grid.get("canPlace") or target_grid.get("hasBuilding"):
            return json_error("Grid is not free", 409)

        money_balance = state.get("city_parameters", {}).get(
            "money_balance", STARTING_MONEY_BALANCE
        )
        if money_balance < cost:
            return json_error("Not enough money", 409)
        money_balance = round(float(money_balance) - cost, 2)

        target_grid["canPlace"] = False
        target_grid["hasBuilding"] = True
        target_grid["building_id"] = building.get("building_id")

        save_building = {
            "building_id": building.get("building_id"),
            "type": building.get("type"),
            "name": building.get("name"),
            "description": building.get("description"),
            "icon": building.get("icon"),
            "x": building.get("x_pos", target_grid["x"]),
            "y": building.get("y_pos", target_grid["y"]),
            "config": building.get("config") or {}
        }
        state["buildings"].append(save_building)

        state["city_parameters"] = recalculate_city_parameters(
            state["buildings"], money_balance
        )

        write_game_state(user_cookie, state)
        return jsonify({"success": True, "game_state": state})
    except Exception as error:
        return json_error(str(error), 500)


def get_save_directory():
    return path


def is_valid_save_cookie(user_cookie):
    return isinstance(user_cookie, str) and re.fullmatch(r"[0-9A-Za-z]{12}", user_cookie) is not None


@app.route('/get_building_catalog')
def get_building_catalog():
    with open(building_catalog_path, "r", encoding="utf-8") as f:
        catalog = json.load(f)
        return catalog


def get_default_city_parameters(money_balance=STARTING_MONEY_BALANCE):
    """
    :return: default city parameters for json
    """
    return {
        "city_population": 0,
        "water_production": 0,
        "water_consumption": 0,
        "electricity_production": 0,
        "electricity_consumption": 0,
        "carbon_emission": 0,
        "carbon_emission_index": 0,
        "money_income": 0,
        "money_outcome": 0,
        "money_balance": money_balance
    }


def recalculate_city_parameters(buildings, money_balance=STARTING_MONEY_BALANCE):
    catalog = get_building_catalog()
    parameters = get_default_city_parameters(money_balance)
    for building in buildings:
        config = building.get("config")
        effects = config.get("effects") if isinstance(config, dict) else None
        if not isinstance(effects, dict):
            effects = building.get("effects")
        if not isinstance(effects, dict):
            catalog_config = catalog.get(building.get("type"), {}).get("config", {})
            effects = catalog_config.get("effects", {})
        for key, value in effects.items():
            if key == "money_balance":
                continue
            if key == "carbon_emission":
                parameters[key] += value

            elif key in parameters:
                parameters[key] += value
    carbon_emission_index = (
            parameters["electricity_production"] / 100 +
            parameters["electricity_consumption"] / 100 +
            parameters["water_production"] / 100 +
            parameters["water_consumption"] / 100
    )
    parameters["carbon_emission_index"] = round(100 * carbon_emission_index, 2)
    parameters["carbon_emission"] = round(100 *  carbon_emission_index, 2)
    parameters["money_balance"] = round(float(money_balance), 2)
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
    money_balance = STARTING_MONEY_BALANCE
    source_parameters = source.get("city_parameters")
    if isinstance(source_parameters, dict):
        stored_balance = source_parameters.get("money_balance")
        if isinstance(stored_balance, (int, float)) and not isinstance(stored_balance, bool):
            money_balance = stored_balance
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
        "created_at": source.get("created_at") or datetime.now(timezone.utc).isoformat(),
        "updated_at": source.get("updated_at") or datetime.now(timezone.utc).isoformat(),
        "game_area": {
            "width": width,
            "height": height
        },
        "city_parameters": recalculate_city_parameters(normalized_buildings, money_balance),
        "buildings": normalized_buildings,
        "grids": build_grids(width, height, normalized_buildings, source.get("grids"))
    }
    return normalized


def read_savegame_file(user_cookie):
    target = os.path.join(get_save_directory(), f"{user_cookie}-savegame.json")
    if not os.path.exists(target):
        return None
    with open(target, "r", encoding="utf-8") as file:
        return json.load(file)


def read_game_state(user_cookie):
    directory = get_save_directory()
    os.makedirs(directory, exist_ok=True)
    state = read_savegame_file(user_cookie)
    if state is None:
        default_state = {}
        if os.path.exists(default_path):
            with open(default_path, "r", encoding="utf-8") as file:
                default_state = json.load(file)
        state = normalize_game_state(default_state, user_cookie)
        write_game_state(user_cookie, state)
        return state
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
            "game_state": state
        })
    except Exception as error:
        return json_error(str(error), 500)


@app.route("/get_city_parameter")
def get_city_parameter():
    user_cookie = get_request_user_cookie()
    if not is_valid_save_cookie(user_cookie):
        return json_error("Invalid user_cookie", 400)
    try:
        state = read_savegame_file(user_cookie)
        if state is None:
            state = read_game_state(user_cookie)
        parameters = state.get("city_parameters")
        if not isinstance(parameters, dict) or not parameters:
            state = read_game_state(user_cookie)
            parameters = state.get("city_parameters", {})
        requested_many = request.args.get("parameters")
        requested = request.args.get("parameter")
        if requested_many:
            keys = [key.strip() for key in requested_many.split(",") if key.strip()]
            return jsonify({
                "success": True,
                "parameters": {key: parameters.get(key) for key in keys}
            })
        if requested:
            if requested not in parameters:
                return json_error(f"Unknown parameter: {requested}", 404)
            return jsonify({
                "success": True,
                "parameter": requested,
                "value": parameters[requested],
                "parameters": {requested: parameters[requested]}
            })
        return jsonify({"success": True, "parameters": parameters})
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
        cost = catalog[building_type]["config"].get("cost", 0)
        money_balance = state.get("city_parameters", {}).get(
            "money_balance", STARTING_MONEY_BALANCE
        )
        if money_balance < cost:
            return json_error("Not enough money", 409)
        money_balance = round(float(money_balance) - cost, 2)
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
        state["city_parameters"] = recalculate_city_parameters(
            state["buildings"], money_balance
        )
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
                grid["canPlace"] = True
                grid["hasBuilding"] = False
                grid["building_id"] = None
        money_balance = state.get("city_parameters", {}).get(
            "money_balance", STARTING_MONEY_BALANCE
        )
        state["city_parameters"] = recalculate_city_parameters(
            state["buildings"], money_balance
        )
        write_game_state(user_cookie, state)
        return jsonify({"success": True, "game_state": state})
    except Exception as error:
        return json_error(str(error), 500)


@app.route("/update_money_balance", methods=["POST"])
def update_money_balance():
    payload = request.get_json(silent=True) or {}
    user_cookie = get_request_user_cookie(payload)
    if not is_valid_save_cookie(user_cookie):
        return json_error("Invalid user_cookie", 400)
    try:
        delta = float(payload.get("delta", 0))
    except (TypeError, ValueError):
        return json_error("Invalid delta", 400)
    if not (-1_000_000 <= delta <= 1_000_000):
        return json_error("Invalid delta", 400)

    try:
        state = read_game_state(user_cookie)
        current = state.get("city_parameters", {}).get(
            "money_balance", STARTING_MONEY_BALANCE
        )
        balance = round(float(current) + delta, 2)
        state.setdefault("city_parameters", {})["money_balance"] = balance
        write_game_state(user_cookie, state)
        return jsonify({"success": True, "money_balance": balance})
    except Exception as error:
        return json_error(str(error), 500)

@app.route("/")
def index():
    return send_from_directory('static', 'index.html')

@app.route('/<path:filename>')
def serve_static(filename):
    full_path = os.path.join(app.root_path, filename)
    if os.path.isfile(full_path):
        return send_from_directory(app.root_path, filename)
    return json_error("The requested URL was not found on the server.", 404)

if __name__ == "__main__":
    app.run(host="127.0.0.1", port=3000, debug=True, use_reloader=True)
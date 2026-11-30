from flask import Flask, jsonify, request
from flask_cors import CORS
import json
import os

app = Flask(__name__)
CORS(app)

game_width = 32
game_height = 28

registeredIDs = set()

path = "./../../data/saves"


def createjsonfile(name):
    os.makedirs(os.path.abspath(path), exist_ok=True)
    target = os.path.join(os.path.abspath(path), f"{name}.json")
    if not os.path.exists(target):
        with open(target, "w", encoding="utf-8") as f:
            json.dump({"registeredUserCookies": list(registeredIDs)}, f)

createjsonfile("John")

def readjsonfile(id):
    return "a"

@app.route("/get_game_area")
def get_game_area():
    return jsonify({
        "success": True,
        "game_width": game_manager.game_width,
        "game_height": game_manager.game_height,
    })

@app.route("/post_electricity_use")
def post_electricity_consumption():
    return jsonify({"success": True, "electricity": electricity_consumption})


@app.route("/get_electricity_production")
def get_electricity_production():
    global electricity_production
    electricity_production = float(request.args.get("electricity", 0))
    return jsonify({"success": True, "electricity": electricity_production})


@app.route("/post_electricity_production")
def post_electricity_production():
    return jsonify({"success": True, "electricity_production": electricity_production})


@app.route("/get_water_production")
def get_water_production():
    global water_production
    water_production = float(request.args.get("water", 0))
    return jsonify({"success": True, "water_production": water_production})


@app.route("/post_water_production")
def post_water_production():
    return jsonify({"success": True, "water_production": water_production})


@app.route("/get_water_consumption")
def get_water_consumption():
    global water_consumption
    water_consumption = float(request.args.get("water", 0))
    return jsonify({"success": True, "water_consumption": water_consumption})


@app.route("/post_water_consumption")
def post_water_consumption():
    return jsonify({"success": True, "water_consumption": water_consumption})


@app.route("/get_money_income")
def get_money_income():
    global money_income
    money_income = float(request.args.get("money_income", 0))
    return jsonify({"success": True, "money_income": money_income})


@app.route("/post_money_income")
def post_money_income():
    return jsonify({"success": True, "money_income": money_income})


@app.route("/get_money_outcome")
def get_money_outcome():
    global money_outcome
    money_outcome = float(request.args.get("money_outcome", 0))
    return jsonify({"success": True, "money_outcome": money_outcome})


@app.route("/post_money_outcome")
def post_money_outcome():
    return jsonify({"success": True, "money_outcome": money_outcome})


@app.route("/count_carbon_emission")
def count_carbon_emission():
    return jsonify({"success": True, "carbon_emission": carbon_emission})

@app.errorhandler(404)
def page_not_found(error):
    return jsonify({"success": False, "error": error}), 404


@app.route("/")
def home():
    return "Welcome to the homepage!"


@app.route("/get_new_user")
def get_new_user():
    return "a"

@app.route("/get_carbon_emission")
def get_carbon_emission():
    return jsonify({"success": True, "carbon_emission": carbon_emission})

if __name__ == "__main__":
    app.run(host="127.0.0.1", port=3000, debug=True, use_reloader=False)
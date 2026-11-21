from flask import Flask, jsonify, request
from flask_cors import CORS

app = Flask(__name__)
CORS(app)

game_width = 32
game_height = 28

electricity_consumption = 0
electricity_production = 0
carbon_emission = 0
water_production = 0
water_consumption = 0
money_income = 0
money_outcome = 0


@app.route("/get_game_area")
def get_game_area():
    return jsonify({
        "success": True,
        "game_width": game_width,
        "game_height": game_height,
    })


@app.route("/get_electricity_use")
def get_electricity_consumption():
    global electricity_consumption
    electricity_consumption = float(request.args.get("electricity", 0))
    return jsonify({"success": True, "electricity": electricity_consumption})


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


@app.route("/favicon.ico")
def favicon():
    return "", 204


@app.errorhandler(404)
def page_not_found(error):
    return jsonify({"success": False, "error": "Page not found"}), 404


@app.route("/")
def home():
    return "Welcome to the homepage!"


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=3000, debug=True, use_reloader=False)
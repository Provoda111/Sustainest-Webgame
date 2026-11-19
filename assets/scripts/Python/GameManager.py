from flask import Flask, render_template
from flask import jsonify, request
from flask_cors import CORS

app = Flask(__name__)
CORS(app)

# This is a float variable that is responsible for telling to system how much user is using electricity
electricity_consumption = 0

electricity_production = 0

carbon_emission = 0

water_production = 0

water_consumption = 0

money_income = 0
money_outcome = 0



# This function gets a user electricity use after a new building has been added to the map and updates
# electricity_use variable.
@app.route("/get_electricity_use")
def get_electricity_consumption():
    global electricity_consumption
    electricity_consumption = float(request.args.get('electricity', 0))
    return jsonify({"success": True, "electricity": electricity_consumption})

@app.route("/post_electricity_use")
def post_electricity_consumption():
    global electricity_consumption
    return jsonify({"success": True, "electricity": electricity_consumption})

@app.route("/get_electricity_production")
def get_electricity_production():
    global electricity_production
    electricity_production = float(request.args.get('electricity', 0))
    return jsonify({"success": True, "electricity": electricity_production})

@app.route("/post_electricity_production")
def post_electricity_production():
    global electricity_production
    return jsonify({"success": True, "electricity_production": electricity_production})

@app.route("/get_water_production")
def get_water_production():
    global water_production
    water_production = float(request.args.get('water', 0))
    return jsonify({"success": True, "water_production": water_production})

@app.route("/post_water_production")
def post_water_production():
    global water_production
    return jsonify({"success": True, "water_production": water_production})

@app.route("/get_water_consumption")
def get_water_consumption():
    global water_consumption
    water_consumption = float(request.args.get('water', 0))
    return jsonify({"success": True, "water_consumption": water_consumption})

@app.route("/post_water_consumption")
def post_water_consumption():
    global water_consumption
    return jsonify({"success": True, "water_consumption": water_consumption})

@app.route("/get_money_income")
def get_money_income():
    global money_income
    money_income = float(request.args.get('money_income', 0))
    return jsonify({"success": True, "money_income": money_income})

@app.route("/post_money_income")
def post_money_income():
    global money_income
    return jsonify({"success": True, "money_income": money_income})

@app.route("/get_money_outcome")
def get_money_outcome():
    global money_outcome
    money_outcome = float(request.args.get('money_outcome', 0))
    return jsonify({"success": True, "money_outcome": money_outcome})

@app.route("/post_money_outcome")
def post_money_outcome():
    global money_outcome
    return jsonify({"success": True, "money_outcome": money_outcome})

@app.route("/count_carbon_emission")
def count_carbon_emission():
    return "a"

#@app.errorhandler(404)
#def errorhandler(error):  # Accepts 1 argument (the exception object)
#    return "Page not found", 404

if __name__ == "__main__":
    app.run(host='127.0.0.1', port=3000, debug=True, use_reloader=True)

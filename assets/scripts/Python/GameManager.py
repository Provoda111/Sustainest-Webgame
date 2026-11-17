from flask import Flask, render_template
from flask import jsonify, request
from flask_cors import CORS

app = Flask(__name__)
CORS(app)

# This is a float variable that is responsible for telling to system how much user is using electricity
electricity_use = 10.0

# This function gets a user electricity use after a new building has been added to the map and updates
# electricity_use variable.
@app.route("/get_electricity_use")
def get_electricity_use():
    global electricity_use
    electricity_use = float(request.args.get('electricity', 0))
    return jsonify({"success": True, "electricity": electricity_use})

@app.route("/post_electricity_use")
def post_electricity_use():
    global electricity_use
    return jsonify({"success": True, "electricity": electricity_use})

@app.errorhandler(404)
def errorhandler(error):  # Accepts 1 argument (the exception object)
    return "Page not found", 404

if __name__ == "__main__":
    app.run(host='127.0.0.1', port=3000, debug=True, use_reloader=True)

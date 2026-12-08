

BUILDING_CONFIGS = {
    "house": {
        "name": "House",
        "cost": 100,
        "produces": {"money_income": 15, "people_population": 5},
        "consumes": {"electricity_consumption": 2, "water_consumption": 2}
    },
    "factory": {
        "name": "Factory",
        "cost": 300,
        "produces": {"money_income": 80},
        "consumes": {"electricity_consumption": 10, "water_consumption": 5, "people_population": 10}
    },
    "power_plant": {
        "name": "Power plant",
        "cost": 250,
        "produces": {"electricity_production": 30},
        "consumes": {"money_outcome": 20, "water_consumption": 5}
    },
    "windmill":{
        "name": "Windmill",
        "cost": 100,
        "produces": {"electricity_production": 12}
    },
    "water_tower": {
        "name": "Water tower",
        "cost": 150,
        "produces": {"water_production": 25},
        "consumes": {"money_outcome": 10, "electricity_consumption": 3}
    }
}

class Building:
    def __init__(self, building_type: str, x: int, y: int, level: int = 1):
        if building_type not in BUILDING_CONFIGS:
            raise ValueError(f"Unknown type of building: {building_type}")

        config = BUILDING_CONFIGS[building_type]
        
        self.type = building_type
        self.name = config["name"]
        self.x = x
        self.y = y
        self.level = level
        self.is_active = True 

    def process_tick(self, city_resources: dict) -> dict:

        # 1. Check whether the city has enough resources to operate this building
        for resource, amount_needed in self.consumes.items():
            if city_resources.get(resource, 0) < amount_needed:
                self.is_active = False  # Building turns off (no energey/water/money)
                return city_resources

        # 2. If everything adds up—the building is up and running!:

        self.is_active = True
        for resource, amount_needed in self.consumes.items():
            city_resources[resource] -= amount_needed

        # 3. Allocate the resources produced:
        for resource, amount_gained in self.produces.items():
            city_resources[resource] = city_resources.get(resource, 0) + amount_gained

        return city_resources

    def to_dict(self) -> dict:
        return {
            "type": self.type,
            "name": self.name,
            "x": self.x,
            "y": self.y,
            "level": self.level,
            "is_active": self.is_active,
            "produces": self.produces,
            "consumes": self.consumes
        }

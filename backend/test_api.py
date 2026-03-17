import json
import urllib.request

data = {
    "length": 5,
    "length_unit": "m",
    "supports": [
        {"x_position": 0, "x_unit": "m", "support_type": "pinned"},
        {"x_position": 5, "x_unit": "m", "support_type": "roller_y"}
    ],
    "point_loads": [
        {"x_position": 2.5, "x_unit": "m", "force": -10000, "force_unit": "N", "angle": 90}
    ],
    "properties": {"E": 200000000000, "I": 1.0417e-06, "A": 0.005},
    "result_unit": "mm"
}

req = urllib.request.Request(
    "http://localhost:8000/api/calculators/beam/solve",
    data=json.dumps(data).encode("utf-8"),
    headers={"Content-Type": "application/json"}
)

try:
    resp = urllib.request.urlopen(req)
    print(resp.status)
    print(resp.read().decode())
except Exception as e:
    print("ERROR CAUGHT")
    print(e.code)
    print(e.read().decode())

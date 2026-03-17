"""
Seed Script — Populate the database with initial Material Data Sheets.
Run with:  python seed_data.py  (from the /backend directory)
"""

import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))

from app.core.database import SessionLocal, engine, Base
from app.models.material import Material
from app.models.registry import Dimension, Unit
from app.models.project import Project, Calculation

# Ensure tables are created
Base.metadata.create_all(bind=engine)

SEED_MATERIALS = [
    # --- Steels ---
    Material(
        name="Structural Steel",
        category="Steel",
        grade="ASTM A36",
        description="Low-carbon structural steel for general construction.",
        density=7850,
        youngs_modulus=200e9,
        yield_strength=250e6,
        ultimate_tensile_strength=400e6,
        poissons_ratio=0.26,
        shear_modulus=79.3e9,
        thermal_expansion=12e-6,
        thermal_conductivity=50,
        standard="ASTM A36",
    ),
    Material(
        name="Stainless Steel 304",
        category="Steel",
        grade="SS304",
        description="Austenitic stainless steel with good corrosion resistance.",
        density=8000,
        youngs_modulus=193e9,
        yield_strength=215e6,
        ultimate_tensile_strength=505e6,
        poissons_ratio=0.29,
        shear_modulus=74e9,
        thermal_expansion=17.2e-6,
        thermal_conductivity=16.2,
        standard="ASTM A240",
    ),
    Material(
        name="High-Strength Steel",
        category="Steel",
        grade="ASTM A572 Gr.50",
        description="High-strength low-alloy structural steel.",
        density=7850,
        youngs_modulus=200e9,
        yield_strength=345e6,
        ultimate_tensile_strength=450e6,
        poissons_ratio=0.26,
        shear_modulus=79.3e9,
        thermal_expansion=12e-6,
        thermal_conductivity=50,
        standard="ASTM A572",
    ),
    # --- Aluminium ---
    Material(
        name="Aluminium 6061-T6",
        category="Aluminium",
        grade="6061-T6",
        description="Heat-treated aluminium alloy. Excellent machineability.",
        density=2700,
        youngs_modulus=68.9e9,
        yield_strength=276e6,
        ultimate_tensile_strength=310e6,
        poissons_ratio=0.33,
        shear_modulus=26e9,
        thermal_expansion=23.6e-6,
        thermal_conductivity=167,
        standard="ASTM B308",
    ),
    Material(
        name="Aluminium 7075-T6",
        category="Aluminium",
        grade="7075-T6",
        description="High-strength aerospace aluminium.",
        density=2810,
        youngs_modulus=71.7e9,
        yield_strength=503e6,
        ultimate_tensile_strength=572e6,
        poissons_ratio=0.33,
        shear_modulus=26.9e9,
        thermal_expansion=23.6e-6,
        thermal_conductivity=130,
        standard="ASTM B209",
    ),
    # --- Carbon Fibre ---
    Material(
        name="Carbon Fibre (CFRP) UD",
        category="Carbon Fibre",
        grade="T300/Epoxy",
        description="Unidirectional carbon fibre reinforced polymer laminate.",
        density=1600,
        youngs_modulus=135e9,
        yield_strength=1500e6,
        ultimate_tensile_strength=1500e6,
        poissons_ratio=0.28,
        shear_modulus=5e9,
        thermal_expansion=0.5e-6,
        thermal_conductivity=8,
        notes="Values are in fibre direction (0°). Transverse properties differ significantly.",
    ),
    # --- Plastics ---
    Material(
        name="ABS Plastic",
        category="Plastic",
        grade="ABS",
        description="Acrylonitrile butadiene styrene — common injection-moulding plastic.",
        density=1050,
        youngs_modulus=2.3e9,
        yield_strength=40e6,
        ultimate_tensile_strength=45e6,
        poissons_ratio=0.35,
        thermal_expansion=90e-6,
        thermal_conductivity=0.17,
    ),
    Material(
        name="Nylon 66 (PA66)",
        category="Plastic",
        grade="PA66",
        description="Engineering thermoplastic with good wear and fatigue resistance.",
        density=1140,
        youngs_modulus=3.3e9,
        yield_strength=85e6,
        ultimate_tensile_strength=85e6,
        poissons_ratio=0.39,
        thermal_expansion=80e-6,
        thermal_conductivity=0.25,
    ),
]


SEED_DIMENSIONS = [
    # Mechanical (20)
    {"name": "Length", "cat": "Mechanical", "units": [
        ("pm", 1e-12, False), ("nm", 1e-9, False), ("µm", 1e-6, False), 
        ("mm", 1e-3, False), ("cm", 1e-2, False), ("m", 1.0, True), ("km", 1e3, False),
        ("inch", 0.0254, False), ("ft", 0.3048, False)
    ]},
    {"name": "Area", "cat": "Mechanical", "units": [
        ("mm²", 1e-6, False), ("cm²", 1e-4, False), ("m²", 1.0, True), 
        ("inch²", 0.00064516, False), ("ft²", 0.092903, False)
    ]},
    {"name": "Volume", "cat": "Mechanical", "units": [
        ("mm³", 1e-9, False), ("cm³", 1e-6, False), ("m³", 1.0, True), 
        ("L", 1e-3, False), ("inch³", 1.6387e-5, False)
    ]},
    {"name": "Mass", "cat": "Mechanical", "units": [
        ("mg", 1e-6, False), ("g", 1e-3, False), ("kg", 1.0, True), 
        ("tonne", 1e3, False), ("lb", 0.453592, False), ("oz", 0.0283495, False)
    ]},
    {"name": "Density", "cat": "Mechanical", "units": [
        ("kg/m³", 1.0, True), ("g/cm³", 1e3, False), 
        ("lb/ft³", 16.0185, False), ("lb/in³", 27680, False)
    ]},
    {"name": "Force", "cat": "Mechanical", "units": [
        ("µN", 1e-6, False), ("mN", 1e-3, False), ("N", 1.0, True), 
        ("kN", 1e3, False), ("MN", 1e6, False), ("lbf", 4.44822, False), ("kip", 4448.22, False)
    ]},
    {"name": "Pressure", "cat": "Mechanical", "units": [
        ("Pa", 1.0, True), ("kPa", 1e3, False), ("MPa", 1e6, False), 
        ("GPa", 1e9, False), ("psi", 6894.76, False), ("ksi", 6.89476e6, False)
    ]},
    {"name": "Torque", "cat": "Mechanical", "units": [
        ("N·m", 1.0, True), ("kN·m", 1e3, False), 
        ("lbf·ft", 1.35582, False), ("lbf·in", 0.112985, False)
    ]},
    {"name": "Velocity", "cat": "Mechanical", "units": [
        ("m/s", 1.0, True), ("km/h", 0.277778, False), ("mph", 0.44704, False)
    ]},
    {"name": "Acceleration", "cat": "Mechanical", "units": [
        ("m/s²", 1.0, True), ("g", 9.80665, False)
    ]},
    {"name": "Energy", "cat": "Mechanical", "units": [
        ("J", 1.0, True), ("kJ", 1e3, False), ("MJ", 1e6, False), ("BTU", 1055.06, False)
    ]},
    {"name": "Power", "cat": "Mechanical", "units": [
        ("W", 1.0, True), ("kW", 1e3, False), ("MW", 1e6, False), ("hp", 745.7, False)
    ]},
    {"name": "Modulus of Elasticity", "cat": "Mechanical", "units": [
        ("Pa", 1.0, True), ("MPa", 1e6, False), ("GPa", 1e9, False), ("ksi", 6.89476e6, False)
    ]},
    {"name": "Shear Modulus", "cat": "Mechanical", "units": [
        ("Pa", 1.0, True), ("MPa", 1e6, False), ("GPa", 1e9, False), ("ksi", 6.89476e6, False)
    ]},
    {"name": "Kinematic Viscosity", "cat": "Mechanical", "units": [
        ("m²/s", 1.0, True), ("cSt", 1e-6, False)
    ]},
    {"name": "Dynamic Viscosity", "cat": "Mechanical", "units": [
        ("Pa·s", 1.0, True), ("cP", 1e-3, False)
    ]},
    {"name": "Thermal Expansion", "cat": "Mechanical", "units": [
        ("1/K", 1.0, True), ("1/C", 1.0, False), ("1/F", 1.8, False), 
        ("µm/m·K", 1e-6, False), ("×10⁻⁶/K", 1e-6, False), ("×10⁻⁶/°F", 1.8e-6, False)
    ]},
    {"name": "Thermal Conductivity", "cat": "Mechanical", "units": [
        ("W/m·K", 1.0, True), ("BTU/h·ft·°F", 1.73073, False)
    ]},
    {"name": "Specific Heat", "cat": "Mechanical", "units": [
        ("J/kg·K", 1.0, True), ("kJ/kg·K", 1e3, False)
    ]},
    {"name": "Strain", "cat": "Mechanical", "units": [
        ("ε", 1.0, True), ("%", 1e-2, False), ("µε", 1e-6, False)
    ]},
    
    # Electrical (10)
    {"name": "Voltage", "cat": "Electrical", "units": [
        ("mV", 1e-3, False), ("V", 1.0, True), ("kV", 1e3, False)
    ]},
    {"name": "Current", "cat": "Electrical", "units": [
        ("µA", 1e-6, False), ("mA", 1e-3, False), ("A", 1.0, True), ("kA", 1e3, False)
    ]},
    {"name": "Resistance", "cat": "Electrical", "units": [
        ("mΩ", 1e-3, False), ("Ω", 1.0, True), ("kΩ", 1e3, False), ("MΩ", 1e6, False)
    ]},
    {"name": "Capacitance", "cat": "Electrical", "units": [
        ("pF", 1e-12, False), ("nF", 1e-9, False), ("µF", 1e-6, False), ("F", 1.0, True)
    ]},
    {"name": "Inductance", "cat": "Electrical", "units": [
        ("nH", 1e-9, False), ("µH", 1e-6, False), ("mH", 1e-3, False), ("H", 1.0, True)
    ]},
    {"name": "Charge", "cat": "Electrical", "units": [
        ("pC", 1e-12, False), ("nC", 1e-9, False), ("µC", 1e-6, False), ("mC", 1e-3, False), ("C", 1.0, True)
    ]},
    {"name": "Frequency", "cat": "Electrical", "units": [
        ("Hz", 1.0, True), ("kHz", 1e3, False), ("MHz", 1e6, False), ("GHz", 1e9, False)
    ]},
    {"name": "Conductance", "cat": "Electrical", "units": [
        ("µS", 1e-6, False), ("mS", 1e-3, False), ("S", 1.0, True)
    ]},
    {"name": "Active Power", "cat": "Electrical", "units": [
        ("W", 1.0, True), ("kW", 1e3, False), ("MW", 1e6, False)
    ]},
    {"name": "Apparent Power", "cat": "Electrical", "units": [
        ("VA", 1.0, True), ("kVA", 1e3, False), ("MVA", 1e6, False)
    ]}
]

def seed():
    db = SessionLocal()
    try:
        # 1. Seed Materials
        material_count = db.query(Material).count()
        if material_count == 0:
            db.add_all(SEED_MATERIALS)
            db.commit()
            print(f"Seeded {len(SEED_MATERIALS)} materials.")
        else:
            print(f"Database already has {material_count} materials.")

        # 2. Seed Dimensions & Units
        dim_count = db.query(Dimension).count()
        if dim_count == 0:
            for d in SEED_DIMENSIONS:
                dim = Dimension(name=d["name"], category=d["cat"])
                db.add(dim)
                db.flush() # get dim.id
                
                for u_sym, u_mult, u_base in d["units"]:
                    # name and symbol are same for simplicity
                    unit = Unit(
                        dimension_id=dim.id, 
                        name=u_sym, 
                        symbol=u_sym, 
                        multiplier_to_si=u_mult, 
                        is_base_si=u_base
                    )
                    db.add(unit)
            db.commit()
            print(f"Seeded {len(SEED_DIMENSIONS)} dimensions with their units.")
        else:
            print(f"Database already has {dim_count} dimensions.")

        # 3. Seed Sample Project
        proj_count = db.query(Project).count()
        if proj_count == 0:
            proj = Project(
                name="Example Spaceframe Chassis",
                description="Preliminary design for a lightweight tubular chassis."
            )
            db.add(proj)
            db.commit()
            print("Seeded 1 example project.")
        else:
            print(f"Database already has {proj_count} projects.")
            
    except Exception as e:
        db.rollback()
        print(f"Seed error: {e}")
    finally:
        db.close()


if __name__ == "__main__":
    seed()

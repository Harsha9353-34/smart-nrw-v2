"""
Seed script — creates baseline reference data so the app isn't empty on
first run: one admin user, a handful of water zones, and sensors per zone.

This does NOT generate the synthetic time-series dataset for AI training —
that's a separate, larger script in Phase 5 (ml/training/generate_dataset.py).
This script only seeds structural/reference data.

Run with (must be executed from apps/api so the `app` package resolves):
    cd apps/api
    PYTHONPATH=. python scripts/seed.py
"""
import asyncio
import uuid

from app.db.session import AsyncSessionLocal
from app.models import User, WaterZone, Sensor
from app.models.enums import UserRole, SensorType
from app.core.security import hash_password

ZONES = [
    {"name": "Zone A - Central District", "code": "Z-A", "description": "High-density residential + commercial mix."},
    {"name": "Zone B - Industrial Belt", "code": "Z-B", "description": "Industrial estate, older cast-iron mains."},
    {"name": "Zone C - Suburban North", "code": "Z-C", "description": "Newer PVC infrastructure, low pressure zone."},
]


async def seed():
    async with AsyncSessionLocal() as db:
        # --- Admin user ---
        admin_email = "admin@smartnrw.internal.example"
        hashed = hash_password("ChangeMe123!")  # placeholder — force reset on first login in a real deployment
        admin = User(
            id=uuid.uuid4(),
            email=admin_email,
            hashed_password=hashed,
            full_name="System Administrator",
            role=UserRole.ADMIN,
            is_active=True,
        )
        db.add(admin)

        # --- Zones + sensors ---
        for zone_def in ZONES:
            zone = WaterZone(id=uuid.uuid4(), **zone_def)
            db.add(zone)
            await db.flush()  # get zone.id before creating dependent sensors

            inlet = Sensor(
                id=uuid.uuid4(), zone_id=zone.id, sensor_type=SensorType.FLOW_INLET,
                serial_number=f"{zone.code}-INLET-01", is_active=True, is_simulated=True,
            )
            outlet = Sensor(
                id=uuid.uuid4(), zone_id=zone.id, sensor_type=SensorType.FLOW_OUTLET,
                serial_number=f"{zone.code}-OUTLET-01", is_active=True, is_simulated=True,
            )
            pressure = Sensor(
                id=uuid.uuid4(), zone_id=zone.id, sensor_type=SensorType.PRESSURE,
                serial_number=f"{zone.code}-PRESSURE-01", is_active=True, is_simulated=True,
            )
            db.add_all([inlet, outlet, pressure])

        await db.commit()
        print(f"Seeded 1 admin user ({admin_email} / ChangeMe123! — rotate immediately) and {len(ZONES)} zones with 3 sensors each.")


if __name__ == "__main__":
    asyncio.run(seed())

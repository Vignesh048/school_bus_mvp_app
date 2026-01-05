import asyncio
import sys
from motor.motor_asyncio import AsyncIOMotorClient
from passlib.context import CryptContext
import os
from dotenv import load_dotenv
from pathlib import Path

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

async def seed_database():
    # Connect to MongoDB
    mongo_url = os.environ['MONGO_URL']
    client = AsyncIOMotorClient(mongo_url)
    db = client[os.environ['DB_NAME']]
    
    print("Seeding database...")
    
    # Clear existing data
    await db.users.delete_many({})
    await db.buses.delete_many({})
    await db.routes.delete_many({})
    await db.students.delete_many({})
    
    # Create admin user
    admin = {
        "id": "admin-001",
        "email": "admin@school.com",
        "password_hash": pwd_context.hash("admin123"),
        "name": "Admin User",
        "phone": "+1234567890",
        "role": "admin",
        "linked_students": [],
        "assigned_bus": None,
        "created_at": "2025-01-01T00:00:00"
    }
    await db.users.insert_one(admin)
    print("✓ Admin user created")
    
    # Create parent user
    parent = {
        "id": "parent-001",
        "email": "parent@school.com",
        "password_hash": pwd_context.hash("parent123"),
        "name": "John Parent",
        "phone": "+1234567891",
        "role": "parent",
        "linked_students": ["student-001"],
        "assigned_bus": None,
        "created_at": "2025-01-01T00:00:00"
    }
    await db.users.insert_one(parent)
    print("✓ Parent user created")
    
    # Create driver user
    driver = {
        "id": "driver-001",
        "email": "driver@school.com",
        "password_hash": pwd_context.hash("driver123"),
        "name": "Mike Driver",
        "phone": "+1234567892",
        "role": "driver",
        "linked_students": [],
        "assigned_bus": "bus-001",
        "created_at": "2025-01-01T00:00:00"
    }
    await db.users.insert_one(driver)
    print("✓ Driver user created")
    
    # Create attender user
    attender = {
        "id": "attender-001",
        "email": "attender@school.com",
        "password_hash": pwd_context.hash("attender123"),
        "name": "Sarah Attender",
        "phone": "+1234567893",
        "role": "attender",
        "linked_students": [],
        "assigned_bus": "bus-001",
        "created_at": "2025-01-01T00:00:00"
    }
    await db.users.insert_one(attender)
    print("✓ Attender user created")
    
    # Create buses
    bus1 = {
        "id": "bus-001",
        "bus_number": "SCH-001",
        "capacity": 40,
        "gps_device_id": "GPS-001",
        "driver_id": "driver-001",
        "attender_id": "attender-001",
        "school_id": None,
        "created_at": "2025-01-01T00:00:00"
    }
    await db.buses.insert_one(bus1)
    
    bus2 = {
        "id": "bus-002",
        "bus_number": "SCH-002",
        "capacity": 35,
        "gps_device_id": "GPS-002",
        "driver_id": None,
        "attender_id": None,
        "school_id": None,
        "created_at": "2025-01-01T00:00:00"
    }
    await db.buses.insert_one(bus2)
    print("✓ Buses created")
    
    # Create routes
    route1 = {
        "id": "route-001",
        "name": "Route A - Morning",
        "stops": [
            {
                "name": "Main Gate",
                "latitude": 28.6139,
                "longitude": 77.2090,
                "expected_time": "07:00",
                "order": 1
            },
            {
                "name": "Park Street",
                "latitude": 28.6200,
                "longitude": 77.2150,
                "expected_time": "07:15",
                "order": 2
            }
        ],
        "school_id": None,
        "created_at": "2025-01-01T00:00:00"
    }
    await db.routes.insert_one(route1)
    print("✓ Routes created")
    
    # Create students
    student1 = {
        "id": "student-001",
        "student_id": "STU-001",
        "name": "Emma Johnson",
        "class_name": "5",
        "section": "A",
        "parent_ids": ["parent-001"],
        "bus_id": "bus-001",
        "route_id": "route-001",
        "pickup_point": {
            "latitude": 28.6139,
            "longitude": 77.2090,
            "name": "Main Gate"
        },
        "drop_point": {
            "latitude": 28.6139,
            "longitude": 77.2090,
            "name": "Main Gate"
        },
        "created_at": "2025-01-01T00:00:00"
    }
    await db.students.insert_one(student1)
    
    student2 = {
        "id": "student-002",
        "student_id": "STU-002",
        "name": "Oliver Smith",
        "class_name": "6",
        "section": "B",
        "parent_ids": [],
        "bus_id": "bus-001",
        "route_id": "route-001",
        "pickup_point": {
            "latitude": 28.6200,
            "longitude": 77.2150,
            "name": "Park Street"
        },
        "drop_point": {
            "latitude": 28.6200,
            "longitude": 77.2150,
            "name": "Park Street"
        },
        "created_at": "2025-01-01T00:00:00"
    }
    await db.students.insert_one(student2)
    print("✓ Students created")
    
    print("\n✅ Database seeded successfully!")
    print("\nDemo Credentials:")
    print("=" * 50)
    print("Admin:    admin@school.com / admin123")
    print("Parent:   parent@school.com / parent123")
    print("Driver:   driver@school.com / driver123")
    print("Attender: attender@school.com / attender123")
    print("=" * 50)
    
    client.close()

if __name__ == "__main__":
    asyncio.run(seed_database())

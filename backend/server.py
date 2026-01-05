from fastapi import FastAPI, APIRouter, WebSocket, WebSocketDisconnect, HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
from passlib.context import CryptContext
from jose import JWTError, jwt
import asyncio
import random
import json

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Password hashing
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

# JWT settings
SECRET_KEY = os.environ.get('JWT_SECRET_KEY', 'your-secret-key-change-in-production')
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 1440  # 24 hours

security = HTTPBearer()

app = FastAPI()
api_router = APIRouter(prefix="/api")

# WebSocket connection manager
class ConnectionManager:
    def __init__(self):
        self.active_connections: List[WebSocket] = []

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.append(websocket)

    def disconnect(self, websocket: WebSocket):
        if websocket in self.active_connections:
            self.active_connections.remove(websocket)

    async def broadcast(self, message: dict):
        for connection in self.active_connections:
            try:
                await connection.send_json(message)
            except:
                pass

manager = ConnectionManager()

# Pydantic Models
class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    email: EmailStr
    name: str
    phone: str
    role: str  # admin, parent, attender, driver
    linked_students: List[str] = []
    assigned_bus: Optional[str] = None
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class UserCreate(BaseModel):
    email: EmailStr
    password: str
    name: str
    phone: str
    role: str
    linked_students: Optional[List[str]] = []
    assigned_bus: Optional[str] = None

class LoginRequest(BaseModel):
    email: EmailStr
    password: str

class School(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    address: str
    settings: dict = {}
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class Bus(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    bus_number: str
    capacity: int
    gps_device_id: str
    driver_id: Optional[str] = None
    attender_id: Optional[str] = None
    school_id: Optional[str] = None
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class RouteStop(BaseModel):
    name: str
    latitude: float
    longitude: float
    expected_time: str
    order: int

class Route(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    stops: List[RouteStop] = []
    school_id: Optional[str] = None
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class Student(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    student_id: str
    name: str
    class_name: str
    section: str
    parent_ids: List[str] = []
    bus_id: Optional[str] = None
    route_id: Optional[str] = None
    pickup_point: dict = {}  # {"latitude": float, "longitude": float, "name": str}
    drop_point: dict = {}    # {"latitude": float, "longitude": float, "name": str}
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class Trip(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    bus_id: str
    route_id: str
    start_time: Optional[str] = None
    end_time: Optional[str] = None
    status: str = "scheduled"  # scheduled, in_progress, completed
    current_location: dict = {}  # {"latitude": float, "longitude": float}
    trip_type: str = "pickup"  # pickup, drop
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class Attendance(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    trip_id: str
    student_id: str
    status: str  # NOT_BOARDED, BOARDED, ABSENT, DROPPED
    timestamp: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())
    marked_by: str

class Notification(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    message: str
    type: str  # bus_approaching, child_boarded, child_dropped
    read: bool = False
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

# Helper functions
def verify_password(plain_password, hashed_password):
    return pwd_context.verify(plain_password, hashed_password)

def get_password_hash(password):
    return pwd_context.hash(password)

def create_access_token(data: dict):
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        token = credentials.credentials
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        email: str = payload.get("sub")
        if email is None:
            raise HTTPException(status_code=401, detail="Invalid authentication credentials")
        user = await db.users.find_one({"email": email}, {"_id": 0})
        if user is None:
            raise HTTPException(status_code=401, detail="User not found")
        return user
    except JWTError:
        raise HTTPException(status_code=401, detail="Invalid authentication credentials")

# Auth endpoints
@api_router.post("/auth/register")
async def register(user_data: UserCreate):
    existing = await db.users.find_one({"email": user_data.email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    user = User(
        email=user_data.email,
        name=user_data.name,
        phone=user_data.phone,
        role=user_data.role,
        linked_students=user_data.linked_students or [],
        assigned_bus=user_data.assigned_bus
    )
    
    doc = user.model_dump()
    doc['password_hash'] = get_password_hash(user_data.password)
    
    await db.users.insert_one(doc)
    
    token = create_access_token({"sub": user.email, "role": user.role})
    return {"user": user, "token": token}

@api_router.post("/auth/login")
async def login(login_data: LoginRequest):
    user = await db.users.find_one({"email": login_data.email}, {"_id": 0})
    if not user or not verify_password(login_data.password, user.get('password_hash', '')):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    del user['password_hash']
    token = create_access_token({"sub": user['email'], "role": user['role']})
    return {"user": user, "token": token}

@api_router.get("/auth/me")
async def get_me(current_user = Depends(get_current_user)):
    return current_user

# School endpoints
@api_router.post("/schools")
async def create_school(school: School, current_user = Depends(get_current_user)):
    if current_user['role'] != 'admin':
        raise HTTPException(status_code=403, detail="Only admins can create schools")
    doc = school.model_dump()
    await db.schools.insert_one(doc)
    return school

@api_router.get("/schools", response_model=List[School])
async def get_schools(current_user = Depends(get_current_user)):
    schools = await db.schools.find({}, {"_id": 0}).to_list(1000)
    return schools

# Bus endpoints
@api_router.post("/buses")
async def create_bus(bus: Bus, current_user = Depends(get_current_user)):
    if current_user['role'] != 'admin':
        raise HTTPException(status_code=403, detail="Only admins can create buses")
    doc = bus.model_dump()
    await db.buses.insert_one(doc)
    return bus

@api_router.get("/buses", response_model=List[Bus])
async def get_buses(current_user = Depends(get_current_user)):
    buses = await db.buses.find({}, {"_id": 0}).to_list(1000)
    return buses

@api_router.get("/buses/{bus_id}", response_model=Bus)
async def get_bus(bus_id: str, current_user = Depends(get_current_user)):
    bus = await db.buses.find_one({"id": bus_id}, {"_id": 0})
    if not bus:
        raise HTTPException(status_code=404, detail="Bus not found")
    return bus

@api_router.put("/buses/{bus_id}")
async def update_bus(bus_id: str, bus: Bus, current_user = Depends(get_current_user)):
    if current_user['role'] != 'admin':
        raise HTTPException(status_code=403, detail="Only admins can update buses")
    await db.buses.update_one({"id": bus_id}, {"$set": bus.model_dump()})
    return bus

@api_router.delete("/buses/{bus_id}")
async def delete_bus(bus_id: str, current_user = Depends(get_current_user)):
    if current_user['role'] != 'admin':
        raise HTTPException(status_code=403, detail="Only admins can delete buses")
    await db.buses.delete_one({"id": bus_id})
    return {"message": "Bus deleted"}

# Route endpoints
@api_router.post("/routes")
async def create_route(route: Route, current_user = Depends(get_current_user)):
    if current_user['role'] != 'admin':
        raise HTTPException(status_code=403, detail="Only admins can create routes")
    doc = route.model_dump()
    await db.routes.insert_one(doc)
    return route

@api_router.get("/routes", response_model=List[Route])
async def get_routes(current_user = Depends(get_current_user)):
    routes = await db.routes.find({}, {"_id": 0}).to_list(1000)
    return routes

@api_router.get("/routes/{route_id}", response_model=Route)
async def get_route(route_id: str, current_user = Depends(get_current_user)):
    route = await db.routes.find_one({"id": route_id}, {"_id": 0})
    if not route:
        raise HTTPException(status_code=404, detail="Route not found")
    return route

@api_router.put("/routes/{route_id}")
async def update_route(route_id: str, route: Route, current_user = Depends(get_current_user)):
    if current_user['role'] != 'admin':
        raise HTTPException(status_code=403, detail="Only admins can update routes")
    await db.routes.update_one({"id": route_id}, {"$set": route.model_dump()})
    return route

# Student endpoints
@api_router.post("/students")
async def create_student(student: Student, current_user = Depends(get_current_user)):
    if current_user['role'] != 'admin':
        raise HTTPException(status_code=403, detail="Only admins can create students")
    doc = student.model_dump()
    await db.students.insert_one(doc)
    return student

@api_router.get("/students", response_model=List[Student])
async def get_students(current_user = Depends(get_current_user)):
    if current_user['role'] == 'parent':
        students = await db.students.find({"id": {"$in": current_user.get('linked_students', [])}}, {"_id": 0}).to_list(1000)
    else:
        students = await db.students.find({}, {"_id": 0}).to_list(1000)
    return students

@api_router.get("/students/{student_id}", response_model=Student)
async def get_student(student_id: str, current_user = Depends(get_current_user)):
    student = await db.students.find_one({"id": student_id}, {"_id": 0})
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    
    if current_user['role'] == 'parent' and student_id not in current_user.get('linked_students', []):
        raise HTTPException(status_code=403, detail="Not authorized to view this student")
    
    return student

@api_router.put("/students/{student_id}")
async def update_student(student_id: str, student: Student, current_user = Depends(get_current_user)):
    if current_user['role'] != 'admin':
        raise HTTPException(status_code=403, detail="Only admins can update students")
    await db.students.update_one({"id": student_id}, {"$set": student.model_dump()})
    return student

@api_router.delete("/students/{student_id}")
async def delete_student(student_id: str, current_user = Depends(get_current_user)):
    if current_user['role'] != 'admin':
        raise HTTPException(status_code=403, detail="Only admins can delete students")
    await db.students.delete_one({"id": student_id})
    return {"message": "Student deleted"}

# Trip endpoints
@api_router.post("/trips")
async def create_trip(trip: Trip, current_user = Depends(get_current_user)):
    if current_user['role'] not in ['admin', 'driver']:
        raise HTTPException(status_code=403, detail="Only admins or drivers can create trips")
    doc = trip.model_dump()
    await db.trips.insert_one(doc)
    return trip

@api_router.get("/trips", response_model=List[Trip])
async def get_trips(status: Optional[str] = None, current_user = Depends(get_current_user)):
    query = {}
    if status:
        query['status'] = status
    
    if current_user['role'] in ['driver', 'attender']:
        query['bus_id'] = current_user.get('assigned_bus')
    
    trips = await db.trips.find(query, {"_id": 0}).to_list(1000)
    return trips

@api_router.get("/trips/{trip_id}", response_model=Trip)
async def get_trip(trip_id: str, current_user = Depends(get_current_user)):
    trip = await db.trips.find_one({"id": trip_id}, {"_id": 0})
    if not trip:
        raise HTTPException(status_code=404, detail="Trip not found")
    return trip

@api_router.put("/trips/{trip_id}/start")
async def start_trip(trip_id: str, current_user = Depends(get_current_user)):
    if current_user['role'] not in ['admin', 'driver']:
        raise HTTPException(status_code=403, detail="Only admins or drivers can start trips")
    
    await db.trips.update_one(
        {"id": trip_id},
        {"$set": {"status": "in_progress", "start_time": datetime.now(timezone.utc).isoformat()}}
    )
    return {"message": "Trip started"}

@api_router.put("/trips/{trip_id}/end")
async def end_trip(trip_id: str, current_user = Depends(get_current_user)):
    if current_user['role'] not in ['admin', 'driver']:
        raise HTTPException(status_code=403, detail="Only admins or drivers can end trips")
    
    await db.trips.update_one(
        {"id": trip_id},
        {"$set": {"status": "completed", "end_time": datetime.now(timezone.utc).isoformat()}}
    )
    return {"message": "Trip ended"}

# Attendance endpoints
@api_router.post("/attendance")
async def mark_attendance(attendance: Attendance, current_user = Depends(get_current_user)):
    if current_user['role'] not in ['admin', 'attender']:
        raise HTTPException(status_code=403, detail="Only admins or attenders can mark attendance")
    
    attendance.marked_by = current_user['id']
    doc = attendance.model_dump()
    await db.attendance.insert_one(doc)
    
    # Send notification to parents
    student = await db.students.find_one({"id": attendance.student_id}, {"_id": 0})
    if student:
        for parent_id in student.get('parent_ids', []):
            notification = Notification(
                user_id=parent_id,
                message=f"{student['name']} has been marked as {attendance.status}",
                type="child_" + attendance.status.lower()
            )
            await db.notifications.insert_one(notification.model_dump())
    
    await manager.broadcast({"type": "attendance_update", "data": doc})
    return attendance

@api_router.get("/attendance", response_model=List[Attendance])
async def get_attendance(trip_id: Optional[str] = None, student_id: Optional[str] = None, current_user = Depends(get_current_user)):
    query = {}
    if trip_id:
        query['trip_id'] = trip_id
    if student_id:
        query['student_id'] = student_id
    
    if current_user['role'] == 'parent':
        query['student_id'] = {"$in": current_user.get('linked_students', [])}
    
    attendance = await db.attendance.find(query, {"_id": 0}).to_list(1000)
    return attendance

# User endpoints (for admin to manage users)
@api_router.get("/users", response_model=List[User])
async def get_users(role: Optional[str] = None, current_user = Depends(get_current_user)):
    if current_user['role'] != 'admin':
        raise HTTPException(status_code=403, detail="Only admins can view users")
    
    query = {}
    if role:
        query['role'] = role
    
    users = await db.users.find(query, {"_id": 0, "password_hash": 0}).to_list(1000)
    return users

@api_router.put("/users/{user_id}")
async def update_user(user_id: str, user: User, current_user = Depends(get_current_user)):
    if current_user['role'] != 'admin':
        raise HTTPException(status_code=403, detail="Only admins can update users")
    await db.users.update_one({"id": user_id}, {"$set": user.model_dump()})
    return user

# Notification endpoints
@api_router.get("/notifications", response_model=List[Notification])
async def get_notifications(current_user = Depends(get_current_user)):
    notifications = await db.notifications.find({"user_id": current_user['id']}, {"_id": 0}).sort("created_at", -1).to_list(100)
    return notifications

@api_router.put("/notifications/{notification_id}/read")
async def mark_notification_read(notification_id: str, current_user = Depends(get_current_user)):
    await db.notifications.update_one(
        {"id": notification_id, "user_id": current_user['id']},
        {"$set": {"read": True}}
    )
    return {"message": "Notification marked as read"}

# WebSocket endpoint for real-time GPS updates
@app.websocket("/ws/gps")
async def websocket_gps(websocket: WebSocket):
    await manager.connect(websocket)
    try:
        while True:
            data = await websocket.receive_text()
            # Echo back or handle GPS updates
    except WebSocketDisconnect:
        manager.disconnect(websocket)

# GPS Simulator background task
async def gps_simulator():
    while True:
        try:
            # Get all active trips
            trips = await db.trips.find({"status": "in_progress"}, {"_id": 0}).to_list(1000)
            
            for trip in trips:
                # Simulate GPS movement (random small changes)
                current_lat = trip.get('current_location', {}).get('latitude', 28.6139)  # Default to Delhi
                current_lng = trip.get('current_location', {}).get('longitude', 77.2090)
                
                # Add small random movement
                new_lat = current_lat + random.uniform(-0.001, 0.001)
                new_lng = current_lng + random.uniform(-0.001, 0.001)
                
                new_location = {
                    "latitude": new_lat,
                    "longitude": new_lng,
                    "timestamp": datetime.now(timezone.utc).isoformat()
                }
                
                # Update trip location
                await db.trips.update_one(
                    {"id": trip['id']},
                    {"$set": {"current_location": new_location}}
                )
                
                # Broadcast to all connected clients
                await manager.broadcast({
                    "type": "gps_update",
                    "bus_id": trip['bus_id'],
                    "trip_id": trip['id'],
                    "location": new_location
                })
            
            await asyncio.sleep(5)  # Update every 5 seconds
        except Exception as e:
            logging.error(f"GPS simulator error: {e}")
            await asyncio.sleep(5)

@app.on_event("startup")
async def startup_event():
    asyncio.create_task(gps_simulator())

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
import { Routes, Route, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import axios from "axios";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import { LogOut, User, MapPin, Clock, Bell } from "lucide-react";
import { toast } from "sonner";
import "leaflet/dist/leaflet.css";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function ParentDashboard() {
  const navigate = useNavigate();
  const [students, setStudents] = useState([]);
  const [buses, setBuses] = useState([]);
  const [trips, setTrips] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const user = JSON.parse(localStorage.getItem('user') || '{}');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const token = localStorage.getItem('token');
      const headers = { Authorization: `Bearer ${token}` };

      const [studentsRes, busesRes, tripsRes, attendanceRes, notificationsRes] = await Promise.all([
        axios.get(`${API}/students`, { headers }),
        axios.get(`${API}/buses`, { headers }),
        axios.get(`${API}/trips?status=in_progress`, { headers }),
        axios.get(`${API}/attendance`, { headers }),
        axios.get(`${API}/notifications`, { headers })
      ]);

      setStudents(studentsRes.data);
      setBuses(busesRes.data);
      setTrips(tripsRes.data);
      setAttendance(attendanceRes.data);
      setNotifications(notificationsRes.data);
    } catch (error) {
      toast.error("Failed to fetch data");
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/');
  };

  const defaultCenter = [28.6139, 77.2090];

  return (
    <div className="min-h-screen bg-background" data-testid="parent-dashboard">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-2xl font-heading font-bold text-slate-900">Parent Portal</h1>
              <p className="text-sm text-muted-foreground">Track your child's bus</p>
            </div>
            <div className="flex items-center space-x-4">
              <div className="hidden sm:block">
                <p className="text-sm font-medium">{user.name}</p>
                <p className="text-xs text-muted-foreground">{user.email}</p>
              </div>
              <Button
                onClick={handleLogout}
                variant="outline"
                size="sm"
                data-testid="parent-logout-button"
              >
                <LogOut className="w-4 h-4 mr-2" />
                Logout
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="space-y-8">
          {/* Children Cards */}
          <div>
            <h2 className="text-xl font-heading font-bold mb-4">My Children</h2>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {students.length === 0 && (
                <div className="col-span-full text-center py-12 bg-slate-50 rounded-xl">
                  <p className="text-muted-foreground">No children assigned</p>
                </div>
              )}
              {students.map((student) => {
                const bus = buses.find(b => b.id === student.bus_id);
                const studentAttendance = attendance.filter(a => a.student_id === student.id);
                const latestAttendance = studentAttendance[0];

                return (
                  <Card key={student.id} className="border border-slate-100 rounded-xl hover:shadow-lg transition-all" data-testid={`child-card-${student.id}`}>
                    <CardHeader className="pb-3">
                      <div className="flex items-center space-x-3">
                        <div className="bg-secondary/10 p-3 rounded-full">
                          <User className="w-6 h-6 text-secondary" strokeWidth={1.5} />
                        </div>
                        <div>
                          <CardTitle className="text-lg font-heading">{student.name}</CardTitle>
                          <p className="text-sm text-muted-foreground">{student.class_name} - {student.section}</p>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      {bus && (
                        <div className="flex items-center space-x-2 text-sm">
                          <MapPin className="w-4 h-4 text-muted-foreground" />
                          <span className="text-muted-foreground">Bus:</span>
                          <span className="font-medium">{bus.bus_number}</span>
                        </div>
                      )}
                      {latestAttendance && (
                        <div className="flex items-center space-x-2 text-sm">
                          <Clock className="w-4 h-4 text-muted-foreground" />
                          <span className="text-muted-foreground">Status:</span>
                          <span className={`font-medium ${
                            latestAttendance.status === 'BOARDED' ? 'text-success' :
                            latestAttendance.status === 'ABSENT' ? 'text-destructive' :
                            'text-secondary'
                          }`}>
                            {latestAttendance.status}
                          </span>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>

          {/* Live Map */}
          <div>
            <h2 className="text-xl font-heading font-bold mb-4">Live Bus Location</h2>
            <Card className="rounded-2xl overflow-hidden border border-slate-100">
              <div className="h-[400px]">
                <MapContainer 
                  center={defaultCenter} 
                  zoom={12} 
                  style={{ height: '100%', width: '100%' }}
                  data-testid="parent-map"
                >
                  <TileLayer
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                    attribution='&copy; OpenStreetMap contributors'
                  />
                  {trips.map(trip => {
                    const location = trip.current_location;
                    if (location && location.latitude && location.longitude) {
                      const bus = buses.find(b => b.id === trip.bus_id);
                      return (
                        <Marker 
                          key={trip.id} 
                          position={[location.latitude, location.longitude]}
                        >
                          <Popup>
                            <div className="text-sm">
                              <p className="font-semibold">{bus?.bus_number || 'Bus'}</p>
                            </div>
                          </Popup>
                        </Marker>
                      );
                    }
                    return null;
                  })}
                </MapContainer>
              </div>
            </Card>
          </div>

          {/* Notifications */}
          <div>
            <h2 className="text-xl font-heading font-bold mb-4">Recent Notifications</h2>
            <Card className="rounded-xl border border-slate-100">
              <CardContent className="p-6">
                <div className="space-y-3">
                  {notifications.length === 0 && (
                    <p className="text-center text-muted-foreground py-4">No notifications</p>
                  )}
                  {notifications.slice(0, 5).map((notif) => (
                    <div 
                      key={notif.id} 
                      className="flex items-start space-x-3 p-3 rounded-lg hover:bg-slate-50"
                      data-testid={`notification-${notif.id}`}
                    >
                      <Bell className="w-4 h-4 text-primary mt-1" />
                      <div className="flex-1">
                        <p className="text-sm font-medium">{notif.message}</p>
                        <p className="text-xs text-muted-foreground mt-1">
                          {new Date(notif.created_at).toLocaleString()}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
}
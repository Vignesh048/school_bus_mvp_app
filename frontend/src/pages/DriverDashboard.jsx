import { useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import axios from "axios";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { LogOut, Play, Square } from "lucide-react";
import { toast } from "sonner";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function DriverDashboard() {
  const navigate = useNavigate();
  const [activeTrip, setActiveTrip] = useState(null);
  const [bus, setBus] = useState(null);
  const user = JSON.parse(localStorage.getItem('user') || '{}');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const token = localStorage.getItem('token');
      const headers = { Authorization: `Bearer ${token}` };

      const [tripsRes, busRes] = await Promise.all([
        axios.get(`${API}/trips?status=in_progress`, { headers }),
        axios.get(`${API}/buses/${user.assigned_bus}`, { headers })
      ]);

      const myTrip = tripsRes.data.find(t => t.bus_id === user.assigned_bus);
      setActiveTrip(myTrip);
      setBus(busRes.data);
    } catch (error) {
      console.error("Failed to fetch data", error);
    }
  };

  const startTrip = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.post(`${API}/trips`, {
        bus_id: user.assigned_bus,
        route_id: "default",
        trip_type: "pickup",
        status: "scheduled",
        current_location: { latitude: 28.6139, longitude: 77.2090 }
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      await axios.put(`${API}/trips/${response.data.id}/start`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });

      toast.success("Trip started successfully");
      fetchData();
    } catch (error) {
      toast.error("Failed to start trip");
    }
  };

  const endTrip = async () => {
    if (!activeTrip) return;

    try {
      const token = localStorage.getItem('token');
      await axios.put(`${API}/trips/${activeTrip.id}/end`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });

      toast.success("Trip ended successfully");
      setActiveTrip(null);
      fetchData();
    } catch (error) {
      toast.error("Failed to end trip");
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-background" data-testid="driver-dashboard">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-2xl font-heading font-bold text-slate-900">Driver Panel</h1>
              <p className="text-sm text-muted-foreground">Manage your bus trips</p>
            </div>
            <Button
              onClick={handleLogout}
              variant="outline"
              size="sm"
              data-testid="driver-logout-button"
            >
              <LogOut className="w-4 h-4 mr-2" />
              Logout
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="space-y-6">
          <Card className="rounded-xl border border-slate-100">
            <CardHeader>
              <CardTitle className="font-heading">Bus Information</CardTitle>
            </CardHeader>
            <CardContent>
              {bus ? (
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Bus Number:</span>
                    <span className="font-medium">{bus.bus_number}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Capacity:</span>
                    <span className="font-medium">{bus.capacity} students</span>
                  </div>
                </div>
              ) : (
                <p className="text-muted-foreground">No bus assigned</p>
              )}
            </CardContent>
          </Card>

          <Card className="rounded-xl border border-slate-100">
            <CardHeader>
              <CardTitle className="font-heading">Trip Control</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {activeTrip ? (
                  <>
                    <div className="flex items-center space-x-2">
                      <div className="h-3 w-3 bg-green-500 rounded-full animate-pulse"></div>
                      <span className="font-medium">Trip In Progress</span>
                    </div>
                    <Button
                      onClick={endTrip}
                      className="w-full bg-destructive hover:bg-destructive/90"
                      size="lg"
                      data-testid="end-trip-button"
                    >
                      <Square className="w-5 h-5 mr-2" />
                      End Trip
                    </Button>
                  </>
                ) : (
                  <>
                    <p className="text-muted-foreground text-sm">No active trip. Start a new trip to begin tracking.</p>
                    <Button
                      onClick={startTrip}
                      className="w-full"
                      size="lg"
                      data-testid="start-trip-button"
                    >
                      <Play className="w-5 h-5 mr-2" />
                      Start Trip
                    </Button>
                  </>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
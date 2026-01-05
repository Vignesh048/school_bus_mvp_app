import { useEffect, useState, useRef } from "react";
import { MapContainer, TileLayer, Marker, Popup, Polyline } from "react-leaflet";
import axios from "axios";
import { Card } from "@/components/ui/card";
import { Bus as BusIcon } from "lucide-react";
import "leaflet/dist/leaflet.css";
import L from "leaflet";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

// Fix for default marker icon
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

export default function LiveTracking() {
  const [trips, setTrips] = useState([]);
  const [buses, setBuses] = useState([]);
  const [selectedBus, setSelectedBus] = useState(null);
  const wsRef = useRef(null);

  useEffect(() => {
    fetchData();
    connectWebSocket();

    return () => {
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, []);

  const fetchData = async () => {
    try {
      const token = localStorage.getItem('token');
      const headers = { Authorization: `Bearer ${token}` };

      const [tripsRes, busesRes] = await Promise.all([
        axios.get(`${API}/trips?status=in_progress`, { headers }),
        axios.get(`${API}/buses`, { headers })
      ]);

      setTrips(tripsRes.data);
      setBuses(busesRes.data);
    } catch (error) {
      console.error('Failed to fetch data:', error);
    }
  };

  const connectWebSocket = () => {
    const wsUrl = BACKEND_URL.replace('https://', 'wss://').replace('http://', 'ws://');
    wsRef.current = new WebSocket(`${wsUrl}/ws/gps`);

    wsRef.current.onmessage = (event) => {
      const data = JSON.parse(event.data);
      if (data.type === 'gps_update') {
        setTrips(prev => prev.map(trip => 
          trip.id === data.trip_id 
            ? { ...trip, current_location: data.location }
            : trip
        ));
      }
    };

    wsRef.current.onerror = (error) => {
      console.error('WebSocket error:', error);
    };
  };

  const defaultCenter = [28.6139, 77.2090]; // Delhi coordinates

  return (
    <div className="space-y-6" data-testid="live-tracking">
      <div>
        <h1 className="text-3xl font-heading font-bold text-slate-900">Live Bus Tracking</h1>
        <p className="text-muted-foreground mt-1">Real-time location of all active buses</p>
      </div>

      <div className="grid lg:grid-cols-4 gap-6">
        <div className="lg:col-span-3">
          <Card className="rounded-2xl overflow-hidden border border-slate-100 h-[600px]">
            <MapContainer 
              center={defaultCenter} 
              zoom={12} 
              style={{ height: '100%', width: '100%' }}
              data-testid="map-container"
            >
              <TileLayer
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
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
                          <p className="text-xs text-muted-foreground">Status: {trip.status}</p>
                        </div>
                      </Popup>
                    </Marker>
                  );
                }
                return null;
              })}
            </MapContainer>
          </Card>
        </div>

        <div className="space-y-4">
          <Card className="rounded-xl p-4 border border-slate-100">
            <h3 className="font-heading font-semibold mb-3">Active Buses</h3>
            <div className="space-y-2 max-h-[500px] overflow-y-auto">
              {trips.length === 0 && (
                <p className="text-sm text-muted-foreground">No active trips</p>
              )}
              {trips.map(trip => {
                const bus = buses.find(b => b.id === trip.bus_id);
                return (
                  <div
                    key={trip.id}
                    className="p-3 rounded-lg bg-slate-50 hover:bg-slate-100 cursor-pointer"
                    onClick={() => setSelectedBus(trip)}
                    data-testid={`active-bus-${trip.id}`}
                  >
                    <div className="flex items-center space-x-3">
                      <div className="bg-primary/10 p-2 rounded-lg">
                        <BusIcon className="w-4 h-4 text-primary" strokeWidth={1.5} />
                      </div>
                      <div className="flex-1">
                        <p className="font-medium text-sm">{bus?.bus_number || 'Unknown'}</p>
                        <p className="text-xs text-muted-foreground">{trip.trip_type}</p>
                      </div>
                      <div className="h-2 w-2 bg-green-500 rounded-full animate-pulse"></div>
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
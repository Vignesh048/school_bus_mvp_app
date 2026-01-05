import { useEffect, useState } from "react";
import axios from "axios";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Plus, Edit, Trash2, Bus as BusIcon } from "lucide-react";
import { toast } from "sonner";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function BusManagement() {
  const [buses, setBuses] = useState([]);
  const [users, setUsers] = useState([]);
  const [open, setOpen] = useState(false);
  const [editingBus, setEditingBus] = useState(null);
  const [formData, setFormData] = useState({
    bus_number: "",
    capacity: "",
    gps_device_id: "",
    driver_id: "",
    attender_id: ""
  });

  useEffect(() => {
    fetchBuses();
    fetchUsers();
  }, []);

  const fetchBuses = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API}/buses`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setBuses(response.data);
    } catch (error) {
      toast.error("Failed to fetch buses");
    }
  };

  const fetchUsers = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API}/users`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setUsers(response.data);
    } catch (error) {
      console.error("Failed to fetch users");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('token');
      const headers = { Authorization: `Bearer ${token}` };

      if (editingBus) {
        await axios.put(`${API}/buses/${editingBus.id}`, formData, { headers });
        toast.success("Bus updated successfully");
      } else {
        await axios.post(`${API}/buses`, formData, { headers });
        toast.success("Bus created successfully");
      }

      setOpen(false);
      setEditingBus(null);
      setFormData({ bus_number: "", capacity: "", gps_device_id: "", driver_id: "", attender_id: "" });
      fetchBuses();
    } catch (error) {
      toast.error(error.response?.data?.detail || "Operation failed");
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this bus?")) return;

    try {
      const token = localStorage.getItem('token');
      await axios.delete(`${API}/buses/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success("Bus deleted successfully");
      fetchBuses();
    } catch (error) {
      toast.error("Failed to delete bus");
    }
  };

  const openEditDialog = (bus) => {
    setEditingBus(bus);
    setFormData({
      bus_number: bus.bus_number,
      capacity: bus.capacity.toString(),
      gps_device_id: bus.gps_device_id,
      driver_id: bus.driver_id || "",
      attender_id: bus.attender_id || ""
    });
    setOpen(true);
  };

  const drivers = users.filter(u => u.role === 'driver');
  const attenders = users.filter(u => u.role === 'attender');

  return (
    <div className="space-y-6" data-testid="bus-management">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-heading font-bold text-slate-900">Bus Management</h1>
          <p className="text-muted-foreground mt-1">Manage your school bus fleet</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button 
              className="rounded-full shadow-lg shadow-primary/20"
              onClick={() => {
                setEditingBus(null);
                setFormData({ bus_number: "", capacity: "", gps_device_id: "", driver_id: "", attender_id: "" });
              }}
              data-testid="add-bus-button"
            >
              <Plus className="w-4 h-4 mr-2" />
              Add Bus
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle className="font-heading">{editingBus ? 'Edit' : 'Add'} Bus</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="bus_number">Bus Number</Label>
                <Input
                  id="bus_number"
                  value={formData.bus_number}
                  onChange={(e) => setFormData({ ...formData, bus_number: e.target.value })}
                  required
                  className="rounded-lg"
                  data-testid="bus-number-input"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="capacity">Capacity</Label>
                <Input
                  id="capacity"
                  type="number"
                  value={formData.capacity}
                  onChange={(e) => setFormData({ ...formData, capacity: e.target.value })}
                  required
                  className="rounded-lg"
                  data-testid="capacity-input"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="gps_device_id">GPS Device ID</Label>
                <Input
                  id="gps_device_id"
                  value={formData.gps_device_id}
                  onChange={(e) => setFormData({ ...formData, gps_device_id: e.target.value })}
                  required
                  className="rounded-lg"
                  data-testid="gps-device-input"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="driver_id">Driver (Optional)</Label>
                <select
                  id="driver_id"
                  value={formData.driver_id}
                  onChange={(e) => setFormData({ ...formData, driver_id: e.target.value })}
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 bg-slate-50"
                >
                  <option value="">Select Driver</option>
                  {drivers.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="attender_id">Attender (Optional)</Label>
                <select
                  id="attender_id"
                  value={formData.attender_id}
                  onChange={(e) => setFormData({ ...formData, attender_id: e.target.value })}
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 bg-slate-50"
                >
                  <option value="">Select Attender</option>
                  {attenders.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
                </select>
              </div>
              <Button type="submit" className="w-full rounded-full" data-testid="save-bus-button">
                {editingBus ? 'Update' : 'Create'} Bus
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {buses.map((bus) => (
          <Card key={bus.id} className="border border-slate-100 rounded-xl hover:shadow-md transition-all" data-testid={`bus-card-${bus.id}`}>
            <CardHeader className="flex flex-row items-center justify-between pb-3">
              <div className="flex items-center space-x-3">
                <div className="bg-primary/10 p-2 rounded-lg">
                  <BusIcon className="w-5 h-5 text-primary" strokeWidth={1.5} />
                </div>
                <CardTitle className="text-lg font-heading">{bus.bus_number}</CardTitle>
              </div>
              <div className="flex space-x-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => openEditDialog(bus)}
                  data-testid={`edit-bus-${bus.id}`}
                >
                  <Edit className="w-4 h-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleDelete(bus.id)}
                  data-testid={`delete-bus-${bus.id}`}
                >
                  <Trash2 className="w-4 h-4 text-destructive" />
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Capacity:</span>
                <span className="font-medium">{bus.capacity} students</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">GPS ID:</span>
                <span className="font-mono text-xs">{bus.gps_device_id}</span>
              </div>
              {bus.driver_id && (
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Driver:</span>
                  <span className="font-medium">{drivers.find(d => d.id === bus.driver_id)?.name || 'N/A'}</span>
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
import { useEffect, useState } from "react";
import axios from "axios";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Plus, Edit, Trash2, User } from "lucide-react";
import { toast } from "sonner";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function StudentManagement() {
  const [students, setStudents] = useState([]);
  const [buses, setBuses] = useState([]);
  const [routes, setRoutes] = useState([]);
  const [open, setOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState(null);
  const [formData, setFormData] = useState({
    student_id: "",
    name: "",
    class_name: "",
    section: "",
    bus_id: "",
    route_id: ""
  });

  useEffect(() => {
    fetchStudents();
    fetchBuses();
    fetchRoutes();
  }, []);

  const fetchStudents = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API}/students`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setStudents(response.data);
    } catch (error) {
      toast.error("Failed to fetch students");
    }
  };

  const fetchBuses = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API}/buses`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setBuses(response.data);
    } catch (error) {
      console.error("Failed to fetch buses");
    }
  };

  const fetchRoutes = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API}/routes`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setRoutes(response.data);
    } catch (error) {
      console.error("Failed to fetch routes");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('token');
      const headers = { Authorization: `Bearer ${token}` };

      if (editingStudent) {
        await axios.put(`${API}/students/${editingStudent.id}`, formData, { headers });
        toast.success("Student updated successfully");
      } else {
        await axios.post(`${API}/students`, formData, { headers });
        toast.success("Student created successfully");
      }

      setOpen(false);
      setEditingStudent(null);
      setFormData({ student_id: "", name: "", class_name: "", section: "", bus_id: "", route_id: "" });
      fetchStudents();
    } catch (error) {
      toast.error(error.response?.data?.detail || "Operation failed");
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this student?")) return;

    try {
      const token = localStorage.getItem('token');
      await axios.delete(`${API}/students/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success("Student deleted successfully");
      fetchStudents();
    } catch (error) {
      toast.error("Failed to delete student");
    }
  };

  return (
    <div className="space-y-6" data-testid="student-management">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-heading font-bold text-slate-900">Student Management</h1>
          <p className="text-muted-foreground mt-1">Manage student information and assignments</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button 
              className="rounded-full shadow-lg shadow-primary/20"
              onClick={() => {
                setEditingStudent(null);
                setFormData({ student_id: "", name: "", class_name: "", section: "", bus_id: "", route_id: "" });
              }}
              data-testid="add-student-button"
            >
              <Plus className="w-4 h-4 mr-2" />
              Add Student
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle className="font-heading">{editingStudent ? 'Edit' : 'Add'} Student</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="student_id">Student ID</Label>
                <Input
                  id="student_id"
                  value={formData.student_id}
                  onChange={(e) => setFormData({ ...formData, student_id: e.target.value })}
                  required
                  className="rounded-lg"
                  data-testid="student-id-input"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="name">Name</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                  className="rounded-lg"
                  data-testid="student-name-input"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="class_name">Class</Label>
                  <Input
                    id="class_name"
                    value={formData.class_name}
                    onChange={(e) => setFormData({ ...formData, class_name: e.target.value })}
                    required
                    className="rounded-lg"
                    data-testid="class-input"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="section">Section</Label>
                  <Input
                    id="section"
                    value={formData.section}
                    onChange={(e) => setFormData({ ...formData, section: e.target.value })}
                    required
                    className="rounded-lg"
                    data-testid="section-input"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="bus_id">Assigned Bus</Label>
                <select
                  id="bus_id"
                  value={formData.bus_id}
                  onChange={(e) => setFormData({ ...formData, bus_id: e.target.value })}
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 bg-slate-50"
                >
                  <option value="">Select Bus</option>
                  {buses.map(b => <option key={b.id} value={b.id}>{b.bus_number}</option>)}
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="route_id">Assigned Route</Label>
                <select
                  id="route_id"
                  value={formData.route_id}
                  onChange={(e) => setFormData({ ...formData, route_id: e.target.value })}
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 bg-slate-50"
                >
                  <option value="">Select Route</option>
                  {routes.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
                </select>
              </div>
              <Button type="submit" className="w-full rounded-full" data-testid="save-student-button">
                {editingStudent ? 'Update' : 'Create'} Student
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {students.map((student) => {
          const bus = buses.find(b => b.id === student.bus_id);
          return (
            <Card key={student.id} className="border border-slate-100 rounded-xl hover:shadow-md transition-all" data-testid={`student-card-${student.id}`}>
              <CardHeader className="flex flex-row items-center justify-between pb-3">
                <div className="flex items-center space-x-3">
                  <div className="bg-secondary/10 p-2 rounded-lg">
                    <User className="w-5 h-5 text-secondary" strokeWidth={1.5} />
                  </div>
                  <CardTitle className="text-lg font-heading">{student.name}</CardTitle>
                </div>
                <div className="flex space-x-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setEditingStudent(student);
                      setFormData({
                        student_id: student.student_id,
                        name: student.name,
                        class_name: student.class_name,
                        section: student.section,
                        bus_id: student.bus_id || "",
                        route_id: student.route_id || ""
                      });
                      setOpen(true);
                    }}
                    data-testid={`edit-student-${student.id}`}
                  >
                    <Edit className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDelete(student.id)}
                    data-testid={`delete-student-${student.id}`}
                  >
                    <Trash2 className="w-4 h-4 text-destructive" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Student ID:</span>
                  <span className="font-medium">{student.student_id}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Class:</span>
                  <span className="font-medium">{student.class_name} - {student.section}</span>
                </div>
                {bus && (
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Bus:</span>
                    <span className="font-medium">{bus.bus_number}</span>
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
import { useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import axios from "axios";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { LogOut, CheckCircle, XCircle } from "lucide-react";
import { toast } from "sonner";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function AttenderDashboard() {
  const navigate = useNavigate();
  const [students, setStudents] = useState([]);
  const [activeTrip, setActiveTrip] = useState(null);
  const user = JSON.parse(localStorage.getItem('user') || '{}');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const token = localStorage.getItem('token');
      const headers = { Authorization: `Bearer ${token}` };

      const [studentsRes, tripsRes] = await Promise.all([
        axios.get(`${API}/students`, { headers }),
        axios.get(`${API}/trips?status=in_progress`, { headers })
      ]);

      const myBusStudents = studentsRes.data.filter(s => s.bus_id === user.assigned_bus);
      setStudents(myBusStudents);
      
      const myTrip = tripsRes.data.find(t => t.bus_id === user.assigned_bus);
      setActiveTrip(myTrip);
    } catch (error) {
      toast.error("Failed to fetch data");
    }
  };

  const markAttendance = async (studentId, status) => {
    if (!activeTrip) {
      toast.error("No active trip. Please start a trip first.");
      return;
    }

    try {
      const token = localStorage.getItem('token');
      await axios.post(`${API}/attendance`, {
        trip_id: activeTrip.id,
        student_id: studentId,
        status: status,
        marked_by: user.id
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      toast.success(`Marked as ${status}`);
      fetchData();
    } catch (error) {
      toast.error("Failed to mark attendance");
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-background" data-testid="attender-dashboard">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-2xl font-heading font-bold text-slate-900">Attender Panel</h1>
              <p className="text-sm text-muted-foreground">Mark student attendance</p>
            </div>
            <Button
              onClick={handleLogout}
              variant="outline"
              size="sm"
              data-testid="attender-logout-button"
            >
              <LogOut className="w-4 h-4 mr-2" />
              Logout
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {!activeTrip && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-6 mb-6">
            <p className="text-amber-800">No active trip. Contact driver to start the trip.</p>
          </div>
        )}

        <Card className="rounded-xl border border-slate-100">
          <CardHeader>
            <CardTitle className="font-heading">Student List</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {students.length === 0 && (
                <p className="text-center text-muted-foreground py-8">No students assigned</p>
              )}
              {students.map((student) => (
                <div
                  key={student.id}
                  className="flex items-center justify-between p-4 rounded-lg border border-slate-100 hover:bg-slate-50"
                  data-testid={`student-item-${student.id}`}
                >
                  <div>
                    <p className="font-medium">{student.name}</p>
                    <p className="text-sm text-muted-foreground">{student.class_name} - {student.section}</p>
                  </div>
                  <div className="flex space-x-2">
                    <Button
                      size="sm"
                      onClick={() => markAttendance(student.id, 'BOARDED')}
                      className="bg-success hover:bg-success/90"
                      data-testid={`mark-boarded-${student.id}`}
                    >
                      <CheckCircle className="w-4 h-4 mr-1" />
                      Board
                    </Button>
                    <Button
                      size="sm"
                      onClick={() => markAttendance(student.id, 'ABSENT')}
                      className="bg-destructive hover:bg-destructive/90"
                      data-testid={`mark-absent-${student.id}`}
                    >
                      <XCircle className="w-4 h-4 mr-1" />
                      Absent
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
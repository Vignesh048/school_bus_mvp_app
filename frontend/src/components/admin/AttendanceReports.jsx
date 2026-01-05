import { useEffect, useState } from "react";
import axios from "axios";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CheckCircle, XCircle, AlertCircle, Clock } from "lucide-react";
import { toast } from "sonner";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function AttendanceReports() {
  const [attendance, setAttendance] = useState([]);
  const [students, setStudents] = useState([]);
  const [trips, setTrips] = useState([]);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const token = localStorage.getItem('token');
      const headers = { Authorization: `Bearer ${token}` };

      const [attendanceRes, studentsRes, tripsRes] = await Promise.all([
        axios.get(`${API}/attendance`, { headers }),
        axios.get(`${API}/students`, { headers }),
        axios.get(`${API}/trips`, { headers })
      ]);

      setAttendance(attendanceRes.data);
      setStudents(studentsRes.data);
      setTrips(tripsRes.data);
    } catch (error) {
      toast.error("Failed to fetch attendance data");
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'BOARDED':
        return <CheckCircle className="w-4 h-4 text-success" />;
      case 'ABSENT':
        return <XCircle className="w-4 h-4 text-destructive" />;
      case 'DROPPED':
        return <CheckCircle className="w-4 h-4 text-secondary" />;
      default:
        return <Clock className="w-4 h-4 text-muted-foreground" />;
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'BOARDED':
        return 'bg-green-100 text-green-800';
      case 'ABSENT':
        return 'bg-red-100 text-red-800';
      case 'DROPPED':
        return 'bg-blue-100 text-blue-800';
      default:
        return 'bg-slate-100 text-slate-800';
    }
  };

  return (
    <div className="space-y-6" data-testid="attendance-reports">
      <div>
        <h1 className="text-3xl font-heading font-bold text-slate-900">Attendance Reports</h1>
        <p className="text-muted-foreground mt-1">View and manage student attendance records</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="rounded-xl border border-slate-100">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Records</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-heading font-bold">{attendance.length}</div>
          </CardContent>
        </Card>
        <Card className="rounded-xl border border-slate-100">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">Boarded</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-heading font-bold text-success">
              {attendance.filter(a => a.status === 'BOARDED').length}
            </div>
          </CardContent>
        </Card>
        <Card className="rounded-xl border border-slate-100">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">Absent</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-heading font-bold text-destructive">
              {attendance.filter(a => a.status === 'ABSENT').length}
            </div>
          </CardContent>
        </Card>
        <Card className="rounded-xl border border-slate-100">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">Dropped</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-heading font-bold text-secondary">
              {attendance.filter(a => a.status === 'DROPPED').length}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="rounded-xl border border-slate-100">
        <CardHeader>
          <CardTitle className="font-heading">Attendance Records</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-200">
                  <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Student</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Status</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Time</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Trip ID</th>
                </tr>
              </thead>
              <tbody>
                {attendance.length === 0 && (
                  <tr>
                    <td colSpan={4} className="text-center py-8 text-muted-foreground">
                      No attendance records yet
                    </td>
                  </tr>
                )}
                {attendance.map((record) => {
                  const student = students.find(s => s.id === record.student_id);
                  return (
                    <tr key={record.id} className="border-b border-slate-100 hover:bg-slate-50" data-testid={`attendance-record-${record.id}`}>
                      <td className="py-3 px-4">
                        <div>
                          <p className="font-medium text-sm">{student?.name || 'Unknown'}</p>
                          <p className="text-xs text-muted-foreground">{student?.student_id}</p>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <span className={`inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(record.status)}`}>
                          {getStatusIcon(record.status)}
                          <span>{record.status}</span>
                        </span>
                      </td>
                      <td className="py-3 px-4 text-sm text-muted-foreground">
                        {new Date(record.timestamp).toLocaleString()}
                      </td>
                      <td className="py-3 px-4">
                        <span className="text-xs font-mono text-muted-foreground">{record.trip_id.slice(0, 8)}</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
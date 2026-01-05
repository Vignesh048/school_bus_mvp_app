import { useEffect, useState } from "react";
import axios from "axios";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Bus, Users, Route as RouteIcon, TrendingUp } from "lucide-react";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function Overview() {
  const [stats, setStats] = useState({
    buses: 0,
    students: 0,
    routes: 0,
    activeTrips: 0
  });

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const token = localStorage.getItem('token');
      const headers = { Authorization: `Bearer ${token}` };

      const [busesRes, studentsRes, routesRes, tripsRes] = await Promise.all([
        axios.get(`${API}/buses`, { headers }),
        axios.get(`${API}/students`, { headers }),
        axios.get(`${API}/routes`, { headers }),
        axios.get(`${API}/trips?status=in_progress`, { headers })
      ]);

      setStats({
        buses: busesRes.data.length,
        students: studentsRes.data.length,
        routes: routesRes.data.length,
        activeTrips: tripsRes.data.length
      });
    } catch (error) {
      console.error('Failed to fetch stats:', error);
    }
  };

  const statCards = [
    { title: "Total Buses", value: stats.buses, icon: Bus, color: "text-primary" },
    { title: "Total Students", value: stats.students, icon: Users, color: "text-secondary" },
    { title: "Total Routes", value: stats.routes, icon: RouteIcon, color: "text-accent" },
    { title: "Active Trips", value: stats.activeTrips, icon: TrendingUp, color: "text-success" },
  ];

  return (
    <div className="space-y-8" data-testid="admin-overview">
      <div>
        <h1 className="text-3xl font-heading font-bold text-slate-900 mb-2">Welcome Back!</h1>
        <p className="text-muted-foreground">Here's what's happening with your school buses today.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {statCards.map((stat, index) => (
          <Card 
            key={index} 
            className="border border-slate-100 hover:shadow-md transition-all duration-300 rounded-xl"
            data-testid={`stat-card-${stat.title.toLowerCase().replace(' ', '-')}`}
          >
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {stat.title}
              </CardTitle>
              <stat.icon className={`w-5 h-5 ${stat.color}`} strokeWidth={1.5} />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-heading font-bold">{stat.value}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <Card className="rounded-xl border border-slate-100">
          <CardHeader>
            <CardTitle className="text-lg font-heading">Recent Activity</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center space-x-3">
                <div className="h-2 w-2 bg-success rounded-full"></div>
                <p className="text-sm text-slate-700">All buses are operating normally</p>
              </div>
              <div className="flex items-center space-x-3">
                <div className="h-2 w-2 bg-primary rounded-full"></div>
                <p className="text-sm text-slate-700">{stats.activeTrips} trips currently in progress</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-xl border border-slate-100">
          <CardHeader>
            <CardTitle className="text-lg font-heading">Quick Actions</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <button className="w-full text-left px-4 py-2 rounded-lg hover:bg-slate-50 text-sm font-medium text-slate-700">
                Add New Bus
              </button>
              <button className="w-full text-left px-4 py-2 rounded-lg hover:bg-slate-50 text-sm font-medium text-slate-700">
                Create Route
              </button>
              <button className="w-full text-left px-4 py-2 rounded-lg hover:bg-slate-50 text-sm font-medium text-slate-700">
                Add Student
              </button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
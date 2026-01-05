import { Routes, Route, Link, useNavigate } from "react-router-dom";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { 
  Bus, 
  Users, 
  Route as RouteIcon, 
  MapPin, 
  ClipboardList, 
  BarChart3, 
  LogOut,
  Menu,
  X
} from "lucide-react";
import Overview from "@/components/admin/Overview";
import BusManagement from "@/components/admin/BusManagement";
import RouteManagement from "@/components/admin/RouteManagement";
import StudentManagement from "@/components/admin/StudentManagement";
import UserManagement from "@/components/admin/UserManagement";
import LiveTracking from "@/components/admin/LiveTracking";
import AttendanceReports from "@/components/admin/AttendanceReports";

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const user = JSON.parse(localStorage.getItem('user') || '{}');

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/');
  };

  const menuItems = [
    { path: "/admin", icon: BarChart3, label: "Overview" },
    { path: "/admin/buses", icon: Bus, label: "Buses" },
    { path: "/admin/routes", icon: RouteIcon, label: "Routes" },
    { path: "/admin/students", icon: Users, label: "Students" },
    { path: "/admin/users", icon: Users, label: "Users" },
    { path: "/admin/tracking", icon: MapPin, label: "Live Tracking" },
    { path: "/admin/reports", icon: ClipboardList, label: "Attendance" },
  ];

  return (
    <div className="flex h-screen bg-background">
      {/* Sidebar */}
      <aside className={`fixed md:static inset-y-0 left-0 z-50 w-64 bg-white border-r border-slate-200 transform transition-transform duration-300 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}`}>
        <div className="flex flex-col h-full">
          {/* Header */}
          <div className="p-6 border-b border-slate-200">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="bg-primary/10 p-2 rounded-lg">
                  <Bus className="w-6 h-6 text-primary" strokeWidth={1.5} />
                </div>
                <div>
                  <h1 className="text-lg font-heading font-bold">BusTracker</h1>
                  <p className="text-xs text-muted-foreground">Admin Panel</p>
                </div>
              </div>
              <button onClick={() => setSidebarOpen(false)} className="md:hidden">
                <X className="w-6 h-6" />
              </button>
            </div>
          </div>

          {/* Navigation */}
          <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
            {menuItems.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setSidebarOpen(false)}
                className="flex items-center space-x-3 px-4 py-3 rounded-lg hover:bg-slate-50 text-slate-700 hover:text-primary font-medium"
                data-testid={`nav-${item.label.toLowerCase().replace(' ', '-')}`}
              >
                <item.icon className="w-5 h-5" strokeWidth={1.5} />
                <span>{item.label}</span>
              </Link>
            ))}
          </nav>

          {/* User Info & Logout */}
          <div className="p-4 border-t border-slate-200">
            <div className="mb-3 p-3 bg-slate-50 rounded-lg">
              <p className="text-sm font-medium text-slate-900">{user.name}</p>
              <p className="text-xs text-muted-foreground">{user.email}</p>
            </div>
            <Button
              onClick={handleLogout}
              variant="outline"
              className="w-full justify-start"
              data-testid="logout-button"
            >
              <LogOut className="w-4 h-4 mr-2" />
              Logout
            </Button>
          </div>
        </div>
      </aside>

      {/* Overlay */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/20 z-40 md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Main Content */}
      <main className="flex-1 overflow-auto">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-6 py-4">
          <div className="flex items-center justify-between">
            <button
              onClick={() => setSidebarOpen(true)}
              className="md:hidden"
              data-testid="menu-button"
            >
              <Menu className="w-6 h-6" />
            </button>
            <div className="md:block hidden">
              <h2 className="text-2xl font-heading font-bold text-slate-900">Dashboard</h2>
            </div>
            <div className="flex items-center space-x-2">
              <div className="h-2 w-2 bg-green-500 rounded-full animate-pulse"></div>
              <span className="text-sm text-muted-foreground">Live</span>
            </div>
          </div>
        </header>

        {/* Content Area */}
        <div className="p-6">
          <Routes>
            <Route path="/" element={<Overview />} />
            <Route path="/buses" element={<BusManagement />} />
            <Route path="/routes" element={<RouteManagement />} />
            <Route path="/students" element={<StudentManagement />} />
            <Route path="/users" element={<UserManagement />} />
            <Route path="/tracking" element={<LiveTracking />} />
            <Route path="/reports" element={<AttendanceReports />} />
          </Routes>
        </div>
      </main>
    </div>
  );
}
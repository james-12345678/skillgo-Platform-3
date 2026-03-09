import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Users,
  MessageSquare,
  BookOpen,
  Settings,
  Plus,
  Trash2,
  Pencil,
  Loader2,
  Database,
  LogOut,
} from "lucide-react";
import { toast } from "sonner";

interface WaitingUser {
  id: number;
  email: string;
  name: string;
  date: string;
}

interface UserFeedback {
  id: number;
  user: string;
  text: string;
  rating: number;
}

interface Course {
  id: string;
  name: string;
  description: string;
  level: string;
}

const AdminDashboard = () => {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [waitingList, setWaitingList] = useState<WaitingUser[]>([]);
  const [feedback, setFeedback] = useState<UserFeedback[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [enums, setEnums] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // Form states for adding/editing courses
  const [newCourse, setNewCourse] = useState({ name: "", description: "", level: "" });
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    try {
      // Local API calls
      const wlRes = await apiFetch("api/waiting-list");
      const fbRes = await apiFetch("api/feedback");

      // External API calls (proxied)
      const coursesRes = await apiFetch("api/external/courses/get-courses");
      const enumsRes = await apiFetch("api/external/enums/all-enums");

      if (wlRes.ok) setWaitingList(await wlRes.json());
      if (fbRes.ok) setFeedback(await fbRes.json());
      if (coursesRes.ok) setCourses(await coursesRes.json());
      if (enumsRes.ok) setEnums(await enumsRes.json());
    } catch (error) {
      console.error("Failed to fetch admin data:", error);
      toast.error("Failed to load some dashboard data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleCreateCourse = async () => {
    try {
      const res = await apiFetch("api/external/courses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newCourse),
      });
      if (res.ok) {
        toast.success("Course created successfully");
        setNewCourse({ name: "", description: "", level: "" });
        setIsDialogOpen(false);
        fetchData();
      } else {
        toast.error("Failed to create course");
      }
    } catch (error) {
      toast.error("Network error creating course");
    }
  };

  const handleUpdateCourse = async () => {
    if (!editingCourse) return;
    try {
      const res = await apiFetch(`api/external/courses/${editingCourse.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editingCourse),
      });
      if (res.ok) {
        toast.success("Course updated successfully");
        setEditingCourse(null);
        fetchData();
      } else {
        toast.error("Failed to update course");
      }
    } catch (error) {
      toast.error("Network error updating course");
    }
  };

  const handleDeleteCourse = async (id: string) => {
    if (!confirm("Are you sure you want to delete this course?")) return;
    try {
      const res = await apiFetch(`api/external/courses/${id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        toast.success("Course deleted successfully");
        fetchData();
      } else {
        toast.error("Failed to delete course");
      }
    } catch (error) {
      toast.error("Network error deleting course");
    }
  };

  const handleLogout = () => {
    logout();
    navigate("/admin/login");
    toast.success("Logged out successfully");
  };

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader2 className="h-10 w-10 animate-spin text-logo-blue" />
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-8 max-w-7xl mx-auto space-y-8">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold tracking-tight">Admin Dashboard</h1>
        <div className="flex gap-4 items-center">
          <Button onClick={fetchData} variant="outline" size="sm">
            Refresh Data
          </Button>
          <Button onClick={handleLogout} variant="ghost" size="sm" className="text-red-600 hover:text-red-700 hover:bg-red-50">
            <LogOut className="h-4 w-4 mr-2" />
            Logout
          </Button>
        </div>
      </div>

      <Tabs defaultValue="waiting-list" className="w-full">
        <TabsList className="grid grid-cols-4 mb-8">
          <TabsTrigger value="waiting-list" className="flex items-center gap-2">
            <Users className="h-4 w-4" />
            Waiting List
          </TabsTrigger>
          <TabsTrigger value="feedback" className="flex items-center gap-2">
            <MessageSquare className="h-4 w-4" />
            Feedback
          </TabsTrigger>
          <TabsTrigger value="courses" className="flex items-center gap-2">
            <BookOpen className="h-4 w-4" />
            Courses
          </TabsTrigger>
          <TabsTrigger value="enums" className="flex items-center gap-2">
            <Database className="h-4 w-4" />
            General Data
          </TabsTrigger>
        </TabsList>

        <TabsContent value="waiting-list">
          <Card>
            <CardHeader>
              <CardTitle>Waiting List</CardTitle>
              <CardDescription>Users who have registered interest in the platform.</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Date Joined</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {waitingList.filter(Boolean).map((user, index) => (
                    <TableRow key={user.id || `user-${index}`}>
                      <TableCell className="font-medium">{user.name}</TableCell>
                      <TableCell>{user.email}</TableCell>
                      <TableCell>{user.date}</TableCell>
                    </TableRow>
                  ))}
                  {waitingList.length === 0 && (
                    <TableRow key="no-waiting-list">
                      <TableCell colSpan={3} className="text-center py-4 text-muted-foreground">No users in the waiting list.</TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="feedback">
          <Card>
            <CardHeader>
              <CardTitle>User Feedback</CardTitle>
              <CardDescription>Testimonials and feedback submitted by users.</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>User</TableHead>
                    <TableHead>Rating</TableHead>
                    <TableHead>Feedback</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {feedback.filter(Boolean).map((fb, index) => (
                    <TableRow key={fb.id || `fb-${index}`}>
                      <TableCell className="font-medium">{fb.user}</TableCell>
                      <TableCell>
                        <div className="flex text-yellow-500">
                          {Array.from({ length: fb.rating || 0 }).map((_, i) => (
                            <span key={`star-${index}-${i}`}>★</span>
                          ))}
                        </div>
                      </TableCell>
                      <TableCell className="max-w-md truncate">{fb.text}</TableCell>
                    </TableRow>
                  ))}
                  {feedback.length === 0 && (
                    <TableRow key="no-feedback">
                      <TableCell colSpan={3} className="text-center py-4 text-muted-foreground">No feedback yet.</TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="courses">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Course Management</CardTitle>
                <CardDescription>Add, edit or remove courses from the platform.</CardDescription>
              </div>
              <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                <DialogTrigger asChild>
                  <Button size="sm" className="bg-logo-blue hover:bg-logo-blue/90">
                    <Plus className="h-4 w-4 mr-2" />
                    New Course
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Add New Course</DialogTitle>
                  </DialogHeader>
                  <div className="grid gap-4 py-4">
                    <div className="grid gap-2">
                      <Label htmlFor="name">Course Name</Label>
                      <Input
                        id="name"
                        value={newCourse.name}
                        onChange={(e) => setNewCourse({ ...newCourse, name: e.target.value })}
                      />
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor="desc">Description</Label>
                      <Input
                        id="desc"
                        value={newCourse.description}
                        onChange={(e) => setNewCourse({ ...newCourse, description: e.target.value })}
                      />
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor="level">Level</Label>
                      <Input
                        id="level"
                        value={newCourse.level}
                        onChange={(e) => setNewCourse({ ...newCourse, level: e.target.value })}
                      />
                    </div>
                  </div>
                  <DialogFooter>
                    <Button onClick={handleCreateCourse}>Create Course</Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Level</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {courses.filter(Boolean).map((course, index) => (
                    <TableRow key={course.id || `course-${index}`}>
                      <TableCell className="font-medium">
                        {editingCourse && editingCourse.id === course.id ? (
                          <Input
                            value={editingCourse.name}
                            onChange={(e) => setEditingCourse({ ...editingCourse, name: e.target.value })}
                          />
                        ) : course.name}
                      </TableCell>
                      <TableCell>
                        {editingCourse && editingCourse.id === course.id ? (
                          <Input
                            value={editingCourse.level}
                            onChange={(e) => setEditingCourse({ ...editingCourse, level: e.target.value })}
                          />
                        ) : course.level}
                      </TableCell>
                      <TableCell className="max-w-xs truncate">
                        {editingCourse && editingCourse.id === course.id ? (
                          <Input
                            value={editingCourse.description}
                            onChange={(e) => setEditingCourse({ ...editingCourse, description: e.target.value })}
                          />
                        ) : course.description}
                      </TableCell>
                      <TableCell className="text-right space-x-2">
                        {editingCourse && editingCourse.id === course.id ? (
                          <>
                            <Button size="icon" variant="ghost" onClick={handleUpdateCourse}>
                              <CheckCircle className="h-4 w-4 text-green-600" />
                            </Button>
                            <Button size="icon" variant="ghost" onClick={() => setEditingCourse(null)}>
                              <X className="h-4 w-4 text-red-600" />
                            </Button>
                          </>
                        ) : (
                          <>
                            <Button size="icon" variant="ghost" onClick={() => setEditingCourse(course)}>
                              <Pencil className="h-4 w-4 text-logo-blue" />
                            </Button>
                            <Button size="icon" variant="ghost" onClick={() => handleDeleteCourse(course.id)}>
                              <Trash2 className="h-4 w-4 text-red-600" />
                            </Button>
                          </>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                  {courses.length === 0 && (
                    <TableRow key="no-courses">
                      <TableCell colSpan={4} className="text-center py-4 text-muted-foreground">No courses found.</TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="enums">
          <Card>
            <CardHeader>
              <CardTitle>System Enumerations</CardTitle>
              <CardDescription>System-wide constants and definitions.</CardDescription>
            </CardHeader>
            <CardContent>
              {enums ? (
                <div className="bg-muted p-4 rounded-lg overflow-auto max-h-[400px]">
                  <pre className="text-xs">{JSON.stringify(enums, null, 2)}</pre>
                </div>
              ) : (
                <p className="text-muted-foreground">No enumeration data available.</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

// Helper components for the edit mode
const CheckCircle = ({ className }: { className?: string }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="24"
    height="24"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
    <polyline points="22 4 12 14.01 9 11.01" />
  </svg>
);

const X = ({ className }: { className?: string }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="24"
    height="24"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    <path d="M18 6 6 18" />
    <path d="m6 6 12 12" />
  </svg>
);

export default AdminDashboard;

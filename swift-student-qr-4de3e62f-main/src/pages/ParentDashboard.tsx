import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import QRCode from "react-qr-code";
import { 
  Bell, 
  User, 
  LogOut, 
  ChevronDown,
  GraduationCap,
  BookOpen,
  Calendar,
  FileText,
  PlayCircle,
  BarChart3,
  School
} from "lucide-react";

interface Parent {
  id: string;
  name: string;
}

interface Student {
  id: string;
  name: string;
  grade: string;
  qr_code: string;
}

interface Notification {
  id: string;
  type: string;
  message: string;
  is_read: boolean;
  created_at: string;
}

interface Attendance {
  id: string;
  scanned_at: string;
}

interface Grade {
  id: string;
  exam_name: string;
  student_score: number;
  max_score: number;
  sent_at: string;
}

const ParentDashboard = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  
  const [parent, setParent] = useState<Parent | null>(null);
  const [student, setStudent] = useState<Student | null>(null);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [attendance, setAttendance] = useState<Attendance[]>([]);
  const [grades, setGrades] = useState<Grade[]>([]);
  const [loading, setLoading] = useState(true);
  const [showQR, setShowQR] = useState(false);

  useEffect(() => {
    loadData();
    
    const notificationsChannel = supabase
      .channel('notifications-changes')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `parent_id=eq.${id}`
        },
        () => {
          loadNotifications();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(notificationsChannel);
    };
  }, [id]);

  const loadData = async () => {
    try {
      const { data: parentData } = await supabase
        .from("parents")
        .select("*")
        .eq("id", id)
        .single();

      if (parentData) {
        setParent(parentData);
      }

      const { data: studentData } = await supabase
        .from("students")
        .select("*")
        .eq("parent_id", id)
        .single();

      if (studentData) {
        setStudent(studentData);
        loadAttendance(studentData.id);
        loadGrades(studentData.id);
      }

      await loadNotifications();
    } catch (error) {
      console.error("Error loading data:", error);
      toast({
        title: "خطأ",
        description: "حدث خطأ أثناء تحميل البيانات",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const loadNotifications = async () => {
    const { data } = await supabase
      .from("notifications")
      .select("*")
      .eq("parent_id", id)
      .order("created_at", { ascending: false });

    if (data) {
      setNotifications(data);
    }
  };

  const loadAttendance = async (studentId: string) => {
    const { data } = await supabase
      .from("attendance")
      .select("*")
      .eq("student_id", studentId)
      .order("scanned_at", { ascending: false });

    if (data) {
      setAttendance(data);
    }
  };

  const loadGrades = async (studentId: string) => {
    const { data } = await supabase
      .from("grades")
      .select("*")
      .eq("student_id", studentId)
      .order("sent_at", { ascending: false });

    if (data) {
      setGrades(data);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('parentId');
    navigate("/");
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-primary via-primary to-accent">
        <div className="container mx-auto px-4 py-12 text-center">
          <p className="text-white">جاري التحميل...</p>
        </div>
      </div>
    );
  }

  const currentMonth = new Date().toLocaleDateString('ar-EG', { month: 'long', calendar: 'gregory' });
  const monthlyAttendance = attendance.filter(a => 
    new Date(a.scanned_at).getMonth() === new Date().getMonth()
  ).length;

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-secondary/20 to-background">
      {/* Header Section */}
      <div className="bg-gradient-to-br from-primary via-primary to-accent text-primary-foreground px-4 py-6 rounded-b-[2rem] shadow-lg">
        <div className="flex items-center justify-between mb-6">
          <Button variant="ghost" size="icon" className="text-primary-foreground hover:bg-primary-foreground/10" onClick={handleLogout}>
            <LogOut className="h-5 w-5" />
          </Button>
          <div className="flex gap-2">
            <Button variant="ghost" size="icon" className="text-primary-foreground hover:bg-primary-foreground/10 relative">
              <Bell className="h-5 w-5" />
              {notifications.filter(n => !n.is_read).length > 0 && (
                <span className="absolute top-1 right-1 w-2 h-2 bg-destructive rounded-full"></span>
              )}
            </Button>
            <Button variant="ghost" size="icon" className="text-primary-foreground hover:bg-primary-foreground/10">
              <User className="h-5 w-5" />
            </Button>
          </div>
        </div>

        <div className="text-center mb-4">
          <p className="text-primary-foreground/80 text-sm mb-1">أهلاً وسهلاً بك</p>
          <h1 className="text-2xl font-bold flex items-center justify-center gap-2">
            {student?.name}
            <ChevronDown className="h-5 w-5" />
          </h1>
          <p className="text-primary-foreground/70 text-sm mt-1">{student?.grade}</p>
        </div>

        <Card className="bg-primary-foreground/10 backdrop-blur-sm border-primary-foreground/20 text-primary-foreground">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <School className="h-5 w-5 text-accent" />
                <span className="font-medium">مركز التعلم : نويل</span>
              </div>
            </div>
            <div className="mt-3 flex items-center gap-2 text-sm">
              <GraduationCap className="h-4 w-4 text-accent-foreground" />
              <span>الصف: {student?.grade}</span>
            </div>
          </CardContent>
        </Card>
      </div>

      <main className="container mx-auto px-4 py-6 max-w-2xl">
        {/* Monthly Stats */}
        <Card className="mb-6 shadow-lg border-2 border-primary/20">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="bg-primary/10 p-3 rounded-xl">
                <BarChart3 className="h-6 w-6 text-primary" />
              </div>
              <div className="flex-1">
                <h3 className="font-bold text-lg">الإحصائيات في الشهر</h3>
                <p className="text-muted-foreground text-sm">حضور {currentMonth}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Action Buttons Grid */}
        <div className="grid grid-cols-2 gap-4 mb-6">
          <Card 
            className="shadow-md hover:shadow-lg transition-shadow cursor-pointer bg-secondary/50"
            onClick={() => navigate(`/parent/${id}/grades`)}
          >
            <CardContent className="p-4 text-center">
              <div className="bg-primary/20 w-12 h-12 rounded-xl flex items-center justify-center mx-auto mb-2">
                <GraduationCap className="h-6 w-6 text-primary" />
              </div>
              <p className="text-sm font-medium">درجاتي</p>
              <p className="text-xs text-muted-foreground">{grades.length} درجة</p>
            </CardContent>
          </Card>

          <Card 
            className="shadow-md hover:shadow-lg transition-shadow cursor-pointer bg-secondary/50"
            onClick={() => navigate(`/parent/${id}/attendance`)}
          >
            <CardContent className="p-4 text-center">
              <div className="bg-accent/20 w-12 h-12 rounded-xl flex items-center justify-center mx-auto mb-2">
                <Calendar className="h-6 w-6 text-accent" />
              </div>
              <p className="text-sm font-medium">الحضور</p>
            </CardContent>
          </Card>
        </div>

        {/* Student Content Section */}
        <Card className="mb-6 shadow-lg bg-secondary/30">
          <CardContent className="p-5">
            <div className="flex items-center gap-3 mb-4">
              <div className="bg-primary p-3 rounded-xl">
                <BookOpen className="h-6 w-6 text-primary-foreground" />
              </div>
              <h2 className="text-xl font-bold">محتوى الطالب</h2>
            </div>

            <div className="grid grid-cols-3 gap-4">
              <Card 
                className="shadow-md hover:shadow-lg transition-shadow cursor-pointer"
                onClick={() => navigate(`/parent/${id}/questions`)}
              >
                <CardContent className="p-4 text-center">
                  <div className="bg-accent/20 w-12 h-12 rounded-xl flex items-center justify-center mx-auto mb-2">
                    <FileText className="h-6 w-6 text-accent" />
                  </div>
                  <p className="text-sm font-medium">سالتي</p>
                </CardContent>
              </Card>

              <Card 
                className="shadow-md hover:shadow-lg transition-shadow cursor-pointer"
                onClick={() => navigate(`/parent/${id}/exams`)}
              >
                <CardContent className="p-4 text-center">
                  <div className="bg-primary/20 w-12 h-12 rounded-xl flex items-center justify-center mx-auto mb-2">
                    <FileText className="h-6 w-6 text-primary" />
                  </div>
                  <p className="text-sm font-medium">الامتحانات</p>
                </CardContent>
              </Card>

              <Card 
                className="shadow-md hover:shadow-lg transition-shadow cursor-pointer"
                onClick={() => navigate(`/parent/${id}/content`)}
              >
                <CardContent className="p-4 text-center">
                  <div className="bg-destructive/20 w-12 h-12 rounded-xl flex items-center justify-center mx-auto mb-2">
                    <PlayCircle className="h-6 w-6 text-destructive" />
                  </div>
                  <p className="text-sm font-medium">المحتوى التعليمي</p>
                </CardContent>
              </Card>
            </div>
          </CardContent>
        </Card>

        {/* QR Code Button */}
        <div className="flex justify-center">
          <Button 
            onClick={() => setShowQR(!showQR)}
            size="lg"
            className="shadow-xl rounded-2xl px-8"
          >
            <div className="bg-primary-foreground/20 p-2 rounded-lg">
              <div className="w-6 h-6 grid grid-cols-2 gap-0.5">
                <div className="bg-primary-foreground rounded-sm"></div>
                <div className="bg-primary-foreground rounded-sm"></div>
                <div className="bg-primary-foreground rounded-sm"></div>
                <div className="bg-primary-foreground rounded-sm"></div>
              </div>
            </div>
          </Button>
        </div>

        {/* QR Code Modal */}
        {showQR && (
          <Card className="mt-6 shadow-2xl">
            <CardContent className="p-6">
              <h3 className="text-xl font-bold text-center mb-4">رمز QR الخاص بالطالب</h3>
              <div className="flex justify-center p-6 bg-white rounded-lg mb-4">
                <QRCode value={student?.qr_code || ""} size={200} />
              </div>
              <div className="text-center space-y-2 mb-4">
                <p className="font-semibold text-lg">{student?.name}</p>
                <p className="text-muted-foreground">{student?.grade}</p>
              </div>
              <Button 
                variant="outline" 
                className="w-full"
                onClick={() => setShowQR(false)}
              >
                إغلاق
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Stats Cards */}
        {!showQR && (
          <div className="grid grid-cols-2 gap-4 mt-6">
            <Card className="shadow-md">
              <CardContent className="p-4">
                <p className="text-sm text-muted-foreground mb-1">أيام الحضور</p>
                <p className="text-2xl font-bold text-primary">{monthlyAttendance}</p>
              </CardContent>
            </Card>
            
            <Card className="shadow-md">
              <CardContent className="p-4">
                <p className="text-sm text-muted-foreground mb-1">الدرجات</p>
                <p className="text-2xl font-bold text-accent">{grades.length}</p>
              </CardContent>
            </Card>
          </div>
        )}
      </main>
    </div>
  );
};

export default ParentDashboard;
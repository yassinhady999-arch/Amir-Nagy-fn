import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Header } from "@/components/Header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { Shield, Send, UserPlus, LogOut, CalendarIcon, FileText, PlayCircle, Plus, MessageSquare, Menu, BarChart3, TrendingUp, TrendingDown, Check, ChevronsUpDown } from "lucide-react";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";

const ADMIN_CODE = "12345qwert";

interface Student {
  id: string;
  name: string;
  grade: string;
  parent_id: string;
  parents: {
    name: string;
  };
}

interface Attendance {
  id: string;
  scanned_at: string;
  students: {
    name: string;
    grade: string;
  };
}

interface StudentQuestion {
  id: string;
  student_id: string;
  question: string;
  answer: string | null;
  is_answered: boolean;
  created_at: string;
  answered_at: string | null;
  students: {
    name: string;
    grade: string;
  };
}

const Admin = () => {
  const [authenticated, setAuthenticated] = useState(false);
  const [code, setCode] = useState("");
  const [students, setStudents] = useState<Student[]>([]);
  const [recentAttendance, setRecentAttendance] = useState<Attendance[]>([]);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState("grades");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { toast } = useToast();
  const navigate = useNavigate();

  const [gradeForm, setGradeForm] = useState({
    studentId: "",
    examName: "",
    maxScore: "",
    studentScore: ""
  });

  const [studentSearchOpen, setStudentSearchOpen] = useState(false);
  const [attendanceSearchOpen, setAttendanceSearchOpen] = useState(false);

  const [manualAttendance, setManualAttendance] = useState({
    studentId: ""
  });

  const [examForm, setExamForm] = useState({
    title: "",
    grade: "",
    questions: [{ question: "", options: ["", "", "", ""], correct_answer: "" }]
  });

  const [contentForm, setContentForm] = useState({
    title: "",
    description: "",
    content_type: "video",
    content_url: "",
    grade: ""
  });

  const [studentQuestions, setStudentQuestions] = useState<StudentQuestion[]>([]);
  const [answerForm, setAnswerForm] = useState<{ [key: string]: string }>({});
  const [uniqueGrades, setUniqueGrades] = useState<string[]>([]);
  
  // Reports state
  const [selectedGradeForReport, setSelectedGradeForReport] = useState("الأول الثانوي");
  const [selectedStudentForReport, setSelectedStudentForReport] = useState<string | null>(null);
  const [reportFilter, setReportFilter] = useState<"all" | "best" | "worst">("all");
  const [dateFrom, setDateFrom] = useState<Date | undefined>(undefined);
  const [dateTo, setDateTo] = useState<Date | undefined>(undefined);
  const [studentReports, setStudentReports] = useState<any[]>([]);
  const [displayedCount, setDisplayedCount] = useState(10);

  useEffect(() => {
    if (authenticated) {
      loadData();
    }
  }, [authenticated]);

  useEffect(() => {
    if (authenticated && activeTab === "reports") {
      loadStudentReports();
      setDisplayedCount(10); // Reset displayed count when filters change
    }
  }, [authenticated, activeTab, selectedGradeForReport, dateFrom, dateTo, reportFilter]);

  const loadData = async () => {
    const { data: studentsData } = await supabase
      .from("students")
      .select("*, parents(*)")
      .order("name");

    if (studentsData) {
      setStudents(studentsData);
      
      // Get unique grades from students
      const grades = [...new Set(studentsData.map(s => s.grade))].sort();
      setUniqueGrades(grades);
    }

    const { data: attendanceData } = await supabase
      .from("attendance")
      .select("*, students(*)")
      .order("scanned_at", { ascending: false })
      .limit(20);

    if (attendanceData) {
      setRecentAttendance(attendanceData);
    }

    const { data: questionsData } = await supabase
      .from("student_questions")
      .select("*, students(name, grade)")
      .order("created_at", { ascending: false });

    if (questionsData) {
      setStudentQuestions(questionsData);
    }
  };

  const loadStudentReports = async () => {
    // Get students for selected grade
    const { data: studentsData } = await supabase
      .from("students")
      .select("id, name, grade")
      .eq("grade", selectedGradeForReport)
      .order("name");

    if (!studentsData) return;

    // Calculate date range - use selected dates or all time
    const startDate = dateFrom ? dateFrom.toISOString() : new Date(0).toISOString();
    const endDate = dateTo ? new Date(dateTo.setHours(23, 59, 59, 999)).toISOString() : new Date().toISOString();

    // Get grades and attendance for each student
    const reportsPromises = studentsData.map(async (student) => {
      const { data: gradesData } = await supabase
        .from("grades")
        .select("*")
        .eq("student_id", student.id)
        .gte("sent_at", startDate)
        .lte("sent_at", endDate);

      const { data: attendanceData } = await supabase
        .from("attendance")
        .select("*")
        .eq("student_id", student.id)
        .gte("scanned_at", startDate)
        .lte("scanned_at", endDate);

      const totalGrades = gradesData?.length || 0;
      const totalScore = gradesData?.reduce((sum, g) => sum + g.student_score, 0) || 0;
      const totalMaxScore = gradesData?.reduce((sum, g) => sum + g.max_score, 0) || 0;
      const averageScore = totalMaxScore > 0 ? Math.round((totalScore / totalMaxScore) * 100) : 0;
      const attendanceCount = attendanceData?.length || 0;

      return {
        studentId: student.id,
        studentName: student.name,
        averageScore,
        totalScore,
        totalMaxScore,
        totalExams: totalGrades,
        attendanceCount,
        grades: gradesData || [],
        attendance: attendanceData || []
      };
    });

    const reports = await Promise.all(reportsPromises);

    // Filter students who have data (attendance or exams) in the selected period
    const reportsWithData = reports.filter(r => r.totalExams > 0 || r.attendanceCount > 0);

    // Apply filter
    let filteredReports = [...reportsWithData];
    if (reportFilter === "best") {
      filteredReports.sort((a, b) => b.averageScore - a.averageScore);
      filteredReports = filteredReports.slice(0, Math.ceil(filteredReports.length / 3));
    } else if (reportFilter === "worst") {
      filteredReports.sort((a, b) => a.averageScore - b.averageScore);
      filteredReports = filteredReports.slice(0, Math.ceil(filteredReports.length / 3));
    } else {
      filteredReports.sort((a, b) => b.averageScore - a.averageScore);
    }

    setStudentReports(filteredReports);
  };

  const handleAuth = (e: React.FormEvent) => {
    e.preventDefault();
    if (code === ADMIN_CODE) {
      setAuthenticated(true);
      toast({
        title: "مرحباً بك",
        description: "تم الدخول إلى لوحة الإدارة"
      });
    } else {
      toast({
        title: "خطأ",
        description: "الكود غير صحيح",
        variant: "destructive"
      });
    }
  };

  const handleSendGrade = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const student = students.find(s => s.id === gradeForm.studentId);
      if (!student) return;

      const { error: gradeError } = await supabase
        .from("grades")
        .insert({
          student_id: gradeForm.studentId,
          exam_name: gradeForm.examName,
          max_score: parseInt(gradeForm.maxScore),
          student_score: parseInt(gradeForm.studentScore)
        });

      if (gradeError) {
        toast({
          title: "خطأ",
          description: "فشل إرسال الدرجة",
          variant: "destructive"
        });
        return;
      }

      await supabase
        .from("notifications")
        .insert({
          parent_id: student.parent_id,
          student_id: student.id,
          type: "grade",
          message: `تم إضافة درجة ${gradeForm.examName} للطالب ${student.name}: ${gradeForm.studentScore}/${gradeForm.maxScore}`
        });

      toast({
        title: "تم الإرسال!",
        description: "تم إرسال الدرجة وإشعار ولي الأمر"
      });

      setGradeForm({
        studentId: "",
        examName: "",
        maxScore: "",
        studentScore: ""
      });
    } catch (error) {
      console.error("Send grade error:", error);
      toast({
        title: "خطأ",
        description: "حدث خطأ أثناء الإرسال",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleManualAttendance = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const student = students.find(s => s.id === manualAttendance.studentId);
      if (!student) return;

      const { error } = await supabase
        .from("attendance")
        .insert({
          student_id: manualAttendance.studentId,
          scanned_at: new Date().toISOString(),
          scanned_by: "admin"
        });

      if (error) {
        toast({
          title: "خطأ",
          description: "فشل تسجيل الحضور",
          variant: "destructive"
        });
        return;
      }

      await supabase
        .from("notifications")
        .insert({
          parent_id: student.parent_id,
          student_id: student.id,
          type: "attendance",
          message: `تم تسجيل حضور ${student.name} يدوياً في ${new Date().toLocaleDateString('ar-EG', { year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit', calendar: 'gregory' })}`
        });

      toast({
        title: "تم التسجيل!",
        description: "تم تسجيل الحضور بنجاح"
      });

      setManualAttendance({ studentId: "" });
      loadData();
    } catch (error) {
      console.error("Manual attendance error:", error);
      toast({
        title: "خطأ",
        description: "حدث خطأ أثناء التسجيل",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleCreateExam = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const { data: examData, error: examError } = await supabase
        .from("exams")
        .insert({
          title: examForm.title,
          grade: examForm.grade
        })
        .select()
        .single();

      if (examError || !examData) {
        toast({
          title: "خطأ",
          description: "فشل إنشاء الامتحان",
          variant: "destructive"
        });
        return;
      }

      const questions = examForm.questions.map(q => ({
        exam_id: examData.id,
        question: q.question,
        options: q.options,
        correct_answer: q.correct_answer
      }));

      const { error: questionsError } = await supabase
        .from("exam_questions")
        .insert(questions);

      if (questionsError) {
        toast({
          title: "خطأ",
          description: "فشل إضافة الأسئلة",
          variant: "destructive"
        });
        return;
      }

      const studentsInGrade = students.filter(s => s.grade === examForm.grade);
      
      for (const student of studentsInGrade) {
        await supabase
          .from("notifications")
          .insert({
            parent_id: student.parent_id,
            student_id: student.id,
            type: "exam",
            message: `امتحان جديد متاح: ${examForm.title}`
          });
      }

      toast({
        title: "تم الإنشاء!",
        description: "تم إنشاء الامتحان وإرسال الإشعارات"
      });

      setExamForm({
        title: "",
        grade: "",
        questions: [{ question: "", options: ["", "", "", ""], correct_answer: "" }]
      });
    } catch (error) {
      console.error("Create exam error:", error);
      toast({
        title: "خطأ",
        description: "حدث خطأ أثناء الإنشاء",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleCreateContent = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const { error } = await supabase
        .from("educational_content")
        .insert({
          title: contentForm.title,
          description: contentForm.description,
          content_type: contentForm.content_type,
          content_url: contentForm.content_url,
          grade: contentForm.grade
        });

      if (error) {
        toast({
          title: "خطأ",
          description: "فشل إضافة المحتوى",
          variant: "destructive"
        });
        return;
      }

      const studentsInGrade = students.filter(s => s.grade === contentForm.grade);
      
      for (const student of studentsInGrade) {
        await supabase
          .from("notifications")
          .insert({
            parent_id: student.parent_id,
            student_id: student.id,
            type: "content",
            message: `محتوى تعليمي جديد: ${contentForm.title}`
          });
      }

      toast({
        title: "تم الإضافة!",
        description: "تم إضافة المحتوى وإرسال الإشعارات"
      });

      setContentForm({
        title: "",
        description: "",
        content_type: "video",
        content_url: "",
        grade: ""
      });
    } catch (error) {
      console.error("Create content error:", error);
      toast({
        title: "خطأ",
        description: "حدث خطأ أثناء الإضافة",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const addQuestion = () => {
    setExamForm({
      ...examForm,
      questions: [...examForm.questions, { question: "", options: ["", "", "", ""], correct_answer: "" }]
    });
  };

  const updateQuestion = (index: number, field: string, value: any) => {
    const newQuestions = [...examForm.questions];
    newQuestions[index] = { ...newQuestions[index], [field]: value };
    setExamForm({ ...examForm, questions: newQuestions });
  };

  const updateOption = (qIndex: number, oIndex: number, value: string) => {
    const newQuestions = [...examForm.questions];
    newQuestions[qIndex].options[oIndex] = value;
    setExamForm({ ...examForm, questions: newQuestions });
  };

  const handleAnswerQuestion = async (questionId: string) => {
    const answer = answerForm[questionId];
    
    if (!answer?.trim()) {
      toast({
        title: "خطأ",
        description: "الرجاء كتابة الإجابة",
        variant: "destructive"
      });
      return;
    }

    setLoading(true);

    try {
      const { error } = await supabase
        .from("student_questions")
        .update({
          answer: answer.trim(),
          is_answered: true,
          answered_at: new Date().toISOString()
        })
        .eq("id", questionId);

      if (error) throw error;

      toast({
        title: "تم الإرسال",
        description: "تم إرسال الإجابة للطالب"
      });

      setAnswerForm({ ...answerForm, [questionId]: "" });
      loadData();
    } catch (error) {
      console.error("Answer question error:", error);
      toast({
        title: "خطأ",
        description: "حدث خطأ أثناء إرسال الإجابة",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  if (!authenticated) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-primary via-primary to-accent">
        <div className="container mx-auto px-4 py-12">
          <div className="max-w-md mx-auto">
            <Card className="shadow-2xl border-0">
              <CardHeader className="text-center pb-2">
                <div className="mx-auto w-16 h-16 bg-primary/10 rounded-2xl flex items-center justify-center mb-4">
                  <Shield className="h-8 w-8 text-primary" />
                </div>
                <CardTitle className="text-2xl">دخول الإدارة</CardTitle>
                <CardDescription>
                  أدخل الكود السري للوصول إلى لوحة الإدارة
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleAuth} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="adminCode">الكود السري</Label>
                    <Input
                      id="adminCode"
                      type="password"
                      value={code}
                      onChange={(e) => setCode(e.target.value)}
                      placeholder="أدخل الكود"
                      required
                      className="h-12"
                    />
                  </div>
                  <Button type="submit" className="w-full h-12 text-lg">
                    دخول
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full h-12"
                    onClick={() => navigate("/")}
                  >
                    العودة للرئيسية
                  </Button>
                </form>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-secondary/20 to-background">
      {/* Header */}
      <div className="bg-gradient-to-br from-primary via-primary to-accent text-white px-4 py-6 rounded-b-[2rem] shadow-lg mb-6">
        <div className="container mx-auto">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              {/* Mobile Menu Button */}
              <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
                <SheetTrigger asChild>
                  <Button 
                    variant="ghost" 
                    size="icon"
                    className="md:hidden text-white hover:bg-white/10"
                  >
                    <Menu className="h-6 w-6" />
                  </Button>
                </SheetTrigger>
                <SheetContent side="right" className="w-[280px]">
                  <div className="flex flex-col gap-4 mt-8">
                    <Button
                      variant={activeTab === "grades" ? "default" : "ghost"}
                      className="w-full justify-start text-lg"
                      onClick={() => {
                        setActiveTab("grades");
                        setMobileMenuOpen(false);
                      }}
                    >
                      <Send className="h-5 w-5 ml-2" />
                      الدرجات
                    </Button>
                    <Button
                      variant={activeTab === "reports" ? "default" : "ghost"}
                      className="w-full justify-start text-lg"
                      onClick={() => {
                        setActiveTab("reports");
                        setMobileMenuOpen(false);
                      }}
                    >
                      <BarChart3 className="h-5 w-5 ml-2" />
                      تقارير الطلاب
                    </Button>
                    <Button
                      variant={activeTab === "exams" ? "default" : "ghost"}
                      className="w-full justify-start text-lg"
                      onClick={() => {
                        setActiveTab("exams");
                        setMobileMenuOpen(false);
                      }}
                    >
                      <FileText className="h-5 w-5 ml-2" />
                      الامتحانات
                    </Button>
                    <Button
                      variant={activeTab === "content" ? "default" : "ghost"}
                      className="w-full justify-start text-lg"
                      onClick={() => {
                        setActiveTab("content");
                        setMobileMenuOpen(false);
                      }}
                    >
                      <PlayCircle className="h-5 w-5 ml-2" />
                      المحتوى التعليمي
                    </Button>
                    <Button
                      variant={activeTab === "questions" ? "default" : "ghost"}
                      className="w-full justify-start text-lg"
                      onClick={() => {
                        setActiveTab("questions");
                        setMobileMenuOpen(false);
                      }}
                    >
                      <MessageSquare className="h-5 w-5 ml-2" />
                      الأسئلة
                    </Button>
                  </div>
                </SheetContent>
              </Sheet>
              <h1 className="text-2xl font-bold">لوحة تحكم الإدارة</h1>
            </div>
            <Button 
              variant="ghost" 
              onClick={() => setAuthenticated(false)} 
              className="gap-2 text-white hover:bg-white/10"
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">تسجيل الخروج</span>
            </Button>
          </div>
        </div>
      </div>

      <main className="container mx-auto px-4 pb-8">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="mb-8">
          {/* Desktop Tabs */}
          <TabsList className="hidden md:grid w-full grid-cols-5">
            <TabsTrigger value="grades">الدرجات</TabsTrigger>
            <TabsTrigger value="reports">تقارير الطلاب</TabsTrigger>
            <TabsTrigger value="exams">الامتحانات</TabsTrigger>
            <TabsTrigger value="content">المحتوى التعليمي</TabsTrigger>
            <TabsTrigger value="questions">الأسئلة</TabsTrigger>
          </TabsList>

          <TabsContent value="grades">
            <div className="grid gap-6 md:grid-cols-2 mb-8">
          <Card className="shadow-lg">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Send className="h-5 w-5 text-primary" />
                إرسال درجات الامتحان
              </CardTitle>
              <CardDescription>
                اختر الطالب وأدخل درجته
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSendGrade} className="space-y-4">
                <div className="space-y-2">
                  <Label>الطالب</Label>
                  <Popover open={studentSearchOpen} onOpenChange={setStudentSearchOpen}>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        role="combobox"
                        aria-expanded={studentSearchOpen}
                        className="w-full justify-between text-right"
                      >
                        {gradeForm.studentId
                          ? students.find((student) => student.id === gradeForm.studentId)?.name + " - " + students.find((student) => student.id === gradeForm.studentId)?.grade
                          : "ابحث عن الطالب..."}
                        <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-full p-0" align="start">
                      <Command>
                        <CommandInput placeholder="ابحث عن اسم الطالب..." className="h-9" />
                        <CommandList>
                          <CommandEmpty>لا توجد نتائج</CommandEmpty>
                          <CommandGroup>
                            {students.map((student) => (
                              <CommandItem
                                key={student.id}
                                value={student.name}
                                onSelect={() => {
                                  setGradeForm({ ...gradeForm, studentId: student.id });
                                  setStudentSearchOpen(false);
                                }}
                                className="cursor-pointer"
                              >
                                <Check
                                  className={cn(
                                    "ml-2 h-4 w-4",
                                    gradeForm.studentId === student.id ? "opacity-100" : "opacity-0"
                                  )}
                                />
                                {student.name} - {student.grade}
                              </CommandItem>
                            ))}
                          </CommandGroup>
                        </CommandList>
                      </Command>
                    </PopoverContent>
                  </Popover>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="examName">اسم الامتحان</Label>
                  <Input
                    id="examName"
                    value={gradeForm.examName}
                    onChange={(e) => setGradeForm({ ...gradeForm, examName: e.target.value })}
                    placeholder="مثال: امتحان الشهر الأول"
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="maxScore">الدرجة الكاملة</Label>
                    <Input
                      id="maxScore"
                      type="number"
                      value={gradeForm.maxScore}
                      onChange={(e) => setGradeForm({ ...gradeForm, maxScore: e.target.value })}
                      placeholder="100"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="studentScore">درجة الطالب</Label>
                    <Input
                      id="studentScore"
                      type="number"
                      value={gradeForm.studentScore}
                      onChange={(e) => setGradeForm({ ...gradeForm, studentScore: e.target.value })}
                      placeholder="95"
                      required
                    />
                  </div>
                </div>
                <Button type="submit" className="w-full" disabled={loading}>
                  {loading ? "جاري الإرسال..." : "إرسال الدرجة"}
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card className="shadow-lg">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <UserPlus className="h-5 w-5 text-primary" />
                تسجيل حضور يدوي
              </CardTitle>
              <CardDescription>
                سجل حضور طالب بدون مسح QR
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleManualAttendance} className="space-y-4">
                <div className="space-y-2">
                  <Label>الطالب</Label>
                  <Popover open={attendanceSearchOpen} onOpenChange={setAttendanceSearchOpen}>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        role="combobox"
                        aria-expanded={attendanceSearchOpen}
                        className="w-full justify-between text-right"
                      >
                        {manualAttendance.studentId
                          ? students.find((student) => student.id === manualAttendance.studentId)?.name + " - " + students.find((student) => student.id === manualAttendance.studentId)?.grade
                          : "ابحث عن الطالب..."}
                        <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-full p-0" align="start">
                      <Command>
                        <CommandInput placeholder="ابحث عن اسم الطالب..." className="h-9" />
                        <CommandList>
                          <CommandEmpty>لا توجد نتائج</CommandEmpty>
                          <CommandGroup>
                            {students.map((student) => (
                              <CommandItem
                                key={student.id}
                                value={student.name}
                                onSelect={() => {
                                  setManualAttendance({ studentId: student.id });
                                  setAttendanceSearchOpen(false);
                                }}
                                className="cursor-pointer"
                              >
                                <Check
                                  className={cn(
                                    "ml-2 h-4 w-4",
                                    manualAttendance.studentId === student.id ? "opacity-100" : "opacity-0"
                                  )}
                                />
                                {student.name} - {student.grade}
                              </CommandItem>
                            ))}
                          </CommandGroup>
                        </CommandList>
                      </Command>
                    </PopoverContent>
                  </Popover>
                </div>
                <Button type="submit" className="w-full" disabled={loading}>
                  {loading ? "جاري التسجيل..." : "تسجيل الحضور"}
                </Button>
              </form>
            </CardContent>
          </Card>
            </div>
          </TabsContent>

          <TabsContent value="reports">
            <Card className="shadow-lg mb-6">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BarChart3 className="h-5 w-5 text-primary" />
                  تقارير الطلاب
                </CardTitle>
                <CardDescription>
                  عرض تقارير الدرجات والحضور للطلاب
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {/* Filters */}
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="space-y-2">
                      <Label>الصف</Label>
                      <Select value={selectedGradeForReport} onValueChange={setSelectedGradeForReport}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="الأول الثانوي">الأول الثانوي</SelectItem>
                          <SelectItem value="الثاني الثانوي">الثاني الثانوي</SelectItem>
                          <SelectItem value="الثالث الثانوي">الثالث الثانوي</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label>من تاريخ</Label>
                      <Popover>
                        <PopoverTrigger asChild>
                          <Button
                            variant="outline"
                            className={cn(
                              "w-full justify-start text-right font-normal",
                              !dateFrom && "text-muted-foreground"
                            )}
                          >
                            <CalendarIcon className="ml-2 h-4 w-4" />
                            {dateFrom ? format(dateFrom, "PPP") : <span>اختر التاريخ</span>}
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="start">
                          <Calendar
                            mode="single"
                            selected={dateFrom}
                            onSelect={setDateFrom}
                            initialFocus
                            className="pointer-events-auto"
                          />
                        </PopoverContent>
                      </Popover>
                    </div>

                    <div className="space-y-2">
                      <Label>إلى تاريخ</Label>
                      <Popover>
                        <PopoverTrigger asChild>
                          <Button
                            variant="outline"
                            className={cn(
                              "w-full justify-start text-right font-normal",
                              !dateTo && "text-muted-foreground"
                            )}
                          >
                            <CalendarIcon className="ml-2 h-4 w-4" />
                            {dateTo ? format(dateTo, "PPP") : <span>اختر التاريخ</span>}
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="start">
                          <Calendar
                            mode="single"
                            selected={dateTo}
                            onSelect={setDateTo}
                            initialFocus
                            className="pointer-events-auto"
                          />
                        </PopoverContent>
                      </Popover>
                    </div>

                    <div className="space-y-2">
                      <Label>تصفية الطلاب</Label>
                      <Select value={reportFilter} onValueChange={(v: any) => setReportFilter(v)}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">جميع الطلاب</SelectItem>
                          <SelectItem value="best">أفضل الطلاب</SelectItem>
                          <SelectItem value="worst">الطلاب الأقل أداءً</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  {/* Students List */}
                  <div className="space-y-3 mt-6">
                    {studentReports.slice(0, displayedCount).map((report) => (
                      <div key={report.studentId}>
                        <Card
                          className={`cursor-pointer transition-all hover:shadow-lg ${
                            selectedStudentForReport === report.studentId
                              ? "ring-2 ring-primary bg-primary/5"
                              : ""
                          }`}
                          onClick={() => setSelectedStudentForReport(
                            selectedStudentForReport === report.studentId ? null : report.studentId
                          )}
                        >
                          <CardContent className="p-4">
                            <div className="flex items-start justify-between">
                              <div className="flex-1">
                                <h3 className="font-semibold text-lg">{report.studentName}</h3>
                                <div className="flex items-center gap-2 mt-2">
                                  {report.averageScore >= 70 ? (
                                    <TrendingUp className="h-4 w-4 text-green-500" />
                                  ) : (
                                    <TrendingDown className="h-4 w-4 text-red-500" />
                                  )}
                                  <span className="text-sm text-muted-foreground">
                                    المجموع: {report.totalScore} / {report.totalMaxScore} ({report.averageScore}%)
                                  </span>
                                </div>
                              </div>
                            </div>
                            <div className="grid grid-cols-2 gap-2 mt-3 text-sm">
                              <div className="text-muted-foreground">
                                الامتحانات: {report.totalExams}
                              </div>
                              <div className="text-muted-foreground">
                                الحضور: {report.attendanceCount}
                              </div>
                            </div>
                          </CardContent>
                        </Card>

                        {/* Details directly under selected student */}
                        {selectedStudentForReport === report.studentId && (
                          <div className="grid gap-4 md:grid-cols-2 mt-3 mb-3">
                            {/* Grades List */}
                            <Card className="shadow-lg">
                              <CardHeader>
                                <CardTitle className="text-lg">الدرجات في الامتحانات</CardTitle>
                              </CardHeader>
                              <CardContent>
                                {report.grades.length > 0 ? (
                                  <div className="space-y-3">
                                    {report.grades.map((g: any) => (
                                      <Card key={g.id} className="p-4">
                                        <div className="flex justify-between items-start">
                                          <div className="flex-1">
                                            <h4 className="font-semibold">{g.exam_name}</h4>
                                            <p className="text-sm text-muted-foreground mt-1">
                                              {new Date(g.sent_at).toLocaleDateString('ar-EG', {
                                                year: 'numeric',
                                                month: 'long',
                                                day: 'numeric',
                                                calendar: 'gregory'
                                              })}
                                            </p>
                                          </div>
                                          <div className="text-left">
                                            <p className="text-2xl font-bold text-primary">
                                              {g.student_score} / {g.max_score}
                                            </p>
                                            <p className="text-sm text-muted-foreground">
                                              {Math.round((g.student_score / g.max_score) * 100)}%
                                            </p>
                                          </div>
                                        </div>
                                      </Card>
                                    ))}
                                  </div>
                                ) : (
                                  <div className="text-center py-8 text-muted-foreground">
                                    لا توجد درجات لعرضها
                                  </div>
                                )}
                              </CardContent>
                            </Card>

                            {/* Attendance List */}
                            <Card className="shadow-lg">
                              <CardHeader>
                                <CardTitle className="text-lg">سجل الحضور</CardTitle>
                              </CardHeader>
                              <CardContent>
                                {report.attendance.length > 0 ? (
                                  <div className="space-y-2">
                                    {report.attendance.map((a: any) => (
                                      <Card key={a.id} className="p-3 bg-green-50 border-green-200">
                                        <div className="flex items-center justify-between">
                                          <div className="flex items-center gap-2">
                                            <div className="w-2 h-2 rounded-full bg-green-500"></div>
                                            <span className="text-sm font-medium">حاضر</span>
                                          </div>
                                          <p className="text-sm text-muted-foreground">
                                            {new Date(a.scanned_at).toLocaleDateString('ar-EG', {
                                              weekday: 'long',
                                              year: 'numeric',
                                              month: 'long',
                                              day: 'numeric',
                                              hour: '2-digit',
                                              minute: '2-digit',
                                              calendar: 'gregory'
                                            })}
                                          </p>
                                        </div>
                                      </Card>
                                    ))}
                                  </div>
                                ) : (
                                  <div className="text-center py-8 text-muted-foreground">
                                    لا يوجد سجل حضور لعرضه
                                  </div>
                                )}
                              </CardContent>
                            </Card>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>

                  {/* Show More Button */}
                  {studentReports.length > displayedCount && (
                    <div className="flex justify-center mt-6">
                      <Button
                        variant="outline"
                        onClick={() => setDisplayedCount(prev => prev + 10)}
                        className="w-full md:w-auto"
                      >
                        عرض المزيد (متبقي {studentReports.length - displayedCount})
                      </Button>
                    </div>
                  )}

                  {studentReports.length === 0 && (
                    <div className="text-center py-8 text-muted-foreground">
                      لا توجد بيانات لعرضها
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="exams">
            <Card className="shadow-lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="h-5 w-5 text-primary" />
                  إنشاء امتحان جديد
                </CardTitle>
                <CardDescription>
                  إنشاء امتحان وإرساله لجميع طلاب الصف المختار
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleCreateExam} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="examTitle">عنوان الامتحان</Label>
                      <Input
                        id="examTitle"
                        value={examForm.title}
                        onChange={(e) => setExamForm({ ...examForm, title: e.target.value })}
                        placeholder="مثال: امتحان الشهر الأول"
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>الصف</Label>
                      <Select value={examForm.grade} onValueChange={(value) => setExamForm({ ...examForm, grade: value })}>
                        <SelectTrigger>
                          <SelectValue placeholder="اختر الصف" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="الأول الثانوي">الأول الثانوي</SelectItem>
                          <SelectItem value="الثاني الثانوي">الثاني الثانوي</SelectItem>
                          <SelectItem value="الثالث الثانوي">الثالث الثانوي</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <Label>الأسئلة</Label>
                      <Button type="button" variant="outline" size="sm" onClick={addQuestion}>
                        <Plus className="h-4 w-4 ml-1" />
                        إضافة سؤال
                      </Button>
                    </div>

                    {examForm.questions.map((q, qIndex) => (
                      <Card key={qIndex} className="p-4">
                        <div className="space-y-3">
                          <div className="space-y-2">
                            <Label>السؤال {qIndex + 1}</Label>
                            <Textarea
                              value={q.question}
                              onChange={(e) => updateQuestion(qIndex, 'question', e.target.value)}
                              placeholder="اكتب السؤال هنا"
                              required
                            />
                          </div>

                          <div className="grid grid-cols-2 gap-2">
                            {q.options.map((opt, oIndex) => (
                              <div key={oIndex} className="space-y-1">
                                <Label className="text-xs">الخيار {oIndex + 1}</Label>
                                <Input
                                  value={opt}
                                  onChange={(e) => updateOption(qIndex, oIndex, e.target.value)}
                                  placeholder={`الخيار ${oIndex + 1}`}
                                  required
                                />
                              </div>
                            ))}
                          </div>

                          <div className="space-y-2">
                            <Label>الإجابة الصحيحة</Label>
                            <Select 
                              value={q.correct_answer} 
                              onValueChange={(value) => updateQuestion(qIndex, 'correct_answer', value)}
                            >
                              <SelectTrigger>
                                <SelectValue placeholder="اختر الإجابة الصحيحة" />
                              </SelectTrigger>
                              <SelectContent>
                                {q.options.map((opt, idx) => (
                                  opt && <SelectItem key={idx} value={opt}>
                                    {opt}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                        </div>
                      </Card>
                    ))}
                  </div>

                  <Button type="submit" className="w-full" disabled={loading}>
                    {loading ? "جاري الإنشاء..." : "إنشاء الامتحان"}
                  </Button>
                </form>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="content">
            <Card className="shadow-lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <PlayCircle className="h-5 w-5 text-destructive" />
                  إضافة محتوى تعليمي
                </CardTitle>
                <CardDescription>
                  إضافة فيديو أو مستند تعليمي للطلاب
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleCreateContent} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="contentTitle">عنوان المحتوى</Label>
                    <Input
                      id="contentTitle"
                      value={contentForm.title}
                      onChange={(e) => setContentForm({ ...contentForm, title: e.target.value })}
                      placeholder="مثال: شرح الدرس الأول"
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="contentDescription">الوصف</Label>
                    <Textarea
                      id="contentDescription"
                      value={contentForm.description}
                      onChange={(e) => setContentForm({ ...contentForm, description: e.target.value })}
                      placeholder="وصف مختصر عن المحتوى"
                      rows={3}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>نوع المحتوى</Label>
                      <Select 
                        value={contentForm.content_type} 
                        onValueChange={(value) => setContentForm({ ...contentForm, content_type: value })}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="video">فيديو</SelectItem>
                          <SelectItem value="document">مستند</SelectItem>
                          <SelectItem value="file">ملف</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label>الصف</Label>
                      <Select 
                        value={contentForm.grade} 
                        onValueChange={(value) => setContentForm({ ...contentForm, grade: value })}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="اختر الصف" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="الأول الثانوي">الأول الثانوي</SelectItem>
                          <SelectItem value="الثاني الثانوي">الثاني الثانوي</SelectItem>
                          <SelectItem value="الثالث الثانوي">الثالث الثانوي</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="contentUrl">رابط المحتوى</Label>
                    <Input
                      id="contentUrl"
                      value={contentForm.content_url}
                      onChange={(e) => setContentForm({ ...contentForm, content_url: e.target.value })}
                      placeholder="https://..."
                      type="url"
                      required
                    />
                  </div>

                  <Button type="submit" className="w-full" disabled={loading}>
                    {loading ? "جاري الإضافة..." : "إضافة المحتوى"}
                  </Button>
                </form>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="questions">
            <Card className="shadow-lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MessageSquare className="h-5 w-5 text-accent" />
                  أسئلة الطلاب
                </CardTitle>
                <CardDescription>
                  الرد على أسئلة الطلاب
                </CardDescription>
              </CardHeader>
              <CardContent>
                {studentQuestions.length === 0 ? (
                  <p className="text-center text-muted-foreground py-8">
                    لا توجد أسئلة حتى الآن
                  </p>
                ) : (
                  <div className="space-y-4">
                    {studentQuestions.map((question) => (
                      <Card key={question.id} className={question.is_answered ? "border-green-200" : "border-yellow-200"}>
                        <CardContent className="p-4">
                          <div className="flex justify-between items-start mb-3">
                            <div>
                              <p className="font-bold text-sm">{question.students.name}</p>
                              <p className="text-xs text-muted-foreground">{question.students.grade}</p>
                            </div>
                            <span className={`px-2 py-1 rounded-full text-xs ${
                              question.is_answered 
                                ? 'bg-green-100 text-green-800' 
                                : 'bg-yellow-100 text-yellow-800'
                            }`}>
                              {question.is_answered ? 'تمت الإجابة' : 'قيد المراجعة'}
                            </span>
                          </div>
                          
                          <div className="mb-3 p-3 bg-secondary/20 rounded">
                            <p className="text-sm font-medium mb-1">السؤال:</p>
                            <p className="text-sm">{question.question}</p>
                            <p className="text-xs text-muted-foreground mt-1">
                              {new Date(question.created_at).toLocaleDateString('ar-EG', {
                                year: 'numeric',
                                month: 'long',
                                day: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit',
                                calendar: 'gregory'
                              })}
                            </p>
                          </div>

                          {question.is_answered && question.answer ? (
                            <div className="p-3 bg-green-50 rounded">
                              <p className="text-sm font-medium text-green-800 mb-1">الإجابة:</p>
                              <p className="text-sm text-green-900">{question.answer}</p>
                              {question.answered_at && (
                                <p className="text-xs text-green-700 mt-1">
                                  {new Date(question.answered_at).toLocaleDateString('ar-EG', {
                                    year: 'numeric',
                                    month: 'long',
                                    day: 'numeric',
                                    hour: '2-digit',
                                    minute: '2-digit',
                                    calendar: 'gregory'
                                  })}
                                </p>
                              )}
                            </div>
                          ) : (
                            <div className="space-y-2">
                              <Label htmlFor={`answer-${question.id}`}>اكتب الإجابة:</Label>
                              <Textarea
                                id={`answer-${question.id}`}
                                value={answerForm[question.id] || ""}
                                onChange={(e) => setAnswerForm({ ...answerForm, [question.id]: e.target.value })}
                                placeholder="اكتب إجابتك هنا..."
                                rows={3}
                              />
                              <Button 
                                onClick={() => handleAnswerQuestion(question.id)}
                                disabled={loading}
                                className="w-full"
                              >
                                {loading ? "جاري الإرسال..." : "إرسال الإجابة"}
                              </Button>
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
};

export default Admin;

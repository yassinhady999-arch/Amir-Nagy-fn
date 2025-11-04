import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowRight, FileText, Clock, CheckCircle, XCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";

interface Exam {
  id: string;
  title: string;
  grade: string;
  created_at: string;
}

interface ExamResult {
  id: string;
  exam_id: string;
  score: number;
  max_score: number;
  submitted_at: string;
  answers: any;
}

interface ExamQuestion {
  id: string;
  exam_id: string;
  question: string;
  options: string[];
  correct_answer: string;
}

const Exams = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [exams, setExams] = useState<Exam[]>([]);
  const [results, setResults] = useState<ExamResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [studentGrade, setStudentGrade] = useState("");
  const [studentId, setStudentId] = useState("");
  const [activeExam, setActiveExam] = useState<Exam | null>(null);
  const [examQuestions, setExamQuestions] = useState<ExamQuestion[]>([]);
  const [userAnswers, setUserAnswers] = useState<Record<string, string>>({});
  const [showResults, setShowResults] = useState(false);
  const [examResult, setExamResult] = useState<ExamResult | null>(null);

  useEffect(() => {
    loadExams();
  }, [id]);

  const loadExams = async () => {
    try {
      const { data: studentData } = await supabase
        .from("students")
        .select("id, grade")
        .eq("parent_id", id)
        .single();

      if (studentData) {
        setStudentGrade(studentData.grade);
        setStudentId(studentData.id);

        const { data: examsData } = await supabase
          .from("exams")
          .select("*")
          .eq("grade", studentData.grade)
          .order("created_at", { ascending: false });

        const { data: resultsData } = await supabase
          .from("exam_results")
          .select("*")
          .eq("student_id", studentData.id);

        if (examsData) setExams(examsData);
        if (resultsData) setResults(resultsData);
      }
    } catch (error) {
      console.error("Error loading exams:", error);
    } finally {
      setLoading(false);
    }
  };

  const startExam = async (exam: Exam) => {
    try {
      const { data: questions } = await supabase
        .from("exam_questions")
        .select("*")
        .eq("exam_id", exam.id);

      if (questions && questions.length > 0) {
        const formattedQuestions: ExamQuestion[] = questions.map(q => ({
          id: q.id,
          exam_id: q.exam_id,
          question: q.question,
          correct_answer: q.correct_answer,
          options: Array.isArray(q.options) ? q.options.map(o => String(o)) : []
        }));
        setExamQuestions(formattedQuestions);
        setActiveExam(exam);
        setUserAnswers({});
        setShowResults(false);
      } else {
        toast({
          title: "خطأ",
          description: "لا توجد أسئلة في هذا الامتحان",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error("Error loading exam questions:", error);
      toast({
        title: "خطأ",
        description: "حدث خطأ في تحميل الامتحان",
        variant: "destructive",
      });
    }
  };

  const submitExam = async () => {
    if (!activeExam) return;

    let score = 0;
    examQuestions.forEach((q) => {
      if (userAnswers[q.id] === q.correct_answer) {
        score++;
      }
    });

    const maxScore = examQuestions.length;

    try {
      // Save exam result
      const { data: resultData } = await supabase
        .from("exam_results")
        .insert({
          exam_id: activeExam.id,
          student_id: studentId,
          score,
          max_score: maxScore,
          answers: userAnswers,
        })
        .select()
        .single();

      // Add grade record
      await supabase.from("grades").insert({
        student_id: studentId,
        exam_name: activeExam.title,
        student_score: score,
        max_score: maxScore,
      });

      if (resultData) {
        setExamResult(resultData);
        setResults([...results, resultData]);
      }

      setShowResults(true);
      
      toast({
        title: "تم التسليم",
        description: `لقد حصلت على ${score} من ${maxScore}`,
      });
    } catch (error) {
      console.error("Error submitting exam:", error);
      toast({
        title: "خطأ",
        description: "حدث خطأ في تسليم الامتحان",
        variant: "destructive",
      });
    }
  };

  const backToExamList = () => {
    setActiveExam(null);
    setExamQuestions([]);
    setUserAnswers({});
    setShowResults(false);
    setExamResult(null);
  };

  const getExamResult = (examId: string) => {
    return results.find(r => r.exam_id === examId);
  };

  // If viewing exam
  if (activeExam && !showResults) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-secondary/20 to-background p-4">
        <div className="container mx-auto max-w-2xl">
          <Button variant="ghost" onClick={backToExamList} className="mb-4">
            <ArrowRight className="h-5 w-5 ml-2 rotate-180" />
            العودة للقائمة
          </Button>

          <Card className="mb-6">
            <CardHeader>
              <CardTitle>{activeExam.title}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                {examQuestions.map((question, index) => (
                  <Card key={question.id} className="p-4">
                    <h3 className="font-bold mb-3">
                      السؤال {index + 1}: {question.question}
                    </h3>
                    <RadioGroup
                      value={userAnswers[question.id] || ""}
                      onValueChange={(value) =>
                        setUserAnswers({ ...userAnswers, [question.id]: value })
                      }
                    >
                      {question.options.map((option, optIndex) => (
                        <div key={optIndex} className="flex items-center space-x-2 space-x-reverse mb-2">
                          <RadioGroupItem value={option} id={`${question.id}-${optIndex}`} />
                          <Label htmlFor={`${question.id}-${optIndex}`} className="cursor-pointer">
                            {option}
                          </Label>
                        </div>
                      ))}
                    </RadioGroup>
                  </Card>
                ))}
              </div>

              <Button
                onClick={submitExam}
                className="w-full mt-6"
                disabled={Object.keys(userAnswers).length !== examQuestions.length}
              >
                تسليم الامتحان
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  // If showing results
  if (activeExam && showResults && examResult) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-secondary/20 to-background p-4">
        <div className="container mx-auto max-w-2xl">
          <Button variant="ghost" onClick={backToExamList} className="mb-4">
            <ArrowRight className="h-5 w-5 ml-2 rotate-180" />
            العودة للقائمة
          </Button>

          <Card className="mb-6">
            <CardHeader>
              <CardTitle>نتيجة الامتحان: {activeExam.title}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-center p-6 bg-primary/10 rounded-lg mb-6">
                <p className="text-xl font-bold mb-2">درجتك</p>
                <p className="text-4xl font-bold text-primary">
                  {examResult.score}/{examResult.max_score}
                </p>
                <p className="text-lg mt-2">
                  {((examResult.score / examResult.max_score) * 100).toFixed(1)}%
                </p>
              </div>

              <div className="space-y-4">
                {examQuestions.map((question, index) => {
                  const userAnswer = userAnswers[question.id];
                  const isCorrect = userAnswer === question.correct_answer;

                  return (
                    <Card key={question.id} className={`p-4 ${isCorrect ? 'border-green-500' : 'border-red-500'}`}>
                      <div className="flex items-start gap-2 mb-3">
                        {isCorrect ? (
                          <CheckCircle className="h-5 w-5 text-green-500 flex-shrink-0 mt-1" />
                        ) : (
                          <XCircle className="h-5 w-5 text-red-500 flex-shrink-0 mt-1" />
                        )}
                        <div className="flex-1">
                          <h3 className="font-bold mb-2">
                            السؤال {index + 1}: {question.question}
                          </h3>
                          
                          <div className="space-y-2">
                            <p className={`text-sm ${!isCorrect ? 'text-red-600' : ''}`}>
                              <span className="font-medium">إجابتك:</span> {userAnswer || "لم تجب"}
                            </p>
                            {!isCorrect && (
                              <p className="text-sm text-green-600">
                                <span className="font-medium">الإجابة الصحيحة:</span> {question.correct_answer}
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    </Card>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  // Default: Exam list
  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-secondary/20 to-background p-4">
      <div className="container mx-auto max-w-2xl">
        <Button
          variant="ghost"
          onClick={() => navigate(`/parent/${id}`)}
          className="mb-4"
        >
          <ArrowRight className="h-5 w-5 ml-2 rotate-180" />
          العودة
        </Button>

        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-6 w-6 text-primary" />
              الامتحانات
            </CardTitle>
          </CardHeader>
        </Card>

        {loading ? (
          <p className="text-center">جاري التحميل...</p>
        ) : exams.length === 0 ? (
          <Card>
            <CardContent className="p-6 text-center">
              <p className="text-muted-foreground">لا توجد امتحانات متاحة حتى الآن</p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {exams.map((exam) => {
              const result = getExamResult(exam.id);
              return (
                <Card key={exam.id}>
                  <CardContent className="p-4">
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <h3 className="font-bold text-lg mb-1">{exam.title}</h3>
                        <p className="text-sm text-muted-foreground mb-2">
                          {new Date(exam.created_at).toLocaleDateString('ar-EG', {
                            year: 'numeric',
                            month: 'long',
                            day: 'numeric',
                            calendar: 'gregory'
                          })}
                        </p>
                        
                        {result ? (
                          <div className="mt-3 p-3 bg-primary/10 rounded-lg">
                            <p className="text-sm font-medium mb-1">النتيجة:</p>
                            <p className="text-2xl font-bold text-primary">
                              {result.score}/{result.max_score}
                            </p>
                            <p className="text-xs text-muted-foreground mt-1">
                              {((result.score / result.max_score) * 100).toFixed(1)}%
                            </p>
                          </div>
                        ) : (
                          <div className="mt-3">
                            <div className="flex items-center gap-2 text-yellow-600 mb-3">
                              <Clock className="h-4 w-4" />
                              <span className="text-sm">لم يتم الحل بعد</span>
                            </div>
                            <Button onClick={() => startExam(exam)} className="w-full">
                              بدء الامتحان
                            </Button>
                          </div>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default Exams;

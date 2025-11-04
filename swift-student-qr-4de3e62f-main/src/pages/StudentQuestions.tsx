import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ArrowRight, FileText, Send } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface Question {
  id: string;
  question: string;
  answer: string | null;
  is_answered: boolean;
  created_at: string;
  answered_at: string | null;
}

const StudentQuestions = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [questions, setQuestions] = useState<Question[]>([]);
  const [newQuestion, setNewQuestion] = useState("");
  const [loading, setLoading] = useState(true);
  const [studentId, setStudentId] = useState<string>("");

  useEffect(() => {
    loadQuestions();
  }, [id]);

  const loadQuestions = async () => {
    try {
      const { data: studentData } = await supabase
        .from("students")
        .select("id")
        .eq("parent_id", id)
        .single();

      if (studentData) {
        setStudentId(studentData.id);
        const { data } = await supabase
          .from("student_questions")
          .select("*")
          .eq("student_id", studentData.id)
          .order("created_at", { ascending: false });

        if (data) {
          setQuestions(data);
        }
      }
    } catch (error) {
      console.error("Error loading questions:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitQuestion = async () => {
    if (!newQuestion.trim()) {
      toast({
        title: "خطأ",
        description: "الرجاء كتابة السؤال",
        variant: "destructive"
      });
      return;
    }

    try {
      const { error } = await supabase
        .from("student_questions")
        .insert({
          student_id: studentId,
          question: newQuestion.trim()
        });

      if (error) throw error;

      toast({
        title: "تم الإرسال",
        description: "تم إرسال السؤال بنجاح"
      });

      setNewQuestion("");
      loadQuestions();
    } catch (error) {
      console.error("Error submitting question:", error);
      toast({
        title: "خطأ",
        description: "حدث خطأ أثناء إرسال السؤال",
        variant: "destructive"
      });
    }
  };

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
              <FileText className="h-6 w-6 text-accent" />
              سالتي
            </CardTitle>
          </CardHeader>
        </Card>

        <Card className="mb-6">
          <CardContent className="p-4">
            <h3 className="font-bold mb-3">اطرح سؤالاً جديداً</h3>
            <Textarea
              value={newQuestion}
              onChange={(e) => setNewQuestion(e.target.value)}
              placeholder="اكتب سؤالك هنا..."
              className="mb-3"
              rows={4}
            />
            <Button onClick={handleSubmitQuestion} className="w-full">
              <Send className="h-4 w-4 ml-2" />
              إرسال السؤال
            </Button>
          </CardContent>
        </Card>

        {loading ? (
          <p className="text-center">جاري التحميل...</p>
        ) : questions.length === 0 ? (
          <Card>
            <CardContent className="p-6 text-center">
              <p className="text-muted-foreground">لا توجد أسئلة حتى الآن</p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {questions.map((question) => (
              <Card key={question.id}>
                <CardContent className="p-4">
                  <div className="mb-3">
                    <div className="flex justify-between items-start mb-2">
                      <p className="font-bold">سؤالك:</p>
                      <span className={`px-2 py-1 rounded-full text-xs ${
                        question.is_answered 
                          ? 'bg-green-100 text-green-800' 
                          : 'bg-yellow-100 text-yellow-800'
                      }`}>
                        {question.is_answered ? 'تمت الإجابة' : 'قيد المراجعة'}
                      </span>
                    </div>
                    <p className="text-sm mb-1">{question.question}</p>
                    <p className="text-xs text-muted-foreground">
                      {new Date(question.created_at).toLocaleDateString('ar-EG', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                        calendar: 'gregory'
                      })}
                    </p>
                  </div>
                  
                  {question.is_answered && question.answer && (
                    <div className="mt-3 pt-3 border-t">
                      <p className="font-bold text-primary mb-1">الإجابة:</p>
                      <p className="text-sm">{question.answer}</p>
                      {question.answered_at && (
                          <p className="text-xs text-muted-foreground mt-1">
                            تمت الإجابة في: {new Date(question.answered_at).toLocaleDateString('ar-EG', {
                              year: 'numeric',
                              month: 'long',
                              day: 'numeric',
                              calendar: 'gregory'
                            })}
                          </p>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default StudentQuestions;

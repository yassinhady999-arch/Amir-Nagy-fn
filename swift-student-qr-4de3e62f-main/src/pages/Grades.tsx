import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowRight, GraduationCap } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

interface Grade {
  id: string;
  exam_name: string;
  student_score: number;
  max_score: number;
  sent_at: string;
}

const Grades = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [grades, setGrades] = useState<Grade[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadGrades();
  }, [id]);

  const loadGrades = async () => {
    try {
      const { data: studentData } = await supabase
        .from("students")
        .select("id")
        .eq("parent_id", id)
        .single();

      if (studentData) {
        const { data } = await supabase
          .from("grades")
          .select("*")
          .eq("student_id", studentData.id)
          .order("sent_at", { ascending: false });

        if (data) {
          setGrades(data);
        }
      }
    } catch (error) {
      console.error("Error loading grades:", error);
    } finally {
      setLoading(false);
    }
  };

  const getPercentage = (score: number, max: number) => {
    return ((score / max) * 100).toFixed(1);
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
              <GraduationCap className="h-6 w-6 text-primary" />
              درجاتي
            </CardTitle>
          </CardHeader>
        </Card>

        {loading ? (
          <p className="text-center">جاري التحميل...</p>
        ) : grades.length === 0 ? (
          <Card>
            <CardContent className="p-6 text-center">
              <p className="text-muted-foreground">لا توجد درجات حتى الآن</p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {grades.map((grade) => (
              <Card key={grade.id}>
                <CardContent className="p-4">
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <h3 className="font-bold text-lg">{grade.exam_name}</h3>
                  <p className="text-sm text-muted-foreground">
                    {new Date(grade.sent_at).toLocaleDateString('ar-EG', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                      calendar: 'gregory'
                    })}
                  </p>
                      <p className="text-sm text-muted-foreground">
                        {getPercentage(grade.student_score, grade.max_score)}%
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Grades;

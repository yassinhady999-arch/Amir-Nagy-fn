import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowRight, PlayCircle, FileText, Download } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

interface Content {
  id: string;
  title: string;
  description: string;
  content_type: string;
  content_url: string;
  created_at: string;
}

const EducationalContent = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [content, setContent] = useState<Content[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadContent();
  }, [id]);

  const loadContent = async () => {
    try {
      const { data: studentData } = await supabase
        .from("students")
        .select("grade")
        .eq("parent_id", id)
        .single();

      if (studentData) {
        const { data } = await supabase
          .from("educational_content")
          .select("*")
          .eq("grade", studentData.grade)
          .order("created_at", { ascending: false });

        if (data) {
          setContent(data);
        }
      }
    } catch (error) {
      console.error("Error loading content:", error);
    } finally {
      setLoading(false);
    }
  };

  const getIcon = (type: string) => {
    if (type === 'video') return <PlayCircle className="h-6 w-6 text-destructive" />;
    if (type === 'document') return <FileText className="h-6 w-6 text-primary" />;
    return <Download className="h-6 w-6 text-accent" />;
  };

  const getTypeLabel = (type: string) => {
    if (type === 'video') return 'فيديو';
    if (type === 'document') return 'مستند';
    return 'ملف';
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
              <PlayCircle className="h-6 w-6 text-destructive" />
              المحتوى التعليمي
            </CardTitle>
          </CardHeader>
        </Card>

        {loading ? (
          <p className="text-center">جاري التحميل...</p>
        ) : content.length === 0 ? (
          <Card>
            <CardContent className="p-6 text-center">
              <p className="text-muted-foreground">لا يوجد محتوى تعليمي متاح حتى الآن</p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {content.map((item) => (
              <Card key={item.id} className="hover:shadow-lg transition-shadow">
                <CardContent className="p-4">
                  <div className="flex gap-4">
                    <div className="flex-shrink-0 w-12 h-12 bg-secondary/50 rounded-xl flex items-center justify-center">
                      {getIcon(item.content_type)}
                    </div>
                    <div className="flex-1">
                      <h3 className="font-bold text-lg mb-1">{item.title}</h3>
                      {item.description && (
                        <p className="text-sm text-muted-foreground mb-2">
                          {item.description}
                        </p>
                      )}
                      <div className="flex items-center justify-between">
                        <span className="text-xs px-2 py-1 bg-primary/10 text-primary rounded-full">
                          {getTypeLabel(item.content_type)}
                        </span>
                        {item.content_url && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => window.open(item.content_url, '_blank')}
                          >
                            عرض
                          </Button>
                        )}
                      </div>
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

export default EducationalContent;

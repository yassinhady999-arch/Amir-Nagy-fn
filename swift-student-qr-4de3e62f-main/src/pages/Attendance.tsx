import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowRight, Calendar } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

interface AttendanceRecord {
  id: string;
  scanned_at: string;
  scanned_by: string;
}

const Attendance = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadAttendance();
  }, [id]);

  const loadAttendance = async () => {
    try {
      const { data: studentData } = await supabase
        .from("students")
        .select("id")
        .eq("parent_id", id)
        .single();

      if (studentData) {
        const { data } = await supabase
          .from("attendance")
          .select("*")
          .eq("student_id", studentData.id)
          .order("scanned_at", { ascending: false });

        if (data) {
          setAttendance(data);
        }
      }
    } catch (error) {
      console.error("Error loading attendance:", error);
    } finally {
      setLoading(false);
    }
  };

  const groupByMonth = (records: AttendanceRecord[]) => {
    const groups: { [key: string]: AttendanceRecord[] } = {};
    
    records.forEach(record => {
      const date = new Date(record.scanned_at);
      const monthYear = date.toLocaleDateString('ar-EG', { 
        year: 'numeric', 
        month: 'long',
        calendar: 'gregory'
      });
      
      if (!groups[monthYear]) {
        groups[monthYear] = [];
      }
      groups[monthYear].push(record);
    });
    
    return groups;
  };

  const groupedAttendance = groupByMonth(attendance);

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
              <Calendar className="h-6 w-6 text-accent" />
              الحضور
            </CardTitle>
          </CardHeader>
        </Card>

        {loading ? (
          <p className="text-center">جاري التحميل...</p>
        ) : attendance.length === 0 ? (
          <Card>
            <CardContent className="p-6 text-center">
              <p className="text-muted-foreground">لا يوجد سجل حضور حتى الآن</p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-6">
            {Object.entries(groupedAttendance).map(([month, records]) => (
              <div key={month}>
                <h3 className="font-bold text-lg mb-3">{month}</h3>
                <div className="space-y-2">
                  {records.map((record) => (
                    <Card key={record.id}>
                      <CardContent className="p-4">
                        <div className="flex justify-between items-center">
                          <div>
                            <p className="font-medium">
                              {new Date(record.scanned_at).toLocaleDateString('ar-EG', { 
                                weekday: 'long',
                                day: 'numeric',
                                month: 'long',
                                calendar: 'gregory'
                              })}
                            </p>
                            <p className="text-sm text-muted-foreground">
                              {new Date(record.scanned_at).toLocaleTimeString('ar-EG', {
                                hour: '2-digit',
                                minute: '2-digit'
                              })}
                            </p>
                          </div>
                          <span className="px-3 py-1 bg-green-100 text-green-800 rounded-full text-sm">
                            حاضر
                          </span>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Attendance;

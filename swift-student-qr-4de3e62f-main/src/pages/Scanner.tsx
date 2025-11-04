import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Header } from "@/components/Header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { Html5QrcodeScanner } from "html5-qrcode";
import { QrCode, CheckCircle2, XCircle, LogOut } from "lucide-react";

const SCANNER_CODE = "12345qwert";

const Scanner = () => {
  const [authenticated, setAuthenticated] = useState(false);
  const [code, setCode] = useState("");
  const [scanning, setScanning] = useState(false);
  const [lastScan, setLastScan] = useState<{ success: boolean; message: string } | null>(null);
  const { toast } = useToast();
  const navigate = useNavigate();

  const handleAuth = (e: React.FormEvent) => {
    e.preventDefault();
    if (code === SCANNER_CODE) {
      setAuthenticated(true);
      toast({
        title: "تم الدخول بنجاح",
        description: "يمكنك الآن بدء مسح رموز QR"
      });
    } else {
      toast({
        title: "خطأ",
        description: "الكود غير صحيح",
        variant: "destructive"
      });
    }
  };

  useEffect(() => {
    if (!authenticated || !scanning) return;

    const scanner = new Html5QrcodeScanner(
      "qr-reader",
      { fps: 10, qrbox: { width: 250, height: 250 } },
      false
    );

    scanner.render(
      async (decodedText) => {
        scanner.clear();
        setScanning(false);
        
        try {
          const { data: student } = await supabase
            .from("students")
            .select("*, parents(*)")
            .eq("qr_code", decodedText)
            .single();

          if (!student) {
            setLastScan({
              success: false,
              message: "رمز QR غير صحيح"
            });
            toast({
              title: "خطأ",
              description: "رمز QR غير مسجل في النظام",
              variant: "destructive"
            });
            return;
          }

          const { error } = await supabase
            .from("attendance")
            .insert({
              student_id: student.id,
              scanned_at: new Date().toISOString()
            });

          if (error) {
            setLastScan({
              success: false,
              message: "فشل تسجيل الحضور"
            });
            toast({
              title: "خطأ",
              description: "حدث خطأ أثناء تسجيل الحضور",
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
              message: `تم تسجيل حضور ${student.name} بنجاح في ${new Date().toLocaleDateString('ar-EG', { year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit', calendar: 'gregory' })}`
            });

          setLastScan({
            success: true,
            message: `تم تسجيل حضور ${student.name} بنجاح`
          });

          toast({
            title: "تم التسجيل!",
            description: `تم تسجيل حضور ${student.name} وإرسال إشعار لولي الأمر`
          });

          setTimeout(() => {
            setLastScan(null);
          }, 3000);
        } catch (error) {
          console.error("Scan error:", error);
          setLastScan({
            success: false,
            message: "حدث خطأ أثناء المسح"
          });
        }
      },
      (error) => {
        console.log(error);
      }
    );

    return () => {
      scanner.clear();
    };
  }, [authenticated, scanning]);

  if (!authenticated) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-secondary/20 to-background">
        <Header title="دخول الماسح" />
        <main className="container mx-auto px-4 py-12">
          <div className="max-w-md mx-auto">
            <Card className="shadow-lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <QrCode className="h-6 w-6 text-primary" />
                  دخول الماسح
                </CardTitle>
                <CardDescription>
                  أدخل الكود السري للوصول إلى نظام المسح
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleAuth} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="code">الكود السري</Label>
                    <Input
                      id="code"
                      type="password"
                      value={code}
                      onChange={(e) => setCode(e.target.value)}
                      placeholder="أدخل الكود"
                      required
                    />
                  </div>
                  <Button type="submit" className="w-full">
                    دخول
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full"
                    onClick={() => navigate("/")}
                  >
                    العودة للرئيسية
                  </Button>
                </form>
              </CardContent>
            </Card>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-secondary/20 to-background">
      <Header title="نظام المسح" />
      
      <main className="container mx-auto px-4 py-8">
        <div className="mb-6 flex items-center justify-between">
          <h1 className="text-3xl font-bold text-foreground">نظام مسح الحضور</h1>
          <Button variant="outline" onClick={() => setAuthenticated(false)} className="gap-2">
            <LogOut className="h-4 w-4" />
            تسجيل الخروج
          </Button>
        </div>

        <div className="max-w-2xl mx-auto">
          {!scanning ? (
            <Card className="shadow-lg">
              <CardHeader>
                <CardTitle>ابدأ المسح</CardTitle>
                <CardDescription>
                  اضغط على الزر لبدء مسح رموز QR للطلاب
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button
                  onClick={() => setScanning(true)}
                  className="w-full h-20 text-lg gap-3"
                >
                  <QrCode className="h-8 w-8" />
                  بدء المسح
                </Button>
              </CardContent>
            </Card>
          ) : (
            <>
              <Card className="shadow-lg mb-6">
                <CardHeader>
                  <CardTitle>جاري المسح...</CardTitle>
                  <CardDescription>
                    وجه الكاميرا نحو رمز QR الخاص بالطالب
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div id="qr-reader" className="w-full"></div>
                  <Button
                    variant="outline"
                    onClick={() => setScanning(false)}
                    className="w-full mt-4"
                  >
                    إيقاف المسح
                  </Button>
                </CardContent>
              </Card>

              {lastScan && (
                <Card className={`shadow-lg ${lastScan.success ? "border-green-500" : "border-destructive"}`}>
                  <CardContent className="pt-6">
                    <div className="flex items-center gap-4">
                      {lastScan.success ? (
                        <CheckCircle2 className="h-12 w-12 text-green-500" />
                      ) : (
                        <XCircle className="h-12 w-12 text-destructive" />
                      )}
                      <div>
                        <h3 className={`font-bold text-lg ${lastScan.success ? "text-green-500" : "text-destructive"}`}>
                          {lastScan.success ? "تم التسجيل بنجاح!" : "فشل التسجيل"}
                        </h3>
                        <p className="text-muted-foreground">{lastScan.message}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}
            </>
          )}
        </div>
      </main>
    </div>
  );
};

export default Scanner;

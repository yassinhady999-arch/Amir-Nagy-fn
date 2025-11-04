import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Index from "./pages/Index";
import ParentDashboard from "./pages/ParentDashboard";
import Scanner from "./pages/Scanner";
import Admin from "./pages/Admin";
import NotFound from "./pages/NotFound";
import Grades from "./pages/Grades";
import Attendance from "./pages/Attendance";
import StudentQuestions from "./pages/StudentQuestions";
import Exams from "./pages/Exams";
import EducationalContent from "./pages/EducationalContent";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Index />} />
          <Route path="/parent/:id" element={<ParentDashboard />} />
          <Route path="/parent/:id/grades" element={<Grades />} />
          <Route path="/parent/:id/attendance" element={<Attendance />} />
          <Route path="/parent/:id/questions" element={<StudentQuestions />} />
          <Route path="/parent/:id/exams" element={<Exams />} />
          <Route path="/parent/:id/content" element={<EducationalContent />} />
          <Route path="/scanner" element={<Scanner />} />
          <Route path="/admin" element={<Admin />} />
          {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;

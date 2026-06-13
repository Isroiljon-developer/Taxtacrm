import { useNavigate, useLocation } from "react-router-dom";
import { useEffect } from "react";
import { TreePine, Home } from "lucide-react";
import { Button } from "@/components/ui/button";

const NotFound = () => {
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    console.error("404 Error: User attempted to access non-existent route:", location.pathname);
  }, [location.pathname]);

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="text-center animate-fade-in">
        <div className="w-20 h-20 rounded-2xl bg-primary/10 mx-auto mb-6 flex items-center justify-center">
          <TreePine className="w-10 h-10 text-primary" />
        </div>
        <h1 className="text-6xl font-bold text-foreground mb-4">404</h1>
        <p className="text-xl text-muted-foreground mb-8">
          Sahifa topilmadi
        </p>
        <Button onClick={() => navigate("/dashboard")} size="lg">
          <Home className="w-4 h-4 mr-2" />
          Bosh sahifaga qaytish
        </Button>
      </div>
    </div>
  );
};

export default NotFound;

import * as React from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import AdminLoginForm from "@/components/auth/AdminLoginForm";
import { ArrowLeft } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";

const AdminLogin = () => {
  const navigate = useNavigate();
  const { user } = useAuth();

  React.useEffect(() => {
    if (user && user.role === 'admin') {
      navigate("/admin/dashboard");
    }
  }, [user, navigate]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-logo-blue/5 to-logo-blue/10 flex items-center justify-center p-4">
      {/* Back Button */}
      <div className="absolute top-4 left-4 z-10">
        <Button
          variant="ghost"
          onClick={() => navigate("/")}
          className="text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Site
        </Button>
      </div>

      <Card className="w-full max-w-lg shadow-2xl border-2 border-logo-blue/20">
        <CardHeader className="text-center pb-2">
          <div className="flex items-center justify-center mb-4">
            <img
              src="https://cdn.builder.io/api/v1/image/assets%2Ff76c6c8b714542afbf5bc12dc5d88cb4%2F6e1e4f352eb7470183aed315ed8a7ccb?format=webp&width=800&height=1200"
              alt="SkillGo"
              className="h-14 object-contain"
            />
          </div>
          <CardTitle className="text-2xl font-bold text-foreground">Admin Portal</CardTitle>
          <p className="text-sm text-muted-foreground mt-2">Sign in to manage the SkillGo platform</p>
        </CardHeader>

        <CardContent>
          <AdminLoginForm />
        </CardContent>
      </Card>
    </div>
  );
};

export default AdminLogin;

import { Link, useLocation } from "react-router-dom";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Film, Home } from "lucide-react";

const NotFound = () => {
  const location = useLocation();

  useEffect(() => {
    console.error("404 Error: User attempted to access non-existent route:", location.pathname);
  }, [location.pathname]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <div className="text-center space-y-6">
        <Film className="w-24 h-24 mx-auto text-primary opacity-50" />
        <h1 className="text-6xl font-bold">404</h1>
        <p className="text-2xl text-muted-foreground">Page Not Found</p>
        <p className="text-muted-foreground max-w-md">
          The page you're looking for doesn't exist. It might have been moved or deleted.
        </p>
        <Button asChild size="lg">
          <Link to="/movies">
            <Home className="w-4 h-4 mr-2" />
            Back to Movies
          </Link>
        </Button>
      </div>
    </div>
  );
};

export default NotFound;

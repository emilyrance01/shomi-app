import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { CheckCircle, XCircle, Loader2, MailX } from "lucide-react";

const SUPABASE_URL = "https://zcosocrefvwkquuyguhs.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inpjb3NvY3JlZnZ3a3F1dXlndWhzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTI2MjYxMTcsImV4cCI6MjA2ODIwMjExN30.a_F7WwhVUO5qgp5YwHjQLYbfvGJu5KDaZapFvq15IUc";

type Status = "loading" | "valid" | "already_unsubscribed" | "invalid" | "success" | "error";

const Unsubscribe = () => {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");
  const [status, setStatus] = useState<Status>("loading");

  useEffect(() => {
    if (!token) {
      setStatus("invalid");
      return;
    }
    validateToken(token);
  }, [token]);

  const validateToken = async (t: string) => {
    try {
      const res = await fetch(
        `${SUPABASE_URL}/functions/v1/handle-email-unsubscribe?token=${t}`,
        { headers: { apikey: SUPABASE_ANON_KEY } }
      );
      const data = await res.json();
      if (!res.ok) {
        setStatus("invalid");
      } else if (data.valid === false && data.reason === "already_unsubscribed") {
        setStatus("already_unsubscribed");
      } else if (data.valid) {
        setStatus("valid");
      } else {
        setStatus("invalid");
      }
    } catch {
      setStatus("invalid");
    }
  };

  const handleUnsubscribe = async () => {
    if (!token) return;
    setStatus("loading");
    try {
      const { data, error } = await supabase.functions.invoke("handle-email-unsubscribe", {
        body: { token },
      });
      if (error) throw error;
      if (data?.success) {
        setStatus("success");
      } else if (data?.reason === "already_unsubscribed") {
        setStatus("already_unsubscribed");
      } else {
        setStatus("error");
      }
    } catch {
      setStatus("error");
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="max-w-md w-full text-center space-y-6">
        <img
          src="/lovable-uploads/3675a12b-af39-4fd9-9be2-89fa5c5d8bb1.png"
          alt="Shomi"
          className="h-10 mx-auto"
        />

        {status === "loading" && (
          <div className="space-y-3">
            <Loader2 className="h-10 w-10 animate-spin mx-auto text-muted-foreground" />
            <p className="text-muted-foreground">Processing…</p>
          </div>
        )}

        {status === "valid" && (
          <div className="space-y-4">
            <MailX className="h-12 w-12 mx-auto text-muted-foreground" />
            <h1 className="text-2xl font-bold text-foreground">Unsubscribe</h1>
            <p className="text-muted-foreground">
              Are you sure you want to unsubscribe from Shomi app emails?
            </p>
            <Button onClick={handleUnsubscribe} variant="destructive" size="lg">
              Confirm Unsubscribe
            </Button>
          </div>
        )}

        {status === "success" && (
          <div className="space-y-3">
            <CheckCircle className="h-12 w-12 mx-auto text-green-500" />
            <h1 className="text-2xl font-bold text-foreground">Unsubscribed</h1>
            <p className="text-muted-foreground">
              You've been unsubscribed and won't receive any more app emails from us.
            </p>
          </div>
        )}

        {status === "already_unsubscribed" && (
          <div className="space-y-3">
            <CheckCircle className="h-12 w-12 mx-auto text-muted-foreground" />
            <h1 className="text-2xl font-bold text-foreground">Already Unsubscribed</h1>
            <p className="text-muted-foreground">
              You're already unsubscribed from Shomi app emails.
            </p>
          </div>
        )}

        {status === "invalid" && (
          <div className="space-y-3">
            <XCircle className="h-12 w-12 mx-auto text-destructive" />
            <h1 className="text-2xl font-bold text-foreground">Invalid Link</h1>
            <p className="text-muted-foreground">
              This unsubscribe link is invalid or has expired.
            </p>
          </div>
        )}

        {status === "error" && (
          <div className="space-y-3">
            <XCircle className="h-12 w-12 mx-auto text-destructive" />
            <h1 className="text-2xl font-bold text-foreground">Something Went Wrong</h1>
            <p className="text-muted-foreground">
              We couldn't process your request. Please try again later.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Unsubscribe;

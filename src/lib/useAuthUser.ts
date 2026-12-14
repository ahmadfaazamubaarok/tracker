"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export function useAuthUser() {
  const [userEmail, setUserEmail] = useState("");
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(({ data }) => {
      if (data.user) {
        setUserEmail(data.user.email ?? "");
        setIsAdmin(
          data.user.app_metadata?.role === "admin" ||
            data.user.user_metadata?.role === "admin"
        );
      }
    });
  }, []);

  return { userEmail, isAdmin };
}

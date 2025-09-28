import { useState, useEffect } from "react";
import { User } from "@supabase/supabase-js";
import { supabase } from "../lib/supabase";

export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Get initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      setLoading(false);
    });

    // Listen for auth changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  // const signUp = async (email: string, password: string) => {
  //   const { error } = await supabase.auth.signUp({
  //     email,
  //     password,
  //   });
  //   return { error };
  // };
  // const signUp = async (email: string, password: string) => {
  //   const { data, error } = await supabase.auth.signUp({
  //     email,
  //     password,
  //   });

  //   if (error) return { error };

  //   if (data.user) {
  //     const { error: profileError } = await supabase
  //       .from('profiles')
  //       .insert({
  //         user_id: data.user.id,
  //         email: data.user.email,
  //         full_name: '',
  //       });

  //     if (profileError) return { error: profileError };
  //   }

  //   return { error: null };
  // };

  const signUp = async (email: string, password: string) => {
    console.log("SIGNUP FUNCTION CALLED - NEW VERSION");
    alert("Signup function is running"); // This will show if the function runs

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
    });

    console.log("Auth signup result:", { data, error });

    if (error) {
      console.log("Auth failed:", error);
      return { error };
    }

    console.log("Auth succeeded, attempting profile creation...");

    // Try the profile creation
    if (data.user) {
      try {
        const { error: profileError } = await supabase.from("profiles").insert({
          user_id: data.user.id,
          email: data.user.email,
          full_name: "",
        });

        console.log("Profile insert result:", { profileError });

        if (profileError) {
          console.error("Profile creation failed:", profileError);
          return { error: profileError };
        }
      } catch (e) {
        console.error("Exception during profile creation:", e);
        return { error: e };
      }
    }

    console.log("Signup completed successfully");
    return { error: null };
  };

  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    return { error };
  };

  const signOut = async () => {
    const { error } = await supabase.auth.signOut();
    return { error };
  };

  return {
    user,
    loading,
    signUp,
    signIn,
    signOut,
  };
}
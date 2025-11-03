import { useQuery } from "@tanstack/react-query";
import type { User } from "@shared/schema";

interface AuthResponse {
  user: User | null;
  subscription?: any;
  usage?: any;
}

export function useAuth() {
  const { data, isLoading } = useQuery<AuthResponse>({
    queryKey: ["/api/auth/user"],
    retry: false,
  });

  return {
    user: data?.user || null,
    subscription: data?.subscription,
    usage: data?.usage,
    isLoading,
    isAuthenticated: !!data?.user,
  };
}

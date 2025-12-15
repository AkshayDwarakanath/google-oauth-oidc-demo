"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import {
  LogOut,
  User,
  Mail,
  CheckCircle,
  Shield,
  Key,
  FileJson,
  ChevronDown,
  ChevronUp,
  Clock,
  Copy,
  Check,
  Send,
  Database,
  Loader2,
} from "lucide-react";

const BACKEND_URL =
  process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:3001";

interface UserData {
  id: string;
  email: string;
  name: string;
  picture?: string;
  emailVerified?: boolean;
}

interface TokenInfo {
  accessToken: {
    preview: string;
    full: string;
    purpose: string;
    expiresIn: number;
    tokenType: string;
  };
  idToken: {
    preview: string;
    full: string;
    purpose: string;
    claims: Record<string, unknown>;
    claimsExplained: Record<string, string>;
  };
  refreshToken: {
    present: boolean;
    purpose: string;
  };
  scope: string;
}

export default function Dashboard() {
  const router = useRouter();
  const [user, setUser] = useState<UserData | null>(null);
  const [loading, setLoading] = useState(true);
  const [tokens, setTokens] = useState<TokenInfo | null>(null);
  const [showIdToken, setShowIdToken] = useState(false);
  const [showAccessToken, setShowAccessToken] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [apiResponse, setApiResponse] = useState<Record<
    string,
    unknown
  > | null>(null);
  const [loadingEndpoint, setLoadingEndpoint] = useState<string | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);

  useEffect(() => {
    checkAuthStatus();
    fetchTokens();
  }, []);

  const checkAuthStatus = async () => {
    try {
      const res = await fetch(`${BACKEND_URL}/auth/status`, {
        credentials: "include", // Send httpOnly cookie
      });
      const data = await res.json();

      if (data.authenticated) {
        setUser(data.user);
      } else {
        router.push("/");
      }
    } catch (error) {
      console.error("Auth check failed:", error);
      router.push("/");
    } finally {
      setLoading(false);
    }
  };

  const fetchTokens = async () => {
    try {
      const res = await fetch(`${BACKEND_URL}/auth/tokens`, {
        credentials: "include", // Send httpOnly cookie
      });
      if (res.ok) {
        const data = await res.json();
        setTokens(data);
      }
    } catch (error) {
      console.error("Failed to fetch tokens:", error);
    }
  };

  const copyToClipboard = async (text: string, field: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const formatTimestamp = (ts: number) => {
    return new Date(ts * 1000).toLocaleString();
  };

  const callProtectedApi = async (endpoint: string) => {
    if (!tokens?.accessToken?.full) {
      setApiError("No access token available");
      return;
    }

    setLoadingEndpoint(endpoint);
    setApiError(null);

    try {
      const res = await fetch(`${BACKEND_URL}/api/${endpoint}`, {
        headers: {
          Authorization: `Bearer ${tokens.accessToken.full}`,
        },
      });

      const data = await res.json();

      if (!res.ok) {
        setApiError(data.error || "API request failed");
      } else {
        setApiResponse(data);
      }
    } catch (error) {
      setApiError(error instanceof Error ? error.message : "Request failed");
    } finally {
      setLoadingEndpoint(null);
    }
  };

  const handleLogout = async () => {
    try {
      // Backend clears the httpOnly cookie
      await fetch(`${BACKEND_URL}/auth/logout`, {
        method: "POST",
        credentials: "include",
      });
      router.push("/");
    } catch (error) {
      console.error("Logout failed:", error);
      router.push("/");
    }
  };

  if (loading) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 to-slate-800">
        <div className="text-white">Loading...</div>
      </main>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-900 to-slate-800 p-4">
      <div className="max-w-2xl mx-auto pt-12">
        {/* Success Banner */}
        <div className="bg-green-500/10 border border-green-500/20 rounded-lg p-4 mb-6 flex items-center gap-3">
          <CheckCircle className="w-5 h-5 text-green-500" />
          <span className="text-green-400">
            OAuth authentication successful!
          </span>
        </div>

        {/* User Card */}
        <div className="bg-white rounded-2xl shadow-2xl overflow-hidden">
          {/* Header */}
          <div className="bg-gradient-to-r from-blue-600 to-blue-700 px-6 py-8">
            <div className="flex items-center gap-4">
              {user.picture ? (
                <Image
                  src={user.picture}
                  alt={user.name}
                  width={80}
                  height={80}
                  className="rounded-full border-4 border-white/20"
                />
              ) : (
                <div className="w-20 h-20 bg-white/20 rounded-full flex items-center justify-center">
                  <User className="w-10 h-10 text-white" />
                </div>
              )}
              <div>
                <h1 className="text-2xl font-bold text-white">{user.name}</h1>
                <p className="text-blue-100">Authenticated via Google</p>
              </div>
            </div>
          </div>

          {/* User Info */}
          <div className="p-6">
            <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-4">
              User Information (from OIDC claims)
            </h2>

            <div className="space-y-4">
              <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                <User className="w-5 h-5 text-gray-400" />
                <div>
                  <p className="text-xs text-gray-500">User ID (sub claim)</p>
                  <p className="font-mono text-sm text-gray-700">{user.id}</p>
                </div>
              </div>

              <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                <Mail className="w-5 h-5 text-gray-400" />
                <div>
                  <p className="text-xs text-gray-500">Email</p>
                  <p className="text-gray-700">{user.email}</p>
                </div>
                {user.emailVerified && (
                  <CheckCircle className="w-4 h-4 text-green-500 ml-auto" />
                )}
              </div>

              <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                <Shield className="w-5 h-5 text-gray-400" />
                <div>
                  <p className="text-xs text-gray-500">Provider</p>
                  <p className="text-gray-700">Google (OpenID Connect)</p>
                </div>
              </div>
            </div>

            {/* Logout Button */}
            <button
              onClick={handleLogout}
              className="mt-6 w-full flex items-center justify-center gap-2 bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium py-3 px-4 rounded-lg transition-colors"
            >
              <LogOut className="w-4 h-4" />
              Sign Out
            </button>
          </div>
        </div>

        {/* Token Information */}
        {tokens && (
          <div className="mt-6 space-y-4">
            {/* ID Token Section */}
            <div className="bg-white rounded-xl shadow-lg overflow-hidden">
              <button
                onClick={() => setShowIdToken(!showIdToken)}
                className="w-full px-6 py-4 flex items-center justify-between bg-gradient-to-r from-purple-600 to-purple-700 text-white"
              >
                <div className="flex items-center gap-3">
                  <FileJson className="w-5 h-5" />
                  <div className="text-left">
                    <p className="font-semibold">ID Token (JWT)</p>
                    <p className="text-purple-200 text-sm">
                      OpenID Connect identity token
                    </p>
                  </div>
                </div>
                {showIdToken ? (
                  <ChevronUp className="w-5 h-5" />
                ) : (
                  <ChevronDown className="w-5 h-5" />
                )}
              </button>

              {showIdToken && (
                <div className="p-6 space-y-4">
                  <div className="bg-purple-50 rounded-lg p-4">
                    <p className="text-sm text-purple-700 mb-2 font-medium">
                      What is an ID Token?
                    </p>
                    <p className="text-sm text-purple-600">
                      {tokens.idToken.purpose}
                    </p>
                  </div>

                  {/* JWT Structure */}
                  <div>
                    <p className="text-sm font-semibold text-gray-700 mb-2">
                      JWT Structure (Header.Payload.Signature)
                    </p>
                    <div className="relative">
                      <pre className="bg-gray-900 text-gray-100 p-4 rounded-lg text-xs overflow-x-auto">
                        <code>
                          <span className="text-red-400">
                            {tokens.idToken.full.split(".")[0]}
                          </span>
                          <span className="text-gray-500">.</span>
                          <span className="text-green-400">
                            {tokens.idToken.full.split(".")[1]}
                          </span>
                          <span className="text-gray-500">.</span>
                          <span className="text-blue-400">
                            {tokens.idToken.full.split(".")[2]}
                          </span>
                        </code>
                      </pre>
                      <button
                        onClick={() =>
                          copyToClipboard(tokens.idToken.full, "idToken")
                        }
                        className="absolute top-2 right-2 p-2 bg-gray-700 hover:bg-gray-600 rounded text-gray-300"
                      >
                        {copiedField === "idToken" ? (
                          <Check className="w-4 h-4 text-green-400" />
                        ) : (
                          <Copy className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                    <div className="flex gap-4 mt-2 text-xs">
                      <span className="text-red-500">■ Header</span>
                      <span className="text-green-500">■ Payload (Claims)</span>
                      <span className="text-blue-500">■ Signature</span>
                    </div>
                  </div>

                  {/* Decoded Claims */}
                  <div>
                    <p className="text-sm font-semibold text-gray-700 mb-2">
                      Decoded Claims
                    </p>
                    <div className="bg-gray-50 rounded-lg p-4 space-y-3">
                      {tokens.idToken.claims &&
                        Object.entries(tokens.idToken.claims).map(
                          ([key, value]) => (
                            <div
                              key={key}
                              className="flex flex-col sm:flex-row sm:items-start gap-1 sm:gap-4 py-2 border-b border-gray-200 last:border-0"
                            >
                              <div className="sm:w-32 flex-shrink-0">
                                <code className="text-xs bg-purple-100 text-purple-700 px-2 py-1 rounded font-mono">
                                  {key}
                                </code>
                              </div>
                              <div className="flex-1">
                                <p className="text-sm text-gray-800 font-mono break-all">
                                  {key === "exp" ||
                                  key === "iat" ||
                                  key === "auth_time"
                                    ? `${value} (${formatTimestamp(
                                        value as number
                                      )})`
                                    : String(value)}
                                </p>
                                {tokens.idToken.claimsExplained[key] && (
                                  <p className="text-xs text-gray-500 mt-1">
                                    {tokens.idToken.claimsExplained[key]}
                                  </p>
                                )}
                              </div>
                            </div>
                          )
                        )}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Access Token Section */}
            <div className="bg-white rounded-xl shadow-lg overflow-hidden">
              <button
                onClick={() => setShowAccessToken(!showAccessToken)}
                className="w-full px-6 py-4 flex items-center justify-between bg-gradient-to-r from-green-600 to-green-700 text-white"
              >
                <div className="flex items-center gap-3">
                  <Key className="w-5 h-5" />
                  <div className="text-left">
                    <p className="font-semibold">Access Token</p>
                    <p className="text-green-200 text-sm">
                      OAuth 2.0 API access token
                    </p>
                  </div>
                </div>
                {showAccessToken ? (
                  <ChevronUp className="w-5 h-5" />
                ) : (
                  <ChevronDown className="w-5 h-5" />
                )}
              </button>

              {showAccessToken && (
                <div className="p-6 space-y-4">
                  <div className="bg-green-50 rounded-lg p-4">
                    <p className="text-sm text-green-700 mb-2 font-medium">
                      What is an Access Token?
                    </p>
                    <p className="text-sm text-green-600">
                      {tokens.accessToken.purpose}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="bg-gray-50 rounded-lg p-3">
                      <div className="flex items-center gap-2 text-gray-500 mb-1">
                        <Clock className="w-4 h-4" />
                        <span className="text-xs">Expires In</span>
                      </div>
                      <p className="font-mono text-sm">
                        {tokens.accessToken.expiresIn} seconds
                      </p>
                    </div>
                    <div className="bg-gray-50 rounded-lg p-3">
                      <div className="flex items-center gap-2 text-gray-500 mb-1">
                        <Shield className="w-4 h-4" />
                        <span className="text-xs">Token Type</span>
                      </div>
                      <p className="font-mono text-sm">
                        {tokens.accessToken.tokenType}
                      </p>
                    </div>
                  </div>

                  <div>
                    <p className="text-sm font-semibold text-gray-700 mb-2">
                      Token Value
                    </p>
                    <div className="relative">
                      <pre className="bg-gray-900 text-green-400 p-4 rounded-lg text-xs overflow-x-auto">
                        <code>{tokens.accessToken.full}</code>
                      </pre>
                      <button
                        onClick={() =>
                          copyToClipboard(
                            tokens.accessToken.full,
                            "accessToken"
                          )
                        }
                        className="absolute top-2 right-2 p-2 bg-gray-700 hover:bg-gray-600 rounded text-gray-300"
                      >
                        {copiedField === "accessToken" ? (
                          <Check className="w-4 h-4 text-green-400" />
                        ) : (
                          <Copy className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                    <p className="text-xs text-gray-500 mt-2">
                      Note: Google Access Tokens are opaque (not JWTs) - their
                      internal structure is not meant to be parsed.
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Refresh Token Section */}
            <div className="bg-white/10 rounded-xl p-4">
              <div className="flex items-center gap-3">
                <div
                  className={`w-3 h-3 rounded-full ${
                    tokens.refreshToken.present ? "bg-green-500" : "bg-gray-500"
                  }`}
                />
                <div>
                  <p className="text-white font-medium">
                    Refresh Token:{" "}
                    {tokens.refreshToken.present ? "Present" : "Not Present"}
                  </p>
                  <p className="text-gray-400 text-sm">
                    {tokens.refreshToken.purpose}
                  </p>
                </div>
              </div>
            </div>

            {/* Scopes */}
            <div className="bg-white/10 rounded-xl p-4">
              <p className="text-white font-medium mb-2">Granted Scopes</p>
              <div className="flex flex-wrap gap-2">
                {tokens.scope.split(" ").map((scope) => (
                  <span
                    key={scope}
                    className="px-3 py-1 bg-white/20 rounded-full text-sm text-gray-200"
                  >
                    {scope}
                  </span>
                ))}
              </div>
            </div>

            {/* Try the API Section */}
            <div className="bg-white rounded-xl shadow-lg overflow-hidden">
              <div className="px-6 py-4 bg-gradient-to-r from-orange-500 to-orange-600">
                <div className="flex items-center gap-3">
                  <Send className="w-5 h-5 text-white" />
                  <div>
                    <p className="font-semibold text-white">
                      Try the Protected API
                    </p>
                    <p className="text-orange-100 text-sm">
                      Call backend APIs using your access token
                    </p>
                  </div>
                </div>
              </div>

              <div className="p-6 space-y-4">
                <div className="bg-orange-50 rounded-lg p-4">
                  <p className="text-sm text-orange-700">
                    These API calls send your access token in the Authorization
                    header. The backend validates it with Google before
                    processing the request.
                  </p>
                </div>

                <div className="flex gap-3">
                  <button
                    onClick={() => callProtectedApi("profile")}
                    disabled={loadingEndpoint === "profile"}
                    className="flex-1 flex items-center justify-center gap-2 bg-orange-500 hover:bg-orange-600 disabled:bg-orange-300 text-white font-medium py-3 px-4 rounded-lg transition-colors"
                  >
                    {loadingEndpoint === "profile" ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <User className="w-4 h-4" />
                    )}
                    GET /api/profile
                  </button>
                  <button
                    onClick={() => callProtectedApi("data")}
                    disabled={loadingEndpoint === "data"}
                    className="flex-1 flex items-center justify-center gap-2 bg-orange-500 hover:bg-orange-600 disabled:bg-orange-300 text-white font-medium py-3 px-4 rounded-lg transition-colors"
                  >
                    {loadingEndpoint === "data" ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Database className="w-4 h-4" />
                    )}
                    GET /api/data
                  </button>
                </div>

                {apiError && (
                  <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                    <p className="text-sm text-red-700 font-medium">Error</p>
                    <p className="text-sm text-red-600">{apiError}</p>
                  </div>
                )}

                {apiResponse && (
                  <div>
                    <p className="text-sm font-semibold text-gray-700 mb-2">
                      Response
                    </p>
                    <pre className="bg-gray-900 text-green-400 p-4 rounded-lg text-xs overflow-x-auto">
                      <code>{JSON.stringify(apiResponse, null, 2)}</code>
                    </pre>
                  </div>
                )}

                <div className="text-xs text-gray-500 bg-gray-50 rounded-lg p-3">
                  <p className="font-medium mb-1">How it works:</p>
                  <ol className="list-decimal list-inside space-y-1">
                    <li>
                      Frontend sends:{" "}
                      <code className="bg-gray-200 px-1 rounded">
                        Authorization: Bearer &lt;access_token&gt;
                      </code>
                    </li>
                    <li>
                      Backend extracts the token and calls Google&apos;s
                      tokeninfo endpoint
                    </li>
                    <li>
                      If valid, the request is processed and data is returned
                    </li>
                  </ol>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}

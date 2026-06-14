import React, { useState, useEffect } from "react";
import { ShieldAlert, UserCheck, Lock, User, Eye, EyeOff, Key, Sparkles, Database } from "lucide-react";
import { doc, getDoc, getDocs, collection, setDoc } from "firebase/firestore";
import { db } from "../utils/firebase";
import { SystemUser } from "../types";

interface LoginScreenProps {
  onLoginSuccess: (username: string) => void;
  isDbConnected: boolean;
}

const DEFAULT_ADMIN: SystemUser = {
  id: "mohamed-default",
  username: "mohamed",
  passwordHash: "123456", // Simple plaintext passcode as specifically requested
  createdAt: new Date().toISOString(),
};

export default function LoginScreen({ onLoginSuccess, isDbConnected }: LoginScreenProps) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [users, setUsers] = useState<SystemUser[]>([DEFAULT_ADMIN]);

  // Load and sync users from both local storage and cloud database
  useEffect(() => {
    const loadAndSyncUsers = async () => {
      setLoading(true);
      // 1. Initialise with local storage cache
      let localCachedUsersByUsername: Record<string, SystemUser> = {
        mohamed: DEFAULT_ADMIN,
      };

      const localStr = localStorage.getItem("app_system_users");
      if (localStr) {
        try {
          const parsed = JSON.parse(localStr) as SystemUser[];
          parsed.forEach((user) => {
            localCachedUsersByUsername[user.username.trim().toLowerCase()] = user;
          });
        } catch (e) {
          console.error("Failed to parse cached users", e);
        }
      }

      // 2. Fetch from Cloud Firestore if online
      if (isDbConnected) {
        try {
          // Check/Fetch default admin first
          const defaultAdminDoc = await getDoc(doc(db, "app_system_users", "mohamed"));
          if (!defaultAdminDoc.exists()) {
            // Seed the default administrative user on cloud
            await setDoc(doc(db, "app_system_users", "mohamed"), DEFAULT_ADMIN);
          }

          // Fetch all existing users
          const querySnapshot = await getDocs(collection(db, "app_system_users"));
          querySnapshot.forEach((docSnap) => {
            const data = docSnap.data() as SystemUser;
            if (data && data.username) {
              localCachedUsersByUsername[data.username.trim().toLowerCase()] = data;
            }
          });
        } catch (err) {
          console.warn("Failed to retrieve system users from Firestore, using offline cache:", err);
        }
      }

      // 3. Compile and save to memory and local cache
      const finalUsersList = Object.values(localCachedUsersByUsername);
      setUsers(finalUsersList);
      localStorage.setItem("app_system_users", JSON.stringify(finalUsersList));
      setLoading(false);
    };

    loadAndSyncUsers();
  }, [isDbConnected]);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const checkUser = username.trim().toLowerCase();
    const checkPass = password.trim();

    if (!checkUser || !checkPass) {
      setError("الرجاء إدخال اسم المستخدم وكلمة المرور بالكامل.");
      return;
    }

    // Match criteria
    const matchedUser = users.find(
      (u) => u.username.trim().toLowerCase() === checkUser && u.passwordHash === checkPass
    );

    if (matchedUser) {
      // Access granted
      onLoginSuccess(matchedUser.username);
    } else {
      setError("بيانات الدخول غير صحيحة! لست مصرحاً للولوج للبرنامج.");
    }
  };

  return (
    <div 
      className="min-h-screen bg-black flex items-center justify-center p-4 selection:bg-[#5C0617] selection:text-white"
      style={{
        direction: "rtl",
        backgroundImage: "radial-gradient(circle at center, #2C050D 0%, #000000 80%)"
      }}
    >
      {/* Background patterns */}
      <div className="absolute inset-0 opacity-10 pointer-events-none overflow-hidden">
        <div className="absolute top-10 left-10 w-96 h-96 rounded-full bg-[#5C0617] blur-[100px]" />
        <div className="absolute bottom-10 right-10 w-96 h-96 rounded-full bg-slate-800 blur-[100px]" />
      </div>

      <div className="w-full max-w-md bg-[#0A0506] border border-[#5C0617]/40 rounded-2xl shadow-xl overflow-hidden relative backdrop-blur-md">
        
        {/* Silver Highlight edge bar */}
        <div className="h-1 bg-gradient-to-r from-slate-400 via-slate-100 to-slate-400 w-full" />
        
        <div className="p-6 md:p-8 space-y-6">
          
          {/* Header */}
          <div className="text-center space-y-2">
            <div className="mx-auto w-12 h-12 rounded-xl bg-gradient-to-br from-[#5C0617] to-red-950 border border-slate-300/20 text-[#E6E6E6] flex items-center justify-center shadow-lg relative glow-effect">
              <Key size={22} className="text-slate-200" />
              <span className="absolute -top-1 -right-1 flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-500 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#7F1D1D]"></span>
              </span>
            </div>
            
            <h2 className="text-xl font-black text-white tracking-tight pt-1">
              برنامج بيرلا لطباعة الشيكات
            </h2>
            <p className="text-[10px] uppercase font-mono tracking-widest text-slate-350 font-bold bg-gradient-to-r from-slate-200 to-slate-400 bg-clip-text text-transparent">
              SECURE BANKING PRINTING SERVICE
            </p>
          </div>

          {/* Form */}
          <form onSubmit={handleLogin} className="space-y-4">
            
            {/* Username */}
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-300 flex items-center gap-1.5">
                <User size={13} className="text-slate-400" />
                <span>اسم المستخدم:</span>
              </label>
              <div className="relative">
                <input
                  type="text"
                  required
                  placeholder="أدخل اسم المستخدم هنا..."
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full pl-3 pr-9 py-2.5 text-xs rounded-xl border border-slate-800 bg-black/60 text-white outline-none focus:border-[#5C0617] focus:ring-1 focus:ring-[#5C0617] transition-all text-right font-medium placeholder-slate-600 focus:placeholder-transparent"
                />
              </div>
            </div>

            {/* Password */}
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-300 flex items-center gap-1.5">
                <Lock size={13} className="text-slate-400" />
                <span>كلمة المرور السرية:</span>
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  placeholder="أدخل الرقم السري للولوج..."
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-9 py-2.5 text-xs rounded-xl border border-slate-800 bg-black/60 text-white outline-none focus:border-[#5C0617] focus:ring-1 focus:ring-[#5C0617] transition-all text-right font-mono font-bold tracking-widest placeholder-slate-600 focus:placeholder-transparent"
                />
                
                {/* Visual Eye togggle */}
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 p-0.5 text-slate-500 hover:text-slate-300 cursor-pointer"
                  title={showPassword ? "إخفاء الرقم السري" : "إظهار الرقم السري"}
                >
                  {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
              </div>
            </div>

            {/* Error Message Box */}
            {error && (
              <div className="bg-red-950/40 border border-red-900/30 text-red-300 rounded-lg p-2.5 flex items-start gap-2 text-[10px] leading-relaxed animate-shake">
                <ShieldAlert size={14} className="shrink-0 text-red-400" />
                <span className="font-bold">{error}</span>
              </div>
            )}

            {/* Submit Action */}
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-[#5C0617] hover:bg-[#800020] border border-slate-400/10 text-white text-xs font-black py-3 px-4 rounded-xl shadow-md hover:shadow-red-950/20 active:scale-[0.99] transition-all flex items-center justify-center gap-2 cursor-pointer mt-2"
            >
              <UserCheck size={14} className="text-slate-200" />
              <span>متابعة الولوج والتحقق من الهوية</span>
            </button>

          </form>

          {/* Secure Hint Info Footer */}
          <div className="border-t border-slate-800/60 pt-4 flex flex-col items-center justify-center gap-2">
            {/* Cloud connectivity indicator */}
            <div className="flex items-center gap-1 text-[9px] text-slate-500">
              <Database size={10} className={isDbConnected ? "text-emerald-500" : "text-amber-500"} />
              <span>
                {isDbConnected 
                  ? "متصل بقاعدة البيانات السحابية الحية (Firestore)" 
                  : "يعمل حالياً في بيئة التشغيل المحلية الآمنة"}
              </span>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}

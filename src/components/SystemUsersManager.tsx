import React, { useState, useEffect } from "react";
import { collection, doc, setDoc, deleteDoc, getDocs } from "firebase/firestore";
import { db } from "../utils/firebase";
import { SystemUser } from "../types";
import { UserPlus, ShieldPlus, CheckCircle, Trash2, Calendar, User as UserIcon, X } from "lucide-react";

interface SystemUsersManagerProps {
  onClose: () => void;
  isDbConnected: boolean;
  currentUser: string;
}

export default function SystemUsersManager({ onClose, isDbConnected, currentUser }: SystemUsersManagerProps) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [users, setUsers] = useState<SystemUser[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Load registered users list
  useEffect(() => {
    loadUsersList();
  }, [isDbConnected]);

  const loadUsersList = async () => {
    // Start with local storage
    let localUsers: SystemUser[] = [];
    const localStr = localStorage.getItem("app_system_users");
    if (localStr) {
      try {
        localUsers = JSON.parse(localStr);
      } catch (e) {}
    }

    // Default mohamed user if empty
    if (localUsers.length === 0) {
      localUsers = [
        {
          id: "mohamed-default",
          username: "mohamed",
          passwordHash: "123456",
          createdAt: new Date().toISOString(),
        },
      ];
    }

    setUsers(localUsers);

    // Sync from Firestore if online
    if (isDbConnected) {
      try {
        const querySnapshot = await getDocs(collection(db, "app_system_users"));
        const cloudUsers: SystemUser[] = [];
        querySnapshot.forEach((docSnap) => {
          cloudUsers.push(docSnap.data() as SystemUser);
        });

        if (cloudUsers.length > 0) {
          // Merge based on unique usernames
          const mergedRecord: Record<string, SystemUser> = {};
          localUsers.forEach((u) => {
            mergedRecord[u.username.toLowerCase()] = u;
          });
          cloudUsers.forEach((u) => {
            mergedRecord[u.username.toLowerCase()] = u;
          });

          const finalList = Object.values(mergedRecord);
          setUsers(finalList);
          localStorage.setItem("app_system_users", JSON.stringify(finalList));
        }
      } catch (err) {
        console.warn("Could not load users list from Firestore directly", err);
      }
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    const normUsername = username.trim().toLowerCase();
    const cleanPassword = password.trim();

    if (!normUsername || !cleanPassword) {
      setError("يرجى ملء جميع الحقول المطلوبة.");
      return;
    }

    if (cleanPassword.length < 4) {
      setError("الرقم السري قصير للغاية! يرجى إدخال 4 رموز على الأقل لحماية الحساب.");
      return;
    }

    // Check if user already exists
    const exists = users.some((u) => u.username.toLowerCase() === normUsername);
    if (exists) {
      setError("اسم المستخدم هذا مسجل بالفعل لعميل آخر! اختر اسماً مميزاً آخر.");
      return;
    }

    setLoading(true);

    const newUser: SystemUser = {
      id: `${normUsername}-${Date.now()}`,
      username: username.trim(),
      passwordHash: cleanPassword,
      createdAt: new Date().toISOString(),
    };

    try {
      const updatedList = [...users, newUser];

      // Update memory and LocalStorage cache
      setUsers(updatedList);
      localStorage.setItem("app_system_users", JSON.stringify(updatedList));

      // Update Firestore if available
      if (isDbConnected) {
        await setDoc(doc(db, "app_system_users", normUsername), newUser);
      }

      setSuccess(`تم بنجاح تسجيل وإنشاء حساب المستخدم الجديد: "${username}" 🛡️`);
      setUsername("");
      setPassword("");
    } catch (err) {
      console.error(err);
      setError("عذراً! حدث خطأ أثناء تشفير أو مزامنة الحساب سحابياً.");
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteUser = async (userId: string, targetUsername: string) => {
    if (targetUsername.toLowerCase() === "mohamed") {
      alert("غير مسموح بحذف الحساب الإداري الأساسي (mohamed) لأمان السيستم.");
      return;
    }

    if (targetUsername === currentUser) {
      alert("لا يمكنك حذف حسابك الحالي الجاري استخدامه لتسجيل الدخول.");
      return;
    }

    if (!confirm(`هل أنت متأكد من حذف حساب المستخدم: "${targetUsername}" نهائياً من السيستم؟`)) {
      return;
    }

    setError(null);
    setSuccess(null);

    try {
      const updated = users.filter((u) => u.id !== userId);
      setUsers(updated);
      localStorage.setItem("app_system_users", JSON.stringify(updated));

      if (isDbConnected) {
        await deleteDoc(doc(db, "app_system_users", targetUsername.toLowerCase()));
      }

      setSuccess(`تم حذف حساب المستخدم "${targetUsername}" وتصفيته بنجاح.`);
    } catch (err) {
      setError("فشل حذف الحساب من السحابة.");
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm" style={{ direction: "rtl" }}>
      <div 
        className="relative w-full max-w-2xl bg-[#0F0A0B] border border-[#5C0617]/55 rounded-2xl shadow-xl overflow-hidden animate-fade-in"
      >
        {/* Silver accent line */}
        <div className="h-1 bg-gradient-to-r from-slate-400 via-slate-100 to-slate-400 w-full" />

        {/* Modal Header */}
        <div className="p-4 md:p-5 border-b border-charcoal-805 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-1.5 bg-[#5C0617] text-white border border-slate-300/20 rounded-lg">
              <ShieldPlus size={16} />
            </div>
            <div>
              <h3 className="font-extrabold text-white text-xs md:text-sm">إدارة حسابات الحماية والمستخدمين</h3>
              <p className="text-[10px] text-charcoal-350">تسجيل وتأمين حسابات الباب الخلفي وإمكانية الدخول</p>
            </div>
          </div>
          <button 
            onClick={onClose} 
            className="p-1.5 rounded-lg bg-charcoal-850 hover:bg-[#5C0617]/40 text-charcoal-300 hover:text-white transition-all cursor-pointer border border-charcoal-800"
          >
            <X size={15} />
          </button>
        </div>

        {/* Modal Content */}
        <div className="p-5 md:p-6 space-y-5 max-h-[75vh] overflow-y-auto">
          
          <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
            {/* Create User Form Section */}
            <div className="md:col-span-5 space-y-3.5 bg-black/40 p-4 border border-charcoal-850 rounded-xl">
              <h4 className="text-xs font-black text-gold-400 border-b border-[#5C0617]/20 pb-1.5">
                تثبيت حساب مستخدم جديد
              </h4>

              <form onSubmit={handleCreateUser} className="space-y-3">
                <div className="space-y-1 text-right">
                  <label className="text-[10px] font-bold text-slate-300">اسم المستخدم:</label>
                  <div className="relative">
                    <input
                      type="text"
                      required
                      placeholder="مثال: ahmad_finance"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      className="w-full px-3 py-1.5 text-right font-medium text-xs rounded-lg border border-charcoal-700 bg-charcoal-950 text-white outline-none focus:border-[#5C0617] text-right"
                    />
                  </div>
                </div>

                <div className="space-y-1 text-right">
                  <label className="text-[10px] font-bold text-slate-300">كلمة المرور:</label>
                  <div className="relative">
                    <input
                      type="text"
                      required
                      placeholder="مثال: 987654"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full px-3 py-1.5 text-xs rounded-lg border border-charcoal-700 bg-charcoal-950 text-white outline-none focus:border-[#5C0617] font-mono text-right"
                    />
                  </div>
                </div>

                {error && (
                  <div className="p-2 text-[9px] bg-red-950/40 text-red-300 rounded border border-red-900/30 font-bold">
                    {error}
                  </div>
                )}

                {success && (
                  <div className="p-2 text-[9px] bg-emerald-950/40 text-emerald-300 rounded border border-emerald-900/30 gap-1 flex items-center">
                    <CheckCircle size={11} className="text-emerald-400" />
                    <span className="font-bold">{success}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full mt-2 bg-[#5C0617] hover:bg-[#800020] text-white text-[11px] font-bold py-1.5 px-3 rounded-lg flex items-center justify-center gap-1.5 cursor-pointer transition-all border border-slate-300/10 active:scale-95"
                >
                  <UserPlus size={12} />
                  <span>توليد وتسجيل الحساب</span>
                </button>
              </form>
            </div>

            {/* Current Users List Section */}
            <div className="md:col-span-7 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-black text-white">الحسابات الحالية المسجلة بالبرنامج</h4>
                <span className="text-[9px] text-[#A9A9A9] border border-charcoal-800 px-1.5 py-0.5 rounded bg-charcoal-950">
                  عدد العملاء: {users.length}
                </span>
              </div>

              <div className="border border-charcoal-800 rounded-xl overflow-hidden bg-black/20">
                <table className="w-full text-right text-[11px]">
                  <thead>
                    <tr className="bg-charcoal-950 text-[#A9A9A9] font-bold border-b border-charcoal-800">
                      <th className="p-2">اسم المستخدم</th>
                      <th className="p-2">الرقم السري</th>
                      <th className="p-2">تاريخ الإنشاء</th>
                      <th className="p-2 text-center">تصفية</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-charcoal-805">
                    {users.map((item) => (
                      <tr key={item.id} className="hover:bg-charcoal-850/30 transition-colors">
                        <td className="p-2 font-black text-white">
                          <span className="flex items-center gap-1">
                            <span className={`w-1.5 h-1.5 rounded-full ${item.username === currentUser ? "bg-emerald-500" : "bg-[#c0c0c0]"}`} />
                            <span>{item.username}</span>
                          </span>
                        </td>
                        <td className="p-2 font-mono text-gold-400 font-extrabold">{item.passwordHash}</td>
                        <td className="p-2 text-charcoal-400 font-mono text-[9px]">
                          {new Date(item.createdAt).toLocaleDateString("ar-EG")}
                        </td>
                        <td className="p-2 text-center">
                          <button
                            onClick={() => handleDeleteUser(item.id, item.username)}
                            disabled={item.username.toLowerCase() === "mohamed" || item.username === currentUser}
                            className={`p-1 rounded ${
                              item.username.toLowerCase() === "mohamed" || item.username === currentUser
                                ? "text-charcoal-600 cursor-not-allowed"
                                : "text-rose-400 hover:bg-rose-950/20 cursor-pointer hover:text-rose-300"
                            } transition-all`}
                            title="حذف هذا المستخدم نهائياً"
                          >
                            <Trash2 size={11} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

        </div>

        {/* Footer info text */}
        <div className="p-3 bg-charcoal-950/60 border-t border-charcoal-805 text-center text-[9px] text-[#A9A9A9] font-medium">
          ملاحظة: تتيح الواجهة للمدراء إضافة أي حسابات جديدة للتحقق منها، والولوج بها لحماية البيانات والحفاظ المرجعي الدائم.
        </div>
      </div>
    </div>
  );
}

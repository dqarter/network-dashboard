"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import {
  Activity,
  ShieldCheck,
  WifiOff,
  AlertTriangle,
  Server,
  CheckCircle2,
  Zap,
  Clock,
  ActivitySquare,
  BarChart3,
} from "lucide-react";

const ADMIN_PASSWORD = "2275";

export default function Dashboard() {
  const [devices, setDevices] = useState([]);
  const [recentDrops, setRecentDrops] = useState(0); // Son 15 dk kopma sayısı
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [passwordInput, setPasswordInput] = useState("");
  const [loading, setLoading] = useState(true);

  const handleLogin = (e) => {
    e.preventDefault();
    if (passwordInput === ADMIN_PASSWORD) setIsAuthenticated(true);
    else alert("Hatalı Şifre!");
  };

  useEffect(() => {
    if (!isAuthenticated) return;

    const fetchInitialData = async () => {
      // 1. Cihazları Çek
      const { data: devs } = await supabase
        .from("devices")
        .select("*")
        .order("name", { ascending: true });
      if (devs) setDevices(devs);

      // 2. Son 15 Dakikadaki Kopmaları Çek
      const fifteenMinsAgo = new Date(Date.now() - 15 * 60000).toISOString();
      const { data: logs } = await supabase
        .from("ping_logs")
        .select("*")
        .gte("created_at", fifteenMinsAgo)
        .eq("status", "KOPTU");

      if (logs) setRecentDrops(logs.length);
      setLoading(false);
    };

    fetchInitialData();
    // Her 1 dakikada bir 15 dakikalık istatistiği güncelle
    const interval = setInterval(fetchInitialData, 60000);

    // Cihazlar için Gerçek Zamanlı Abonelik (Anında Güncelleme)
    const channel = supabase
      .channel("schema-db-changes")
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "devices" },
        (payload) => {
          setDevices((current) =>
            current.map((dev) =>
              dev.id === payload.new.id ? payload.new : dev,
            ),
          );
        },
      )
      .subscribe();

    return () => {
      clearInterval(interval);
      supabase.removeChannel(channel);
    };
  }, [isAuthenticated]);

  const totalDevices = devices.length;
  const offlineDevices = devices.filter(
    (d) => d.current_status === "KOPTU" || d.last_latency_ms === -1,
  ).length;
  const warningDevices = devices.filter(
    (d) => d.last_latency_ms > 100 && d.current_status !== "KOPTU",
  ).length;
  const onlineDevices = totalDevices - offlineDevices - warningDevices;

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4 relative overflow-hidden">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-blue-600/20 rounded-full blur-[100px] pointer-events-none"></div>
        <form
          onSubmit={handleLogin}
          className="bg-slate-900/80 backdrop-blur-xl p-8 rounded-2xl border border-slate-800 w-full max-w-md shadow-2xl relative z-10"
        >
          <div className="flex justify-center mb-6">
            <div className="p-4 bg-blue-500/10 rounded-full border border-blue-500/20">
              <ShieldCheck className="w-12 h-12 text-blue-400" />
            </div>
          </div>
          <h1 className="text-2xl font-bold text-white text-center mb-2">
            Kütahya NOC
          </h1>
          <input
            type="password"
            placeholder="Sistem Şifresi"
            className="w-full bg-slate-950/50 border border-slate-700 text-white px-4 py-3 rounded-xl mb-6 focus:outline-none focus:border-blue-500"
            value={passwordInput}
            onChange={(e) => setPasswordInput(e.target.value)}
          />
          <button
            type="submit"
            className="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold py-3 px-4 rounded-xl shadow-lg"
          >
            Sisteme Bağlan
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-300 p-4 md:p-8 font-sans selection:bg-blue-500/30 relative">
      <div className="fixed top-0 left-1/2 -translate-x-1/2 w-200 h-75 bg-blue-600/5 rounded-full blur-[120px] pointer-events-none"></div>
      <div className="max-w-6xl mx-auto relative z-10">
        <header className="flex flex-col md:flex-row items-start md:items-center justify-between mb-8 pb-6 border-b border-slate-800/60 gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-transparent bg-clip-text bg-linear-to-r from-white to-slate-400 flex items-center gap-3">
              <Activity className="text-blue-500 animate-pulse" /> Kütahya Ağ
              İzleme
            </h1>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/raporlar"
              className="flex items-center gap-2 bg-blue-600/10 hover:bg-blue-600/20 text-blue-400 px-4 py-2 rounded-xl border border-blue-500/20 transition-all text-sm font-semibold"
            >
              <BarChart3 className="w-4 h-4" /> Detaylı Raporlar
            </Link>
            <div className="flex items-center gap-2 bg-slate-900/80 px-5 py-2.5 rounded-2xl border border-slate-800 shadow-lg">
              {/* ... sistem aktif yazısı ... */}
            </div>
          </div>
        </header>

        {/* İSTATİSTİK KARTLARI (Yeni 15 Dk Kartı Eklendi) */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-8">
          <div className="bg-slate-900/50 border border-slate-800/60 p-5 rounded-2xl flex items-center gap-4">
            <div className="p-3 bg-blue-500/10 rounded-xl text-blue-400">
              <Server className="w-6 h-6" />
            </div>
            <div>
              <p className="text-slate-500 text-xs font-semibold uppercase tracking-wider mb-1">
                Toplam
              </p>
              <p className="text-xl font-bold text-white">{totalDevices}</p>
            </div>
          </div>
          <div className="bg-slate-900/50 border border-slate-800/60 p-5 rounded-2xl flex items-center gap-4">
            <div className="p-3 bg-emerald-500/10 rounded-xl text-emerald-400">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div>
              <p className="text-slate-500 text-xs font-semibold uppercase tracking-wider mb-1">
                Kusursuz
              </p>
              <p className="text-xl font-bold text-white">{onlineDevices}</p>
            </div>
          </div>
          <div className="bg-slate-900/50 border border-slate-800/60 p-5 rounded-2xl flex items-center gap-4">
            <div className="p-3 bg-amber-500/10 rounded-xl text-amber-400">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div>
              <p className="text-slate-500 text-xs font-semibold uppercase tracking-wider mb-1">
                Uyarı
              </p>
              <p className="text-xl font-bold text-white">{warningDevices}</p>
            </div>
          </div>
          <div className="bg-slate-900/50 border border-slate-800/60 p-5 rounded-2xl flex items-center gap-4">
            <div className="p-3 bg-rose-500/10 rounded-xl text-rose-400">
              <WifiOff className="w-6 h-6" />
            </div>
            <div>
              <p className="text-slate-500 text-xs font-semibold uppercase tracking-wider mb-1">
                Çevrimdışı
              </p>
              <p className="text-xl font-bold text-white">{offlineDevices}</p>
            </div>
          </div>
          {/* YENİ: Son 15 Dakika Olayları */}
          <div className="bg-linear-to-br from-slate-900 to-rose-950/30 border border-rose-900/50 p-5 rounded-2xl flex items-center gap-4 shadow-[0_0_15px_rgba(225,29,72,0.1)]">
            <div className="p-3 bg-rose-500/20 rounded-xl text-rose-400">
              <ActivitySquare className="w-6 h-6" />
            </div>
            <div>
              <p className="text-rose-400/80 text-xs font-bold uppercase tracking-wider mb-1">
                15 Dk. Kopma
              </p>
              <p className="text-xl font-bold text-white">
                {recentDrops}{" "}
                <span className="text-sm font-normal text-slate-400">olay</span>
              </p>
            </div>
          </div>
        </div>

        {/* TABLO ALANI */}
        {loading ? (
          <div className="text-center py-20 text-slate-500">
            <Zap className="w-8 h-8 animate-bounce text-blue-500 mx-auto mb-4" />{" "}
            Yükleniyor...
          </div>
        ) : (
          <div className="bg-slate-900/80 backdrop-blur-md rounded-2xl border border-slate-800/80 overflow-hidden shadow-2xl">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-950/80 text-slate-400 text-xs uppercase tracking-widest border-b border-slate-800">
                  <th className="px-6 py-5 font-semibold">Cihaz</th>
                  <th className="px-6 py-5 font-semibold">IP Adresi</th>
                  <th className="px-6 py-5 font-semibold text-center">Durum</th>
                  <th className="px-6 py-5 font-semibold text-right">
                    Gecikme
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/50">
                {devices.map((device) => {
                  const isOffline =
                    device.current_status === "KOPTU" ||
                    device.last_latency_ms === -1;
                  const isWarning = device.last_latency_ms > 100;
                  const pingPercentage = isOffline
                    ? 0
                    : Math.min((device.last_latency_ms / 150) * 100, 100);

                  return (
                    <tr
                      key={device.id}
                      className="hover:bg-slate-800/40 transition-all group"
                    >
                      <td className="px-6 py-5">
                        <div className="flex items-center gap-3">
                          <div
                            className={`w-2 h-2 rounded-full ${isOffline ? "bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.8)]" : isWarning ? "bg-amber-500" : "bg-emerald-500"}`}
                          ></div>
                          <span className="font-semibold text-slate-200">
                            {device.name}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-5">
                        <span className="bg-slate-950/50 px-3 py-1.5 rounded-lg font-mono text-slate-400 text-sm border border-slate-800/50">
                          {device.ip_address}
                        </span>
                      </td>
                      <td className="px-6 py-5 flex justify-center">
                        {isOffline ? (
                          <span className="flex gap-1.5 bg-rose-500/10 text-rose-400 px-3 py-1.5 rounded-lg text-xs font-bold border border-rose-500/20 w-28 justify-center">
                            <WifiOff className="w-3.5 h-3.5" /> KOPTU
                          </span>
                        ) : isWarning ? (
                          <span className="flex gap-1.5 bg-amber-500/10 text-amber-400 px-3 py-1.5 rounded-lg text-xs font-bold border border-amber-500/20 w-28 justify-center">
                            <AlertTriangle className="w-3.5 h-3.5" /> UYARI
                          </span>
                        ) : (
                          <span className="flex gap-1.5 bg-emerald-500/10 text-emerald-400 px-3 py-1.5 rounded-lg text-xs font-bold border border-emerald-500/20 w-28 justify-center">
                            <CheckCircle2 className="w-3.5 h-3.5" /> ONLİNE
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-5 text-right">
                        <div className="flex flex-col items-end gap-1.5">
                          {isOffline ? (
                            <span className="text-rose-500 font-mono font-bold text-sm">
                              TIMEOUT
                            </span>
                          ) : (
                            <>
                              <span
                                className={`font-mono font-bold text-sm ${isWarning ? "text-amber-400" : "text-emerald-400"}`}
                              >
                                {device.last_latency_ms}{" "}
                                <span className="text-xs text-slate-500">
                                  ms
                                </span>
                              </span>
                              <div className="w-20 h-1.5 bg-slate-800 rounded-full overflow-hidden">
                                <div
                                  className={`h-full transition-all duration-500 rounded-full ${isWarning ? "bg-amber-400" : "bg-emerald-400"}`}
                                  style={{ width: `${pingPercentage}%` }}
                                ></div>
                              </div>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

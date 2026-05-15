// src/app/raporlar/page.js - Gelişmiş Versiyon
'use client'
import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { FileText, ArrowLeft, AlertOctagon, Activity, Clock, ShieldCheck, Zap } from 'lucide-react'
import Link from 'next/link'

export default function Reports() {
  const [reportData, setReportData] = useState([])
  const [globalStats, setGlobalStats] = useState({ totalLogs: 0, totalDrops: 0, lossRate: 0, avgStability: 0 })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchReports = async () => {
      const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()
      const { data: devices } = await supabase.from('devices').select('id, name, ip_address')
      const { data: logs } = await supabase.from('ping_logs').select('*').gte('created_at', twentyFourHoursAgo)

      if (devices && logs) {
        let totalLogs = logs.length
        let totalDrops = logs.filter(l => l.status === 'KOPTU').length
        
        const analysis = devices.map(device => {
          const deviceLogs = logs.filter(l => l.device_id === device.id)
          const drops = deviceLogs.filter(l => l.status === 'KOPTU').length
          const successLogs = deviceLogs.length - drops
          
          // Kararlılık Puanı (Uptime %)
          const stability = deviceLogs.length > 0 ? ((successLogs / deviceLogs.length) * 100).toFixed(2) : 100
          
          return {
            ...device,
            totalLogs: deviceLogs.length,
            drops,
            stability,
            avgLatency: deviceLogs.length > 0 ? (deviceLogs.reduce((acc, curr) => acc + (curr.latency_ms > 0 ? curr.latency_ms : 0), 0) / (deviceLogs.length - drops || 1)).toFixed(1) : 0
          }
        }).sort((a, b) => a.stability - b.stability)

        const avgStability = (analysis.reduce((acc, curr) => acc + parseFloat(curr.stability), 0) / devices.length).toFixed(2)
        setGlobalStats({ totalLogs, totalDrops, lossRate: ((totalDrops / totalLogs) * 100).toFixed(2), avgStability })
        setReportData(analysis)
      }
      setLoading(false)
    }
    fetchReports()
  }, [])

  return (
    <div className="min-h-screen bg-slate-950 text-slate-300 p-4 md:p-8">
      <div className="max-w-6xl mx-auto">
        <header className="flex items-center justify-between mb-10 pb-6 border-b border-slate-800">
          <div>
            <h1 className="text-3xl font-bold text-white flex items-center gap-3">
              <FileText className="text-blue-500" /> Şebeke Sağlık Raporu
            </h1>
            <p className="text-slate-500 mt-2">Son 24 saatlik derinlemesine performans analizi</p>
          </div>
          <Link href="/" className="bg-slate-900 border border-slate-800 px-4 py-2 rounded-xl flex items-center gap-2 hover:bg-slate-800">
            <ArrowLeft className="w-4 h-4" /> Geri Dön
          </Link>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-10">
          <StatCard title="Toplam Ölçüm" value={globalStats.totalLogs} icon={<Activity className="text-blue-400" />} />
          <StatCard title="Kritik Kesinti" value={globalStats.totalDrops} icon={<AlertOctagon className="text-rose-400" />} />
          <StatCard title="Genel Kayıp" value={`%${globalStats.lossRate}`} icon={<Zap className="text-amber-400" />} />
          <StatCard title="Kararlılık" value={`%${globalStats.avgStability}`} icon={<ShieldCheck className="text-emerald-400" />} />
        </div>

        <div className="bg-slate-900/50 border border-slate-800 rounded-2xl overflow-hidden">
          <table className="w-full text-left">
            <thead className="bg-slate-950 text-xs uppercase text-slate-500 tracking-wider">
              <tr>
                <th className="px-6 py-4">Düğüm</th>
                <th className="px-6 py-4 text-center">Kararlılık Puanı</th>
                <th className="px-6 py-4 text-center">Ort. Gecikme</th>
                <th className="px-6 py-4 text-right">Durum Grafiği</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/50">
              {reportData.map(dev => (
                <tr key={dev.id} className="hover:bg-slate-800/30 transition-colors">
                  <td className="px-6 py-5">
                    <div className="font-bold text-slate-100">{dev.name}</div>
                    <div className="text-xs font-mono text-slate-500">{dev.ip_address}</div>
                  </td>
                  <td className="px-6 py-5 text-center">
                    <div className="text-lg font-bold text-white">%{dev.stability}</div>
                    <div className="text-[10px] text-slate-500 uppercase font-bold tracking-tighter">Uptime Score</div>
                  </td>
                  <td className="px-6 py-5 text-center font-mono">{dev.avgLatency} ms</td>
                  <td className="px-6 py-5 text-right">
                    <div className="flex items-center justify-end gap-2">
                       <div className="w-32 h-2 bg-slate-800 rounded-full overflow-hidden">
                          <div className={`h-full ${parseFloat(dev.stability) > 95 ? 'bg-emerald-500' : 'bg-rose-500'}`} style={{width: `${dev.stability}%`}}></div>
                       </div>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

function StatCard({ title, value, icon }) {
  return (
    <div className="bg-slate-900/40 border border-slate-800 p-5 rounded-2xl shadow-lg">
      <div className="flex items-center gap-3 mb-3 text-sm font-semibold text-slate-500">{icon} {title}</div>
      <div className="text-2xl font-bold text-white">{value}</div>
    </div>
  )
}
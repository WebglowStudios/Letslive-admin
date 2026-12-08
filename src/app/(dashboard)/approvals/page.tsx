"use client";

import { useState, useEffect } from "react";
import { api } from "@/lib/api";
import { useRole } from "@/hooks/usePermission";
import { Check, X, Eye, MapPin, Package, Star } from "lucide-react";
import { formatDate } from "@/lib/utils";
import ApprovalDiffViewer, { ApprovalRequestItem } from "@/components/approvals/ApprovalDiffViewer";

export default function ApprovalsPage() {
  const currentRole = useRole();
  const isAdmin = currentRole === "admin";
  const [approvals, setApprovals] = useState<ApprovalRequestItem[]>([]);
  const [destinationMap, setDestinationMap] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [selectedApproval, setSelectedApproval] = useState<ApprovalRequestItem | null>(null);
  
  const fetchApprovals = async () => {
    try {
      const [appRes, destRes] = await Promise.all([
        api.get('/approvals'),
        api.get('/destinations?limit=200&admin=true').catch(() => ({ data: [] })),
      ]);
      setApprovals(appRes.data?.data || appRes.data || []);
      const destList = destRes?.data?.data || destRes?.data || [];
      if (Array.isArray(destList)) {
        const map: Record<string, string> = {};
        for (const d of destList) {
          if (d?._id && d?.name) {
            map[String(d._id)] = d.country ? `${d.name} (${d.country})` : d.name;
          }
        }
        setDestinationMap(map);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchApprovals(); }, []);

  const handleApprove = async (id: string) => {
    if (!confirm("Are you sure you want to approve and publish these changes?")) return;
    try {
      await api.put(`/approvals/${id}/approve`);
      fetchApprovals();
      setSelectedApproval(null);
    } catch (err: any) {
      alert(err.response?.data?.message || "Failed to approve");
    }
  };

  const handleReject = async (id: string) => {
    const reason = prompt("Enter a reason for rejection (optional):");
    if (reason === null) return;
    try {
      await api.put(`/approvals/${id}/reject`, { reviewNotes: reason });
      fetchApprovals();
      setSelectedApproval(null);
    } catch (err: any) {
      alert(err.response?.data?.message || "Failed to reject");
    }
  };

  if (loading) return <div className="p-8 text-center text-slate-500">Loading approvals...</div>;

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Pending Approvals</h1>
          <p className="text-sm text-slate-500 mt-1">Review content changes requested by staff.</p>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <table className="w-full">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-5 py-3 text-left">Request Type</th>
              <th className="px-5 py-3 text-left">Requested By</th>
              <th className="px-5 py-3 text-left">Date</th>
              <th className="px-5 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {approvals.length === 0 ? (
              <tr><td colSpan={4} className="text-center py-8 text-slate-500 text-sm">No pending approvals.</td></tr>
            ) : approvals.map(app => (
              <tr key={app._id} className="hover:bg-slate-50">
                <td className="px-5 py-4">
                  <div className="flex items-center gap-2.5">
                    {app.entityType === 'Package' ? (
                      <Package size={16} className="text-indigo-500 shrink-0" />
                    ) : app.entityType === 'Review' ? (
                      <Star size={16} className="text-amber-500 fill-amber-500 shrink-0" />
                    ) : (
                      <MapPin size={16} className="text-teal-500 shrink-0" />
                    )}
                    <div>
                      <p className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
                        <span>{app.action.toUpperCase()} {app.entityType}</span>
                        {app.entityType === 'Review' && (
                          <span className="text-[10px] px-1.5 py-0.2 rounded font-extrabold bg-amber-100 text-amber-800">
                            {app.payload?.rating || 5}★
                          </span>
                        )}
                      </p>
                      <p className="text-xs text-slate-500 truncate max-w-xs">
                        {app.entityType === 'Review'
                          ? `${app.payload?.reviewerName || 'Customer'} • ${app.payload?.platform || 'Google'} • ${app.payload?.packageName || 'Tour'}`
                          : (app.entityId?.name || app.payload?.name || "Unnamed Item")}
                      </p>
                    </div>
                  </div>
                </td>
                <td className="px-5 py-4">
                  <p className="text-sm font-medium text-slate-700">{app.requestedBy?.firstName} {app.requestedBy?.lastName}</p>
                  <p className="text-[10px] uppercase font-bold text-slate-400">{app.requestedBy?.role?.replace('-', ' ')}</p>
                </td>
                <td className="px-5 py-4 text-sm text-slate-600">
                  {formatDate(app.createdAt)}
                </td>
                <td className="px-5 py-4 text-right">
                  <button onClick={() => setSelectedApproval(app)} className="px-3 py-1.5 bg-blue-50 text-blue-700 rounded-lg text-xs font-semibold hover:bg-blue-100 flex items-center gap-1 ml-auto">
                    <Eye size={14} /> Review
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Review Modal */}
      {selectedApproval && (
        <div className="fixed inset-0 bg-slate-900/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-5xl max-h-[90vh] flex flex-col shadow-2xl">
            <div className="p-5 border-b border-slate-100 flex justify-between items-center bg-slate-50 rounded-t-2xl">
              <div>
                <h3 className="font-bold text-slate-800 flex items-center gap-2">
                  Review: {selectedApproval.action.toUpperCase()} {selectedApproval.entityType}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Requested by {selectedApproval.requestedBy?.firstName} {selectedApproval.requestedBy?.lastName}
                  {(selectedApproval.entityId?.name || selectedApproval.payload?.name) && (
                    <span className="ml-1.5 font-semibold text-slate-700">
                      — {selectedApproval.entityId?.name || selectedApproval.payload?.name}
                    </span>
                  )}
                </p>
              </div>
              <button onClick={() => setSelectedApproval(null)} className="text-slate-400 hover:text-slate-600"><X size={20} /></button>
            </div>
            <div className="p-5 overflow-y-auto flex-1 bg-slate-50/50">
              <div className="w-full max-w-full">
                <ApprovalDiffViewer approval={selectedApproval} destinationMap={destinationMap} />
              </div>
            </div>
            <div className="p-5 border-t border-slate-100 flex justify-end gap-3 bg-white rounded-b-2xl">
              <button onClick={() => setSelectedApproval(null)} className="px-4 py-2 border border-slate-200 text-slate-600 rounded-xl text-sm font-semibold hover:bg-slate-50">Cancel</button>
              {isAdmin && (
                <>
                  <button onClick={() => handleReject(selectedApproval._id)} className="px-4 py-2 bg-red-50 text-red-600 rounded-xl text-sm font-semibold hover:bg-red-100 flex items-center gap-1.5">
                    <X size={16} /> Reject
                  </button>
                  <button onClick={() => handleApprove(selectedApproval._id)} className="px-4 py-2 bg-emerald-600 text-white rounded-xl text-sm font-semibold hover:bg-emerald-700 flex items-center gap-1.5">
                    <Check size={16} /> Approve & Publish
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

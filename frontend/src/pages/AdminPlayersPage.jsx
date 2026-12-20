import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Plus,
  Edit2,
  Trash2,
  Search,
  Filter,
  Check,
  X,
  Shield,
  Layers,
  Sparkles,
  ToggleLeft,
  ToggleRight,
  AlertCircle,
} from 'lucide-react';
import { adminAPI, playerAPI } from '../api/client';

export const AdminPlayersPage = () => {
  const [players, setPlayers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [filterOptions, setFilterOptions] = useState(null);

  // Modal State
  const [showModal, setShowModal] = useState(false);
  const [editingPlayer, setEditingPlayer] = useState(null);
  const [formData, setFormData] = useState({
    fullName: '',
    imageUrl: '',
    country: 'India',
    battingStyle: 'Right-hand bat',
    bowlingStyle: 'Right-arm medium',
    playerRole: 'BATTER',
    iplTeam: 'CSK',
    isOverseas: false,
    basePriceCr: '2.00',
    isActive: true,
  });
  const [modalError, setModalError] = useState('');
  const [actionSuccess, setActionSuccess] = useState('');

  const loadPlayers = async () => {
    try {
      setLoading(true);
      const [pRes, fRes] = await Promise.all([
        playerAPI.getPlayers({ size: 200 }),
        playerAPI.getFilterOptions(),
      ]);
      if (pRes?.success) setPlayers(pRes.data.content || []);
      if (fRes?.success) setFilterOptions(fRes.data);
    } catch (err) {
      console.error('Failed to load players', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPlayers();
  }, []);

  const openAddModal = () => {
    setEditingPlayer(null);
    setFormData({
      fullName: '',
      imageUrl: '',
      country: 'India',
      battingStyle: 'Right-hand bat',
      bowlingStyle: 'Right-arm medium',
      playerRole: 'BATTER',
      iplTeam: 'CSK',
      isOverseas: false,
      basePriceCr: '2.00',
      isActive: true,
    });
    setModalError('');
    setShowModal(true);
  };

  const openEditModal = (p) => {
    setEditingPlayer(p);
    setFormData({
      fullName: p.fullName,
      imageUrl: p.imageUrl,
      country: p.country,
      battingStyle: p.battingStyle || '',
      bowlingStyle: p.bowlingStyle || '',
      playerRole: p.playerRole,
      iplTeam: p.iplTeam,
      isOverseas: p.isOverseas || false,
      basePriceCr: String(p.basePriceCr),
      isActive: p.isActive !== false,
    });
    setModalError('');
    setShowModal(true);
  };

  const handleSavePlayer = async (e) => {
    e.preventDefault();
    setModalError('');
    setActionSuccess('');

    try {
      const payload = {
        ...formData,
        basePriceCr: Number(formData.basePriceCr),
      };

      if (editingPlayer) {
        await adminAPI.updatePlayer(editingPlayer.id, payload);
        setActionSuccess(`Player '${formData.fullName}' updated successfully!`);
      } else {
        await adminAPI.addPlayer(payload);
        setActionSuccess(`Player '${formData.fullName}' added successfully!`);
      }
      setShowModal(false);
      loadPlayers();
    } catch (err) {
      console.error('Failed to save player', err);
      setModalError(err?.response?.data?.message || 'Failed to save player');
    }
  };

  const handleDeletePlayer = async (p) => {
    if (!window.confirm(`Are you sure you want to delete player '${p.fullName}'?`)) return;
    try {
      await adminAPI.deletePlayer(p.id);
      setActionSuccess(`Player '${p.fullName}' deleted successfully!`);
      loadPlayers();
    } catch (err) {
      alert(err?.response?.data?.message || 'Failed to delete player');
    }
  };

  const handleToggleActive = async (p) => {
    try {
      await adminAPI.togglePlayerActive(p.id);
      loadPlayers();
    } catch (err) {
      alert(err?.response?.data?.message || 'Failed to toggle player status');
    }
  };

  const filtered = players.filter((p) => {
    const matchesSearch = !search || p.fullName.toLowerCase().includes(search.toLowerCase()) || p.iplTeam.toLowerCase().includes(search.toLowerCase());
    const matchesRole = roleFilter === 'ALL' || p.playerRole === roleFilter;
    return matchesSearch && matchesRole;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6 animate-fade-in text-slate-100">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-xs text-slate-400 mb-1">
            <Link to="/admin" className="hover:text-amber-400 transition">Admin Console</Link>
            <span>/</span>
            <span className="text-amber-400 font-semibold">Player Management</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight flex items-center gap-3">
            <Layers className="w-8 h-8 text-amber-400" />
            <span>Player Pools & Catalogue</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Super Admin exclusive: create, edit, deactivate, or delete players available for auction.
          </p>
        </div>

        <button
          onClick={openAddModal}
          className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-black font-black text-xs shadow-lg shadow-amber-500/20 transition flex items-center space-x-2 shrink-0"
        >
          <Plus className="w-4 h-4 stroke-[3]" />
          <span>Add New Player</span>
        </button>
      </div>

      {actionSuccess && (
        <div className="rounded-2xl bg-emerald-950/60 border border-emerald-500/60 p-4 text-xs font-bold text-emerald-300">
          {actionSuccess}
        </div>
      )}

      {/* Filter Bar */}
      <div className="bg-[#121829] border border-slate-800 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="flex-1 flex items-center space-x-3 bg-slate-900 border border-slate-700/80 rounded-xl px-3 py-2">
          <Search className="w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search players by name, IPL franchise..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="bg-transparent text-xs text-white placeholder-slate-500 focus:outline-none flex-1"
          />
        </div>

        <div className="flex items-center space-x-2 overflow-x-auto">
          {['ALL', 'BATTER', 'BOWLER', 'ALL_ROUNDER', 'WICKETKEEPER'].map((role) => (
            <button
              key={role}
              onClick={() => setRoleFilter(role)}
              className={`px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wider transition shrink-0 ${
                roleFilter === role
                  ? 'bg-amber-500 text-black shadow'
                  : 'bg-slate-900 text-slate-400 hover:text-white'
              }`}
            >
              {role.replace('_', ' ')}
            </button>
          ))}
        </div>
      </div>

      {/* Players Table */}
      <div className="bg-[#121829] border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <h3 className="text-base font-black text-white">Registered Players</h3>
          <span className="text-xs text-amber-400 font-mono font-bold bg-amber-500/10 px-3 py-1 rounded-full border border-amber-500/30">
            {filtered.length} Players Available
          </span>
        </div>

        {loading ? (
          <div className="py-12 flex justify-center">
            <div className="w-8 h-8 border-2 border-amber-500 border-t-transparent rounded-full animate-spin"></div>
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-12 text-slate-500 text-xs">
            No players found matching your query. Click "Add New Player" to add players.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                  <th className="pb-3 pl-2">Player</th>
                  <th className="pb-3">Role</th>
                  <th className="pb-3">Country</th>
                  <th className="pb-3">IPL Franchise</th>
                  <th className="pb-3 text-center">Base Price</th>
                  <th className="pb-3 text-center">Status</th>
                  <th className="pb-3 text-right pr-4">Admin Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {filtered.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-900/40 transition">
                    <td className="py-3 pl-2">
                      <div className="flex items-center space-x-3">
                        <img
                          src={p.imageUrl}
                          alt={p.fullName}
                          className="w-10 h-10 rounded-xl object-cover bg-slate-900 border border-slate-800"
                        />
                        <div>
                          <span className="font-extrabold text-white text-sm block">{p.fullName}</span>
                          <span className="text-[10px] text-slate-400">{p.battingStyle || '-'} • {p.bowlingStyle || '-'}</span>
                        </div>
                      </div>
                    </td>

                    <td className="py-3">
                      <span className="px-2 py-0.5 rounded-md bg-slate-800 text-slate-300 font-mono text-[10px] uppercase font-bold">
                        {p.playerRole}
                      </span>
                    </td>

                    <td className="py-3 text-slate-300 font-medium">
                      {p.country} {p.isOverseas && <span className="text-[9px] text-amber-400 uppercase font-mono ml-1 font-bold">(OS)</span>}
                    </td>

                    <td className="py-3">
                      <span className="px-2 py-0.5 rounded-md bg-purple-950/60 text-purple-300 border border-purple-800/50 font-mono text-[10px] font-bold">
                        {p.iplTeam}
                      </span>
                    </td>

                    <td className="py-3 text-center font-mono font-bold text-amber-400">
                      ₹{p.basePriceCr} Cr
                    </td>

                    <td className="py-3 text-center">
                      <button
                        onClick={() => handleToggleActive(p)}
                        className={`px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider ${
                          p.isActive !== false
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                            : 'bg-slate-800 text-slate-500 border border-slate-700'
                        }`}
                      >
                        {p.isActive !== false ? 'Active' : 'Inactive'}
                      </button>
                    </td>

                    <td className="py-3 text-right pr-4">
                      <div className="flex items-center justify-end space-x-2">
                        <button
                          onClick={() => openEditModal(p)}
                          className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition"
                          title="Edit Player"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDeletePlayer(p)}
                          className="p-1.5 rounded-lg bg-rose-950/60 hover:bg-rose-900 border border-rose-800/60 text-rose-300 hover:text-rose-100 transition"
                          title="Delete Player"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit Player Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
          <div className="bg-[#121829] border border-slate-700 rounded-3xl p-6 sm:p-8 max-w-xl w-full shadow-2xl relative max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <h3 className="text-lg font-black text-white">
                {editingPlayer ? 'Edit Player' : 'Add New Player to Catalogue'}
              </h3>
              <button
                onClick={() => setShowModal(false)}
                className="p-1.5 rounded-xl bg-slate-800 text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {modalError && (
              <div className="my-4 rounded-xl bg-rose-950/60 border border-rose-500/60 p-3 text-xs text-rose-300 font-bold">
                {modalError}
              </div>
            )}

            <form onSubmit={handleSavePlayer} className="space-y-4 my-4 text-xs">
              <div>
                <label className="text-[11px] font-bold text-slate-400 uppercase block mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Jasprit Bumrah"
                  value={formData.fullName}
                  onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-2 text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-bold text-slate-400 uppercase block mb-1">Role</label>
                  <select
                    value={formData.playerRole}
                    onChange={(e) => setFormData({ ...formData, playerRole: e.target.value })}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-500"
                  >
                    <option value="BATTER">Batter</option>
                    <option value="BOWLER">Bowler</option>
                    <option value="ALL_ROUNDER">All-Rounder</option>
                    <option value="WICKETKEEPER">Wicketkeeper</option>
                  </select>
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-400 uppercase block mb-1">Base Price (₹ Cr)</label>
                  <input
                    type="number"
                    step="0.10"
                    required
                    placeholder="2.00"
                    value={formData.basePriceCr}
                    onChange={(e) => setFormData({ ...formData, basePriceCr: e.target.value })}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-2 text-white font-mono focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-bold text-slate-400 uppercase block mb-1">IPL Franchise</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. MI, CSK, RCB, KKR"
                    value={formData.iplTeam}
                    onChange={(e) => setFormData({ ...formData, iplTeam: e.target.value.toUpperCase() })}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-2 text-white font-mono focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-400 uppercase block mb-1">Country</label>
                  <input
                    type="text"
                    required
                    placeholder="India, Australia, etc."
                    value={formData.country}
                    onChange={(e) => setFormData({ ...formData, country: e.target.value })}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-2 text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-bold text-slate-400 uppercase block mb-1">Batting Style</label>
                  <input
                    type="text"
                    placeholder="Right-hand bat"
                    value={formData.battingStyle}
                    onChange={(e) => setFormData({ ...formData, battingStyle: e.target.value })}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-2 text-white focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-400 uppercase block mb-1">Bowling Style</label>
                  <input
                    type="text"
                    placeholder="Right-arm fast"
                    value={formData.bowlingStyle}
                    onChange={(e) => setFormData({ ...formData, bowlingStyle: e.target.value })}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-2 text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-400 uppercase block mb-1">Player Photo URL</label>
                <input
                  type="url"
                  placeholder="https://..."
                  value={formData.imageUrl}
                  onChange={(e) => setFormData({ ...formData, imageUrl: e.target.value })}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-2 text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="flex items-center space-x-6 pt-2">
                <label className="flex items-center space-x-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.isOverseas}
                    onChange={(e) => setFormData({ ...formData, isOverseas: e.target.checked })}
                    className="rounded bg-slate-900 border-slate-700 text-amber-500 focus:ring-0"
                  />
                  <span className="text-slate-300">Overseas Player</span>
                </label>

                <label className="flex items-center space-x-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.isActive}
                    onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                    className="rounded bg-slate-900 border-slate-700 text-amber-500 focus:ring-0"
                  />
                  <span className="text-slate-300">Active for Auction</span>
                </label>
              </div>

              <div className="pt-4 border-t border-slate-800 flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2.5 rounded-xl bg-slate-800 text-slate-300 hover:text-white font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-black shadow-lg"
                >
                  Save Player
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

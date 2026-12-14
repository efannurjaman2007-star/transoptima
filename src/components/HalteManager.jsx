import React, { useState } from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  RotateCcw,
  Download,
  Search,
  MapPin,
  Users,
  Flag,
  X,
  Check,
  AlertCircle,
} from 'lucide-react';
import { isWithinIndonesiaBounds } from '../utils/routeDataProvider';

const EMPTY_FORM = {
  name: '',
  city: '',
  province: '',
  passengers: 85,
  lat: -6.9147,
  lng: 107.6098,
  address: '',
};

export default function HalteManager({
  stops,
  startId,
  endId,
  onAddStop,
  onUpdateStop,
  onDeleteStop,
  onChangeTerminals,
  onResetDefaults,
  onLoadClassicBandung,
  onExportStops,
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');

  const filteredStops = stops.filter((stop) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      stop.name.toLowerCase().includes(q) ||
      (stop.city || '').toLowerCase().includes(q) ||
      (stop.province || '').toLowerCase().includes(q) ||
      (stop.address || '').toLowerCase().includes(q)
    );
  });

  const openAddModal = () => {
    setEditingId(null);
    setFormData(EMPTY_FORM);
    setFormError('');
    setIsModalOpen(true);
  };

  const openEditModal = (stop) => {
    setEditingId(stop.id);
    setFormData({
      name: stop.name,
      city: stop.city || '',
      province: stop.province || '',
      passengers: stop.passengers,
      lat: stop.lat,
      lng: stop.lng,
      address: stop.address || '',
    });
    setFormError('');
    setIsModalOpen(true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmedName = formData.name.trim();
    const passengers = Number(formData.passengers);
    const lat = Number(formData.lat);
    const lng = Number(formData.lng);

    if (!trimmedName) {
      setFormError('Nama terminal / pemberhentian wajib diisi.');
      return;
    }
    if (Number.isNaN(passengers) || passengers < 0) {
      setFormError('Jumlah penumpang harus berupa angka >= 0.');
      return;
    }
    if (Number.isNaN(lat) || lat < -90 || lat > 90) {
      setFormError('Latitude harus berada di antara -90 hingga 90.');
      return;
    }
    if (Number.isNaN(lng) || lng < -180 || lng > 180) {
      setFormError('Longitude harus berada di antara -180 hingga 180.');
      return;
    }
    if (!isWithinIndonesiaBounds(lat, lng)) {
      setFormError(
        'Koordinat harus berada di wilayah Indonesia (Latitude -11.5 s/d 6.5, Longitude 94.5 s/d 141.5).'
      );
      return;
    }

    const payload = {
      name: trimmedName,
      city: formData.city.trim(),
      province: formData.province.trim(),
      passengers: Math.round(passengers),
      lat: Number(lat.toFixed(6)),
      lng: Number(lng.toFixed(6)),
      address: formData.address.trim(),
      isSimulated: true,
    };

    if (editingId) {
      onUpdateStop(editingId, payload);
    } else {
      onAddStop(payload);
    }
    setIsModalOpen(false);
  };

  const handleQuickPassengerChange = (stop, nextVal) => {
    const parsed = Math.max(0, Math.round(Number(nextVal) || 0));
    onUpdateStop(stop.id, { ...stop, passengers: parsed });
  };

  return (
    <div className="space-y-6">
      {/* Top Action & Terminal Configuration Bar */}
      <div className="grid grid-cols-1 gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:grid-cols-12 lg:items-end">
        <div className="lg:col-span-4">
          <label className="mb-1.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-600">
            <Flag className="h-3.5 w-3.5 text-emerald-600" />
            Terminal Asal (Titik Mulai)
          </label>
          <select
            value={startId}
            onChange={(e) => {
              const nextStart = e.target.value;
              if (nextStart === endId) return;
              onChangeTerminals(nextStart, endId);
            }}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-semibold text-[#0b2545] focus:border-sky-500 focus:bg-white focus:outline-none"
          >
            {stops.map((stop) => (
              <option
                key={stop.id}
                value={stop.id}
                disabled={stop.id === endId}
              >
                {stop.city ? `${stop.city} — ` : ''}
                {stop.name}
              </option>
            ))}
          </select>
        </div>

        <div className="lg:col-span-4">
          <label className="mb-1.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-600">
            <Flag className="h-3.5 w-3.5 text-blue-700" />
            Terminal Tujuan (Titik Akhir)
          </label>
          <select
            value={endId}
            onChange={(e) => {
              const nextEnd = e.target.value;
              if (nextEnd === startId) return;
              onChangeTerminals(startId, nextEnd);
            }}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-semibold text-[#0b2545] focus:border-sky-500 focus:bg-white focus:outline-none"
          >
            {stops.map((stop) => (
              <option
                key={stop.id}
                value={stop.id}
                disabled={stop.id === startId}
              >
                {stop.city ? `${stop.city} — ` : ''}
                {stop.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 lg:col-span-4">
          <button
            type="button"
            onClick={onResetDefaults}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            <RotateCcw className="h-3.5 w-3.5 text-slate-500" />
            Reset Trans-Jawa
          </button>
          {onLoadClassicBandung && (
            <button
              type="button"
              onClick={onLoadClassicBandung}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-sky-50"
            >
              Mode Bandung
            </button>
          )}
          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0b2545] px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-blue-900"
          >
            <Plus className="h-4 w-4 text-sky-300" />
            Tambah Titik
          </button>
        </div>
      </div>

      {/* Data Table Card */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="flex flex-col gap-3 border-b border-slate-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-base font-bold text-[#0b2545]">
              Manajemen Data Terminal, Pemberhentian &amp; Penumpang (Simulasi)
            </h3>
            <p className="text-xs text-slate-500">
              Ubah estimasi jumlah penumpang secara langsung atau edit koordinat titik di seluruh Indonesia. Data tersimpan otomatis di LocalStorage.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari kota atau terminal..."
                className="w-48 rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-xs font-medium text-slate-700 focus:border-sky-500 focus:bg-white focus:outline-none sm:w-56"
              />
            </div>
            <button
              type="button"
              onClick={onExportStops}
              className="inline-flex items-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50 px-3.5 py-2 text-xs font-bold text-blue-900 transition hover:bg-sky-100"
            >
              <Download className="h-3.5 w-3.5" />
              Unduh CSV
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-bold uppercase tracking-wider text-slate-500">
                <th className="px-5 py-3.5">No</th>
                <th className="px-5 py-3.5">Nama Terminal / Pemberhentian</th>
                <th className="px-5 py-3.5">Kota &amp; Provinsi</th>
                <th className="px-5 py-3.5">Peran</th>
                <th className="px-5 py-3.5">Penumpang (Simulasi)</th>
                <th className="px-5 py-3.5">Koordinat</th>
                <th className="px-5 py-3.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredStops.map((stop, idx) => {
                const isStart = stop.id === startId;
                const isEnd = stop.id === endId;
                const canDelete = stops.length > 3 && !isStart && !isEnd;

                return (
                  <tr
                    key={stop.id}
                    className="transition hover:bg-sky-50/40"
                  >
                    <td className="px-5 py-3.5 font-semibold text-slate-400">
                      {idx + 1}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="font-bold text-[#0b2545]">{stop.name}</div>
                      {stop.address && (
                        <div className="mt-0.5 max-w-xs truncate text-xs text-slate-500">
                          {stop.address}
                        </div>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-xs">
                      <div className="font-semibold text-slate-700">
                        {stop.city || '-'}
                      </div>
                      <div className="text-slate-500">
                        {stop.province || 'Indonesia'}
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      {isStart ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-bold text-emerald-800">
                          Terminal Asal
                        </span>
                      ) : isEnd ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-blue-900 px-2.5 py-1 text-xs font-bold text-white">
                          Terminal Tujuan
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-sky-100 px-2.5 py-1 text-xs font-semibold text-sky-800">
                          Antara
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-1.5">
                        <Users className="h-3.5 w-3.5 text-sky-600" />
                        <input
                          type="number"
                          min="0"
                          value={stop.passengers}
                          onChange={(e) =>
                            handleQuickPassengerChange(stop, e.target.value)
                          }
                          className="w-20 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-center text-xs font-bold text-[#0b2545] focus:border-sky-500 focus:outline-none"
                          aria-label={`Jumlah penumpang ${stop.name}`}
                        />
                        <span className="text-xs text-slate-500">org</span>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 font-mono text-xs text-slate-600">
                      {Number(stop.lat).toFixed(4)}, {Number(stop.lng).toFixed(4)}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditModal(stop)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-sky-300 hover:bg-sky-50 hover:text-blue-900"
                          title="Edit titik pemberhentian"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Edit
                        </button>
                        <button
                          type="button"
                          disabled={!canDelete}
                          onClick={() => onDeleteStop(stop.id)}
                          title={
                            isStart || isEnd
                              ? 'Ubah pilihan terminal asal/tujuan terlebih dahulu sebelum menghapus'
                              : stops.length <= 3
                              ? 'Minimal 3 titik diperlukan untuk optimasi urutan'
                              : 'Hapus titik'
                          }
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Hapus
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}

              {filteredStops.length === 0 && (
                <tr>
                  <td
                    colSpan={7}
                    className="px-5 py-10 text-center text-sm text-slate-500"
                  >
                    Tidak ada terminal/pemberhentian yang cocok dengan pencarian &ldquo;{searchQuery}&rdquo;.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-100 text-blue-900">
                  <MapPin className="h-5 w-5" />
                </div>
                <div>
                  <h4 className="text-base font-bold text-[#0b2545]">
                    {editingId
                      ? 'Edit Terminal / Pemberhentian'
                      : 'Tambah Titik Pemberhentian Baru'}
                  </h4>
                  <p className="text-xs text-slate-500">
                    Masukkan informasi terminal &amp; koordinat di wilayah Indonesia
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 p-6">
              {formError && (
                <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  {formError}
                </div>
              )}

              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-700">
                  Nama Terminal / Pemberhentian
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, name: e.target.value }))
                  }
                  placeholder="Contoh: Terminal Tirtonadi Solo"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-sky-500 focus:outline-none"
                  required
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-slate-700">
                    Kota / Kabupaten
                  </label>
                  <input
                    type="text"
                    value={formData.city}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, city: e.target.value }))
                    }
                    placeholder="Contoh: Surakarta"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-sky-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-slate-700">
                    Provinsi
                  </label>
                  <input
                    type="text"
                    value={formData.province}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        province: e.target.value,
                      }))
                    }
                    placeholder="Contoh: Jawa Tengah"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-sky-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-700">
                  Alamat / Keterangan Lokasi
                </label>
                <input
                  type="text"
                  value={formData.address}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, address: e.target.value }))
                  }
                  placeholder="Contoh: Jl. Ahmad Yani No. 262, Banjarsari"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-sky-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-700">
                  Jumlah Penumpang (Simulasi)
                </label>
                <input
                  type="number"
                  min="0"
                  value={formData.passengers}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      passengers: e.target.value,
                    }))
                  }
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-semibold text-slate-900 focus:border-sky-500 focus:outline-none"
                  required
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-slate-700">
                    Latitude
                  </label>
                  <input
                    type="number"
                    step="any"
                    value={formData.lat}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, lat: e.target.value }))
                    }
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 font-mono text-sm text-slate-900 focus:border-sky-500 focus:outline-none"
                    required
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-slate-700">
                    Longitude
                  </label>
                  <input
                    type="number"
                    step="any"
                    value={formData.lng}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, lng: e.target.value }))
                    }
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 font-mono text-sm text-slate-900 focus:border-sky-500 focus:outline-none"
                    required
                  />
                </div>
              </div>

              <p className="text-[11px] text-slate-500">
                Batas koordinat wilayah Indonesia: Latitude <code className="font-mono">-11.5</code> s/d <code className="font-mono">6.5</code>, Longitude <code className="font-mono">94.5</code> s/d <code className="font-mono">141.5</code>.
              </p>

              <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#0b2545] px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-blue-900"
                >
                  <Check className="h-4 w-4 text-sky-300" />
                  {editingId ? 'Simpan Perubahan' : 'Tambahkan Titik'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

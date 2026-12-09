export const DEFAULT_SA_PARAMS = {
  initialTemperature: 1000,
  coolingRate: 0.995,
  minTemperature: 0.01,
  maxIterations: 5000,
  lambda: 0.01,
};

export const DEFAULT_TERMINALS = {
  startId: 'halte-1',
  endId: 'halte-8',
};

/**
 * 8 data halte simulasi awal tersebar di wilayah Bandung, Indonesia.
 * Urutan awal disusun agak menyilang agar hasil optimasi terlihat jelas.
 */
export const DEFAULT_STOPS = [
  {
    id: 'halte-1',
    name: 'Terminal Leuwi Panjang',
    lat: -6.9467,
    lng: 107.5936,
    passengers: 85,
    address: 'Jl. Soekarno-Hatta, Situsaeur, Bojongloa Kidul',
  },
  {
    id: 'halte-5',
    name: 'Halte Gedung Sate',
    lat: -6.9025,
    lng: 107.6188,
    passengers: 95,
    address: 'Jl. Diponegoro No. 22, Citarum, Bandung Wetan',
  },
  {
    id: 'halte-3',
    name: 'Halte Pasar Baru',
    lat: -6.9175,
    lng: 107.6033,
    passengers: 120,
    address: 'Jl. Otto Iskandar Dinata No. 70, Kebon Jeruk, Andir',
  },
  {
    id: 'halte-6',
    name: 'Halte Simpang Dago',
    lat: -6.8852,
    lng: 107.6138,
    passengers: 110,
    address: 'Jl. Ir. H. Juanda, Dago, Coblong',
  },
  {
    id: 'halte-2',
    name: 'Halte Alun-Alun Bandung',
    lat: -6.9218,
    lng: 107.6071,
    passengers: 145,
    address: 'Jl. Asia Afrika, Balonggede, Regol',
  },
  {
    id: 'halte-7',
    name: 'Halte Cihampelas Walk',
    lat: -6.8936,
    lng: 107.6054,
    passengers: 105,
    address: 'Jl. Cihampelas No. 160, Cipaganti, Coblong',
  },
  {
    id: 'halte-4',
    name: 'Halte Stasiun Bandung',
    lat: -6.9126,
    lng: 107.6024,
    passengers: 135,
    address: 'Jl. Kebon Kawung No. 43, Pasirkaliki, Cicendo',
  },
  {
    id: 'halte-8',
    name: 'Terminal Cicaheum',
    lat: -6.9016,
    lng: 107.6562,
    passengers: 75,
    address: 'Jl. Jend. Ahmad Yani, Cicaheum, Kiaracondong',
  },
];


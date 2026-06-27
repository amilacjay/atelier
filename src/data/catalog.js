// Vendor catalog and size charts. (Body-shape presets live in lib/params.js.)

// Generate a size chart from a base (S) garment circumference per region (cm).
const chart = (c, w, h) => ({
  S:   { chest: c,      waist: w,      hip: h },
  M:   { chest: c + 8,  waist: w + 6,  hip: h + 6 },
  L:   { chest: c + 16, waist: w + 12, hip: h + 12 },
  XL:  { chest: c + 24, waist: w + 19, hip: h + 19 },
  XXL: { chest: c + 32, waist: w + 26, hip: h + 26 },
});

export const VENDORS = [
  { id: 'aurora', name: 'Aurora', outfits: [
    { id: 'tee',   name: 'Classic Tee',   type: 'top',   price: 24,  color: '#5b8def', sizes: chart(92, 86, 96) },
    { id: 'dress', name: 'Summer Dress',  type: 'dress', price: 58,  color: '#e86a92', sizes: chart(90, 76, 98) },
    { id: 'chino', name: 'Slim Chinos',   type: 'pants', price: 49,  color: '#c9a16b', sizes: chart(0, 76, 94) },
  ]},
  { id: 'northpeak', name: 'Northpeak', outfits: [
    { id: 'hoodie', name: 'Pulse Hoodie', type: 'top',    price: 64,  color: '#3b3f4a', sizes: chart(100, 94, 100) },
    { id: 'cargo',  name: 'Cargo Pants',  type: 'pants',  price: 72,  color: '#6b7a50', sizes: chart(0, 82, 102) },
    { id: 'puffer', name: 'Summit Puffer',type: 'jacket', price: 139, color: '#d9534f', sizes: chart(104, 98, 104) },
  ]},
  { id: 'lumen', name: 'Lumen', outfits: [
    { id: 'gown',   name: 'Evening Gown', type: 'dress', price: 210, color: '#7b4fd1', sizes: chart(88, 72, 96) },
    { id: 'blazer', name: 'Tailored Blazer', type: 'top', price: 160, color: '#2f3640', sizes: chart(96, 82, 98) },
    { id: 'skirt',  name: 'Pencil Skirt', type: 'skirt', price: 78,  color: '#444b59', sizes: chart(0, 74, 96) },
  ]},
];

export const SIZE_ORDER = ['S', 'M', 'L', 'XL', 'XXL'];

export const allOutfits = () =>
  VENDORS.flatMap((v) => v.outfits.map((o) => ({ ...o, vendor: v.name })));

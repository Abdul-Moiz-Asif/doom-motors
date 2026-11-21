require('dotenv').config({ path: require('path').resolve(__dirname, '../../.env') });
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');
const Product = require('../models/Product');
const Order = require('../models/Order');
const Branch = require('../models/Branch');
const PPFPackage = require('../models/PPFPackage');
const DemandRequest = require('../models/DemandRequest');

const unsplash = (photo) =>
  `https://images.unsplash.com/${photo}?auto=format&fit=crop&w=1200&q=80`;

const products = [
  {
    title: 'Toyota Revo/Rocco OEM Back Lamps Right Side 2016 - 2026',
    slug: 'toyota-revo-rocco-oem-back-lamps-right-side-2016-2026',
    sku: 'DM-LGT-001',
    category: 'LED & Lighting',
    subCategory: 'Backlights & Backlamps',
    price: 15000,
    description: 'OEM-style right rear combination lamp for Toyota Revo and Rocco.',
    compatibleCars: [{ make: 'Toyota', model: 'Hilux Revo / Rocco', yearFrom: 2016, yearTo: 2026 }],
    featured: true,
  },
  {
    title: 'Toyota Revo/Rocco OEM Back Lamps Left Side 2016 - 2026',
    slug: 'toyota-revo-rocco-oem-back-lamps-left-side-2016-2026',
    sku: 'DM-LGT-002',
    category: 'LED & Lighting',
    subCategory: 'Backlights & Backlamps',
    price: 15000,
    description: 'OEM-style left rear combination lamp for Toyota Revo and Rocco.',
    compatibleCars: [{ make: 'Toyota', model: 'Hilux Revo / Rocco', yearFrom: 2016, yearTo: 2026 }],
    featured: true,
  },
  {
    title: 'Toyota Corolla LED Back Lamps Smoke Red',
    slug: 'toyota-corolla-led-back-lamps-smoke-red',
    sku: 'DM-LGT-003',
    category: 'LED & Lighting',
    subCategory: 'Backlights & Backlamps',
    price: 28500,
    description: 'Smoked red LED rear lamps with a clean, modern light signature.',
    compatibleCars: [{ make: 'Toyota', model: 'Corolla', yearFrom: 2014, yearTo: 2024 }],
  },
  {
    title: 'Universal LED Fog Lamps Pair',
    slug: 'universal-led-fog-lamps-pair',
    sku: 'DM-LGT-004',
    category: 'LED & Lighting',
    subCategory: 'LED Fog Lamps',
    price: 8500,
    description: 'Bright universal LED fog lamps for improved visibility in poor weather.',
    compatibleCars: [],
    isUniversal: true,
  },
  {
    title: 'Suzuki Mehran Back Lamps Light Pair',
    slug: 'suzuki-mehran-back-lamps-light-pair',
    sku: 'DM-EXT-001',
    category: 'EXTERIOR',
    subCategory: 'Backlights & Backlamps',
    price: 6200,
    description: 'Replacement rear lamp pair designed for Suzuki Mehran.',
    compatibleCars: [{ make: 'Suzuki', model: 'Mehran', yearFrom: 1989, yearTo: 2019 }],
  },
  {
    title: 'Honda Civic Android Panel 10.1 Inch',
    slug: 'honda-civic-android-panel-10-inch',
    sku: 'DM-GAD-001',
    category: 'GADGETS',
    subCategory: 'Android Panels',
    price: 48500,
    description: 'Dashboard-fit Android multimedia panel with navigation and Bluetooth.',
    compatibleCars: [{ make: 'Honda', model: 'Civic', yearFrom: 2016, yearTo: 2021 }],
    featured: true,
  },
  {
    title: 'Universal 5D Floor Mats Full Set',
    slug: 'universal-5d-floor-mats-full-set',
    sku: 'DM-INT-001',
    category: 'INTERIOR',
    subCategory: '5D Floor Mats',
    price: 12500,
    description: 'Easy-clean, multi-layer 5D floor mats with a raised spill-resistant edge.',
    compatibleCars: [],
    isUniversal: true,
  },
  {
    title: 'Premium Ceramic Coating Kit',
    slug: 'premium-ceramic-coating-kit',
    sku: 'DM-CARE-001',
    category: 'CAR CARE',
    subCategory: 'Ceramic Coating',
    price: 9800,
    description: 'DIY paint protection kit for a glossy, water-repellent finish.',
    compatibleCars: [],
    isUniversal: true,
  },
  {
    title: 'Long-Lasting Car Perfume - Oud',
    slug: 'long-lasting-car-perfume-oud',
    sku: 'DM-PER-001',
    category: 'PERFUME & FRAGRANCES',
    subCategory: 'Car Perfumes',
    price: 1800,
    description: 'A compact cabin fragrance with a rich oud-inspired scent.',
    compatibleCars: [],
    isUniversal: true,
  },
  {
    title: 'Universal Alloy Wheel Covers 15 Inch',
    slug: 'universal-alloy-wheel-covers-15-inch',
    sku: 'DM-WHL-001',
    category: 'WHEEL',
    subCategory: 'Alloy Wheel Covers',
    price: 7200,
    description: 'Four-piece wheel cover set with a durable metallic-look finish.',
    compatibleCars: [],
    isUniversal: true,
  },
  {
    title: 'Leather Car Keychain Pouch',
    slug: 'leather-car-keychain-pouch',
    sku: 'DM-KEY-001',
    category: 'KEYCHAINS & POUCH',
    subCategory: 'Keychain Pouches',
    price: 1250,
    description: 'Protective stitched leather pouch for everyday vehicle keys.',
    compatibleCars: [],
    isUniversal: true,
  },
  {
    title: 'Toyota Fortuner Front Bumper Garnish',
    slug: 'toyota-fortuner-front-bumper-garnish',
    sku: 'DM-EXT-002',
    category: 'EXTERIOR',
    subCategory: 'Exterior Styling',
    price: 14500,
    description: 'Vehicle-specific front bumper garnish with a factory-inspired fit.',
    compatibleCars: [{ make: 'Toyota', model: 'Fortuner', yearFrom: 2016, yearTo: 2024 }],
  },
  {
    title: 'Honda Civic Illuminated Door Sill Plates',
    slug: 'honda-civic-illuminated-door-sill-plates',
    sku: 'DM-INT-002',
    category: 'INTERIOR',
    subCategory: 'Interior Accessories',
    price: 6900,
    description: 'Illuminated door sill plates for a refined cabin entry.',
    compatibleCars: [{ make: 'Honda', model: 'Civic', yearFrom: 2016, yearTo: 2021 }],
  },
  {
    title: 'Dual-Action Car Polisher',
    slug: 'dual-action-car-polisher',
    sku: 'DM-CARE-002',
    category: 'CAR CARE',
    subCategory: 'Car Care Tools',
    price: 23500,
    description: 'Variable-speed dual-action polisher for paint correction and finishing.',
    compatibleCars: [],
    isUniversal: true,
  },
  {
    title: 'Toyota Corolla Front Lip Spoiler',
    slug: 'toyota-corolla-front-lip-spoiler',
    sku: 'DM-MOD-001',
    category: 'MODIFICATIONS',
    subCategory: 'Body Kits',
    price: 11500,
    description: 'Subtle front lip spoiler shaped for a clean Corolla profile.',
    compatibleCars: [{ make: 'Toyota', model: 'Corolla', yearFrom: 2014, yearTo: 2024 }],
  },
  {
    title: 'Universal Tyre Pressure Monitoring System',
    slug: 'universal-tyre-pressure-monitoring-system',
    sku: 'DM-GAD-002',
    category: 'GADGETS',
    subCategory: 'Vehicle Electronics',
    price: 10800,
    description: 'Solar-powered tyre pressure monitor with four external sensors.',
    compatibleCars: [],
    isUniversal: true,
  },
  {
    title: 'Clear Gloss TPU Paint Protection Film',
    slug: 'clear-gloss-tpu-paint-protection-film',
    sku: 'DM-PPF-001',
    category: 'PAINT PROTECTION FILMS',
    subCategory: 'Clear Gloss PPF',
    price: 18000,
    description: 'Premium clear gloss TPU film for protecting high-impact paint areas.',
    compatibleCars: [],
    isUniversal: true,
  },
  {
    title: 'Universal Cold Air Intake Filter',
    slug: 'universal-cold-air-intake-filter',
    sku: 'DM-PERF-001',
    category: 'PERFORMANCE',
    subCategory: 'Air Intake',
    price: 8500,
    description: 'Washable high-flow intake filter for compatible intake setups.',
    compatibleCars: [],
    isUniversal: true,
  },
  {
    title: 'Emergency Roadside Safety Kit',
    slug: 'emergency-roadside-safety-kit',
    sku: 'DM-UTIL-001',
    category: 'UTILITIES',
    subCategory: 'Car Utilities',
    price: 4500,
    description: 'Practical roadside kit with warning triangle, vest, and basic supplies.',
    compatibleCars: [],
    isUniversal: true,
  },
  {
    title: 'Universal Side Window Sunshades',
    slug: 'universal-side-window-sunshades',
    sku: 'DM-UTIL-002',
    category: 'UTILITIES',
    subCategory: 'Sunshades',
    price: 2200,
    description: 'Foldable mesh sunshades for added passenger comfort.',
    compatibleCars: [],
    isUniversal: true,
  },
  {
    title: 'Universal Car Wash Shampoo',
    slug: 'universal-car-wash-shampoo',
    sku: 'DM-CARE-003',
    category: 'SALE 🔥',
    subCategory: 'Car Care',
    price: 1450,
    compareAtPrice: 1800,
    onSale: true,
    description: 'pH-balanced wash shampoo for regular exterior cleaning.',
    compatibleCars: [],
    isUniversal: true,
  },
  {
    title: 'LED Number Plate Light Pair',
    slug: 'led-number-plate-light-pair',
    sku: 'DM-LGT-005',
    category: 'LED & Lighting',
    subCategory: 'LED Exterior Lights',
    price: 1900,
    description: 'Bright white LED number plate lights for a clean rear finish.',
    compatibleCars: [],
    isUniversal: true,
  },
  {
    title: 'Universal Microfiber Detailing Towel Set',
    slug: 'universal-microfiber-detailing-towel-set',
    sku: 'DM-CARE-004',
    category: 'SALE 🔥',
    subCategory: 'Car Care',
    price: 1650,
    compareAtPrice: 2100,
    onSale: true,
    description: 'Soft, lint-free microfiber cloths for washing and detailing.',
    compatibleCars: [],
    isUniversal: true,
  },
  {
    title: 'Toyota Hilux Revo Door Visors',
    slug: 'toyota-hilux-revo-door-visors',
    sku: 'DM-EXT-003',
    category: 'EXTERIOR',
    subCategory: 'Window Visors',
    price: 7800,
    description: 'Vehicle-specific side window visors for ventilation in light rain.',
    compatibleCars: [{ make: 'Toyota', model: 'Hilux Revo', yearFrom: 2016, yearTo: 2026 }],
  },
].map((product, index) => ({
  ...product,
  images: [{ url: unsplash('photo-1492144534655-ae79c964c9d7'), publicId: '' }],
  stock: 10 + (index % 12),
  specs: [{ label: 'Condition', value: 'Brand new' }],
}));

const branches = [
  {
    name: 'Lahore Accessories Store',
    city: 'Lahore',
    type: 'Accessories',
    address: 'Main Boulevard, Gulberg III, Lahore',
    phones: ['0300-1112233', '0321-1112233'],
  },
  {
    name: 'Rawalpindi Accessories Store',
    city: 'Rawalpindi',
    type: 'Accessories',
    address: 'Murree Road, Saddar, Rawalpindi',
    phones: ['0300-2223344', '0321-2223344'],
  },
  {
    name: 'Faisalabad Accessories Store',
    city: 'Faisalabad',
    type: 'Accessories',
    address: 'Ripple Lane, near D Ground',
    phones: ['0300-3334455', '0321-3334455'],
  },
  {
    name: 'Multan Accessories Store',
    city: 'Multan',
    type: 'Accessories',
    address: 'Opposite Mall of Multan, Bosan Road',
    phones: ['0300-4445566', '0321-4445566'],
  },
  {
    name: 'Multan PPF & Detailing Studio',
    city: 'Multan',
    type: 'PPF & Detailing',
    address: 'Opposite Mall of Multan, Bosan Road',
    phones: ['0300-4445577', '0321-4445577'],
  },
  {
    name: 'Sialkot Accessories Store',
    city: 'Sialkot',
    type: 'Accessories',
    address: 'Wazirabad Road, Harrar',
    phones: ['0300-5556677', '0321-5556677'],
  },
  {
    name: 'Sialkot PPF & Detailing Studio',
    city: 'Sialkot',
    type: 'PPF & Detailing',
    address: 'Shop 101/2, Pakka Garha, Kashmir Road',
    phones: ['0300-5556688', '0321-5556688'],
  },
  {
    name: 'Lahore PPF & Detailing Studio',
    city: 'Lahore',
    type: 'PPF & Detailing',
    address: 'DHA Phase 5, Lahore',
    phones: ['0300-1112244', '0321-1112244'],
  },
].map((branch) => ({
  ...branch,
  hours: 'Open 10:00 AM – 9:00 PM, all week',
  whatsapp: branch.phones[0],
  mapUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    `${branch.address}, ${branch.city}, Pakistan`
  )}`,
  image: unsplash('photo-1503376780353-7e6692767b70'),
}));

const ppfPackages = [
  {
    vehicleTier: 'Hatchback (Alto / Cultus / Swift)',
    filmType: 'Clear Gloss TPU',
    warrantyYears: 5,
    price: 130000,
  },
  {
    vehicleTier: 'Hatchback (Alto / Cultus / Swift)',
    filmType: 'Matte Stealth TPU',
    warrantyYears: 7,
    price: 175000,
  },
  {
    vehicleTier: 'Sedan (Civic / Corolla / City)',
    filmType: 'Clear Gloss TPU',
    warrantyYears: 7,
    price: 210000,
  },
  {
    vehicleTier: 'Sedan (Civic / Corolla / City)',
    filmType: 'Matte Stealth TPU',
    warrantyYears: 10,
    price: 275000,
  },
  {
    vehicleTier: 'SUV / Crossover (Sportage / Fortuner / Revo)',
    filmType: 'Clear Gloss TPU',
    warrantyYears: 7,
    price: 300000,
  },
  {
    vehicleTier: 'SUV / Crossover (Sportage / Fortuner / Revo)',
    filmType: 'Coloured PPF',
    warrantyYears: 5,
    price: 380000,
  },
].map((packageDetails) => ({
  ...packageDetails,
  features: ['Professional installation', 'Paint-safe removal', 'Aftercare guidance'],
}));

async function seedDatabase() {
  await connectDB();

  await Promise.all([
    User.deleteMany({}),
    Product.deleteMany({}),
    Order.deleteMany({}),
    Branch.deleteMany({}),
    PPFPackage.deleteMany({}),
    DemandRequest.deleteMany({}),
  ]);

  await User.create([
    {
      name: 'Doom Motors Admin',
      email: 'admin@doommotors.pk',
      password: 'Admin@123',
      phone: '03111222357',
      role: 'admin',
    },
    {
      name: 'Doom Motors Customer',
      email: 'customer@doommotors.pk',
      password: 'Customer@123',
      phone: '03001234567',
      role: 'customer',
    },
  ]);
  await Product.insertMany(products);
  await Branch.insertMany(branches);
  await PPFPackage.insertMany(ppfPackages);

  console.info(
    `Seeded ${products.length} products, ${branches.length} branches, and ${ppfPackages.length} PPF packages`
  );
}

if (require.main === module) {
  seedDatabase()
    .catch((error) => {
      console.error('Seed failed:', error);
      process.exitCode = 1;
    })
    .finally(() => mongoose.disconnect());
}

module.exports = { seedDatabase };

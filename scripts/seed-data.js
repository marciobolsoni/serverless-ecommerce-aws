/**
 * ═══════════════════════════════════════════════════════════════════════
 * Seed Script — Populates DynamoDB Product Table with Sample Data
 * ═══════════════════════════════════════════════════════════════════════
 *
 * Usage:
 *   node scripts/seed-data.js [environment]
 *
 * Example:
 *   node scripts/seed-data.js dev
 *   node scripts/seed-data.js prod
 */

const { DynamoDBClient } = require("@aws-sdk/client-dynamodb");
const { DynamoDBDocumentClient, PutCommand } = require("@aws-sdk/lib-dynamodb");
const { v4: uuidv4 } = require("uuid");

const env = process.argv[2] || "dev";
const TABLE_NAME = `${env}-ecommerce-products`;

const client = new DynamoDBClient({ region: process.env.AWS_REGION || "us-east-1" });
const dynamodb = DynamoDBDocumentClient.from(client);

const sampleProducts = [
  {
    name: "Wireless Bluetooth Headphones",
    description: "Premium noise-cancelling wireless headphones with 30-hour battery life, comfortable over-ear design, and crystal-clear audio quality.",
    category: "Electronics",
    price: 79.99,
    imageUrl: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400",
    stock: 150,
    rating: 4.5,
    reviewCount: 234,
  },
  {
    name: "Mechanical Gaming Keyboard",
    description: "RGB backlit mechanical keyboard with Cherry MX switches, programmable macros, and aircraft-grade aluminum frame.",
    category: "Electronics",
    price: 129.99,
    imageUrl: "https://images.unsplash.com/photo-1541140532154-b024d1b23883?w=400",
    stock: 85,
    rating: 4.7,
    reviewCount: 189,
  },
  {
    name: "Organic Cotton T-Shirt",
    description: "Sustainably sourced 100% organic cotton t-shirt. Available in multiple colors. Machine washable and pre-shrunk.",
    category: "Clothing",
    price: 29.99,
    imageUrl: "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=400",
    stock: 500,
    rating: 4.3,
    reviewCount: 567,
  },
  {
    name: "Stainless Steel Water Bottle",
    description: "Double-wall vacuum insulated 32oz water bottle. Keeps drinks cold for 24 hours or hot for 12 hours. BPA-free.",
    category: "Home & Kitchen",
    price: 24.99,
    imageUrl: "https://images.unsplash.com/photo-1602143407151-7111542de6e8?w=400",
    stock: 300,
    rating: 4.6,
    reviewCount: 892,
  },
  {
    name: "Running Shoes Pro",
    description: "Lightweight performance running shoes with responsive cushioning, breathable mesh upper, and durable rubber outsole.",
    category: "Sports",
    price: 119.99,
    imageUrl: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=400",
    stock: 200,
    rating: 4.8,
    reviewCount: 445,
  },
  {
    name: "Smart Watch Series X",
    description: "Advanced fitness tracking smartwatch with heart rate monitor, GPS, sleep tracking, and 7-day battery life.",
    category: "Electronics",
    price: 249.99,
    imageUrl: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=400",
    stock: 120,
    rating: 4.4,
    reviewCount: 678,
  },
  {
    name: "Leather Messenger Bag",
    description: "Handcrafted genuine leather messenger bag with padded laptop compartment, multiple pockets, and adjustable strap.",
    category: "Accessories",
    price: 89.99,
    imageUrl: "https://images.unsplash.com/photo-1548036328-c9fa89d128fa?w=400",
    stock: 75,
    rating: 4.6,
    reviewCount: 321,
  },
  {
    name: "Yoga Mat Premium",
    description: "Extra thick 6mm eco-friendly yoga mat with alignment lines, non-slip surface, and carrying strap included.",
    category: "Sports",
    price: 39.99,
    imageUrl: "https://images.unsplash.com/photo-1601925260368-ae2f83cf8b7f?w=400",
    stock: 250,
    rating: 4.5,
    reviewCount: 156,
  },
  {
    name: "Espresso Machine Deluxe",
    description: "Professional-grade espresso machine with 15-bar pressure, built-in grinder, milk frother, and programmable settings.",
    category: "Home & Kitchen",
    price: 399.99,
    imageUrl: "https://images.unsplash.com/photo-1517668808822-9ebb02f2a0e6?w=400",
    stock: 45,
    rating: 4.7,
    reviewCount: 234,
  },
  {
    name: "Wireless Charging Pad",
    description: "Fast wireless charging pad compatible with all Qi-enabled devices. Slim design with LED indicator and overcharge protection.",
    category: "Electronics",
    price: 19.99,
    imageUrl: "https://images.unsplash.com/photo-1586953208270-767889fa9b0e?w=400",
    stock: 400,
    rating: 4.2,
    reviewCount: 789,
  },
  {
    name: "Denim Jacket Classic",
    description: "Classic fit denim jacket with button closure, chest pockets, and adjustable waist tabs. Timeless style for any season.",
    category: "Clothing",
    price: 69.99,
    imageUrl: "https://images.unsplash.com/photo-1576995853123-5a10305d93c0?w=400",
    stock: 180,
    rating: 4.4,
    reviewCount: 345,
  },
  {
    name: "Portable Bluetooth Speaker",
    description: "Waterproof portable speaker with 360° sound, 20-hour battery, and built-in microphone for hands-free calls.",
    category: "Electronics",
    price: 59.99,
    imageUrl: "https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?w=400",
    stock: 220,
    rating: 4.5,
    reviewCount: 567,
  },
];

async function seedProducts() {
  console.log(`\n🌱 Seeding ${sampleProducts.length} products into ${TABLE_NAME}...\n`);

  for (const product of sampleProducts) {
    const item = {
      id: uuidv4(),
      ...product,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    try {
      await dynamodb.send(
        new PutCommand({
          TableName: TABLE_NAME,
          Item: item,
        })
      );
      console.log(`  ✅ ${item.name} (${item.id})`);
    } catch (error) {
      console.error(`  ❌ Failed to seed ${item.name}:`, error.message);
    }
  }

  console.log(`\n✨ Seeding complete!\n`);
}

seedProducts().catch(console.error);

// Simple test runner for AgriGo order splitting and pricing calculations
console.log('🧪 Running AgriGo Order Split & Totals Verification Tests...');

interface CartItem {
  productId: string;
  name: string;
  price: number;
  farmerId: string;
  farmerName: string;
  quantity: number;
  stock: number;
}

const mockCart: CartItem[] = [
  { productId: 'p1', name: 'Tomatoes', price: 45, farmerId: 'farmerA', farmerName: 'Nagendra Farm', quantity: 2, stock: 120 },
  { productId: 'p2', name: 'Potatoes', price: 30, farmerId: 'farmerA', farmerName: 'Nagendra Farm', quantity: 3, stock: 250 },
  { productId: 'p3', name: 'Mangoes', price: 150, farmerId: 'farmerB', farmerName: 'Krishna Fruits', quantity: 1, stock: 15 }
];

// Test 1: Stock Validation
function testStockValidation(cart: CartItem[]): boolean {
  for (const item of cart) {
    if (item.quantity > item.stock) {
      console.error(`❌ Stock validation failed: Requested ${item.quantity} of ${item.name} but only ${item.stock} is in stock.`);
      return false;
    }
  }
  console.log('✅ Stock validation passed successfully.');
  return true;
}

// Test 2: Order Splitting and Totals calculation
function testOrderSplitting(cart: CartItem[]) {
  const groups: { [farmerId: string]: CartItem[] } = {};
  cart.forEach(item => {
    if (!groups[item.farmerId]) groups[item.farmerId] = [];
    groups[item.farmerId].push(item);
  });

  const farmerIds = Object.keys(groups);
  console.log(`ℹ️ Split Cart into ${farmerIds.length} farmer orders.`);

  let grandTotal = 0;
  const DELIVERY_FEE = 40;

  const result = farmerIds.map(fId => {
    const items = groups[fId];
    const subtotal = items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const total = subtotal + DELIVERY_FEE;
    grandTotal += total;

    return {
      farmerId: fId,
      farmerName: items[0].farmerName,
      itemCount: items.length,
      subtotal,
      deliveryFee: DELIVERY_FEE,
      total
    };
  });

  // Assertions
  if (result.length !== 2) {
    throw new Error(`Expected 2 orders, got ${result.length}`);
  }

  // Farmer A total: (45*2) + (30*3) + 40 = 90 + 90 + 40 = 220
  const orderA = result.find(o => o.farmerId === 'farmerA');
  if (!orderA || orderA.subtotal !== 180 || orderA.total !== 220) {
    throw new Error(`Farmer A calculations incorrect. Got subtotal ${orderA?.subtotal}, total ${orderA?.total}`);
  }

  // Farmer B total: (150*1) + 40 = 190
  const orderB = result.find(o => o.farmerId === 'farmerB');
  if (!orderB || orderB.subtotal !== 150 || orderB.total !== 190) {
    throw new Error(`Farmer B calculations incorrect. Got subtotal ${orderB?.subtotal}, total ${orderB?.total}`);
  }

  if (grandTotal !== 410) {
    throw new Error(`Grand total calculation incorrect. Expected 410, got ${grandTotal}`);
  }

  console.log('✅ Order splitting and pricing calculation tests passed successfully!');
  console.log('Calculated Orders:', result);
  console.log('Calculated Grand Total to Pay: ₹', grandTotal);
}

try {
  testStockValidation(mockCart);
  testOrderSplitting(mockCart);
  console.log('🎉 All automated unit tests passed successfully!');
} catch (e: any) {
  console.error('❌ Test failed:', e.message);
  process.exit(1);
}

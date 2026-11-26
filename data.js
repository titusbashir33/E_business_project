/* FreshBite Campus Mart — Mock Data (fictitious only) */
window.FRESHBITE_DATA = {
  users: [
    { id: 1, name: "Titus Bashir", email: "titus22@gmail.com", password: "Ibrahim288", role: "customer" },
    { id: 2, name: "Emmanuel Abindabyamu", email: "abindabyamuemmanuel@gmail.com", password: "Emma@2020", role: "customer" },
    { id: 3, name: "Kiosk Operator", email: "kiosk@demo.local", password: "Demo123!", role: "operator" },
    { id: 4, name: "Admin User", email: "admin@demo.local", password: "Admin123!", role: "admin" }
  ],

  categories: ["All", "Burgers", "Sandwiches", "Drinks", "Snacks", "Meals"],

  products: [
    { id: 1, name: "Classic Beef Burger", category: "Burgers", price: 8500, stock: 24, emoji: "🍔", description: "Juicy beef patty with lettuce, tomato and special sauce" },
    { id: 2, name: "Chicken Burger", category: "Burgers", price: 9000, stock: 12, emoji: "🍗", description: "Crispy chicken fillet with coleslaw and mayo" },
    { id: 3, name: "Club Sandwich", category: "Sandwiches", price: 7500, stock: 18, emoji: "🥪", description: "Triple-decker with chicken, egg, bacon and vegetables" },
    { id: 4, name: "Grilled Cheese", category: "Sandwiches", price: 5000, stock: 30, emoji: "🧀", description: "Toasted sourdough with melted cheddar" },
    { id: 5, name: "Coca-Cola 500ml", category: "Drinks", price: 2500, stock: 50, emoji: "🥤", description: "Ice-cold Coca-Cola" },
    { id: 6, name: "Fresh Orange Juice", category: "Drinks", price: 4000, stock: 15, emoji: "🍊", description: "Freshly squeezed orange juice" },
    { id: 7, name: "Mandazi (3 pcs)", category: "Snacks", price: 2000, stock: 40, emoji: "🍩", description: "Soft, sweet African doughnuts" },
    { id: 8, name: "Samosa (2 pcs)", category: "Snacks", price: 3000, stock: 28, emoji: "🥟", description: "Crispy pastry filled with spiced mince" },
    { id: 9, name: "Chicken Rice Bowl", category: "Meals", price: 12000, stock: 8, emoji: "🍚", description: "Grilled chicken with jollof rice and vegetables" },
    { id: 10, name: "Vegetable Pasta", category: "Meals", price: 10000, stock: 10, emoji: "🍝", description: "Penne with fresh garden vegetables and tomato sauce" },
    { id: 11, name: "French Fries", category: "Snacks", price: 3500, stock: 35, emoji: "🍟", description: "Crispy golden fries with seasoning" },
    { id: 12, name: "Water 500ml", category: "Drinks", price: 1500, stock: 60, emoji: "💧", description: "Purified bottled water" }
  ],

  pickupSlots: [
    "12:00 - 12:30",
    "12:30 - 13:00",
    "13:00 - 13:30",
    "13:30 - 14:00",
    "14:00 - 14:30"
  ],

  paymentMethods: ["Sandbox Card", "Mock Mobile Money"],

  // Demo test cards for mock payment (fictitious)
  testCards: {
    success: "4242 4242 4242 4242",
    decline: "4000 0000 0000 0002",
    invalid: "1234 5678 9012 3456"
  }
};

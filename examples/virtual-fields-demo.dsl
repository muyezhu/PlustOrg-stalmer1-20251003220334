// Example demonstrating virtual fields in Stalmer1

entity User {
  firstName: String
  lastName: String
  email: String unique
  birthDate: Date
  // Virtual fields - calculated at runtime
  fullName: String @virtual(from: "user.resolvers.ts#getFullName")
  age: Int @virtual(from: "user.resolvers.ts#calculateAge")
  initials: String @virtual(from: "user.resolvers.ts#getInitials")
}

entity Product {
  name: String
  description: Text
  price: Float
  taxRate: Float default(0.1)
  // Virtual fields for pricing calculations
  taxAmount: Float @virtual(from: "product.resolvers.ts#calculateTax")
  totalPrice: Float @virtual(from: "product.resolvers.ts#calculateTotal")
  priceFormatted: String @virtual(from: "product.resolvers.ts#formatPrice")
}

entity Order {
  orderNumber: String unique
  createdAt: DateTime readonly
  items: OrderItem[]
  // Virtual fields for order summaries
  totalItems: Int @virtual(from: "order.resolvers.ts#countItems")
  subtotal: Float @virtual(from: "order.resolvers.ts#calculateSubtotal")
  tax: Float @virtual(from: "order.resolvers.ts#calculateTax")
  total: Float @virtual(from: "order.resolvers.ts#calculateTotal")
  status: String @virtual(from: "order.resolvers.ts#determineStatus")
}

entity OrderItem {
  quantity: Int
  product: Product
  order: Order
  // Virtual field for line total
  lineTotal: Float @virtual(from: "orderitem.resolvers.ts#calculateLineTotal")
}

// Pages to showcase the virtual fields
page UserList {
  type: table
  entity: User
  columns: [
    { field: fullName, label: "Full Name" },
    { field: email, label: "Email" },
    { field: age, label: "Age" },
    { field: initials, label: "Initials" }
  ]
}

page ProductCatalog {
  type: table
  entity: Product
  columns: [
    { field: name, label: "Product" },
    { field: priceFormatted, label: "Price" },
    { field: totalPrice, label: "Total (incl. tax)" }
  ]
}

page OrderDashboard {
  type: table
  entity: Order
  columns: [
    { field: orderNumber, label: "Order #" },
    { field: totalItems, label: "Items" },
    { field: total, label: "Total" },
    { field: status, label: "Status" }
  ]
}
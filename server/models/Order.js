const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema(
  {
    orderNumber: { type: String, unique: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    customer: {
      name: { type: String, required: true },
      email: { type: String, required: true },
      phone: { type: String, required: true },
      address: { type: String, required: true },
      city: { type: String, required: true },
    },
    items: [
      {
        product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
        title: { type: String, required: true },
        price: { type: Number, required: true },
        quantity: { type: Number, required: true },
        image: { type: String },
      },
    ],
    subtotal: { type: Number, required: true },
    shippingFee: {
      type: Number,
      default: function defaultShippingFee() {
        return this.subtotal > 5000 ? 0 : 250;
      },
    },
    totalAmount: { type: Number, required: true },
    paymentMethod: { type: String, enum: ['COD', 'Card_Simulated'], default: 'COD' },
    status: {
      type: String,
      enum: ['Pending', 'Confirmed', 'Dispatched', 'Delivered', 'Cancelled'],
      default: 'Pending',
    },
    invoiceUrl: { type: String },
    invoicePublicId: { type: String },
    emailSent: { type: Boolean, default: false },
  },
  { timestamps: true }
);

orderSchema.pre('validate', async function generateOrderNumber() {
  if (!this.isNew || this.orderNumber) return;

  const year = new Date().getFullYear();
  const yearStart = new Date(year, 0, 1);
  const count = await this.constructor.countDocuments({
    createdAt: { $gte: yearStart, $lt: new Date(year + 1, 0, 1) },
  });
  this.orderNumber = `DM-${year}-${String(count + 1).padStart(4, '0')}`;
});

module.exports = mongoose.models.Order || mongoose.model('Order', orderSchema);

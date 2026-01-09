import mongoose from 'mongoose';

const transactionSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    orderId: { type: mongoose.Schema.Types.ObjectId, ref: 'Order' }, // Reference to the order
    orderCode: { type: String }, // For easy lookup
    items: [
      {
        foodId: { type: mongoose.Schema.Types.ObjectId, ref: 'Food', required: true },
        name: String,
        price: Number,
        quantity: { type: Number, default: 1 },
      },
    ],
    amount: { type: Number, required: true },
    type: {
      type: String,
      enum: ['purchase', 'topup', 'transfer'],
      default: 'purchase',
    },
    processedBy: { type: String }, // Teller ID who processed the transaction
    timestamp: { type: Date, default: Date.now },
  },
  { timestamps: true },
);

// Index for efficient queries
transactionSchema.index({ userId: 1, timestamp: -1 });
transactionSchema.index({ orderCode: 1 });

const Transaction = mongoose.model('Transaction', transactionSchema);

export default Transaction;



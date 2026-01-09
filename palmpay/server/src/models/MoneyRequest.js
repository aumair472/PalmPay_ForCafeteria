import mongoose from 'mongoose';

const moneyRequestSchema = new mongoose.Schema(
  {
    fromUser: { 
      type: mongoose.Schema.Types.ObjectId, 
      ref: 'User', 
      required: true 
    },
    toUser: { 
      type: mongoose.Schema.Types.ObjectId, 
      ref: 'User', 
      required: true 
    },
    amount: { 
      type: Number, 
      required: true,
      min: 1,
    },
    message: { 
      type: String,
      maxlength: 200,
    },
    status: { 
      type: String, 
      enum: ['pending', 'accepted', 'declined', 'cancelled'], 
      default: 'pending' 
    },
  },
  { timestamps: true }
);

// Index for efficient queries
moneyRequestSchema.index({ fromUser: 1, status: 1 });
moneyRequestSchema.index({ toUser: 1, status: 1 });

const MoneyRequest = mongoose.model('MoneyRequest', moneyRequestSchema);

export default MoneyRequest;


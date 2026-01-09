import mongoose from 'mongoose';

const foodSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    description: { type: String },
    price: { type: Number, required: true },
    category: { type: String },
    image: { type: String },
    available: { type: Boolean, default: true },
  },
  { timestamps: true },
);

const Food = mongoose.model('Food', foodSchema);

export default Food;



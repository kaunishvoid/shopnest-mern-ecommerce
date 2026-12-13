import mongoose from 'mongoose';
import { ORDER_STATUSES, PAYMENT_STATUSES } from '../../../shared/constants.js';

const orderItemSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true
    },
    name: { type: String, required: true, trim: true },
    slug: { type: String, trim: true, default: '' },
    image: { type: String, trim: true, default: '' },
    price: { type: Number, required: true, min: 0 },
    quantity: { type: Number, required: true, min: 1 }
  },
  { _id: false }
);

const shippingAddressSnapshotSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    street: { type: String, required: true, trim: true },
    city: { type: String, required: true, trim: true },
    state: { type: String, required: true, trim: true },
    postalCode: { type: String, required: true, trim: true },
    country: { type: String, trim: true, default: 'India' }
  },
  { _id: false }
);

const statusHistorySchema = new mongoose.Schema(
  {
    status: { type: String, enum: ORDER_STATUSES, required: true },
    note: { type: String, trim: true, default: '' },
    updatedAt: { type: Date, default: Date.now }
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    orderNumber: {
      type: String,
      required: true,
      unique: true,
      index: true
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    items: {
      type: [orderItemSchema],
      required: true,
      validate: {
        validator: (v) => Array.isArray(v) && v.length > 0,
        message: 'Order must contain at least one item'
      }
    },
    shippingAddress: {
      type: shippingAddressSnapshotSchema,
      required: true
    },
    subtotal: { type: Number, required: true, min: 0 },
    shippingFee: { type: Number, required: true, min: 0 },
    tax: { type: Number, required: true, min: 0, default: 0 },
    total: { type: Number, required: true, min: 0 },
    status: {
      type: String,
      enum: ORDER_STATUSES,
      default: 'pending_payment',
      index: true
    },
    payment: {
      provider: { type: String, enum: ['razorpay', 'demo'], default: 'demo' },
      status: { type: String, enum: PAYMENT_STATUSES, default: 'pending' },
      razorpayOrderId: { type: String, trim: true, default: '', index: true },
      razorpayPaymentId: { type: String, trim: true, default: '' },
      razorpaySignature: { type: String, trim: true, default: '', select: false },
      paidAt: { type: Date, default: null },
      failureReason: { type: String, trim: true, default: '' }
    },
    statusHistory: {
      type: [statusHistorySchema],
      default: []
    }
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        ret.id = String(ret._id);
        ret.user =
          ret.user && typeof ret.user === 'object' && ret.user._id
            ? {
                id: String(ret.user._id),
                name: ret.user.name,
                email: ret.user.email
              }
            : String(ret.user);
        ret.items = (ret.items || []).map((item) => ({
          ...item,
          product: String(item.product)
        }));
        if (ret.payment) {
          delete ret.payment.razorpaySignature;
        }
        delete ret._id;
        delete ret.__v;
        return ret;
      }
    }
  }
);

export const Order = mongoose.models.Order || mongoose.model('Order', orderSchema);

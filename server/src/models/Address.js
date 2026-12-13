import mongoose from 'mongoose';

const addressSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    label: {
      type: String,
      trim: true,
      maxlength: 40,
      default: 'Home'
    },
    fullName: {
      type: String,
      required: [true, 'Recipient full name is required'],
      trim: true,
      maxlength: 100
    },
    phone: {
      type: String,
      required: [true, 'Phone number is required'],
      trim: true,
      maxlength: 20
    },
    street: {
      type: String,
      required: [true, 'Street address is required'],
      trim: true,
      maxlength: 200
    },
    city: {
      type: String,
      required: [true, 'City is required'],
      trim: true,
      maxlength: 80
    },
    state: {
      type: String,
      required: [true, 'State is required'],
      trim: true,
      maxlength: 80
    },
    postalCode: {
      type: String,
      required: [true, 'Postal code is required'],
      trim: true,
      maxlength: 20
    },
    country: {
      type: String,
      trim: true,
      maxlength: 80,
      default: 'India'
    },
    isDefault: {
      type: Boolean,
      default: false
    }
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        ret.id = String(ret._id);
        ret.user = String(ret.user);
        delete ret._id;
        delete ret.__v;
        return ret;
      }
    }
  }
);

export const Address = mongoose.models.Address || mongoose.model('Address', addressSchema);

import Razorpay from 'razorpay';
import { env, isRazorpayConfigured } from './env.js';
import { AppError } from '../utils/AppError.js';

let razorpayInstance = null;

if (isRazorpayConfigured()) {
  razorpayInstance = new Razorpay({
    key_id: env.RAZORPAY_KEY_ID,
    key_secret: env.RAZORPAY_KEY_SECRET,
  });
}

export function requireRazorpay() {
  if (!razorpayInstance) {
    throw new AppError(
      'Razorpay is not configured. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in backend/.env.',
      503,
      'RAZORPAY_NOT_CONFIGURED'
    );
  }
  return razorpayInstance;
}

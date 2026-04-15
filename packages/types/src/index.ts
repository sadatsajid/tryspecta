/**
 * Used only when `INTERNAL_API_JWT_SECRET` is unset and the runtime is not production.
 * Next.js (mint) and Nest (verify) must resolve to the same string.
 */
export const DEV_INTERNAL_API_JWT_SECRET_FALLBACK: string =
  'dev-local-only-tryspecta-internal-api-jwt-do-not-use-in-prod';

export interface HealthResponse {
  ok: true;
  service: 'api' | 'worker' | 'web';
}

export type ProductCategory = 'sunglasses' | 'optical';

export interface ProductListItem {
  id: string;
  slug: string;
  name: string;
  category: ProductCategory;
  description: string;
  priceCents: number;
  currency: string;
  primaryImageUrl: string;
  primaryImageAlt: string;
}

export interface ProductProperty {
  key: string;
  value: string;
}

export interface ProductImage {
  url: string;
  alt: string;
  sortOrder: number;
}

export interface ProductDetail extends ProductListItem {
  images: ProductImage[];
  properties: ProductProperty[];
}

export interface ProductsListResponse {
  items: ProductListItem[];
  total: number;
  limit: number;
  offset: number;
}

export interface ProductDetailResponse {
  product: ProductDetail;
}

export interface CartItem {
  id: string;
  productId: string;
  slug: string;
  name: string;
  priceCents: number;
  currency: string;
  quantity: number;
  imageUrl: string;
  imageAlt: string;
}

export interface Cart {
  id: string;
  items: CartItem[];
  subtotalCents: number;
  currency: string;
  totalItems: number;
}

export interface CartResponse {
  cart: Cart;
}

export interface AddCartItemRequest {
  productId: string;
  quantity: number;
}

export interface UpdateCartItemRequest {
  quantity: number;
}

export interface BuyNowRequest {
  productId: string;
  quantity: number;
}

export interface BuyNowResponse {
  cart: Cart;
  checkoutUrl: string;
}

/** Current user profile from `GET /users/me` (authenticated). */
export interface MeResponse {
  id: string;
  email: string;
  fullName: string | null;
  gender: UserGender | null;
  createdAt: string;
  emailVerifiedAt: string | null;
}

export type UserGender =
  | 'male'
  | 'female'
  | 'non_binary'
  | 'prefer_not_to_say';

export interface SignupStartRequest {
  email: string;
}

export interface SignupStartResponse {
  challengeId: string;
  expiresAt: string;
  devOtp?: string;
}

export interface SignupVerifyOtpRequest {
  email: string;
  otp: string;
}

export interface SignupVerifyOtpResponse {
  signupToken: string;
  expiresAt: string;
}

export interface SignupCompleteRequest {
  email: string;
  signupToken: string;
  password: string;
}

export interface SignupCompleteResponse {
  user: MeResponse;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  user: MeResponse;
}

export interface ForgotPasswordRequest {
  email: string;
}

export interface ForgotPasswordResponse {
  sent: true;
  devResetToken?: string;
}

export interface ResetPasswordRequest {
  token: string;
  password: string;
}

export interface ResetPasswordResponse {
  reset: true;
}

export interface UpdateProfileRequest {
  fullName: string;
  gender: UserGender | null;
}

export interface UpdateProfileResponse {
  user: MeResponse;
}

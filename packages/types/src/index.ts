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

export type CheckoutMode = 'cart' | 'buy_now';

export interface CheckoutShippingOption {
  id: string;
  label: string;
  description: string;
  amountCents: number;
  currency: string;
  estimatedDelivery: string;
}

export interface CheckoutPreview {
  mode: CheckoutMode;
  items: CartItem[];
  subtotalCents: number;
  discountCents: number;
  totalCents: number;
  currency: string;
  promoCode: string | null;
  shippingOptions: CheckoutShippingOption[];
  taxStatus: 'calculated_at_checkout';
}

export interface CheckoutPreviewResponse {
  checkout: CheckoutPreview;
}

export interface CheckoutPreviewFromCartRequest {
  promoCode?: string;
}

export interface CheckoutPreviewBuyNowRequest {
  productId: string;
  quantity: number;
  promoCode?: string;
}

export interface CreateCheckoutSessionFromCartRequest {
  promoCode?: string;
}

export interface CreateCheckoutSessionBuyNowRequest {
  productId: string;
  quantity: number;
  promoCode?: string;
}

export interface CreateCheckoutSessionResponse {
  checkoutUrl: string;
}

export interface OrderShippingAddress {
  name: string | null;
  line1: string | null;
  line2: string | null;
  city: string | null;
  state: string | null;
  postalCode: string | null;
  country: string | null;
}

export interface OrderItemSummary {
  id: string;
  productId: string;
  slug: string;
  name: string;
  unitPriceCents: number;
  currency: string;
  quantity: number;
  imageUrl: string;
  imageAlt: string;
}

export interface OrderSummary {
  id: string;
  status: 'paid';
  email: string;
  currency: string;
  subtotalCents: number;
  discountCents: number;
  shippingCents: number;
  taxCents: number;
  totalCents: number;
  shippingOptionLabel: string | null;
  shippingAddress: OrderShippingAddress | null;
  placedAt: string;
  items: OrderItemSummary[];
}

export interface OrdersListResponse {
  items: OrderSummary[];
}

export interface OrderDetailResponse {
  order: OrderSummary;
}

export interface OrderByCheckoutSessionResponse {
  status: 'processing' | 'ready';
  order: OrderSummary | null;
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

export type AssetQaStatus = 'draft' | 'approved' | 'disabled';

export type TryOnStatus =
  | 'pending'
  | 'processing'
  | 'done'
  | 'failed'
  | 'rejected';

/** Failures caused by the user's photo. Job status: `rejected`. */
export type TryOnRejectionCode =
  | 'unsupported_format'
  | 'too_small'
  | 'bad_aspect_ratio'
  | 'no_face'
  | 'multiple_faces'
  | 'face_not_visible'
  | 'unsafe_content';

/** Failures on our side or the provider's. Job status: `failed`, credit refunded. */
export type TryOnSystemFailureCode =
  | 'provider_timeout'
  | 'provider_unavailable'
  | 'provider_refused'
  | 'invalid_output'
  | 'asset_unavailable'
  | 'timed_out'
  | 'internal_error'
  | 'check_unavailable'
  | 'quality_check_failed';

export type TryOnFailureCode = TryOnRejectionCode | TryOnSystemFailureCode;

/** Codes the try-on API can return in an error body. */
export type TryOnErrorCode = TryOnFailureCode | 'consent_outdated';

export interface TryOnErrorResponse {
  error: string;
  code?: TryOnErrorCode;
}

/** Non-blocking notes about a saved photo. */
export type TryOnPhotoWarning = 'wearing_glasses';

/**
 * Current try-on consent text version. The API rejects any other version, so
 * a consent text change must bump this.
 * v2: adds the 18+ attestation, automated photo checks, and saved-copy notice.
 */
export const TRY_ON_CONSENT_VERSION = 'v2';

export interface ProductAssetSummary {
  id: string;
  productId: string;
  productSlug: string;
  productName: string;
  qaStatus: AssetQaStatus;
  overlayUrl: string;
  notes: string | null;
  updatedAt: string;
}

export interface CreateTryOnUploadUrlRequest {
  mimeType: string;
  fileName?: string;
}

export interface CreateTryOnUploadUrlResponse {
  objectKey: string;
  uploadUrl: string;
  uploadMethod: 'PUT';
  headers: Record<string, string>;
}

export interface CreateTryOnSourceImageRequest {
  objectKey: string;
  consentVersion: string;
}

export interface TryOnSourceImageSummary {
  id: string;
  signedImageUrl: string;
  signedThumbnailUrl: string;
  width: number;
  height: number;
  sizeBytes: number;
  isDefault: boolean;
  warnings: TryOnPhotoWarning[];
  lastUsedAt: string;
  createdAt: string;
}

export interface CreateTryOnSourceImageResponse {
  sourceImage: TryOnSourceImageSummary;
  deduplicated: boolean;
}

export interface TryOnSourceImagesResponse {
  items: TryOnSourceImageSummary[];
}

export interface SetTryOnSourceImageDefaultResponse {
  sourceImage: TryOnSourceImageSummary;
}

export interface DeleteTryOnSourceImageResponse {
  deleted: true;
}

export interface TryOnResultSummary {
  id: string;
  productId: string;
  productSlug: string;
  productName: string;
  sourceImageId: string | null;
  sourceImageThumbnailUrl: string | null;
  signedResultUrl: string;
  createdAt: string;
}

export interface TryOnResultsResponse {
  items: TryOnResultSummary[];
}

export interface DeleteTryOnResultResponse {
  deleted: true;
}

export interface InitiateTryOnRequest {
  sourceImageId: string;
  productId: string;
  consentVersion: string;
}

export interface InitiateTryOnResponse {
  jobId: string | null;
  status: TryOnStatus;
  creditsRemaining: number;
  cachedResult: TryOnResultSummary | null;
}

export interface TryOnJobSummary {
  id: string;
  productId: string;
  productSlug: string;
  productName: string;
  sourceImageId: string | null;
  status: TryOnStatus;
  failureCode: TryOnFailureCode | null;
  /** User-safe message derived from `failureCode`. Never raw provider output. */
  failureReason: string | null;
  signedResultUrl: string | null;
  providerName: string;
  providerLatencyMs: number | null;
  createdAt: string;
  startedAt: string | null;
  completedAt: string | null;
  creditsRemaining: number;
}

export interface TryOnJobResponse {
  job: TryOnJobSummary;
}

export interface SavedTryOnSummary {
  id: string;
  productId: string;
  productSlug: string;
  productName: string;
  signedResultUrl: string;
  createdAt: string;
}

export interface SavedTryOnsResponse {
  items: SavedTryOnSummary[];
}

export interface SaveTryOnResponse {
  savedTryOn: SavedTryOnSummary;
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

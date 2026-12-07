import { z } from 'zod';

export const HealthResponseSchema = z.object({
  ok: z.literal(true),
  service: z.enum(['api', 'worker', 'web'])
});

export const ProductCategorySchema = z.enum(['sunglasses', 'optical']);

export const ProductPropertySchema = z.object({
  key: z.string().min(1),
  value: z.string().min(1)
});

export const ProductImageSchema = z.object({
  url: z.url(),
  alt: z.string(),
  sortOrder: z.int().min(0)
});

export const ProductListItemSchema = z.object({
  id: z.uuid(),
  slug: z.string().min(1),
  name: z.string().min(1),
  category: ProductCategorySchema,
  description: z.string(),
  priceCents: z.int().min(0),
  currency: z.string().length(3),
  primaryImageUrl: z.url(),
  primaryImageAlt: z.string()
});

export const ProductDetailSchema = ProductListItemSchema.extend({
  images: z.array(ProductImageSchema),
  properties: z.array(ProductPropertySchema)
});

export const ProductsListResponseSchema = z.object({
  items: z.array(ProductListItemSchema),
  total: z.int().min(0),
  limit: z.int().min(1),
  offset: z.int().min(0)
});

export const ProductDetailResponseSchema = z.object({
  product: ProductDetailSchema
});

export const CartItemSchema = z.object({
  id: z.uuid(),
  productId: z.uuid(),
  slug: z.string().min(1),
  name: z.string().min(1),
  priceCents: z.int().min(0),
  currency: z.string().length(3),
  quantity: z.int().min(1),
  imageUrl: z.url(),
  imageAlt: z.string()
});

export const CartSchema = z.object({
  id: z.uuid(),
  items: z.array(CartItemSchema),
  subtotalCents: z.int().min(0),
  currency: z.string().length(3),
  totalItems: z.int().min(0)
});

export const CartResponseSchema = z.object({
  cart: CartSchema
});

export const AddCartItemRequestSchema = z.object({
  productId: z.uuid(),
  quantity: z.int().min(1).max(99)
});

export const UpdateCartItemRequestSchema = z.object({
  quantity: z.int().min(1).max(99)
});

export const BuyNowRequestSchema = z.object({
  productId: z.uuid(),
  quantity: z.int().min(1).max(99)
});

export const BuyNowResponseSchema = z.object({
  cart: CartSchema,
  checkoutUrl: z.string().min(1)
});

export const CheckoutModeSchema = z.enum(['cart', 'buy_now']);

export const CheckoutShippingOptionSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  description: z.string().min(1),
  amountCents: z.int().min(0),
  currency: z.string().length(3),
  estimatedDelivery: z.string().min(1)
});

export const CheckoutPreviewSchema = z.object({
  mode: CheckoutModeSchema,
  items: z.array(CartItemSchema),
  subtotalCents: z.int().min(0),
  discountCents: z.int().min(0),
  totalCents: z.int().min(0),
  currency: z.string().length(3),
  promoCode: z.string().min(1).nullable(),
  shippingOptions: z.array(CheckoutShippingOptionSchema),
  taxStatus: z.literal('calculated_at_checkout')
});

export const CheckoutPreviewResponseSchema = z.object({
  checkout: CheckoutPreviewSchema
});

export const CheckoutPreviewFromCartRequestSchema = z.object({
  promoCode: z.string().trim().min(1).max(32).optional()
});

export const CheckoutPreviewBuyNowRequestSchema = z.object({
  productId: z.uuid(),
  quantity: z.int().min(1).max(99),
  promoCode: z.string().trim().min(1).max(32).optional()
});

export const CreateCheckoutSessionFromCartRequestSchema = z.object({
  promoCode: z.string().trim().min(1).max(32).optional()
});

export const CreateCheckoutSessionBuyNowRequestSchema = z.object({
  productId: z.uuid(),
  quantity: z.int().min(1).max(99),
  promoCode: z.string().trim().min(1).max(32).optional()
});

export const CreateCheckoutSessionResponseSchema = z.object({
  checkoutUrl: z.string().url()
});

export const OrderShippingAddressSchema = z.object({
  name: z.string().min(1).nullable(),
  line1: z.string().min(1).nullable(),
  line2: z.string().min(1).nullable(),
  city: z.string().min(1).nullable(),
  state: z.string().min(1).nullable(),
  postalCode: z.string().min(1).nullable(),
  country: z.string().length(2).nullable()
});

export const OrderItemSummarySchema = z.object({
  id: z.uuid(),
  productId: z.uuid(),
  slug: z.string().min(1),
  name: z.string().min(1),
  unitPriceCents: z.int().min(0),
  currency: z.string().length(3),
  quantity: z.int().min(1),
  imageUrl: z.url(),
  imageAlt: z.string()
});

export const OrderSummarySchema = z.object({
  id: z.uuid(),
  status: z.literal('paid'),
  email: z.email(),
  currency: z.string().length(3),
  subtotalCents: z.int().min(0),
  discountCents: z.int().min(0),
  shippingCents: z.int().min(0),
  taxCents: z.int().min(0),
  totalCents: z.int().min(0),
  shippingOptionLabel: z.string().min(1).nullable(),
  shippingAddress: OrderShippingAddressSchema.nullable(),
  placedAt: z.string(),
  items: z.array(OrderItemSummarySchema)
});

export const OrdersListResponseSchema = z.object({
  items: z.array(OrderSummarySchema)
});

export const OrderDetailResponseSchema = z.object({
  order: OrderSummarySchema
});

export const OrderByCheckoutSessionResponseSchema = z.object({
  status: z.enum(['processing', 'ready']),
  order: OrderSummarySchema.nullable()
});

export const UserGenderSchema = z.enum([
  'male',
  'female',
  'non_binary',
  'prefer_not_to_say'
]);

export const FullNameSchema = z
  .string()
  .trim()
  .min(2, 'Full name must be at least 2 characters long')
  .max(80, 'Full name must be 80 characters or fewer');

export const MeResponseSchema = z.object({
  id: z.uuid(),
  email: z.email(),
  fullName: z.string().min(1).nullable(),
  gender: UserGenderSchema.nullable(),
  createdAt: z.string(),
  emailVerifiedAt: z.string().nullable()
});

export const AuthEmailSchema = z.email().transform((value) => value.trim().toLowerCase());

export const PasswordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters long')
  .max(72, 'Password must be 72 characters or fewer');

export const SignupStartRequestSchema = z.object({
  email: AuthEmailSchema
});

export const SignupStartResponseSchema = z.object({
  challengeId: z.uuid(),
  expiresAt: z.string(),
  devOtp: z.string().length(6).optional()
});

export const SignupVerifyOtpRequestSchema = z.object({
  email: AuthEmailSchema,
  otp: z.string().regex(/^\d{6}$/, 'OTP must be 6 digits')
});

export const SignupVerifyOtpResponseSchema = z.object({
  signupToken: z.string().min(1),
  expiresAt: z.string()
});

export const SignupCompleteRequestSchema = z.object({
  email: AuthEmailSchema,
  signupToken: z.string().min(1),
  password: PasswordSchema
});

export const SignupCompleteResponseSchema = z.object({
  user: MeResponseSchema
});

export const LoginRequestSchema = z.object({
  email: AuthEmailSchema,
  password: PasswordSchema
});

export const LoginResponseSchema = z.object({
  user: MeResponseSchema
});

export const ForgotPasswordRequestSchema = z.object({
  email: AuthEmailSchema
});

export const ForgotPasswordResponseSchema = z.object({
  sent: z.literal(true),
  devResetToken: z.string().min(1).optional()
});

export const AssetQaStatusSchema = z.enum(['draft', 'approved', 'disabled']);

export const TryOnStatusSchema = z.enum([
  'pending',
  'processing',
  'done',
  'failed',
  'rejected'
]);

export const TryOnRejectionCodeSchema = z.enum([
  'unsupported_format',
  'too_small',
  'bad_aspect_ratio',
  'no_face',
  'multiple_faces',
  'face_not_visible',
  'unsafe_content'
]);

export const TryOnSystemFailureCodeSchema = z.enum([
  'provider_timeout',
  'provider_unavailable',
  'provider_refused',
  'invalid_output',
  'asset_unavailable',
  'timed_out',
  'internal_error',
  'check_unavailable',
  'quality_check_failed'
]);

export const TryOnFailureCodeSchema = z.union([
  TryOnRejectionCodeSchema,
  TryOnSystemFailureCodeSchema
]);

export const TryOnErrorCodeSchema = z.union([
  TryOnFailureCodeSchema,
  z.literal('consent_outdated')
]);

export const TryOnPhotoWarningSchema = z.enum(['wearing_glasses']);

export const ProductAssetSummarySchema = z.object({
  id: z.uuid(),
  productId: z.uuid(),
  productSlug: z.string().min(1),
  productName: z.string().min(1),
  qaStatus: AssetQaStatusSchema,
  overlayUrl: z.url(),
  notes: z.string().nullable(),
  updatedAt: z.string()
});

export const CreateTryOnUploadUrlRequestSchema = z.object({
  mimeType: z.enum(['image/jpeg', 'image/png', 'image/webp']),
  fileName: z.string().trim().min(1).max(255).optional()
});

export const CreateTryOnUploadUrlResponseSchema = z.object({
  objectKey: z.string().min(1),
  uploadUrl: z.url(),
  uploadMethod: z.literal('PUT'),
  headers: z.record(z.string(), z.string())
});

export const CreateTryOnSourceImageRequestSchema = z.object({
  objectKey: z.string().min(1),
  consentVersion: z.string().trim().min(1).max(64)
});

export const TryOnSourceImageSummarySchema = z.object({
  id: z.uuid(),
  signedImageUrl: z.url(),
  signedThumbnailUrl: z.url(),
  width: z.int().min(1),
  height: z.int().min(1),
  sizeBytes: z.int().min(1),
  isDefault: z.boolean(),
  warnings: z.array(TryOnPhotoWarningSchema),
  lastUsedAt: z.string(),
  createdAt: z.string()
});

export const CreateTryOnSourceImageResponseSchema = z.object({
  sourceImage: TryOnSourceImageSummarySchema,
  deduplicated: z.boolean()
});

export const TryOnSourceImagesResponseSchema = z.object({
  items: z.array(TryOnSourceImageSummarySchema)
});

export const SetTryOnSourceImageDefaultResponseSchema = z.object({
  sourceImage: TryOnSourceImageSummarySchema
});

export const DeleteTryOnSourceImageResponseSchema = z.object({
  deleted: z.literal(true)
});

export const TryOnResultSummarySchema = z.object({
  id: z.uuid(),
  productId: z.uuid(),
  productSlug: z.string().min(1),
  productName: z.string().min(1),
  sourceImageId: z.uuid().nullable(),
  sourceImageThumbnailUrl: z.url().nullable(),
  signedResultUrl: z.url(),
  createdAt: z.string()
});

export const TryOnResultsResponseSchema = z.object({
  items: z.array(TryOnResultSummarySchema)
});

export const DeleteTryOnResultResponseSchema = z.object({
  deleted: z.literal(true)
});

export const InitiateTryOnRequestSchema = z.object({
  sourceImageId: z.uuid(),
  productId: z.uuid(),
  consentVersion: z.string().trim().min(1).max(64)
});

export const InitiateTryOnResponseSchema = z.object({
  jobId: z.uuid().nullable(),
  status: TryOnStatusSchema,
  creditsRemaining: z.int().min(0),
  cachedResult: TryOnResultSummarySchema.nullable()
});

export const TryOnJobSummarySchema = z.object({
  id: z.uuid(),
  productId: z.uuid(),
  productSlug: z.string().min(1),
  productName: z.string().min(1),
  sourceImageId: z.uuid().nullable(),
  status: TryOnStatusSchema,
  failureCode: TryOnFailureCodeSchema.nullable(),
  failureReason: z.string().nullable(),
  signedResultUrl: z.url().nullable(),
  providerName: z.string().min(1),
  providerLatencyMs: z.int().min(0).nullable(),
  createdAt: z.string(),
  startedAt: z.string().nullable(),
  completedAt: z.string().nullable(),
  creditsRemaining: z.int().min(0)
});

export const TryOnJobResponseSchema = z.object({
  job: TryOnJobSummarySchema
});

export const SavedTryOnSummarySchema = z.object({
  id: z.uuid(),
  productId: z.uuid(),
  productSlug: z.string().min(1),
  productName: z.string().min(1),
  signedResultUrl: z.url(),
  createdAt: z.string()
});

export const SavedTryOnsResponseSchema = z.object({
  items: z.array(SavedTryOnSummarySchema)
});

export const SaveTryOnResponseSchema = z.object({
  savedTryOn: SavedTryOnSummarySchema
});

export const ResetPasswordRequestSchema = z.object({
  token: z.string().min(1),
  password: PasswordSchema
});

export const ResetPasswordResponseSchema = z.object({
  reset: z.literal(true)
});

export const UpdateProfileRequestSchema = z.object({
  fullName: FullNameSchema,
  gender: UserGenderSchema.nullable()
});

export const UpdateProfileResponseSchema = z.object({
  user: MeResponseSchema
});

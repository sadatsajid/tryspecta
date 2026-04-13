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
export const MeResponseSchema = z.object({
    id: z.uuid(),
    email: z.email(),
    createdAt: z.string()
});
//# sourceMappingURL=index.js.map
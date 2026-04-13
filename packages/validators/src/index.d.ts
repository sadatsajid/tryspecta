import { z } from 'zod';
export declare const HealthResponseSchema: z.ZodObject<{
    ok: z.ZodLiteral<true>;
    service: z.ZodEnum<{
        api: "api";
        worker: "worker";
        web: "web";
    }>;
}, z.core.$strip>;
export declare const ProductCategorySchema: z.ZodEnum<{
    sunglasses: "sunglasses";
    optical: "optical";
}>;
export declare const ProductPropertySchema: z.ZodObject<{
    key: z.ZodString;
    value: z.ZodString;
}, z.core.$strip>;
export declare const ProductImageSchema: z.ZodObject<{
    url: z.ZodURL;
    alt: z.ZodString;
    sortOrder: z.ZodInt;
}, z.core.$strip>;
export declare const ProductListItemSchema: z.ZodObject<{
    id: z.ZodUUID;
    slug: z.ZodString;
    name: z.ZodString;
    category: z.ZodEnum<{
        sunglasses: "sunglasses";
        optical: "optical";
    }>;
    description: z.ZodString;
    priceCents: z.ZodInt;
    currency: z.ZodString;
    primaryImageUrl: z.ZodURL;
    primaryImageAlt: z.ZodString;
}, z.core.$strip>;
export declare const ProductDetailSchema: z.ZodObject<{
    id: z.ZodUUID;
    slug: z.ZodString;
    name: z.ZodString;
    category: z.ZodEnum<{
        sunglasses: "sunglasses";
        optical: "optical";
    }>;
    description: z.ZodString;
    priceCents: z.ZodInt;
    currency: z.ZodString;
    primaryImageUrl: z.ZodURL;
    primaryImageAlt: z.ZodString;
    images: z.ZodArray<z.ZodObject<{
        url: z.ZodURL;
        alt: z.ZodString;
        sortOrder: z.ZodInt;
    }, z.core.$strip>>;
    properties: z.ZodArray<z.ZodObject<{
        key: z.ZodString;
        value: z.ZodString;
    }, z.core.$strip>>;
}, z.core.$strip>;
export declare const ProductsListResponseSchema: z.ZodObject<{
    items: z.ZodArray<z.ZodObject<{
        id: z.ZodUUID;
        slug: z.ZodString;
        name: z.ZodString;
        category: z.ZodEnum<{
            sunglasses: "sunglasses";
            optical: "optical";
        }>;
        description: z.ZodString;
        priceCents: z.ZodInt;
        currency: z.ZodString;
        primaryImageUrl: z.ZodURL;
        primaryImageAlt: z.ZodString;
    }, z.core.$strip>>;
    total: z.ZodInt;
    limit: z.ZodInt;
    offset: z.ZodInt;
}, z.core.$strip>;
export declare const ProductDetailResponseSchema: z.ZodObject<{
    product: z.ZodObject<{
        id: z.ZodUUID;
        slug: z.ZodString;
        name: z.ZodString;
        category: z.ZodEnum<{
            sunglasses: "sunglasses";
            optical: "optical";
        }>;
        description: z.ZodString;
        priceCents: z.ZodInt;
        currency: z.ZodString;
        primaryImageUrl: z.ZodURL;
        primaryImageAlt: z.ZodString;
        images: z.ZodArray<z.ZodObject<{
            url: z.ZodURL;
            alt: z.ZodString;
            sortOrder: z.ZodInt;
        }, z.core.$strip>>;
        properties: z.ZodArray<z.ZodObject<{
            key: z.ZodString;
            value: z.ZodString;
        }, z.core.$strip>>;
    }, z.core.$strip>;
}, z.core.$strip>;
export declare const CartItemSchema: z.ZodObject<{
    id: z.ZodUUID;
    productId: z.ZodUUID;
    slug: z.ZodString;
    name: z.ZodString;
    priceCents: z.ZodInt;
    currency: z.ZodString;
    quantity: z.ZodInt;
    imageUrl: z.ZodURL;
    imageAlt: z.ZodString;
}, z.core.$strip>;
export declare const CartSchema: z.ZodObject<{
    id: z.ZodUUID;
    items: z.ZodArray<z.ZodObject<{
        id: z.ZodUUID;
        productId: z.ZodUUID;
        slug: z.ZodString;
        name: z.ZodString;
        priceCents: z.ZodInt;
        currency: z.ZodString;
        quantity: z.ZodInt;
        imageUrl: z.ZodURL;
        imageAlt: z.ZodString;
    }, z.core.$strip>>;
    subtotalCents: z.ZodInt;
    currency: z.ZodString;
    totalItems: z.ZodInt;
}, z.core.$strip>;
export declare const CartResponseSchema: z.ZodObject<{
    cart: z.ZodObject<{
        id: z.ZodUUID;
        items: z.ZodArray<z.ZodObject<{
            id: z.ZodUUID;
            productId: z.ZodUUID;
            slug: z.ZodString;
            name: z.ZodString;
            priceCents: z.ZodInt;
            currency: z.ZodString;
            quantity: z.ZodInt;
            imageUrl: z.ZodURL;
            imageAlt: z.ZodString;
        }, z.core.$strip>>;
        subtotalCents: z.ZodInt;
        currency: z.ZodString;
        totalItems: z.ZodInt;
    }, z.core.$strip>;
}, z.core.$strip>;
export declare const AddCartItemRequestSchema: z.ZodObject<{
    productId: z.ZodUUID;
    quantity: z.ZodInt;
}, z.core.$strip>;
export declare const UpdateCartItemRequestSchema: z.ZodObject<{
    quantity: z.ZodInt;
}, z.core.$strip>;
export declare const BuyNowRequestSchema: z.ZodObject<{
    productId: z.ZodUUID;
    quantity: z.ZodInt;
}, z.core.$strip>;
export declare const BuyNowResponseSchema: z.ZodObject<{
    cart: z.ZodObject<{
        id: z.ZodUUID;
        items: z.ZodArray<z.ZodObject<{
            id: z.ZodUUID;
            productId: z.ZodUUID;
            slug: z.ZodString;
            name: z.ZodString;
            priceCents: z.ZodInt;
            currency: z.ZodString;
            quantity: z.ZodInt;
            imageUrl: z.ZodURL;
            imageAlt: z.ZodString;
        }, z.core.$strip>>;
        subtotalCents: z.ZodInt;
        currency: z.ZodString;
        totalItems: z.ZodInt;
    }, z.core.$strip>;
    checkoutUrl: z.ZodString;
}, z.core.$strip>;
export declare const MeResponseSchema: z.ZodObject<{
    id: z.ZodUUID;
    email: z.ZodEmail;
    createdAt: z.ZodString;
}, z.core.$strip>;

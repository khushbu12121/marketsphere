import swaggerJsdoc from "swagger-jsdoc";

const options: swaggerJsdoc.Options = {
  definition: {
    openapi: "3.0.0",

    info: {
      title: "MarketSphere API",
      version: "1.0.0",
      description:
        "REST API documentation for the MarketSphere multi-vendor marketplace.",
    },

    servers: [
      {
        url: "http://localhost:5000",
        description: "Local development server",
      },
    ],

    components: {
      securitySchemes: {
        bearerAuth: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "JWT",
        },
      },

      schemas: {
        SuccessResponse: {
          type: "object",
          properties: {
            success: {
              type: "boolean",
              example: true,
            },
            message: {
              type: "string",
            },
          },
        },

        User: {
          type: "object",
          properties: {
            id: {
              type: "string",
            },
            full_name: {
              type: "string",
            },
            email: {
              type: "string",
              format: "email",
            },
            role: {
              type: "string",
              enum: ["customer", "seller", "admin"],
            },
          },
        },

        Product: {
          type: "object",
          properties: {
            id: {
              type: "string",
            },
            name: {
              type: "string",
            },
            price: {
              type: "number",
            },
            description: {
              type: "string",
            },
            status: {
              type: "string",
              enum: ["active", "draft", "archived", "inactive"],
            },
            quantity: {
              type: "integer",
            },
          },
        },

        ErrorResponse: {
          type: "object",
          properties: {
            success: {
              type: "boolean",
              example: false,
            },
            message: {
              type: "string",
            },
          },
        },
      },
    },

    tags: [
      {
        name: "Health",
        description: "API health monitoring",
      },
      {
        name: "Authentication",
        description: "Authentication endpoints",
      },
      {
        name: "Products",
        description: "Product operations",
      },
      {
        name: "Cart",
        description: "Shopping cart operations",
      },
      {
        name: "Orders",
        description: "Order and checkout operations",
      },
      {
        name: "Sellers",
        description: "Seller operations",
      },
      {
        name: "Users",
        description: "User profile operations",
      },
      {
        name: "Admin",
        description: "Administrator operations",
      },
    ],

    paths: {
      // =========================
      // HEALTH
      // =========================

      "/api/health": {
        get: {
          tags: ["Health"],
          summary: "Check API health",
          responses: {
            "200": {
              description: "API is running successfully",
            },
          },
        },
      },

      "/": {
        get: {
          tags: ["Health"],
          summary: "API root endpoint",
          responses: {
            "200": {
              description: "Welcome message",
            },
          },
        },
      },

      // =========================
      // AUTHENTICATION
      // =========================

      "/api/auth/register": {
        post: {
          tags: ["Authentication"],
          summary: "Register a new user",

          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["full_name", "email", "password"],
                  properties: {
                    full_name: {
                      type: "string",
                      example: "Khushbu Bansal",
                    },
                    email: {
                      type: "string",
                      format: "email",
                      example: "user@example.com",
                    },
                    password: {
                      type: "string",
                      minLength: 8,
                      example: "Password123",
                    },
                  },
                },
              },
            },
          },

          responses: {
            "201": {
              description: "Registration successful",
            },
            "400": {
              description: "Invalid input",
            },
            "409": {
              description: "Email already registered",
            },
            "500": {
              description: "Registration failed",
            },
          },
        },
      },

      "/api/auth/login": {
        post: {
          tags: ["Authentication"],
          summary: "Login user",

          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["email", "password"],
                  properties: {
                    email: {
                      type: "string",
                      format: "email",
                      example: "user@example.com",
                    },
                    password: {
                      type: "string",
                      example: "Password123",
                    },
                  },
                },
              },
            },
          },

          responses: {
            "200": {
              description: "Login successful",
            },
            "401": {
              description: "Invalid email or password",
            },
            "500": {
              description: "Login failed",
            },
          },
        },
      },

      // =========================
      // PRODUCTS
      // =========================

      "/api/products": {
        get: {
          tags: ["Products"],
          summary: "Get all active products",

          parameters: [
            {
              name: "page",
              in: "query",
              required: false,
              schema: {
                type: "integer",
                default: 1,
              },
            },
            {
              name: "limit",
              in: "query",
              required: false,
              schema: {
                type: "integer",
                default: 12,
              },
            },
          ],

          responses: {
            "200": {
              description: "Products retrieved successfully",
            },
            "500": {
              description: "Failed to fetch products",
            },
          },
        },
      },

      "/api/products/{id}": {
        get: {
          tags: ["Products"],
          summary: "Get product by ID or slug",

          parameters: [
            {
              name: "id",
              in: "path",
              required: true,
              schema: {
                type: "string",
              },
            },
          ],

          responses: {
            "200": {
              description: "Product retrieved successfully",
            },
            "404": {
              description: "Product not found",
            },
          },
        },
      },

      // =========================
      // CART
      // =========================

      "/api/cart/{userId}": {
        get: {
          tags: ["Cart"],
          summary: "Get user's cart",

          security: [{ bearerAuth: [] }],

          parameters: [
            {
              name: "userId",
              in: "path",
              required: true,
              schema: {
                type: "string",
              },
            },
          ],

          responses: {
            "200": {
              description: "Cart retrieved successfully",
            },
            "401": {
              description: "Unauthorized",
            },
          },
        },

        delete: {
          tags: ["Cart"],
          summary: "Clear user's cart",

          security: [{ bearerAuth: [] }],

          parameters: [
            {
              name: "userId",
              in: "path",
              required: true,
              schema: {
                type: "string",
              },
            },
          ],

          responses: {
            "200": {
              description: "Cart cleared successfully",
            },
          },
        },
      },

      "/api/cart/{userId}/items": {
        post: {
          tags: ["Cart"],
          summary: "Add item to cart",

          security: [{ bearerAuth: [] }],

          parameters: [
            {
              name: "userId",
              in: "path",
              required: true,
              schema: {
                type: "string",
              },
            },
          ],

          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    product_id: {
                      type: "string",
                    },
                    quantity: {
                      type: "integer",
                      example: 1,
                    },
                  },
                },
              },
            },
          },

          responses: {
            "200": {
              description: "Item added to cart",
            },
            "400": {
              description: "Invalid request",
            },
          },
        },
      },

      "/api/cart/items/{itemId}": {
        put: {
          tags: ["Cart"],
          summary: "Update cart item quantity",

          security: [{ bearerAuth: [] }],

          parameters: [
            {
              name: "itemId",
              in: "path",
              required: true,
              schema: {
                type: "string",
              },
            },
          ],

          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    quantity: {
                      type: "integer",
                      example: 2,
                    },
                  },
                },
              },
            },
          },

          responses: {
            "200": {
              description: "Cart item updated",
            },
          },
        },

        delete: {
          tags: ["Cart"],
          summary: "Remove item from cart",

          security: [{ bearerAuth: [] }],

          parameters: [
            {
              name: "itemId",
              in: "path",
              required: true,
              schema: {
                type: "string",
              },
            },
          ],

          responses: {
            "200": {
              description: "Cart item removed",
            },
          },
        },
      },

      // =========================
      // ORDERS
      // =========================

      "/api/orders/checkout/{userId}": {
        post: {
          tags: ["Orders"],
          summary: "Checkout and create order",

          security: [{ bearerAuth: [] }],

          parameters: [
            {
              name: "userId",
              in: "path",
              required: true,
              schema: {
                type: "string",
              },
            },
          ],

          responses: {
            "201": {
              description: "Order created successfully",
            },
            "400": {
              description: "Checkout failed",
            },
          },
        },
      },

      "/api/orders/{userId}": {
        get: {
          tags: ["Orders"],
          summary: "Get user's orders",

          security: [{ bearerAuth: [] }],

          parameters: [
            {
              name: "userId",
              in: "path",
              required: true,
              schema: {
                type: "string",
              },
            },
          ],

          responses: {
            "200": {
              description: "Orders retrieved successfully",
            },
          },
        },
      },

      "/api/orders/{userId}/{orderId}": {
        get: {
          tags: ["Orders"],
          summary: "Get specific order",

          security: [{ bearerAuth: [] }],

          parameters: [
            {
              name: "userId",
              in: "path",
              required: true,
              schema: {
                type: "string",
              },
            },
            {
              name: "orderId",
              in: "path",
              required: true,
              schema: {
                type: "string",
              },
            },
          ],

          responses: {
            "200": {
              description: "Order retrieved successfully",
            },
            "404": {
              description: "Order not found",
            },
          },
        },
      },

      // =========================
      // SELLERS
      // =========================

      "/api/sellers/apply": {
        post: {
          tags: ["Sellers"],
          summary: "Apply to become a seller",

          security: [{ bearerAuth: [] }],

          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    store_name: {
                      type: "string",
                    },
                    store_description: {
                      type: "string",
                    },
                  },
                },
              },
            },
          },

          responses: {
            "201": {
              description: "Seller application submitted",
            },
            "400": {
              description: "Invalid application",
            },
          },
        },
      },

      "/api/sellers/me": {
        get: {
          tags: ["Sellers"],
          summary: "Get current seller information",

          security: [{ bearerAuth: [] }],

          responses: {
            "200": {
              description: "Seller information retrieved",
            },
          },
        },
      },

      "/api/sellers/applications": {
        get: {
          tags: ["Sellers"],
          summary: "Get seller applications",

          security: [{ bearerAuth: [] }],

          responses: {
            "200": {
              description: "Seller applications retrieved",
            },
            "403": {
              description: "Admin access required",
            },
          },
        },
      },

      "/api/sellers/products": {
        get: {
          tags: ["Sellers"],
          summary: "Get seller's products",

          security: [{ bearerAuth: [] }],

          responses: {
            "200": {
              description: "Seller products retrieved",
            },
          },
        },

        post: {
          tags: ["Sellers"],
          summary: "Create a product",

          security: [{ bearerAuth: [] }],

          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    name: {
                      type: "string",
                    },
                    description: {
                      type: "string",
                    },
                    price: {
                      type: "number",
                    },
                    quantity: {
                      type: "integer",
                    },
                    category_id: {
                      type: "string",
                    },
                  },
                },
              },
            },
          },

          responses: {
            "201": {
              description: "Product created successfully",
            },
          },
        },
      },

      "/api/sellers/products/{productId}": {
        patch: {
          tags: ["Sellers"],
          summary: "Update seller product",

          security: [{ bearerAuth: [] }],

          parameters: [
            {
              name: "productId",
              in: "path",
              required: true,
              schema: {
                type: "string",
              },
            },
          ],

          responses: {
            "200": {
              description: "Product updated successfully",
            },
          },
        },

        delete: {
          tags: ["Sellers"],
          summary: "Delete seller product",

          security: [{ bearerAuth: [] }],

          parameters: [
            {
              name: "productId",
              in: "path",
              required: true,
              schema: {
                type: "string",
              },
            },
          ],

          responses: {
            "200": {
              description: "Product deleted successfully",
            },
          },
        },
      },

      "/api/sellers/products/{productId}/inventory": {
        patch: {
          tags: ["Sellers"],
          summary: "Update product inventory",

          security: [{ bearerAuth: [] }],

          parameters: [
            {
              name: "productId",
              in: "path",
              required: true,
              schema: {
                type: "string",
              },
            },
          ],

          responses: {
            "200": {
              description: "Inventory updated successfully",
            },
          },
        },
      },

      // =========================
      // USERS
      // =========================

      "/api/users/profile": {
        get: {
          tags: ["Users"],
          summary: "Get user profile",

          security: [{ bearerAuth: [] }],

          responses: {
            "200": {
              description: "Profile retrieved successfully",
            },
            "401": {
              description: "Unauthorized",
            },
          },
        },

        put: {
          tags: ["Users"],
          summary: "Update user profile",

          security: [{ bearerAuth: [] }],

          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    full_name: {
                      type: "string",
                    },
                  },
                },
              },
            },
          },

          responses: {
            "200": {
              description: "Profile updated successfully",
            },
          },
        },
      },

      // =========================
      // ADMIN
      // =========================

      "/api/admin/dashboard": {
        get: {
          tags: ["Admin"],
          summary: "Get admin dashboard statistics",

          security: [{ bearerAuth: [] }],

          responses: {
            "200": {
              description: "Dashboard statistics retrieved",
            },
            "403": {
              description: "Admin access required",
            },
          },
        },
      },

      "/api/admin/users": {
        get: {
          tags: ["Admin"],
          summary: "Get all users",

          security: [{ bearerAuth: [] }],

          responses: {
            "200": {
              description: "Users retrieved successfully",
            },
          },
        },
      },

      "/api/admin/users/{userId}/role": {
        patch: {
          tags: ["Admin"],
          summary: "Update user role",

          security: [{ bearerAuth: [] }],

          parameters: [
            {
              name: "userId",
              in: "path",
              required: true,
              schema: {
                type: "string",
              },
            },
          ],

          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["role"],
                  properties: {
                    role: {
                      type: "string",
                      enum: ["customer", "seller", "admin"],
                    },
                  },
                },
              },
            },
          },

          responses: {
            "200": {
              description: "User role updated",
            },
            "403": {
              description: "Admin access required",
            },
          },
        },
      },

      "/api/admin/sellers": {
        get: {
          tags: ["Admin"],
          summary: "Get all sellers",

          security: [{ bearerAuth: [] }],

          responses: {
            "200": {
              description: "Sellers retrieved successfully",
            },
          },
        },
      },

      "/api/admin/sellers/{sellerId}/status": {
        patch: {
          tags: ["Admin"],
          summary: "Update seller status",

          security: [{ bearerAuth: [] }],

          parameters: [
            {
              name: "sellerId",
              in: "path",
              required: true,
              schema: {
                type: "string",
              },
            },
          ],

          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    status: {
                      type: "string",
                      enum: ["pending", "approved", "rejected"],
                    },
                  },
                },
              },
            },
          },

          responses: {
            "200": {
              description: "Seller status updated",
            },
          },
        },
      },

      "/api/admin/products": {
        get: {
          tags: ["Admin"],
          summary: "Get all products",

          security: [{ bearerAuth: [] }],

          responses: {
            "200": {
              description: "Products retrieved successfully",
            },
          },
        },
      },

      "/api/admin/products/{productId}/status": {
        patch: {
          tags: ["Admin"],
          summary: "Update product status",

          security: [{ bearerAuth: [] }],

          parameters: [
            {
              name: "productId",
              in: "path",
              required: true,
              schema: {
                type: "string",
              },
            },
          ],

          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    status: {
                      type: "string",
                      enum: ["active", "draft", "archived", "inactive"],
                    },
                  },
                },
              },
            },
          },

          responses: {
            "200": {
              description: "Product status updated",
            },
          },
        },
      },

      "/api/admin/orders": {
        get: {
          tags: ["Admin"],
          summary: "Get all orders",

          security: [{ bearerAuth: [] }],

          responses: {
            "200": {
              description: "Orders retrieved successfully",
            },
          },
        },
      },

      "/api/admin/orders/{orderId}/status": {
        patch: {
          tags: ["Admin"],
          summary: "Update order status",

          security: [{ bearerAuth: [] }],

          parameters: [
            {
              name: "orderId",
              in: "path",
              required: true,
              schema: {
                type: "string",
              },
            },
          ],

          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    status: {
                      type: "string",
                      enum: [
                        "pending",
                        "processing",
                        "shipped",
                        "delivered",
                        "cancelled",
                        "refunded",
                      ],
                    },
                  },
                },
              },
            },
          },

          responses: {
            "200": {
              description: "Order status updated",
            },
          },
        },
      },
    },
  },

  apis: [],
};

export const swaggerSpec = swaggerJsdoc(options);
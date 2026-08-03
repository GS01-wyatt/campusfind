import swaggerJsdoc from "swagger-jsdoc";

const options = {
  definition: {
    openapi: "3.0.3",
    info: {
      title: "CampusFind API",
      version: "1.0.0",
      description:
        "REST API for CampusFind — Smart Lost & Found Portal. All endpoints are prefixed with /api. " +
        "Authenticated routes expect `Authorization: Bearer <accessToken>`. The refresh/logout endpoints " +
        "additionally require the `csrfToken` cookie to be echoed back as an `X-CSRF-Token` header.",
    },
    servers: [{ url: "/api", description: "Current server" }],
    components: {
      securitySchemes: {
        bearerAuth: { type: "http", scheme: "bearer", bearerFormat: "JWT" },
      },
      schemas: {
        Error: {
          type: "object",
          properties: { success: { type: "boolean", example: false }, message: { type: "string" } },
        },
      },
    },
    security: [{ bearerAuth: [] }],
    tags: [
      { name: "Auth", description: "Registration, login, tokens, password/email flows" },
      { name: "Items", description: "Lost & found item CRUD, search, matching, bookmarks" },
      { name: "Claims", description: "Claim submission and admin review workflow" },
      { name: "Chat", description: "Real-time messaging between finder and owner" },
      { name: "Notifications", description: "In-app notification feed" },
      { name: "Bookmarks", description: "Saved items for the current user" },
      { name: "Users", description: "Public profiles and the helpfulness leaderboard" },
      { name: "Admin", description: "Admin-only moderation, analytics, and exports" },
    ],
  },
  apis: ["./src/routes/*.js"],
};

export const swaggerSpec = swaggerJsdoc(options);

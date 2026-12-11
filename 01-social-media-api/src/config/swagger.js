/**
 * Minimal OpenAPI spec for Swagger UI.
 * Author: Frank Gyebi
 */
export const swaggerSpec = {
  openapi: '3.0.3',
  info: {
    title: 'Social Media API',
    version: '1.0.0',
    description: 'Social media backend API with auth, posts, comments, feed, notifications, and moderation.',
  },
  servers: [{ url: '/api/v1', description: 'API v1' }],
  components: {
    securitySchemes: {
      bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
    },
    schemas: {
      Error: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: false },
          error: {
            type: 'object',
            properties: {
              code: { type: 'string' },
              message: { type: 'string' },
              details: { type: 'array', items: { type: 'object' } },
            },
          },
        },
      },
      RegisterInput: {
        type: 'object',
        required: ['email', 'username', 'password', 'displayName'],
        properties: {
          email: { type: 'string', example: 'ama@example.com' },
          username: { type: 'string', example: 'ama_gyebi' },
          password: { type: 'string', example: 'Password123!' },
          displayName: { type: 'string', example: 'Ama Gyebi' },
        },
      },
      LoginInput: {
        type: 'object',
        required: ['email', 'password'],
        properties: {
          email: { type: 'string' },
          password: { type: 'string' },
        },
      },
      RefreshInput: {
        type: 'object',
        required: ['refreshToken'],
        properties: { refreshToken: { type: 'string' } },
      },
      PostInput: {
        type: 'object',
        required: ['content'],
        properties: {
          content: { type: 'string', example: 'Hello world' },
          mediaUrl: { type: 'string', nullable: true },
          mediaType: { type: 'string', enum: ['image', 'video'], nullable: true },
        },
      },
      CommentInput: {
        type: 'object',
        required: ['content'],
        properties: {
          content: { type: 'string' },
          parentId: { type: 'string', format: 'uuid', nullable: true },
        },
      },
      ReportInput: {
        type: 'object',
        required: ['targetType', 'targetId', 'reason'],
        properties: {
          targetType: { type: 'string', enum: ['POST', 'COMMENT', 'USER'] },
          targetId: { type: 'string', format: 'uuid' },
          reason: { type: 'string' },
          details: { type: 'string' },
        },
      },
    },
  },
  security: [{ bearerAuth: [] }],
  paths: {
    '/auth/register': { post: { tags: ['Auth'], summary: 'Register', security: [], requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/RegisterInput' } } } }, responses: { 201: { description: 'Created' } } } },
    '/auth/login': { post: { tags: ['Auth'], summary: 'Login', security: [], requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/LoginInput' } } } }, responses: { 200: { description: 'OK' } } } },
    '/auth/refresh': { post: { tags: ['Auth'], summary: 'Refresh tokens', security: [], requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/RefreshInput' } } } }, responses: { 200: { description: 'OK' } } } },
    '/auth/logout': { post: { tags: ['Auth'], summary: 'Logout (revoke refresh token)', requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/RefreshInput' } } } }, responses: { 200: { description: 'OK' } } } },
    '/auth/logout-all': { post: { tags: ['Auth'], summary: 'Logout all sessions', responses: { 200: { description: 'OK' } } } },
    '/auth/me': { get: { tags: ['Auth'], summary: 'Current user', responses: { 200: { description: 'OK' } } } },

    '/users/search': { get: { tags: ['Users'], summary: 'Search users', security: [], parameters: [{ name: 'q', in: 'query', schema: { type: 'string' } }, { name: 'page', in: 'query', schema: { type: 'integer' } }, { name: 'limit', in: 'query', schema: { type: 'integer' } }], responses: { 200: { description: 'OK' } } } },
    '/users/me/profile': { patch: { tags: ['Users'], summary: 'Update my profile', responses: { 200: { description: 'OK' } } } },
    '/users/me/privacy': { patch: { tags: ['Users'], summary: 'Update my privacy settings', responses: { 200: { description: 'OK' } } } },
    '/users/{username}/profile': { get: { tags: ['Users'], summary: 'Get user profile by username', security: [], parameters: [{ name: 'username', in: 'path', required: true, schema: { type: 'string' } }], responses: { 200: { description: 'OK' } } } },
    '/users/{id}/follow': { post: { tags: ['Users'], summary: 'Follow user', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }], responses: { 201: { description: 'Created' } } }, delete: { tags: ['Users'], summary: 'Unfollow user', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }], responses: { 200: { description: 'OK' } } } },
    '/users/{id}/followers': { get: { tags: ['Users'], summary: 'List followers', security: [], parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }], responses: { 200: { description: 'OK' } } } },
    '/users/{id}/following': { get: { tags: ['Users'], summary: 'List following', security: [], parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }], responses: { 200: { description: 'OK' } } } },

    '/posts': {
      get: { tags: ['Posts'], summary: 'List/search posts', security: [], parameters: [{ name: 'page', in: 'query', schema: { type: 'integer' } }, { name: 'limit', in: 'query', schema: { type: 'integer' } }, { name: 'q', in: 'query', schema: { type: 'string' } }, { name: 'authorId', in: 'query', schema: { type: 'string', format: 'uuid' } }], responses: { 200: { description: 'OK' } } },
      post: { tags: ['Posts'], summary: 'Create post', requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/PostInput' } }, 'multipart/form-data': { schema: { type: 'object', properties: { content: { type: 'string' }, media: { type: 'string', format: 'binary' } } } } } }, responses: { 201: { description: 'Created' } } },
    },
    '/posts/{id}': {
      get: { tags: ['Posts'], summary: 'Get post', security: [], parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }], responses: { 200: { description: 'OK' } } },
      patch: { tags: ['Posts'], summary: 'Update post', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }], responses: { 200: { description: 'OK' } } },
      delete: { tags: ['Posts'], summary: 'Delete post', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }], responses: { 200: { description: 'OK' } } },
    },
    '/posts/{id}/like': { post: { tags: ['Posts'], summary: 'Like post', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }], responses: { 201: { description: 'Created' } } }, delete: { tags: ['Posts'], summary: 'Unlike post', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }], responses: { 200: { description: 'OK' } } } },
    '/posts/{id}/likes': { get: { tags: ['Posts'], summary: 'List likes', security: [], parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }], responses: { 200: { description: 'OK' } } } },
    '/posts/{postId}/comments': {
      get: { tags: ['Comments'], summary: 'List comments for post', security: [], parameters: [{ name: 'postId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }], responses: { 200: { description: 'OK' } } },
      post: { tags: ['Comments'], summary: 'Create comment/reply', parameters: [{ name: 'postId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }], requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/CommentInput' } } } }, responses: { 201: { description: 'Created' } } },
    },
    '/comments/{id}/replies': { get: { tags: ['Comments'], summary: 'List replies', security: [], parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }], responses: { 200: { description: 'OK' } } } },
    '/comments/{id}': { delete: { tags: ['Comments'], summary: 'Delete comment', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }], responses: { 200: { description: 'OK' } } } },

    '/feed': { get: { tags: ['Feed'], summary: 'Get my feed', parameters: [{ name: 'page', in: 'query', schema: { type: 'integer' } }, { name: 'limit', in: 'query', schema: { type: 'integer' } }], responses: { 200: { description: 'OK' } } } },

    '/notifications': { get: { tags: ['Notifications'], summary: 'List notifications', parameters: [{ name: 'page', in: 'query', schema: { type: 'integer' } }, { name: 'unreadOnly', in: 'query', schema: { type: 'boolean' } }], responses: { 200: { description: 'OK' } } } },
    '/notifications/{id}/read': { patch: { tags: ['Notifications'], summary: 'Mark notification read', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }], responses: { 200: { description: 'OK' } } } },
    '/notifications/read-all': { post: { tags: ['Notifications'], summary: 'Mark all read', responses: { 200: { description: 'OK' } } } },

    '/moderation/reports': { post: { tags: ['Moderation'], summary: 'Create report', requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/ReportInput' } } } }, responses: { 201: { description: 'Created' } } }, get: { tags: ['Moderation'], summary: 'List reports (admin/moderator)', parameters: [{ name: 'status', in: 'query', schema: { type: 'string' } }], responses: { 200: { description: 'OK' } } } },
    '/moderation/reports/{id}': { patch: { tags: ['Moderation'], summary: 'Review report (admin/moderator)', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }], responses: { 200: { description: 'OK' } } } },

    '/uploads/media': { post: { tags: ['Uploads'], summary: 'Upload media file', requestBody: { required: true, content: { 'multipart/form-data': { schema: { type: 'object', properties: { file: { type: 'string', format: 'binary' } }, required: ['file'] } } } }, responses: { 201: { description: 'Created' } } } },
  },
};

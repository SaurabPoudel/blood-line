export const swaggerDocument = {
    openapi: '3.0.0',
    info: {
        title: 'Blood Donation Alert System API',
        version: '1.0.0',
        description: 'API for Blood Donation System with ML-based intelligent donor selection.',
    },
    servers: [
        {
            url: 'http://localhost:3000',
            description: 'Local Development Server',
        },
    ],
    components: {
        securitySchemes: {
            bearerAuth: {
                type: 'http',
                scheme: 'bearer',
                bearerFormat: 'JWT',
            },
        },
        schemas: {
            BloodGroup: {
                type: 'string',
                enum: ['A_POS', 'A_NEG', 'B_POS', 'B_NEG', 'AB_POS', 'AB_NEG', 'O_POS', 'O_NEG'],
            },
            User: {
                type: 'object',
                properties: {
                    id: { type: 'string', format: 'uuid' },
                    name: { type: 'string' },
                    email: { type: 'string', format: 'email' },
                    phone: { type: 'string' },
                    bloodGroup: { $ref: '#/components/schemas/BloodGroup' },
                    nin: { type: 'string' },
                    lastDonationDate: { type: 'string', format: 'date-time', nullable: true },
                    isFeasibleToGiveBlood: { type: 'boolean' },
                    latitude: { type: 'number', nullable: true },
                    longitude: { type: 'number', nullable: true },
                    pushToken: { type: 'string', nullable: true },
                    totalRequestsReceived: { type: 'integer' },
                    totalRequestsAccepted: { type: 'integer' },
                },
            },
            Hospital: {
                type: 'object',
                properties: {
                    id: { type: 'string', format: 'uuid' },
                    name: { type: 'string' },
                    email: { type: 'string', format: 'email' },
                    phone: { type: 'string' },
                    latitude: { type: 'number', nullable: true },
                    longitude: { type: 'number', nullable: true },
                    verified: { type: 'boolean' },
                },
            },
        },
    },
    paths: {
        '/api/users/register': {
            post: {
                tags: ['Users'],
                summary: 'Register a new user',
                requestBody: {
                    required: true,
                    content: {
                        'application/json': {
                            schema: {
                                type: 'object',
                                required: ['name', 'email', 'phone', 'password', 'bloodGroup', 'nin'],
                                properties: {
                                    name: { type: 'string' },
                                    email: { type: 'string' },
                                    phone: { type: 'string' },
                                    password: { type: 'string' },
                                    bloodGroup: { $ref: '#/components/schemas/BloodGroup' },
                                    nin: { type: 'string' },
                                    latitude: { type: 'number' },
                                    longitude: { type: 'number' },
                                    pushToken: { type: 'string' },
                                },
                            },
                        },
                    },
                },
                responses: {
                    201: { description: 'User registered successfully' },
                },
            },
        },
        '/api/users/login': {
            post: {
                tags: ['Users'],
                summary: 'Login user',
                requestBody: {
                    required: true,
                    content: {
                        'application/json': {
                            schema: {
                                type: 'object',
                                required: ['email', 'password'],
                                properties: {
                                    email: { type: 'string' },
                                    password: { type: 'string' },
                                },
                            },
                        },
                    },
                },
                responses: {
                    200: { description: 'Login successful' },
                },
            },
        },
        '/api/users/me': {
            get: {
                tags: ['Users'],
                summary: 'Get current user profile',
                security: [{ bearerAuth: [] }],
                responses: {
                    200: { description: 'Profile data' },
                },
            },
        },
        '/api/hospitals/register': {
            post: {
                tags: ['Hospitals'],
                summary: 'Register a new hospital',
                requestBody: {
                    required: true,
                    content: {
                        'application/json': {
                            schema: {
                                type: 'object',
                                required: ['name', 'email', 'phone', 'password'],
                                properties: {
                                    name: { type: 'string' },
                                    email: { type: 'string' },
                                    phone: { type: 'string' },
                                    password: { type: 'string' },
                                    latitude: { type: 'number' },
                                    longitude: { type: 'number' },
                                },
                            },
                        },
                    },
                },
                responses: {
                    201: { description: 'Hospital registered successfully' },
                },
            },
        },
        '/api/blood-requests/create': {
            post: {
                tags: ['Blood Requests'],
                summary: 'Create a blood request (Hospital only)',
                security: [{ bearerAuth: [] }],
                requestBody: {
                    required: true,
                    content: {
                        'application/json': {
                            schema: {
                                type: 'object',
                                required: ['bloodGroup'],
                                properties: {
                                    bloodGroup: { $ref: '#/components/schemas/BloodGroup' },
                                    radiusKm: { type: 'number', default: 10 },
                                },
                            },
                        },
                    },
                },
                responses: {
                    201: { description: 'Request created and donors notified' },
                },
            },
        },
        '/api/responses/accept': {
            post: {
                tags: ['Responses'],
                summary: 'Accept a blood request (User only)',
                security: [{ bearerAuth: [] }],
                requestBody: {
                    required: true,
                    content: {
                        'application/json': {
                            schema: {
                                type: 'object',
                                required: ['bloodRequestId'],
                                properties: {
                                    bloodRequestId: { type: 'string', format: 'uuid' },
                                },
                            },
                        },
                    },
                },
                responses: {
                    200: { description: 'Request accepted' },
                },
            },
        },
    },
};

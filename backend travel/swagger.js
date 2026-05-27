const swaggerJsdoc = require('swagger-jsdoc');

const options = {
  definition: {
    openapi: '3.0.0',
     info: {
      title: 'Ook Travel API',
      version: '1.0.0',
      description: 'API documentation for  Ook Travel Insurance platform',
    },
    servers: [
      {
        url: 'http://localhost:1200',
        description: 'Local Development Server',
      },
      {
        url: 'https://policyplanner.com/travel-insurance',
        description: 'Production Server',
      },
    ],
    components: {
      securitySchemes: {
        sessionAuth: {
          type: 'apiKey',
          in: 'cookie',
          name: 'connect.sid',
          description: 'Session cookie set after login',
        },
      },
      schemas: {
        SuccessResponse: {
          type: 'object',
          properties: {
            ok: { type: 'boolean', example: true },
            message: { type: 'string' },
          },
        },
        ErrorResponse: {
          type: 'object',
          properties: {
            ok: { type: 'boolean', example: false },
            error: { type: 'string' },
          },
        },
        PolicyIssueRecord: {
          type: 'object',
          properties: {
            id: { type: 'integer', example: 1 },
            uuid: { type: 'string', example: '1234567890' },
            agent_id: { type: 'integer', nullable: true, example: 1 },
            agent_name: { type: 'string', nullable: true, example: 'Rahul Sharma' },
            no_of_days: { type: 'integer', nullable: true, example: 7 },
            premium: { type: 'string', example: '4500.00' },
            product: { type: 'string', nullable: true, example: 'Bharat Bhraman' },
            quote_details: { type: 'object', nullable: true },
            traveller_details: { type: 'object', nullable: true },
            payment: { type: 'object', nullable: true },
            invoice_pdf: { type: 'string', nullable: true, description: 'Base64-encoded PDF string' },
            created_at: { type: 'string', format: 'date-time' },
            updated_at: { type: 'string', format: 'date-time' },
          },
        },
        BulkDocumentRecord: {
          type: 'object',
          properties: {
            id: { type: 'integer', example: 1 },
            agent_id: { type: 'integer', nullable: true, example: 1 },
            agent_name: { type: 'string', nullable: true, example: 'Rahul Sharma' },
            fileName: { type: 'string', example: 'policies.pdf' },
            fileType: { type: 'string', example: 'application/pdf' },
            url: { type: 'string', example: '/uploads/policy-issue/bulk/policies.pdf' },
            created_at: { type: 'string', format: 'date-time' },
            updated_at: { type: 'string', format: 'date-time' },
          },
        },
      },
    },
    tags: [
      { name: 'Auth', description: 'Agent authentication and OTP management' },
      { name: 'Agent', description: 'Agent profile and bank detail management' },
      { name: 'Bajaj', description: 'Bajaj Allianz insurance premium and product APIs' },
      { name: 'Cashfree', description: 'Cashfree payment gateway integration' },
      { name: 'Policy Issue', description: 'Policy issuance, invoices, and bulk document management' },
    ],
    paths: {

      // ──────────────────────────────────────────────
      // AUTH ROUTES
      // ──────────────────────────────────────────────
      '/auth/signup': {
        post: {
          tags: ['Auth'],
          summary: 'Register a new agent',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['fullName', 'email', 'phoneNumber', 'password', 'confirmPassword'],
                  properties: {
                    fullName: { type: 'string', example: 'Rahul Sharma' },
                    email: { type: 'string', format: 'email', example: 'rahul@example.com' },
                    phoneNumber: { type: 'string', example: '9876543210' },
                    password: { type: 'string', format: 'password', example: 'Pass@1234' },
                    confirmPassword: { type: 'string', format: 'password', example: 'Pass@1234' },
                  },
                },
              },
            },
          },
          responses: {
            201: {
              description: 'Agent registered successfully',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      ok: { type: 'boolean', example: true },
                      message: { type: 'string', example: 'Signup successful' },
                      agent: {
                        type: 'object',
                        properties: {
                          id: { type: 'integer' },
                          fullName: { type: 'string' },
                          email: { type: 'string' },
                          phoneNumber: { type: 'string' },
                          profilePicUrl: { type: 'string', nullable: true },
                          isActive: { type: 'boolean' },
                        },
                      },
                    },
                  },
                },
              },
            },
            400: { description: 'Validation error or duplicate account', content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } } },
          },
        },
      },

      '/auth/login': {
        post: {
          tags: ['Auth'],
          summary: 'Login with email/phone and password',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['identifier', 'password'],
                  properties: {
                    identifier: { type: 'string', description: 'Email or phone number', example: 'rahul@example.com' },
                    password: { type: 'string', format: 'password', example: 'Pass@1234' },
                  },
                },
              },
            },
          },
          responses: {
            200: {
              description: 'Login successful',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      ok: { type: 'boolean', example: true },
                      message: { type: 'string', example: 'Login successful' },
                      agent: {
                        type: 'object',
                        properties: {
                          id: { type: 'integer', example: 1 },
                          full_name: { type: 'string', example: 'Rahul Sharma' },
                          email: { type: 'string', example: 'rahul@example.com' },
                          phone_number: { type: 'string', example: '9876543210' },
                          profile_pic_url: { type: 'string', nullable: true, example: '/uploads/profile-pictures/pic.jpg' },
                          is_active: { type: 'integer', example: 1, description: '1 = active, 0 = inactive' },
                          account_holder_name: { type: 'string', nullable: true, example: 'Rahul Sharma' },
                          account_number: { type: 'string', nullable: true, example: '1234567890' },
                          bank_name: { type: 'string', nullable: true, example: 'State Bank of India' },
                          branch_name: { type: 'string', nullable: true, example: 'MG Road Branch' },
                          ifsc_code: { type: 'string', nullable: true, example: 'SBIN0001234' },
                          pan_card_number: { type: 'string', nullable: true, example: 'ABCDE1234F' },
                          created_at: { type: 'string', format: 'date-time', example: '2025-01-15T10:30:00.000Z' },
                          updated_at: { type: 'string', format: 'date-time', example: '2025-01-15T10:30:00.000Z' },
                        },
                      },
                    },
                  },
                },
              },
            },
            400: { description: 'Missing identifier or password', content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } } },
            401: { description: 'Invalid credentials', content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } } },
            403: { description: 'Account is inactive', content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } } },
          },
        },
      },

      '/auth/logout': {
        post: {
          tags: ['Auth'],
          summary: 'Logout the current agent session',
          security: [{ sessionAuth: [] }],
          responses: {
            200: { description: 'Logout successful', content: { 'application/json': { schema: { $ref: '#/components/schemas/SuccessResponse' } } } },
          },
        },
      },

      '/auth/send-otp': {
        post: {
          tags: ['Auth'],
          summary: 'Send OTP to a mobile number',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['mobile'],
                  properties: {
                    mobile: { type: 'string', example: '9876543210', description: 'Also accepted as phoneNumber or phone' },
                  },
                },
              },
            },
          },
          responses: {
            200: {
              description: 'OTP sent successfully',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      success: { type: 'boolean', example: true },
                      message: { type: 'string', example: 'OTP sent successfully' },
                    },
                  },
                },
              },
            },
            400: { description: 'Invalid mobile number', content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } } },
          },
        },
      },

      '/auth/verify-otp': {
        post: {
          tags: ['Auth'],
          summary: 'Verify OTP sent to mobile number',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['mobile', 'otp'],
                  properties: {
                    mobile: { type: 'string', example: '9876543210', description: 'Also accepted as phoneNumber or phone' },
                    otp: { type: 'string', example: '123456' },
                  },
                },
              },
            },
          },
          responses: {
            200: {
              description: 'OTP verified',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      success: { type: 'boolean', example: true },
                      valid: { type: 'boolean', example: true },
                      message: { type: 'string', example: 'OTP verified successfully' },
                    },
                  },
                },
              },
            },
            400: { description: 'Invalid or expired OTP', content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } } },
          },
        },
      },

      '/auth/forgot-password': {
        post: {
          tags: ['Auth'],
          summary: 'Initiate password reset — sends OTP to registered mobile',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['mobile'],
                  properties: {
                    mobile: { type: 'string', example: '9876543210', description: 'Also accepted as phoneNumber or phone' },
                  },
                },
              },
            },
          },
          responses: {
            200: { description: 'OTP sent for reset', content: { 'application/json': { schema: { $ref: '#/components/schemas/SuccessResponse' } } } },
            404: { description: 'Mobile number not found', content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } } },
          },
        },
      },

      '/auth/verify-reset-otp': {
        post: {
          tags: ['Auth'],
          summary: 'Verify OTP for password reset flow',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['mobile', 'otp'],
                  properties: {
                    mobile: { type: 'string', example: '9876543210' },
                    otp: { type: 'string', example: '123456' },
                  },
                },
              },
            },
          },
          responses: {
            200: { description: 'OTP valid', content: { 'application/json': { schema: { $ref: '#/components/schemas/SuccessResponse' } } } },
            400: { description: 'Invalid or expired OTP', content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } } },
          },
        },
      },

      '/auth/reset-password': {
        post: {
          tags: ['Auth'],
          summary: 'Set new password after OTP verification',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['mobile', 'password', 'confirmPassword'],
                  properties: {
                    mobile: { type: 'string', example: '9876543210', description: 'Also accepted as phoneNumber or phone' },
                    password: { type: 'string', format: 'password', example: 'NewPass@1234', description: 'Also accepted as newPassword' },
                    confirmPassword: { type: 'string', format: 'password', example: 'NewPass@1234' },
                  },
                },
              },
            },
          },
          responses: {
            200: { description: 'Password reset successful', content: { 'application/json': { schema: { $ref: '#/components/schemas/SuccessResponse' } } } },
            400: { description: 'Passwords do not match or validation error', content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } } },
          },
        },
      },

      // ──────────────────────────────────────────────
      // AGENT ROUTES
      // ──────────────────────────────────────────────
      '/agent/details/edit': {
        put: {
          tags: ['Agent'],
          summary: 'Edit agent profile details',
          security: [{ sessionAuth: [] }],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    agent_id: { type: 'integer', example: 1 },
                    full_name: { type: 'string', example: 'Rahul Sharma' },
                    email: { type: 'string', format: 'email', example: 'rahul@example.com' },
                    phone_number: { type: 'string', example: '9876543210' },
                  },
                },
              },
            },
          },
          responses: {
            200: { description: 'Agent details updated', content: { 'application/json': { schema: { $ref: '#/components/schemas/SuccessResponse' } } } },
            400: { description: 'Validation error', content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } } },
          },
        },
      },

      '/agent/bank-details/save': {
        post: {
          tags: ['Agent'],
          summary: 'Save agent bank details',
          security: [{ sessionAuth: [] }],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    agent_id: { type: 'integer', example: 1 },
                    bank_name: { type: 'string', example: 'State Bank of India' },
                    account_number: { type: 'string', example: '1234567890' },
                    ifsc_code: { type: 'string', example: 'SBIN0001234' },
                    account_holder_name: { type: 'string', example: 'Rahul Sharma' },
                  },
                },
              },
            },
          },
          responses: {
            201: { description: 'Bank details saved', content: { 'application/json': { schema: { $ref: '#/components/schemas/SuccessResponse' } } } },
            400: { description: 'Validation error', content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } } },
          },
        },
      },

      '/agent/bank-details/edit': {
        put: {
          tags: ['Agent'],
          summary: 'Edit existing agent bank details',
          security: [{ sessionAuth: [] }],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    agent_id: { type: 'integer', example: 1 },
                    bank_name: { type: 'string', example: 'HDFC Bank' },
                    account_number: { type: 'string', example: '9876543210' },
                    ifsc_code: { type: 'string', example: 'HDFC0001234' },
                    account_holder_name: { type: 'string', example: 'Rahul Sharma' },
                  },
                },
              },
            },
          },
          responses: {
            200: { description: 'Bank details updated', content: { 'application/json': { schema: { $ref: '#/components/schemas/SuccessResponse' } } } },
            400: { description: 'Validation error', content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } } },
          },
        },
      },

      '/agent/profile-pic/edit': {
        put: {
          tags: ['Agent'],
          summary: 'Upload or update agent profile picture',
          security: [{ sessionAuth: [] }],
          requestBody: {
            required: true,
            content: {
              'multipart/form-data': {
                schema: {
                  type: 'object',
                  required: ['agent_id', 'profile_pic'],
                  properties: {
                    agent_id: { type: 'integer', example: 1 },
                    profile_pic: {
                      type: 'string',
                      format: 'binary',
                      description: 'Profile picture file (jpg, jpeg, png)',
                    },
                  },
                },
              },
            },
          },
          responses: {
            200: {
              description: 'Profile picture updated',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      ok: { type: 'boolean', example: true },
                      message: { type: 'string' },
                      profilePicUrl: { type: 'string', example: '/uploads/agents/pic.jpg' },
                    },
                  },
                },
              },
            },
            400: { description: 'No file uploaded', content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } } },
          },
        },
      },

      // ──────────────────────────────────────────────
      // BAJAJ ROUTES
      // ──────────────────────────────────────────────
      '/bajaj/bharat-bhraman': {
        post: {
          tags: ['Bajaj'],
          summary: 'Get Bharat Bhraman premium and coverage details by number of days',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['no_of_days'],
                  properties: {
                    no_of_days: { type: 'integer', example: 7, description: 'Number of travel days (also accepted as noOfDays)' },
                  },
                },
              },
            },
          },
          responses: {
            200: {
              description: 'Premium and coverage details fetched successfully',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      product: { type: 'string', example: 'Bharat Bhraman' },
                      no_of_days: { type: 'integer', example: 7 },
                      details: {
                        type: 'object',
                        properties: {
                          id: { type: 'integer', example: 1 },
                          no_of_days: { type: 'integer', example: 7 },
                          premium: { type: 'number', example: 450.00 },
                          basic_coverage: { type: 'number', example: 100000 },
                          loss_of_checked_baggage: { type: 'number', example: 5000 },
                          personal_liability: { type: 'number', example: 200000 },
                          trip_delay: { type: 'number', example: 2000 },
                          hospitalization_daily_allowance: { type: 'number', example: 1000 },
                          trip_cancellation: { type: 'number', example: 10000 },
                          trip_curtailment: { type: 'number', example: 10000 },
                          delay_of_checked_baggage: { type: 'number', example: 2000 },
                          track_a_baggage_service: { type: 'number', example: 1000 },
                          home_burglary_insurance: { type: 'number', example: 50000 },
                          bounced_hotel: { type: 'number', example: 3000 },
                          loss_of_baggage: { type: 'number', example: 5000 },
                          emergency_hotel_extension: { type: 'number', example: 3000 },
                          accidental_hospitalization_expenses: { type: 'number', example: 50000 },
                          emergency_medical_evacuation: { type: 'number', example: 100000 },
                        },
                      },
                    },
                  },
                },
              },
            },
            400: {
              description: 'Invalid or missing no_of_days',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: { error: { type: 'string', example: 'Valid no_of_days is required' } },
                  },
                },
              },
            },
            404: {
              description: 'No data found for given no_of_days',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: { error: { type: 'string', example: 'No Bharat Bhraman details found for no_of_days 7' } },
                  },
                },
              },
            },
            500: {
              description: 'Server error',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: { error: { type: 'string', example: 'Server error' } },
                  },
                },
              },
            },
          },
        },
      },

      // ──────────────────────────────────────────────
      // CASHFREE ROUTES
      // ──────────────────────────────────────────────
      '/cashfree/create-order': {
        post: {
          tags: ['Cashfree'],
          summary: 'Create a Cashfree payment order',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['order_amount', 'customer_details'],
                  properties: {
                    order_id: {
                      type: 'string',
                      example: 'order_abc123',
                      description: 'Optional. 3–45 chars, letters/numbers/_/-. Auto-generated if omitted.',
                    },
                    order_amount: { type: 'number', example: 4500.00, description: 'Must be >= 1' },
                    order_currency: { type: 'string', example: 'INR', default: 'INR' },
                    customer_details: {
                      type: 'object',
                      required: ['customer_id', 'customer_phone'],
                      properties: {
                        customer_id: { type: 'string', example: 'agent_1' },
                        customer_phone: { type: 'string', example: '9876543210' },
                        customer_email: { type: 'string', format: 'email', example: 'rahul@example.com' },
                        customer_name: { type: 'string', example: 'Rahul Sharma' },
                      },
                    },
                    order_note: { type: 'string', example: 'Travel insurance payment' },
                    order_expiry_time: { type: 'string', format: 'date-time', example: '2025-09-01T00:00:00Z' },
                    order_tags: { type: 'object', example: { policy_id: '42' } },
                    reference_id: { type: 'string', example: 'POL-2025-001' },
                  },
                },
              },
            },
          },
          responses: {
            201: {
              description: 'Order created successfully',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      ok: { type: 'boolean', example: true },
                      message: { type: 'string', example: 'Cashfree order created successfully.' },
                      data: {
                        type: 'object',
                        properties: {
                          order: {
                            type: 'object',
                            description: 'Raw Cashfree order response',
                            properties: {
                              cf_order_id: { type: 'string', example: 'cf_123456' },
                              order_id: { type: 'string', example: 'order_abc123' },
                              order_status: { type: 'string', example: 'ACTIVE' },
                              payment_session_id: { type: 'string', example: 'session_xyz' },
                              order_amount: { type: 'number', example: 4500.00 },
                              order_currency: { type: 'string', example: 'INR' },
                            },
                          },
                          localOrder: { type: 'object', description: 'Locally saved order record' },
                        },
                      },
                    },
                  },
                },
              },
            },
            400: {
              description: 'Validation error',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      ok: { type: 'boolean', example: false },
                      error: { type: 'string' },
                      details: { type: 'object', nullable: true },
                    },
                  },
                },
              },
            },
          },
        },
      },

      '/cashfree/payment-status': {
        get: {
          tags: ['Cashfree'],
          summary: 'Get payment status of a Cashfree order',
          parameters: [
            {
              name: 'order_id',
              in: 'query',
              required: true,
              schema: { type: 'string' },
              example: 'order_abc123',
              description: 'Also accepted as orderId',
            },
            {
              name: 'cf_payment_id',
              in: 'query',
              required: false,
              schema: { type: 'string' },
              example: '1234567',
              description: 'Optional. Filter to a specific payment. Also accepted as cfPaymentId',
            },
          ],
          responses: {
            200: {
              description: 'Payment status retrieved',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      ok: { type: 'boolean', example: true },
                      data: {
                        type: 'object',
                        properties: {
                          order: {
                            type: 'object',
                            description: 'Live order details from Cashfree API',
                            properties: {
                              cf_order_id: { type: 'string', example: 'cf_123456' },
                              order_id: { type: 'string', example: 'order_abc123' },
                              order_status: { type: 'string', example: 'PAID' },
                              order_amount: { type: 'number', example: 4500.00 },
                              order_currency: { type: 'string', example: 'INR' },
                              payment_session_id: { type: 'string', example: 'session_xyz' },
                              customer_details: { type: 'object' },
                              order_meta: { type: 'object' },
                            },
                          },
                          payment: {
                            type: 'object',
                            nullable: true,
                            description: 'Latest or cf_payment_id-matched payment',
                            properties: {
                              cf_payment_id: { type: 'string', example: '1234567' },
                              payment_status: { type: 'string', example: 'SUCCESS' },
                              payment_amount: { type: 'number', example: 4500.00 },
                              payment_currency: { type: 'string', example: 'INR' },
                              payment_time: { type: 'string', format: 'date-time' },
                            },
                          },
                          payments: {
                            type: 'array',
                            description: 'All payments for this order',
                            items: { type: 'object' },
                          },
                          localOrder: {
                            type: 'object',
                            nullable: true,
                            description: 'Locally saved record from travel_cashfree_orders table',
                            properties: {
                              id: { type: 'integer', example: 1 },
                              order_id: { type: 'string', example: 'order_abc123' },
                              cf_order_id: { type: 'string', nullable: true, example: 'cf_123456' },
                              payment_session_id: { type: 'string', nullable: true },
                              reference_id: { type: 'string', nullable: true, example: 'POL-2025-001' },
                              order_amount: { type: 'number', example: 4500.00 },
                              order_currency: { type: 'string', example: 'INR' },
                              order_status: { type: 'string', nullable: true, example: 'PAID' },
                              customer_id: { type: 'string', nullable: true, example: 'agent_1' },
                              customer_details: { type: 'object', nullable: true },
                              order_meta: { type: 'object', nullable: true },
                              order_tags: { type: 'object', nullable: true },
                              cashfree_response: { type: 'object', nullable: true },
                              latest_payment: { type: 'object', nullable: true },
                              latest_webhook_type: { type: 'string', nullable: true, example: 'PAYMENT_SUCCESS_WEBHOOK' },
                              latest_webhook_payload: { type: 'object', nullable: true },
                              webhook_received_at: { type: 'string', format: 'date-time', nullable: true },
                              created_at: { type: 'string', format: 'date-time' },
                              updated_at: { type: 'string', format: 'date-time' },
                            },
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
            400: {
              description: 'order_id is missing or invalid',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      ok: { type: 'boolean', example: false },
                      error: { type: 'string', example: 'order_id is required.' },
                      details: { type: 'object', nullable: true },
                    },
                  },
                },
              },
            },
          },
        },
      },

      '/cashfree/webhook/cashfree': {
        post: {
          tags: ['Cashfree'],
          summary: 'Cashfree payment webhook (called by Cashfree servers only)',
          description: 'Receives real-time payment events from Cashfree. HMAC-SHA256 signature is verified using `x-webhook-signature` and `x-webhook-timestamp` headers.',
          parameters: [
            {
              name: 'x-webhook-signature',
              in: 'header',
              required: true,
              schema: { type: 'string' },
              description: 'Base64-encoded HMAC-SHA256 signature',
            },
            {
              name: 'x-webhook-timestamp',
              in: 'header',
              required: true,
              schema: { type: 'string' },
              description: 'Unix timestamp of the webhook event',
            },
          ],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    type: { type: 'string', example: 'PAYMENT_SUCCESS_WEBHOOK' },
                    data: {
                      type: 'object',
                      properties: {
                        order: {
                          type: 'object',
                          properties: {
                            order_id: { type: 'string', example: 'order_abc123' },
                            order_amount: { type: 'number', example: 4500.00 },
                            order_currency: { type: 'string', example: 'INR' },
                          },
                        },
                        payment: {
                          type: 'object',
                          properties: {
                            cf_payment_id: { type: 'string', example: '1234567' },
                            payment_status: { type: 'string', example: 'SUCCESS' },
                            payment_amount: { type: 'number', example: 4500.00 },
                          },
                        },
                        customer_details: { type: 'object' },
                      },
                    },
                  },
                },
              },
            },
          },
          responses: {
            200: {
              description: 'Webhook processed successfully',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      ok: { type: 'boolean', example: true },
                      message: { type: 'string', example: 'Cashfree webhook processed successfully.' },
                      data: {
                        type: 'object',
                        properties: {
                          received: { type: 'boolean', example: true },
                          valid: { type: 'boolean', example: true },
                          order_id: { type: 'string', example: 'order_abc123' },
                          event_type: { type: 'string', example: 'PAYMENT_SUCCESS_WEBHOOK' },
                          payment_status: { type: 'string', example: 'SUCCESS' },
                        },
                      },
                    },
                  },
                },
              },
            },
            400: {
              description: 'Invalid webhook signature',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      ok: { type: 'boolean', example: false },
                      error: { type: 'string', example: 'Invalid Cashfree webhook signature.' },
                    },
                  },
                },
              },
            },
          },
        },
      },

      // ──────────────────────────────────────────────
      // POLICY ISSUE ROUTES
      // ──────────────────────────────────────────────
      '/policy-issue/save': {
        post: {
          tags: ['Policy Issue'],
          summary: 'Save a new policy issue record',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['premium', 'travellerDetails'],
                  properties: {
                    uuid: { type: 'string', example: '1234567890', description: 'Optional 10-digit UUID. Auto-generated if omitted.' },
                    agent_id: { type: 'integer', nullable: true, example: 1 },
                    no_of_days: { type: 'integer', nullable: true, example: 7 },
                    premium: { type: 'number', example: 4500, description: 'Must be >= 0' },
                    product: { type: 'string', nullable: true, example: 'Bharat Bhraman' },
                    quoteDetails: {
                      type: 'object',
                      nullable: true,
                      properties: {
                        fromDate: { type: 'string', example: '2025-09-01' },
                        toDate: { type: 'string', example: '2025-09-08' },
                        email: { type: 'string', example: 'amit@example.com' },
                      },
                    },
                    travellerDetails: {
                      type: 'object',
                      description: 'Required. Contains traveller personal and trip info.',
                      properties: {
                        fullName: { type: 'string', example: 'Amit Verma' },
                        firstName: { type: 'string', example: 'Amit' },
                        lastName: { type: 'string', example: 'Verma' },
                        email: { type: 'string', example: 'amit@example.com' },
                        phone: { type: 'string', example: '9876543210' },
                        fromDate: { type: 'string', example: '2025-09-01' },
                        toDate: { type: 'string', example: '2025-09-08' },
                      },
                    },
                    payment: {
                      type: 'object',
                      nullable: true,
                      properties: {
                        status: { type: 'string', example: 'PAID' },
                        transactionId: { type: 'string', example: 'TXN123456' },
                        referenceNo: { type: 'string', example: 'REF789' },
                      },
                    },
                  },
                },
              },
            },
          },
          responses: {
            201: {
              description: 'Policy issue saved successfully',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      ok: { type: 'boolean', example: true },
                      message: { type: 'string', example: 'Policy issue data saved successfully and policy email sent' },
                      data: { $ref: '#/components/schemas/PolicyIssueRecord' },
                      emailStatus: {
                        type: 'object',
                        properties: {
                          sent: { type: 'boolean', example: true },
                          skipped: { type: 'boolean', example: false },
                          to: { type: 'string', example: 'amit@example.com' },
                          policyNumber: { type: 'string', example: '1234567890' },
                          messageId: { type: 'string', nullable: true },
                          reason: { type: 'string', nullable: true, description: 'Set when sent=false' },
                        },
                      },
                    },
                  },
                },
              },
            },
            400: { description: 'Validation error', content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } } },
          },
        },
      },

      '/policy-issue/bulk': {
        post: {
          tags: ['Policy Issue'],
          summary: 'Upload a bulk policy document',
          requestBody: {
            required: true,
            content: {
              'multipart/form-data': {
                schema: {
                  type: 'object',
                  required: ['file'],
                  properties: {
                    agent_id: { type: 'integer', nullable: true, example: 1 },
                    file: { type: 'string', format: 'binary', description: 'Policy document file (any format)' },
                  },
                },
              },
            },
          },
          responses: {
            201: {
              description: 'Bulk document saved successfully',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      ok: { type: 'boolean', example: true },
                      message: { type: 'string', example: 'Bulk document saved successfully' },
                      data: { $ref: '#/components/schemas/BulkDocumentRecord' },
                    },
                  },
                },
              },
            },
            400: { description: 'No file provided or invalid agent_id', content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } } },
          },
        },
      },

      '/policy-issue/bulk/all': {
        get: {
          tags: ['Policy Issue'],
          summary: 'Get all bulk uploaded documents',
          responses: {
            200: {
              description: 'List of all bulk documents',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      ok: { type: 'boolean', example: true },
                      data: { type: 'array', items: { $ref: '#/components/schemas/BulkDocumentRecord' } },
                    },
                  },
                },
              },
            },
          },
        },
      },

      '/policy-issue/all': {
        get: {
          tags: ['Policy Issue'],
          summary: 'Get all policy issue records',
          responses: {
            200: {
              description: 'List of all policy issues',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      ok: { type: 'boolean', example: true },
                      data: { type: 'array', items: { $ref: '#/components/schemas/PolicyIssueRecord' } },
                    },
                  },
                },
              },
            },
          },
        },
      },

      '/policy-issue/payment/{id}': {
        patch: {
          tags: ['Policy Issue'],
          summary: 'Update payment for a policy issue',
          parameters: [
            {
              name: 'id',
              in: 'path',
              required: true,
              schema: { type: 'integer' },
              description: 'Policy issue ID',
              example: 1,
            },
          ],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['payment'],
                  properties: {
                    payment: {
                      type: 'object',
                      description: 'Payment details object',
                      properties: {
                        status: { type: 'string', example: 'PAID' },
                        transactionId: { type: 'string', example: 'TXN123456' },
                        referenceNo: { type: 'string', example: 'REF789' },
                      },
                    },
                  },
                },
              },
            },
          },
          responses: {
            200: {
              description: 'Payment updated successfully',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      ok: { type: 'boolean', example: true },
                      message: { type: 'string', example: 'Payment updated successfully' },
                      data: { $ref: '#/components/schemas/PolicyIssueRecord' },
                    },
                  },
                },
              },
            },
            404: { description: 'Policy issue not found', content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } } },
            400: { description: 'Validation error', content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } } },
          },
        },
      },

      '/policy-issue/invoice/{uuid}': {
        get: {
          tags: ['Policy Issue'],
          summary: 'Download invoice PDF for a policy issue by UUID',
          parameters: [
            {
              name: 'uuid',
              in: 'path',
              required: true,
              schema: { type: 'string' },
              example: '1234567890',
              description: '10-digit UUID of the policy issue',
            },
          ],
          responses: {
            200: {
              description: 'PDF invoice file (inline)',
              content: { 'application/pdf': { schema: { type: 'string', format: 'binary' } } },
            },
            404: {
              description: 'Policy issue not found for this UUID',
              content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } },
            },
            400: { description: 'Error generating invoice', content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } } },
          },
        },
      },

      '/policy-issue/agent/{agentId}': {
        get: {
          tags: ['Policy Issue'],
          summary: 'Get all policy issues for a specific agent',
          parameters: [
            {
              name: 'agentId',
              in: 'path',
              required: true,
              schema: { type: 'integer' },
              example: 1,
              description: 'Agent ID (must be a positive integer)',
            },
          ],
          responses: {
            200: {
              description: 'Policy issues for the agent',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      ok: { type: 'boolean', example: true },
                      data: { type: 'array', items: { $ref: '#/components/schemas/PolicyIssueRecord' } },
                    },
                  },
                },
              },
            },
            400: { description: 'Invalid agentId', content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } } },
          },
        },
      },

      '/policy-issue/premium/agent/{agentId}': {
        get: {
          tags: ['Policy Issue'],
          summary: 'Get premium and commission summary for a specific agent',
          parameters: [
            {
              name: 'agentId',
              in: 'path',
              required: true,
              schema: { type: 'integer' },
              example: 1,
              description: 'Agent ID (must be a positive integer)',
            },
          ],
          responses: {
            200: {
              description: 'Premium and commission summary',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      ok: { type: 'boolean', example: true },
                      data: {
                        type: 'object',
                        properties: {
                          agent_id: { type: 'integer', example: 1 },
                          total_premium: { type: 'number', example: 9000.00 },
                          commission_percentage: { type: 'integer', example: 25 },
                          total_commission: { type: 'number', example: 2250.00 },
                          total_policies: { type: 'integer', example: 2 },
                          records: {
                            type: 'array',
                            items: {
                              allOf: [
                                { $ref: '#/components/schemas/PolicyIssueRecord' },
                                {
                                  type: 'object',
                                  properties: {
                                    premium_amount: { type: 'number', example: 4500.00 },
                                    commission_percentage: { type: 'integer', example: 25 },
                                    commission_amount: { type: 'number', example: 1125.00 },
                                  },
                                },
                              ],
                            },
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
            400: { description: 'Invalid agentId', content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } } },
          },
        },
      },

      '/policy-issue/uuid/{uuid}': {
        get: {
          tags: ['Policy Issue'],
          summary: 'Get policy issues by UUID',
          parameters: [
            {
              name: 'uuid',
              in: 'path',
              required: true,
              schema: { type: 'string' },
              example: '1234567890',
              description: '10-digit UUID of the policy issue',
            },
          ],
          responses: {
            200: {
              description: 'Policy issue records matching the UUID (ordered by id DESC)',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      ok: { type: 'boolean', example: true },
                      data: { type: 'array', items: { $ref: '#/components/schemas/PolicyIssueRecord' } },
                    },
                  },
                },
              },
            },
            400: { description: 'Error fetching records', content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } } },
          },
        },
      },

    },
  },
  apis: [],
};

const swaggerSpec = swaggerJsdoc(options);
module.exports = swaggerSpec;

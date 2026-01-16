import { z } from 'zod';
import { insertCampaignSchema, insertAdSetSchema, insertAdSchema, insertMetaAccountSchema, campaigns, adSets, ads, metaAccounts } from './schema';

export * from './schema';

export const errorSchemas = {
  validation: z.object({
    message: z.string(),
    field: z.string().optional(),
  }),
  notFound: z.object({
    message: z.string(),
  }),
  internal: z.object({
    message: z.string(),
  }),
};

export const api = {
  metaAccounts: {
    list: {
      method: 'GET' as const,
      path: '/api/meta-accounts',
      responses: {
        200: z.array(z.custom<typeof metaAccounts.$inferSelect>()),
      },
    },
    get: {
      method: 'GET' as const,
      path: '/api/meta-accounts/:id',
      responses: {
        200: z.custom<typeof metaAccounts.$inferSelect>(),
        404: errorSchemas.notFound,
      },
    },
    delete: {
      method: 'DELETE' as const,
      path: '/api/meta-accounts/:id',
      responses: {
        204: z.void(),
        404: errorSchemas.notFound,
      },
    },
    availableAccounts: {
      method: 'GET' as const,
      path: '/api/meta/available-accounts',
      responses: {
        200: z.array(z.object({
          id: z.string(),
          name: z.string(),
          account_id: z.string(),
          currency: z.string().optional(),
        })),
      },
    },
    connect: {
      method: 'POST' as const,
      path: '/api/meta-accounts/connect',
      input: z.object({
        adAccountId: z.string(),
        adAccountName: z.string(),
      }),
      responses: {
        201: z.custom<typeof metaAccounts.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
  },
  campaigns: {
    list: {
      method: 'GET' as const,
      path: '/api/campaigns',
      responses: {
        200: z.array(z.custom<typeof campaigns.$inferSelect>()),
      },
    },
    get: {
      method: 'GET' as const,
      path: '/api/campaigns/:id',
      responses: {
        200: z.custom<typeof campaigns.$inferSelect>(),
        404: errorSchemas.notFound,
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/campaigns',
      input: insertCampaignSchema,
      responses: {
        201: z.custom<typeof campaigns.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
    update: {
        method: 'PATCH' as const,
        path: '/api/campaigns/:id',
        input: insertCampaignSchema.partial(),
        responses: {
            200: z.custom<typeof campaigns.$inferSelect>(),
            404: errorSchemas.notFound
        }
    },
    delete: {
        method: 'DELETE' as const,
        path: '/api/campaigns/:id',
        responses: {
            204: z.void(),
            404: errorSchemas.notFound
        }
    },
    sync: {
        method: 'POST' as const,
        path: '/api/campaigns/:id/sync',
        responses: {
            200: z.custom<typeof campaigns.$inferSelect>(),
            400: errorSchemas.validation,
            404: errorSchemas.notFound
        }
    }
  },
  adSets: {
    list: {
      method: 'GET' as const,
      path: '/api/campaigns/:campaignId/ad-sets',
      responses: {
        200: z.array(z.custom<typeof adSets.$inferSelect>()),
      },
    },
    get: {
      method: 'GET' as const,
      path: '/api/ad-sets/:id',
      responses: {
        200: z.custom<typeof adSets.$inferSelect>(),
        404: errorSchemas.notFound,
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/ad-sets',
      input: insertAdSetSchema,
      responses: {
        201: z.custom<typeof adSets.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
    update: {
        method: 'PATCH' as const,
        path: '/api/ad-sets/:id',
        input: insertAdSetSchema.partial(),
        responses: {
            200: z.custom<typeof adSets.$inferSelect>(),
            404: errorSchemas.notFound
        }
    },
    delete: {
        method: 'DELETE' as const,
        path: '/api/ad-sets/:id',
        responses: {
            204: z.void(),
            404: errorSchemas.notFound
        }
    },
    sync: {
        method: 'POST' as const,
        path: '/api/ad-sets/:id/sync',
        responses: {
            200: z.custom<typeof adSets.$inferSelect>(),
            400: errorSchemas.validation,
            404: errorSchemas.notFound
        }
    }
  },
  ads: {
    list: {
      method: 'GET' as const,
      path: '/api/ad-sets/:adSetId/ads',
      responses: {
        200: z.array(z.custom<typeof ads.$inferSelect>()),
      },
    },
    get: {
        method: 'GET' as const,
        path: '/api/ads/:id',
        responses: {
            200: z.custom<typeof ads.$inferSelect>(),
            404: errorSchemas.notFound
        }
    },
    create: {
      method: 'POST' as const,
      path: '/api/ads',
      input: insertAdSchema,
      responses: {
        201: z.custom<typeof ads.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
    update: {
        method: 'PATCH' as const,
        path: '/api/ads/:id',
        input: insertAdSchema.partial(),
        responses: {
            200: z.custom<typeof ads.$inferSelect>(),
            404: errorSchemas.notFound
        }
    },
    delete: {
        method: 'DELETE' as const,
        path: '/api/ads/:id',
        responses: {
            204: z.void(),
            404: errorSchemas.notFound
        }
    }
  },
};

export function buildUrl(path: string, params?: Record<string, string | number>): string {
  let url = path;
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (url.includes(`:${key}`)) {
        url = url.replace(`:${key}`, String(value));
      }
    });
  }
  return url;
}
